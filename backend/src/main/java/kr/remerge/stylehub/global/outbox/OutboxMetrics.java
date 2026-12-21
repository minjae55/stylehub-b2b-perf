package kr.remerge.stylehub.global.outbox;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;

@Component
public class OutboxMetrics {

    public OutboxMetrics(MeterRegistry meterRegistry, OutboxEventRepository outboxEventRepository) {
        Gauge.builder("outbox_events_pending", outboxEventRepository,
                        repository -> repository.countByStatus(OutboxStatus.PENDING))
                .register(meterRegistry);
    }
}
