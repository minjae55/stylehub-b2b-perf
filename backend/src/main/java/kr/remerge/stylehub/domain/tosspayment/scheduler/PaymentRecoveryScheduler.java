package kr.remerge.stylehub.domain.tosspayment.scheduler;

import kr.remerge.stylehub.domain.tosspayment.service.PaymentRecoveryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "payment.recovery.enabled", havingValue = "true", matchIfMissing = true)
public class PaymentRecoveryScheduler {

    private static final long STUCK_MINUTES = 2;
    private static final int BATCH_SIZE = 50;

    private final PaymentRecoveryService paymentRecoveryService;

    @Scheduled(fixedDelay = 60 * 1000, initialDelay = 60 * 1000)
    @SchedulerLock(name = "paymentRecovery", lockAtMostFor = "PT5M", lockAtLeastFor = "PT10S")
    public void recoverStuckPayments() {
        int resolved = paymentRecoveryService.recoverStuckPayments(
                LocalDateTime.now().minusMinutes(STUCK_MINUTES), BATCH_SIZE);
        if (resolved > 0) {
            log.info("승인 결과를 모르던 결제 정리: {}건", resolved);
        }
    }
}
