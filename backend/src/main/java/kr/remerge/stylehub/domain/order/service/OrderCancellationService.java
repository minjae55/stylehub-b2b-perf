package kr.remerge.stylehub.domain.order.service;

import kr.remerge.stylehub.domain.order.dto.OrderCancelRequest;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.entity.OrderItem;
import kr.remerge.stylehub.domain.order.entity.OrderLog;
import kr.remerge.stylehub.domain.order.enumtype.OrderLogMemo;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.repository.OrderItemRepository;
import kr.remerge.stylehub.domain.order.repository.OrderLogRepository;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.product.repository.ProductOptionRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.support.UserReader;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderCancellationService {

    private final UserReader userReader;
    private final OrderRepository orderRepository;
    private final OrderLogRepository orderLogRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductOptionRepository productOptionRepository;

    private static final String EXPIRED_REASON = "결제 시간 초과";
    private static final String DEPOSIT_EXPIRED_REASON = "입금 기한 초과";

    @Transactional
    public void cancelOrder(
            Integer userId,
            Integer orderId,
            OrderCancelRequest request
    ) {

        User buyer = userReader.getUser(userId);

        Order order = orderRepository
                .findForCancel(orderId, userId)
                .orElseThrow(() ->
                        new BusinessException(ErrorCode.ORDER_NOT_FOUND)
                );

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BusinessException(
                    ErrorCode.INVALID_ORDER_STATUS
            );
        }

        cancelPending(order, buyer, request.reason(), OrderLogMemo.ORDER_CANCELED);
    }

    // 결제를 시작하지 않고 cutoff보다 오래된 주문을 최대 limit건 취소하고 재고를 돌려준다
    @Transactional
    public int expirePendingOrders(LocalDateTime cutoff, int limit) {
        List<Order> orders = orderRepository.findExpiredPendingOrders(cutoff, PageRequest.of(0, limit));
        for (Order order : orders) {
            cancelPending(order, null, EXPIRED_REASON, OrderLogMemo.ORDER_EXPIRED);
        }
        return orders.size();
    }

    // 입금 기한이 지난 무통장 주문을 취소하고 재고를 돌려준다
    @Transactional
    public void expireUnpaidDeposit(List<Order> orders) {
        for (Order order : orders) {
            cancelPending(order, null, DEPOSIT_EXPIRED_REASON, OrderLogMemo.ORDER_EXPIRED);
        }
    }

    private void cancelPending(Order order, User actor, String reason, OrderLogMemo memo) {
        OrderStatus previousStatus = order.getStatus();

        order.cancel(actor, reason);
        restoreStock(order);

        orderLogRepository.save(
                OrderLog.createStatusLog(order, previousStatus, OrderStatus.CANCELED, actor, memo)
        );
    }

    private void restoreStock(Order order) {
        if (!order.reservesStock()) {
            return;
        }
        for (OrderItem item : orderItemRepository.findByOrder_OrderId(order.getOrderId())) {
            productOptionRepository.increaseStock(item.getProductOption().getProductOptionId(), item.getQuantity());
        }
    }
}
