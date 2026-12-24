package kr.remerge.stylehub.domain.order.service;

import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.deliveryTracker.DeliveryCarrier;
import kr.remerge.stylehub.domain.order.dto.seller.OrderShipmentRequest;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.entity.OrderItem;
import kr.remerge.stylehub.domain.order.entity.OrderLog;
import kr.remerge.stylehub.domain.order.enumtype.OrderItemStatus;
import kr.remerge.stylehub.domain.order.enumtype.OrderProcessStep;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.enumtype.OrderType;
import kr.remerge.stylehub.domain.order.repository.OrderItemRepository;
import kr.remerge.stylehub.domain.order.repository.OrderLogRepository;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.enumtype.UserRole;
import kr.remerge.stylehub.domain.user.support.UserReader;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SellerOrderServiceTest {

    private static final int USER_ID = 10;
    private static final int ORDER_ID = 1;
    private static final int ORDER_ITEM_ID = 100;

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private OrderLogRepository orderLogRepository;
    @Mock
    private UserReader userReader;
    @Mock
    private OrderStatusService orderStatusService;

    @InjectMocks
    private SellerOrderService sellerOrderService;

    private Company sellerCompany;
    private Company otherCompany;
    private User president;
    private User employee;

    @BeforeEach
    void setUp() {
        sellerCompany = mock(Company.class);
        lenient().when(sellerCompany.getCompanyId()).thenReturn(1);
        otherCompany = mock(Company.class);
        lenient().when(otherCompany.getCompanyId()).thenReturn(2);

        president = mock(User.class);
        lenient().when(president.getRole()).thenReturn(UserRole.PRESIDENT);
        lenient().when(president.getCompany()).thenReturn(sellerCompany);

        employee = mock(User.class);
        lenient().when(employee.getRole()).thenReturn(UserRole.EMPLOYEE);
        lenient().when(employee.getCompany()).thenReturn(sellerCompany);
    }

    private Order order(OrderStatus status, OrderType type, boolean isSample) {
        return Order.builder()
                .orderId(ORDER_ID)
                .sellerCompany(sellerCompany)
                .status(status)
                .orderType(type)
                .isSample(isSample)
                .build();
    }

    private OrderItem item(Order order, User assignedUser) {
        return OrderItem.builder()
                .orderItemId(ORDER_ITEM_ID)
                .order(order)
                .assignedUser(assignedUser)
                .build();
    }

    private OrderLog capturedLog() {
        ArgumentCaptor<OrderLog> captor = ArgumentCaptor.forClass(OrderLog.class);
        verify(orderLogRepository).save(captor.capture());
        return captor.getValue();
    }

    private void assertBusinessError(Runnable call, ErrorCode errorCode) {
        assertThatThrownBy(call::run)
                .isInstanceOf(BusinessException.class)
                .hasFieldOrPropertyWithValue("errorCode", errorCode);
    }

    // ===== getSellerOrderList =====

    @Test
    void getSellerOrderList_대표인데_회사주문이없으면_빈목록() {
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.searchSellerCompanyOrders(eq(1), any(), any(), any())).willReturn(Page.empty());

        assertThat(sellerOrderService.getSellerOrderList(USER_ID, List.of(), null, PageRequest.of(0, 20)).items()).isEmpty();
        verify(orderItemRepository, never()).findByOrder_OrderIdInOrderByOrderItemIdAsc(any());
    }

    @Test
    void getSellerOrderList_직원은_회사전체가아닌_배정된항목으로만_조회한다() {
        given(userReader.getCompanyUser(USER_ID)).willReturn(employee);
        given(orderRepository.searchAssignedOrders(eq(USER_ID), any(), any(), any())).willReturn(Page.empty());

        assertThat(sellerOrderService.getSellerOrderList(USER_ID, List.of(), null, PageRequest.of(0, 20)).items()).isEmpty();
        verify(orderRepository, never()).searchSellerCompanyOrders(anyInt(), any(), any(), any());
    }

    @Test
    void getSellerOrderCounts_출고기한이_지난_출고대기주문을_지연으로_센다() {
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.countSellerCompanyOrdersByStatus(1)).willReturn(List.of());
        Order waiting = order(OrderStatus.CONFIRMED, OrderType.NORMAL, false);
        given(orderRepository.findBySellerCompany_CompanyIdAndStatusIn(eq(1), any())).willReturn(List.of(waiting));
        OrderLogRepository.OrderStatusChangedAt paidLongAgo = mock(OrderLogRepository.OrderStatusChangedAt.class);
        given(paidLongAgo.getOrderId()).willReturn(ORDER_ID);
        given(paidLongAgo.getChangedAt()).willReturn(LocalDateTime.now().minusDays(30));
        given(orderLogRepository.findFirstChangedAt(List.of(ORDER_ID), OrderStatus.CONFIRMED)).willReturn(List.of(paidLongAgo));

        assertThat(sellerOrderService.getSellerOrderCounts(USER_ID).overdue()).isEqualTo(1);
    }

    // ===== getSellerOrderDetail =====

    @Test
    void getSellerOrderDetail_주문이없으면_ORDER_NOT_FOUND() {
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.empty());

        assertBusinessError(() -> sellerOrderService.getSellerOrderDetail(USER_ID, ORDER_ID), ErrorCode.ORDER_NOT_FOUND);
    }

    @Test
    void getSellerOrderDetail_다른회사주문이면_FORBIDDEN() {
        given(president.getCompany()).willReturn(otherCompany);
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order(OrderStatus.CONFIRMED, OrderType.NORMAL, false)));

        assertBusinessError(() -> sellerOrderService.getSellerOrderDetail(USER_ID, ORDER_ID), ErrorCode.FORBIDDEN);
    }

    @Test
    void getSellerOrderDetail_회사가없는사용자면_FORBIDDEN() {
        given(president.getCompany()).willReturn(null);
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order(OrderStatus.CONFIRMED, OrderType.NORMAL, false)));

        assertBusinessError(() -> sellerOrderService.getSellerOrderDetail(USER_ID, ORDER_ID), ErrorCode.FORBIDDEN);
    }

    @Test
    void getSellerOrderDetail_같은회사_ADMIN이면_FORBIDDEN() {
        User admin = mock(User.class);
        given(admin.getRole()).willReturn(UserRole.ADMIN);
        given(admin.getCompany()).willReturn(sellerCompany);
        given(userReader.getCompanyUser(USER_ID)).willReturn(admin);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order(OrderStatus.CONFIRMED, OrderType.NORMAL, false)));

        assertBusinessError(() -> sellerOrderService.getSellerOrderDetail(USER_ID, ORDER_ID), ErrorCode.FORBIDDEN);
    }

    // ===== updateOrderStatus =====

    @Test
    void updateOrderStatus_조회한사용자로_상태변경을위임한다() {
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);

        sellerOrderService.updateOrderStatus(USER_ID, ORDER_ID, OrderStatus.CANCELED);

        verify(orderStatusService).changeStatus(ORDER_ID, president, OrderStatus.CANCELED);
    }

    // ===== markOrderItemReady =====

    @Test
    void markOrderItemReady_배정되지않은항목이면_FORBIDDEN() {
        given(orderItemRepository.findByOrderItemIdAndAssignedUser_UserId(ORDER_ITEM_ID, USER_ID)).willReturn(Optional.empty());

        assertBusinessError(() -> sellerOrderService.markOrderItemReady(USER_ID, ORDER_ITEM_ID), ErrorCode.FORBIDDEN);
    }

    @Test
    void markOrderItemReady_결제대기주문이면_INVALID_ORDER_STATUS() {
        OrderItem item = item(order(OrderStatus.PENDING, OrderType.NORMAL, false), employee);
        given(orderItemRepository.findByOrderItemIdAndAssignedUser_UserId(ORDER_ITEM_ID, USER_ID)).willReturn(Optional.of(item));

        assertBusinessError(() -> sellerOrderService.markOrderItemReady(USER_ID, ORDER_ITEM_ID), ErrorCode.INVALID_ORDER_STATUS);
        assertThat(item.getItemStatus()).isEqualTo(OrderItemStatus.WAITING);
    }

    @Test
    void markOrderItemReady_확정주문이면_항목준비완료와_PREPARING전환() {
        OrderItem item = item(order(OrderStatus.CONFIRMED, OrderType.NORMAL, false), employee);
        given(orderItemRepository.findByOrderItemIdAndAssignedUser_UserId(ORDER_ITEM_ID, USER_ID)).willReturn(Optional.of(item));

        sellerOrderService.markOrderItemReady(USER_ID, ORDER_ITEM_ID);

        assertThat(item.getItemStatus()).isEqualTo(OrderItemStatus.READY);
        verify(orderStatusService).changeStatus(ORDER_ID, employee, OrderStatus.PREPARING);
        verify(orderLogRepository, never()).save(any());
    }

    @Test
    void markOrderItemReady_확정된커스텀샘플주문이면_샘플준비로그를남긴다() {
        OrderItem item = item(order(OrderStatus.CONFIRMED, OrderType.CUSTOM, true), employee);
        given(orderItemRepository.findByOrderItemIdAndAssignedUser_UserId(ORDER_ITEM_ID, USER_ID)).willReturn(Optional.of(item));

        sellerOrderService.markOrderItemReady(USER_ID, ORDER_ITEM_ID);

        assertThat(capturedLog().getProcessStep()).isEqualTo(OrderProcessStep.SAMPLE_PREPARING);
    }

    @Test
    void markOrderItemReady_이미준비중인주문이면_상태를다시바꾸지않는다() {
        OrderItem item = item(order(OrderStatus.PREPARING, OrderType.CUSTOM, false), employee);
        given(orderItemRepository.findByOrderItemIdAndAssignedUser_UserId(ORDER_ITEM_ID, USER_ID)).willReturn(Optional.of(item));

        sellerOrderService.markOrderItemReady(USER_ID, ORDER_ITEM_ID);

        assertThat(item.getItemStatus()).isEqualTo(OrderItemStatus.READY);
        verifyNoInteractions(orderStatusService, orderLogRepository);
    }

    // ===== markAllOrderItemsReady =====

    @Test
    void markAllOrderItemsReady_대표가아니면_FORBIDDEN() {
        given(userReader.getCompanyUser(USER_ID)).willReturn(employee);

        assertBusinessError(() -> sellerOrderService.markAllOrderItemsReady(USER_ID, ORDER_ID), ErrorCode.FORBIDDEN);
        verify(orderRepository, never()).findById(any());
    }

    @Test
    void markAllOrderItemsReady_배송중주문이면_INVALID_ORDER_STATUS() {
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order(OrderStatus.SHIPPED, OrderType.NORMAL, false)));

        assertBusinessError(() -> sellerOrderService.markAllOrderItemsReady(USER_ID, ORDER_ID), ErrorCode.INVALID_ORDER_STATUS);
    }

    @Test
    void markAllOrderItemsReady_다른회사주문이면_FORBIDDEN() {
        given(president.getCompany()).willReturn(otherCompany);
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order(OrderStatus.CONFIRMED, OrderType.NORMAL, false)));

        assertBusinessError(() -> sellerOrderService.markAllOrderItemsReady(USER_ID, ORDER_ID), ErrorCode.FORBIDDEN);
        verify(orderItemRepository, never()).findByOrder_OrderId(any());
    }

    @Test
    void markAllOrderItemsReady_확정된커스텀본생산주문이면_전체준비완료와_생산시작로그() {
        Order order = order(OrderStatus.CONFIRMED, OrderType.CUSTOM, false);
        OrderItem first = item(order, employee);
        OrderItem second = item(order, employee);
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order));
        given(orderItemRepository.findByOrder_OrderId(ORDER_ID)).willReturn(List.of(first, second));

        sellerOrderService.markAllOrderItemsReady(USER_ID, ORDER_ID);

        assertThat(List.of(first, second)).allMatch(i -> i.getItemStatus() == OrderItemStatus.READY);
        verify(orderStatusService).changeStatus(ORDER_ID, president, OrderStatus.PREPARING);
        assertThat(capturedLog().getProcessStep()).isEqualTo(OrderProcessStep.PRODUCTION_STARTED);
    }

    // ===== registerShipment =====

    private void givenShipmentTarget(Order order, long total, long ready) {
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order));
        lenient().when(orderItemRepository.countByOrder_OrderId(ORDER_ID)).thenReturn(total);
        lenient().when(orderItemRepository.countByOrder_OrderIdAndItemStatus(ORDER_ID, OrderItemStatus.READY)).thenReturn(ready);
    }

    private final OrderShipmentRequest shipment = new OrderShipmentRequest("  CJ대한통운 ", " 1234567890 ");

    @Test
    void registerShipment_준비중이아니면_INVALID_ORDER_STATUS() {
        givenShipmentTarget(order(OrderStatus.CONFIRMED, OrderType.NORMAL, false), 1, 1);

        assertBusinessError(() -> sellerOrderService.registerShipment(USER_ID, ORDER_ID, shipment), ErrorCode.INVALID_ORDER_STATUS);
    }

    @Test
    void registerShipment_항목이하나도없으면_ORDER_ITEMS_NOT_READY() {
        givenShipmentTarget(order(OrderStatus.PREPARING, OrderType.NORMAL, false), 0, 0);

        assertBusinessError(() -> sellerOrderService.registerShipment(USER_ID, ORDER_ID, shipment), ErrorCode.ORDER_ITEMS_NOT_READY);
    }

    @Test
    void registerShipment_준비안된항목이남아있으면_ORDER_ITEMS_NOT_READY() {
        givenShipmentTarget(order(OrderStatus.PREPARING, OrderType.NORMAL, false), 3, 2);

        assertBusinessError(() -> sellerOrderService.registerShipment(USER_ID, ORDER_ID, shipment), ErrorCode.ORDER_ITEMS_NOT_READY);
        verifyNoInteractions(orderStatusService);
    }

    @Test
    void registerShipment_다른회사주문이면_FORBIDDEN() {
        given(president.getCompany()).willReturn(otherCompany);
        givenShipmentTarget(order(OrderStatus.PREPARING, OrderType.NORMAL, false), 1, 1);

        assertBusinessError(() -> sellerOrderService.registerShipment(USER_ID, ORDER_ID, shipment), ErrorCode.FORBIDDEN);
    }

    @Test
    void registerShipment_전부준비되면_공백제거한운송장으로_SHIPPED전환() {
        Order order = order(OrderStatus.PREPARING, OrderType.NORMAL, false);
        givenShipmentTarget(order, 2, 2);

        sellerOrderService.registerShipment(USER_ID, ORDER_ID, shipment);

        assertThat(order.getCarrier()).isEqualTo("CJ대한통운");
        assertThat(order.getTrackingNumber()).isEqualTo("1234567890");
        verify(orderStatusService).changeStatus(ORDER_ID, president, OrderStatus.SHIPPED);
        verify(orderLogRepository, never()).save(any());
    }

    @Test
    void registerShipment_커스텀본생산주문이면_생산완료로그를남긴다() {
        givenShipmentTarget(order(OrderStatus.PREPARING, OrderType.CUSTOM, false), 1, 1);

        sellerOrderService.registerShipment(USER_ID, ORDER_ID, shipment);

        assertThat(capturedLog().getProcessStep()).isEqualTo(OrderProcessStep.PRODUCTION_COMPLETED);
    }

    // ===== markDeliveredTest =====

    @Test
    void markDeliveredTest_배송중이아니면_INVALID_ORDER_STATUS() {
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order(OrderStatus.PREPARING, OrderType.NORMAL, false)));

        assertBusinessError(() -> sellerOrderService.markDeliveredTest(USER_ID, ORDER_ID), ErrorCode.INVALID_ORDER_STATUS);
    }

    @Test
    void markDeliveredTest_배송중이면_DELIVERED로바꾸고_상태로그를남긴다() {
        Order order = order(OrderStatus.SHIPPED, OrderType.NORMAL, false);
        order.registerShipment("CJ대한통운", "1234567890");
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order));

        sellerOrderService.markDeliveredTest(USER_ID, ORDER_ID);

        assertThat(order.getStatus()).isEqualTo(OrderStatus.DELIVERED);
        assertThat(order.getDeliveredAt()).isNotNull();
        assertThat(order.getTrackingNumber()).isEqualTo("1234567890");
        OrderLog log = capturedLog();
        assertThat(log.getPreviousStatus()).isEqualTo(OrderStatus.SHIPPED);
        assertThat(log.getNewStatus()).isEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    void markDeliveredTest_더미택배사면_운송장을지난3시간슬롯으로되돌린다() {
        Order order = order(OrderStatus.SHIPPED, OrderType.NORMAL, false);
        order.registerShipment(DeliveryCarrier.DUMMY.getName(), "2099-01-01T00:00:00Z");
        given(userReader.getCompanyUser(USER_ID)).willReturn(president);
        given(orderRepository.findById(ORDER_ID)).willReturn(Optional.of(order));

        sellerOrderService.markDeliveredTest(USER_ID, ORDER_ID);

        java.time.Instant slot = java.time.Instant.parse(order.getTrackingNumber());
        assertThat(slot).isBeforeOrEqualTo(java.time.Instant.now());
        assertThat(slot.atZone(java.time.ZoneOffset.UTC).getHour() % 3).isZero();
    }
}
