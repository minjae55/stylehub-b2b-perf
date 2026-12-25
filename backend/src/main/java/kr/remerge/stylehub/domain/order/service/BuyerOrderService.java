
package kr.remerge.stylehub.domain.order.service;

import kr.remerge.stylehub.domain.address.Address;
import kr.remerge.stylehub.domain.address.AddressRepository;
import kr.remerge.stylehub.domain.cart.entity.CartItem;
import kr.remerge.stylehub.domain.cart.enumtype.CartType;
import kr.remerge.stylehub.domain.cart.repository.CartRepository;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.contract.enumtype.ContractStatus;
import kr.remerge.stylehub.domain.contract.repository.ContractRepository;
import kr.remerge.stylehub.domain.order.dto.OrderCreateRequest;
import kr.remerge.stylehub.domain.order.dto.OrderCreateResponse;
import kr.remerge.stylehub.domain.order.dto.OrderPageResponse;
import kr.remerge.stylehub.domain.order.dto.buyer.*;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.entity.OrderItem;
import kr.remerge.stylehub.domain.order.entity.OrderLog;
import kr.remerge.stylehub.domain.order.enumtype.OrderLogMemo;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.enumtype.OrderType;
import kr.remerge.stylehub.domain.order.enumtype.PaymentMethod;
import kr.remerge.stylehub.domain.order.pdf.OrderPdfGenerator;
import kr.remerge.stylehub.domain.order.repository.OrderItemRepository;
import kr.remerge.stylehub.domain.order.repository.OrderLogRepository;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.order.validation.CartOrderValidator;
import kr.remerge.stylehub.domain.product.entity.Product;
import kr.remerge.stylehub.domain.product.entity.ProductOption;
import kr.remerge.stylehub.domain.product.repository.ProductOptionRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.support.UserReader;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import kr.remerge.stylehub.global.metrics.OrderStepTimer;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static java.util.stream.Collectors.groupingBy;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class BuyerOrderService {

    private final UserReader userReader;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartRepository cartRepository;
    private final ContractRepository contractRepository;
    private final AddressRepository addressRepository;
    private final OrderLogRepository orderLogRepository;
    private final CartOrderValidator cartOrderValidator;
    private final OrderPdfGenerator orderPdfGenerator;
    private final ProductOptionRepository productOptionRepository;
    private final OrderStepTimer stepTimer;

    @Transactional
    public void confirmOrder(Integer userId, Integer orderId) {

        Order order = orderRepository
                .findByOrderIdAndBuyer_UserId(orderId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));

        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new BusinessException(ErrorCode.INVALID_ORDER_STATUS);
        }

        User buyer = userReader.getUser(userId);

        OrderStatus previousStatus = order.getStatus();

        order.agree();

        orderLogRepository.save(
                OrderLog.createStatusLog(
                        order,
                        previousStatus,
                        OrderStatus.COMPLETED,
                        buyer,
                        OrderLogMemo.ORDER_COMPLETED
                )
        );
    }

    @Transactional
    public OrderCreateResponse createOrder(Integer userId, OrderCreateRequest request) {

        User buyer = stepTimer.record("1_user", () -> userReader.getCompanyUser(userId));

        List<CartItem> cartItems = stepTimer.record("2_cart", () -> getCartItems(userId, request));

        stepTimer.run("3_validate", () -> cartOrderValidator.validate(cartItems));

        stepTimer.run("4_stock", () -> {
            for (CartItem cartItem : cartItems) {
                int updated = productOptionRepository.decreaseStock(
                        cartItem.getProductOption().getProductOptionId(),
                        cartItem.getQuantity()
                );
                if (updated == 0) {
                    throw new BusinessException(ErrorCode.OUT_OF_STOCK);
                }
            }
        });

        Map<Integer, List<CartItem>> itemsByCompany = getItemsByCompany(cartItems);

        Address address = stepTimer.record("6_address", () -> addressRepository.findActiveCompanyAddress(
                        request.addressId(),
                        buyer.getCompany().getCompanyId()
                )
                .orElseThrow(() ->
                        new BusinessException(ErrorCode.ADDRESS_NOT_FOUND)
                ));

        ArrayList<String> orderNos = new ArrayList<>();
        List<OrderLog> orderLogs = new ArrayList<>();
        long checkoutTotalAmount = 0L;

        for (List<CartItem> companyItems : itemsByCompany.values()) {

            CartItem firstItem = companyItems.get(0);

            Company sellerCompany = firstItem.getProductOption()
                    .getProduct()
                    .getCompany();

            long subtotalAmount = companyItems.stream()
                    .mapToLong(this::calculateItemTotalPrice)
                    .sum();

            Order order = getOrder(request, buyer, sellerCompany, address, subtotalAmount);
            Order savedOrder = stepTimer.record("7a_order_insert", () -> orderRepository.save(order));

            orderLogs.add(OrderLog.createStatusLog(
                    savedOrder,
                    null,
                    OrderStatus.PENDING,
                    buyer,
                    OrderLogMemo.ORDER_CREATED
            ));

            orderNos.add(savedOrder.getOrderNo());
            checkoutTotalAmount += savedOrder.getTotalAmount();

            List<OrderItem> orderItems = stepTimer.record("7b_items_build", () -> companyItems.stream()
                    .map(cartItem -> {

                        ProductOption option = cartItem.getProductOption();
                        Product product = option.getProduct();

                        boolean isSample =
                                cartItem.getCartType() == CartType.SAMPLE;

                        long unitPrice = getUnitPrice(isSample, option, product);
                        long additionalPrice = getAdditionalPrice(isSample, option);
                        long totalPrice = calculateItemTotalPrice(cartItem);

                        return OrderItem.builder()
                                .order(savedOrder)
                                .product(product)
                                .productOption(option)
                                .assignedUser(product.getSeller())
                                .productName(product.getProductName())
                                .optionSummary(option.getOptionLabel())
                                .quantity(cartItem.getQuantity())
                                .unitPrice(unitPrice)
                                .additionalPrice(additionalPrice)
                                .totalPrice(totalPrice)
                                .productImageUrl(option.getImageUrl())
                                .build();
                    })
                    .toList());

            stepTimer.run("7c_items_insert", () -> orderItemRepository.saveAll(orderItems));
        }

        stepTimer.run("8_log_insert", () -> orderLogRepository.saveAll(orderLogs));
        stepTimer.run("9_cart_delete", () -> {
            cartRepository.deleteAll(cartItems);
            cartRepository.flush();
        });

        return new OrderCreateResponse(orderNos,checkoutTotalAmount);
    }

    private long calculateItemTotalPrice(CartItem cartItem) {

        ProductOption option = cartItem.getProductOption();
        Product product = option.getProduct();

        boolean isSample =
                cartItem.getCartType() == CartType.SAMPLE;

        long unitPrice = getUnitPrice(isSample, option, product);
        long additionalPrice = getAdditionalPrice(isSample, option);

        return (unitPrice + additionalPrice) * cartItem.getQuantity();
    }

    private static long getAdditionalPrice(boolean isSample, ProductOption option) {

        return isSample
                ? 0L
                : option.getAdditionalPrice();
    }

    private static long getUnitPrice(boolean isSample, ProductOption option, Product product) {

        return isSample
                ? option.getSamplePrice()
                : product.getUnitPrice();
    }


    private Order getOrder(OrderCreateRequest request, User buyer, Company sellerCompany, Address address, Long subtotalAmount) {

        Long freeShippingThreshold =
                sellerCompany.getFreeShippingThreshold();

        boolean isFreeShipping =
                freeShippingThreshold != null
                        && subtotalAmount >= freeShippingThreshold;

        long shippingFee = isFreeShipping
                ? 0L
                : sellerCompany.getBaseShippingFee();

        return Order.builder()
                .orderNo(createOrderNo())
                .buyer(buyer)
                .sellerCompany(sellerCompany)
                .orderType(OrderType.NORMAL)
                .status(OrderStatus.PENDING)
                .sellerCompanyName(sellerCompany.getName())
                .isSample(request.cartType() == CartType.SAMPLE)
                .subtotalAmount(subtotalAmount)
                .shippingFee(shippingFee)
                .totalAmount(subtotalAmount + shippingFee)
                .paymentMethod(PaymentMethod.CORP_CARD)
                .receiverName(buyer.getName())
                .receiverPhone(buyer.getPhone())
                .receiverZipcode(address.getZipcode())
                .receiverAddress(address.getAddress())
                .receiverAddressDetail(address.getAddressDetail())
                .senderName(sellerCompany.getName())
                .senderPhone(sellerCompany.getRepresentativePhone())
                .senderAddress(sellerCompany.getAddress())
                .senderAddressDetail(sellerCompany.getAddressDetail())
                .build();
    }

    private List<CartItem> getCartItems(Integer userId, OrderCreateRequest request) {

        if (request.cartItemIds() == null || request.cartItemIds().isEmpty()) {
            throw new BusinessException(ErrorCode.CART_ITEM_EMPTY);
        }

        if (request.cartType() == null) {
            throw new BusinessException(ErrorCode.INVALID_CART_TYPE);
        }

        List<CartItem> cartItems = cartRepository.findForOrderByCartItemIdInAndUser_UserIdAndCartType(
                request.cartItemIds(),
                userId,
                request.cartType()
        );

        if (cartItems.size() != request.cartItemIds().size()) {
            throw new BusinessException(ErrorCode.CART_ITEM_NOT_FOUND);
        }

        return cartItems;

    }

    private static Map<Integer, List<CartItem>> getItemsByCompany(List<CartItem> cartItems) {

        return cartItems.stream()
                .collect(groupingBy(
                        cartItem -> cartItem.getProductOption()
                                .getProduct()
                                .getCompany()
                                .getCompanyId()
                ));
    }

    private String createOrderNo() {

        String date = LocalDate.now()
                .format(DateTimeFormatter.BASIC_ISO_DATE);

        String random = UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 8)
                .toUpperCase();

        return "ORD-" + date + "-" + random;
    }

    public OrderPageResponse<BuyerOrderListResponse> geyBuyerOrderList(
            Integer userId,
            Collection<OrderStatus> statuses,
            String productKeyword,
            String sellerKeyword,
            Pageable pageable
    ) {
        Page<Order> page = orderRepository.searchBuyerOrders(
                userId,
                statuses.isEmpty() ? EnumSet.allOf(OrderStatus.class) : statuses,
                productKeyword,
                sellerKeyword,
                pageable
        );
        return OrderPageResponse.of(page, toListResponses(page.getContent()));
    }

    public List<BuyerOrderListResponse> getBuyerOrdersByOrderNos(Integer userId, List<String> orderNos) {
        return toListResponses(orderRepository.findByOrderNoInAndBuyer_UserIdOrderByCreatedAtDesc(orderNos, userId));
    }

    public BuyerOrderCountsResponse getBuyerOrderCounts(Integer userId) {
        Map<OrderStatus, Long> byStatus =
                OrderRepository.OrderStatusCount.toMap(orderRepository.countBuyerOrdersByStatus(userId));
        long total = byStatus.values().stream().mapToLong(Long::longValue).sum();
        return new BuyerOrderCountsResponse(total, byStatus);
    }

    private List<BuyerOrderListResponse> toListResponses(List<Order> orders) {
        if (orders.isEmpty()) {
            return List.of();
        }

        List<Integer> orderIds = orders.stream()
                .map(Order::getOrderId)
                .toList();

        Map<Integer, List<OrderItem>> itemsByOrderId =
                orderItemRepository.findByOrder_OrderIdInOrderByOrderItemIdAsc(orderIds)
                        .stream()
                        .collect(groupingBy(orderItem -> orderItem.getOrder().getOrderId()));

        Set<Integer> contractedQuoteIds = findContractedQuoteIds(orders);

        return orders
                .stream()
                .map(order -> BuyerOrderListResponse.from(
                        order,
                        itemsByOrderId.getOrDefault(order.getOrderId(), List.of()),
                        disclosedSellerCompanyName(order, contractedQuoteIds)
                ))
                .toList();
    }

    public BuyerOrderOverviewResponse getOrderOverview(Integer userId, Integer orderId) {
        Order order = orderRepository.findByOrderIdAndBuyer_UserId(orderId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));

        BuyerOrderSummaryResponse orderAmountSummaryResponse
                = BuyerOrderSummaryResponse.from(order);

        List<OrderItem> orderItems =
                orderItemRepository.findByOrder_OrderId(order.getOrderId());

        List<BuyerOrderItemResponse> orderItemResponseList = orderItems.stream()
                .map(BuyerOrderItemResponse::from)
                .toList();

        // 진행 타임라인에 실제 상태 변경 시각을 반영하기 위해 로그도 함께 내려준다.
        List<BuyerOrderLogResponse> orderLogResponseList =
                orderLogRepository.findByOrder_OrderIdOrderByCreatedAtAsc(order.getOrderId())
                        .stream()
                        .filter(orderLog -> orderLog.getNewStatus() != null)
                        .map(BuyerOrderLogResponse::from)
                        .toList();

        return new BuyerOrderOverviewResponse(
                orderItemResponseList,
                orderAmountSummaryResponse,
                order.getStatus(),
                orderLogResponseList,
                order.getQuote() != null ? order.getQuote().getQuoteId() : null,
                order.getQuote() != null && "Y".equals(order.getQuote().getSourcingRequest().getNeedSample()),
                // 샘플을 요청했어도 샘플 주문 없이 바로 계약한 경우가 있어, 실제 샘플 주문이 있었는지 따로 알려 준다.
                order.getQuote() != null && orderRepository.existsByQuote_QuoteIdAndBuyer_UserIdAndIsSampleTrue(
                        order.getQuote().getQuoteId(), userId)
        );
    }

    public BuyerOrderDetailResponse getOrderDetail(Integer userId, Integer orderId) {
        Order order = orderRepository.findByOrderIdAndBuyer_UserId(orderId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND));


        List<BuyerOrderLogResponse> orderLogResponseList =
                orderLogRepository.findByOrder_OrderIdOrderByCreatedAtAsc(order.getOrderId())
                        .stream()
                        .filter(orderLog -> orderLog.getNewStatus() != null)
                        .map(BuyerOrderLogResponse::from)
                        .toList();

        List<BuyerOrderDetailItemResponse> orderDetailItemResponseList = orderItemRepository.findByOrder_OrderId(orderId)
                .stream()
                .map(BuyerOrderDetailItemResponse::from)
                .toList();

        String sellerCompanyName = resolveSellerCompanyName(order);

        return BuyerOrderDetailResponse.from(order, sellerCompanyName, orderDetailItemResponseList, orderLogResponseList);

    }

    // 간단한 주문 내역서(구매 확인용 요약본) PDF. 계약서 PDF와 달리 서명/해시 검증이나
    // 별도 저장 없이 요청 시점의 주문 데이터로 그때그때 생성해서 바로 내려준다.
    public byte[] generateReceiptPdf(Integer userId, Integer orderId) {
        BuyerOrderDetailResponse orderDetail = getOrderDetail(userId, orderId);
        return orderPdfGenerator.generate(orderDetail);
    }

    // 일반·기성 주문은 판매사를 공개하고, 소싱 주문은 직거래 우회를 막기 위해 계약 체결 뒤에만 공개한다.
    // 소싱 본주문은 계약이 COMPLETED된 뒤에만 생기므로 항상 공개된다.
    private String resolveSellerCompanyName(Order order) {
        return disclosedSellerCompanyName(order, findContractedQuoteIds(List.of(order)));
    }

    private String disclosedSellerCompanyName(Order order, Set<Integer> contractedQuoteIds) {
        if (!isSourcingSample(order)) {
            return order.getSellerCompanyName();
        }
        return contractedQuoteIds.contains(order.getQuote().getQuoteId()) ? order.getSellerCompanyName() : null;
    }

    private Set<Integer> findContractedQuoteIds(List<Order> orders) {
        List<Integer> quoteIds = orders.stream()
                .filter(this::isSourcingSample)
                .map(order -> order.getQuote().getQuoteId())
                .distinct()
                .toList();
        if (quoteIds.isEmpty()) {
            return Set.of();
        }
        return contractRepository.findQuoteIdsWhoseLatestContractIs(quoteIds, ContractStatus.COMPLETED);
    }

    private boolean isSourcingSample(Order order) {
        return order.getOrderType() == OrderType.CUSTOM && order.getIsSample();
    }
}