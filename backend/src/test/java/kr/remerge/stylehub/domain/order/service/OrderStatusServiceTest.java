package kr.remerge.stylehub.domain.order.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.event.OrderConfirmedEvent;
import kr.remerge.stylehub.domain.order.repository.OrderLogRepository;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.outbox.OutboxAppender;
import kr.remerge.stylehub.global.outbox.OutboxEvent;
import kr.remerge.stylehub.global.outbox.OutboxEventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderStatusServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderLogRepository orderLogRepository;
    @Mock
    private OutboxEventRepository outboxEventRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private OrderStatusService orderStatusService;

    private User buyer;

    @BeforeEach
    void setUp() {
        OutboxAppender outboxAppender = new OutboxAppender(outboxEventRepository, objectMapper);
        orderStatusService = new OrderStatusService(orderRepository, orderLogRepository, outboxAppender);
        buyer = mock(User.class);
    }

    @Test
    void confirmPayments_주문마다_결제완료_이벤트를_아웃박스에_남긴다() throws Exception {
        Order order1 = order(1, "ORD-1", 100, OrderStatus.PENDING);
        Order order2 = order(2, "ORD-2", 200, OrderStatus.PENDING);

        orderStatusService.confirmPayments(List.of(order1, order2), buyer);

        List<OutboxEvent> saved = savedOutboxEvents(2);
        assertThat(saved).extracting(OutboxEvent::getTopic).containsOnly(OrderConfirmedEvent.TOPIC);
        assertThat(saved).extracting(OutboxEvent::getMessageKey).containsExactly("ORD-1", "ORD-2");
        assertThat(objectMapper.readValue(saved.get(0).getPayload(), OrderConfirmedEvent.class))
                .isEqualTo(new OrderConfirmedEvent(1, "ORD-1", 100));
        assertThat(objectMapper.readValue(saved.get(1).getPayload(), OrderConfirmedEvent.class))
                .isEqualTo(new OrderConfirmedEvent(2, "ORD-2", 200));
    }

    @Test
    void confirmPayments_결제대기가_아닌_주문이_섞이면_아웃박스에_남기지_않는다() {
        Order pending = order(1, "ORD-1", 100, OrderStatus.PENDING);
        Order confirmed = order(2, "ORD-2", 200, OrderStatus.CONFIRMED);

        assertThatThrownBy(() -> orderStatusService.confirmPayments(List.of(pending, confirmed), buyer))
                .isInstanceOf(BusinessException.class);
        verify(outboxEventRepository, never()).save(any());
    }

    private List<OutboxEvent> savedOutboxEvents(int count) {
        ArgumentCaptor<OutboxEvent> captor = ArgumentCaptor.forClass(OutboxEvent.class);
        verify(outboxEventRepository, times(count)).save(captor.capture());
        return captor.getAllValues();
    }

    private Order order(Integer orderId, String orderNo, Integer sellerCompanyId, OrderStatus status) {
        return Order.builder()
                .orderId(orderId)
                .orderNo(orderNo)
                .sellerCompany(Company.builder().companyId(sellerCompanyId).build())
                .status(status)
                .build();
    }
}
