package kr.remerge.stylehub.domain.tosspayment.scheduler;

import kr.remerge.stylehub.domain.tosspayment.service.DepositExpiryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "payment.deposit-expiry.enabled", havingValue = "true", matchIfMissing = true)
public class DepositExpiryScheduler {

    private static final int BATCH_SIZE = 50;

    private final DepositExpiryService depositExpiryService;

    @Scheduled(fixedDelay = 10 * 60 * 1000, initialDelay = 60 * 1000)
    @SchedulerLock(name = "depositExpiry", lockAtMostFor = "PT9M", lockAtLeastFor = "PT10S")
    public void expireOverdueDeposits() {
        Instant now = Instant.now();
        int settled = 0;
        for (String paymentKey : depositExpiryService.findOverdue(now, BATCH_SIZE)) {
            try {
                if (depositExpiryService.settle(paymentKey, now)) {
                    settled++;
                }
            } catch (RuntimeException e) {
                log.warn("입금 기한 정리 실패, 다음 주기에 다시 시도: paymentKey={}", paymentKey, e);
            }
        }
        if (settled > 0) {
            log.info("입금 기한이 지난 결제 정리: {}건", settled);
        }
    }
}
