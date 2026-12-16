package kr.remerge.stylehub.domain.tosspayment.scheduler;

import kr.remerge.stylehub.domain.tosspayment.service.PaymentRecoveryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

// 승인 요청 중으로 2분 넘게 남은 결제를 1분마다 정리한다.
// 2분: 토스 응답 대기(연결 3초 + 응답 60초)가 끝난 뒤에만 건드리도록 여유를 둔다.
// 부하 테스트(loadtest)에서는 측정에 섞이지 않게 꺼 둔다.
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "payment.recovery.enabled", havingValue = "true", matchIfMissing = true)
public class PaymentRecoveryScheduler {

    private static final long STUCK_MINUTES = 2;
    private static final int BATCH_SIZE = 50;

    private final PaymentRecoveryService paymentRecoveryService;

    @Scheduled(fixedDelay = 60 * 1000, initialDelay = 60 * 1000)
    public void recoverStuckPayments() {
        int resolved = paymentRecoveryService.recoverStuckPayments(
                LocalDateTime.now().minusMinutes(STUCK_MINUTES), BATCH_SIZE);
        if (resolved > 0) {
            log.info("승인 결과를 모르던 결제 정리: {}건", resolved);
        }
    }
}
