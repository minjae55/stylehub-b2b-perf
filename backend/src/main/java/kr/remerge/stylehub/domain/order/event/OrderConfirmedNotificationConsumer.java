package kr.remerge.stylehub.domain.order.event;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import kr.remerge.stylehub.global.notification.NotificationMessage;
import kr.remerge.stylehub.global.notification.enumtype.NotificationType;
import kr.remerge.stylehub.global.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Slf4j
@Component
@RequiredArgsConstructor
public class OrderConfirmedNotificationConsumer {

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = OrderConfirmedEvent.TOPIC)
    public void consume(ConsumerRecord<String, String> record) throws JsonProcessingException {
        String eventId = new String(record.headers().lastHeader("eventId").value(), StandardCharsets.UTF_8);
        OrderConfirmedEvent event = objectMapper.readValue(record.value(), OrderConfirmedEvent.class);
        try {
            boolean sent = notificationService.sendOnce(eventId, NotificationMessage.toCompany(
                    NotificationType.ORDER_CONFIRMED, event.sellerCompanyId(), event.orderId(), "ORDER"));
            if (!sent) {
                log.info("이미 처리한 결제 완료 이벤트, 건너뜀: eventId={}", eventId);
            }
        } catch (DataIntegrityViolationException e) {
            log.info("같은 이벤트가 동시에 처리돼 건너뜀: eventId={}", eventId);
        }
    }
}
