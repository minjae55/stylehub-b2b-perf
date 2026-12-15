package kr.remerge.stylehub.domain.order.service;

import kr.remerge.stylehub.domain.order.dto.OrderCancelRequest;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.entity.OrderItem;
import kr.remerge.stylehub.domain.order.entity.OrderLog;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.enumtype.OrderType;
import kr.remerge.stylehub.domain.order.repository.OrderItemRepository;
import kr.remerge.stylehub.domain.order.repository.OrderLogRepository;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.product.entity.ProductOption;
import kr.remerge.stylehub.domain.product.repository.ProductOptionRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.support.UserReader;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderCancellationServiceTest {

    @Mock
    private UserReader userReader;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderLogRepository orderLogRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private ProductOptionRepository productOptionRepository;

    @InjectMocks
    private OrderCancellationService orderCancellationService;

    @Test
    void cancelOrder_장바구니_주문을_취소하면_주문상품_수량만큼_재고를_돌려준다() {
        User buyer = mock(User.class);
        Order order = pendingOrder(1, OrderType.NORMAL);
        given(userReader.getUser(10)).willReturn(buyer);
        given(orderRepository.findForCancel(1, 10)).willReturn(Optional.of(order));
        List<OrderItem> items = List.of(item(100, 20), item(200, 10));
        given(orderItemRepository.findByOrder_OrderId(1)).willReturn(items);

        orderCancellationService.cancelOrder(10, 1, new OrderCancelRequest("단순 변심"));

        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELED);
        verify(productOptionRepository).increaseStock(100, 20);
        verify(productOptionRepository).increaseStock(200, 10);
    }

    @Test
    void cancelOrder_견적_계약_주문은_재고를_차감하지_않았으므로_돌려주지_않는다() {
        Order order = pendingOrder(1, OrderType.CUSTOM);
        given(userReader.getUser(10)).willReturn(mock(User.class));
        given(orderRepository.findForCancel(1, 10)).willReturn(Optional.of(order));

        orderCancellationService.cancelOrder(10, 1, new OrderCancelRequest("사유"));

        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELED);
        verify(productOptionRepository, never()).increaseStock(anyInt(), anyInt());
    }

    @Test
    void expirePendingOrders_오래된_결제대기_주문을_자동취소하고_재고를_돌려준다() {
        Order order = pendingOrder(1, OrderType.NORMAL);
        LocalDateTime cutoff = LocalDateTime.of(2026, 12, 15, 10, 0);
        given(orderRepository.findExpiredPendingOrders(any(), any())).willReturn(List.of(order));
        List<OrderItem> items = List.of(item(100, 20));
        given(orderItemRepository.findByOrder_OrderId(1)).willReturn(items);

        int canceled = orderCancellationService.expirePendingOrders(cutoff, 100);

        assertThat(canceled).isEqualTo(1);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELED);
        assertThat(order.getCanceledReason()).isEqualTo("결제 시간 초과");
        verify(productOptionRepository).increaseStock(100, 20);

        ArgumentCaptor<OrderLog> log = ArgumentCaptor.forClass(OrderLog.class);
        verify(orderLogRepository).save(log.capture());
        assertThat(log.getValue().getMemo()).isEqualTo("결제 시간이 지나 주문이 자동 취소되었습니다.");
        verify(orderRepository).findExpiredPendingOrders(org.mockito.ArgumentMatchers.eq(cutoff), any());
    }

    @Test
    void cancelOrder_이미_취소된_주문이면_재고를_돌려주지_않는다() {
        Order order = pendingOrder(1, OrderType.NORMAL);
        order.cancel(mock(User.class), "먼저 취소");
        given(userReader.getUser(10)).willReturn(mock(User.class));
        given(orderRepository.findForCancel(1, 10)).willReturn(Optional.of(order));

        org.assertj.core.api.Assertions.assertThatThrownBy(
                () -> orderCancellationService.cancelOrder(10, 1, new OrderCancelRequest("사유"))
        ).isInstanceOf(kr.remerge.stylehub.global.exception.BusinessException.class);
        verify(productOptionRepository, never()).increaseStock(anyInt(), anyInt());
    }

    private Order pendingOrder(int orderId, OrderType type) {
        return Order.builder()
                .orderId(orderId)
                .orderNo("ORD-" + orderId)
                .orderType(type)
                .status(OrderStatus.PENDING)
                .build();
    }

    private OrderItem item(int optionId, int quantity) {
        ProductOption option = mock(ProductOption.class);
        when(option.getProductOptionId()).thenReturn(optionId);
        OrderItem item = mock(OrderItem.class);
        when(item.getProductOption()).thenReturn(option);
        when(item.getQuantity()).thenReturn(quantity);
        return item;
    }
}
