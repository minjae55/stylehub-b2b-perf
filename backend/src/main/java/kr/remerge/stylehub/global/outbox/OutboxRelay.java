package kr.remerge.stylehub.global.outbox;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.springframework.data.domain.Limit;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

@Slf4j
@Component
@RequiredArgsConstructor
public class OutboxRelay {

    private static final int BATCH_SIZE = 100;
    private static final long SEND_TIMEOUT_SECONDS = 5;

    private final OutboxEventRepository outboxEventRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final TransactionTemplate transactionTemplate;

    @Scheduled(fixedDelay = 1000)
    @SchedulerLock(name = "outboxRelay", lockAtMostFor = "PT1M")
    public void relay() {
        List<OutboxEvent> pending = outboxEventRepository
                .findByStatusOrderByOutboxEventIdAsc(OutboxStatus.PENDING, Limit.of(BATCH_SIZE));

        List<Long> sentIds = new ArrayList<>();
        for (OutboxEvent event : pending) {
            if (!send(event)) {
                break;
            }
            sentIds.add(event.getOutboxEventId());
        }

        if (!sentIds.isEmpty()) {
            transactionTemplate.executeWithoutResult(status ->
                    outboxEventRepository.findAllById(sentIds).forEach(OutboxEvent::markPublished));
        }
    }

    private boolean send(OutboxEvent event) {
        ProducerRecord<String, String> record =
                new ProducerRecord<>(event.getTopic(), event.getMessageKey(), event.getPayload());
        record.headers().add("eventId", event.getEventId().getBytes(StandardCharsets.UTF_8));
        try {
            kafkaTemplate.send(record).get(SEND_TIMEOUT_SECONDS, TimeUnit.SECONDS);
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } catch (ExecutionException | TimeoutException e) {
            log.warn("아웃박스 이벤트 발행 실패, 다음 주기에 다시 보냄: eventId={}, topic={}",
                    event.getEventId(), event.getTopic(), e);
            return false;
        }
    }
}
