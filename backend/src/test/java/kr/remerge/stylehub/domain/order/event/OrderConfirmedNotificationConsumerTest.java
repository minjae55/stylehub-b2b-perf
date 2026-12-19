package kr.remerge.stylehub.domain.order.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import kr.remerge.stylehub.global.notification.NotificationMessage;
import kr.remerge.stylehub.global.notification.enumtype.NotificationType;
import kr.remerge.stylehub.global.notification.service.NotificationService;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class OrderConfirmedNotificationConsumerTest {

    private static final String EVENT_ID = "22222222-2222-2222-2222-222222222222";

    @Mock
    private NotificationService notificationService;

    private OrderConfirmedNotificationConsumer consumer;

    @BeforeEach
    void setUp() {
        consumer = new OrderConfirmedNotificationConsumer(notificationService, new ObjectMapper());
    }

    @Test
    void consume_헤더의_이벤트ID로_판매자_회사에_주문확정_알림을_보낸다() throws Exception {
        given(notificationService.sendOnce(eq(EVENT_ID), any())).willReturn(true);

        consumer.consume(record("{\"orderId\":7,\"orderNo\":\"ORD-7\",\"sellerCompanyId\":100}"));

        ArgumentCaptor<NotificationMessage> captor = ArgumentCaptor.forClass(NotificationMessage.class);
        verify(notificationService).sendOnce(eq(EVENT_ID), captor.capture());
        NotificationMessage message = captor.getValue();
        assertThat(message.getType()).isEqualTo(NotificationType.ORDER_CONFIRMED);
        assertThat(message.getTargetCompanyId()).isEqualTo(100);
        assertThat(message.getReferenceId()).isEqualTo(7);
        assertThat(message.getReferenceType()).isEqualTo("ORDER");
    }

    @Test
    void consume_이미_처리한_이벤트면_예외_없이_넘어간다() {
        given(notificationService.sendOnce(eq(EVENT_ID), any())).willReturn(false);

        assertThatCode(() -> consumer.consume(record("{\"orderId\":7,\"orderNo\":\"ORD-7\",\"sellerCompanyId\":100}")))
                .doesNotThrowAnyException();
    }

    @Test
    void consume_같은_이벤트가_동시에_처리돼_유니크_위반이_나도_예외_없이_넘어간다() {
        given(notificationService.sendOnce(eq(EVENT_ID), any()))
                .willThrow(new DataIntegrityViolationException("duplicate event_id"));

        assertThatCode(() -> consumer.consume(record("{\"orderId\":7,\"orderNo\":\"ORD-7\",\"sellerCompanyId\":100}")))
                .doesNotThrowAnyException();
    }

    private ConsumerRecord<String, String> record(String payload) {
        ConsumerRecord<String, String> record = new ConsumerRecord<>(OrderConfirmedEvent.TOPIC, 0, 0L, "ORD-7", payload);
        record.headers().add("eventId", EVENT_ID.getBytes(StandardCharsets.UTF_8));
        return record;
    }
}
