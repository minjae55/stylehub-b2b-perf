package kr.remerge.stylehub.domain.order.scheduler;

import kr.remerge.stylehub.domain.order.service.OrderCancellationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

// 결제 대기로 남은 장바구니 주문을 30분 뒤 자동 취소해 재고를 돌려준다.
// 부하 테스트(loadtest)에서는 측정에 섞이지 않게 꺼 둔다.
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "order.pending-expiry.enabled", havingValue = "true", matchIfMissing = true)
public class PendingOrderExpiryScheduler {

    private static final long EXPIRE_MINUTES = 30;
    private static final int BATCH_SIZE = 100;

    private final OrderCancellationService orderCancellationService;

    @Scheduled(fixedDelay = 5 * 60 * 1000, initialDelay = 60 * 1000)
    @SchedulerLock(name = "pendingOrderExpiry", lockAtMostFor = "PT4M", lockAtLeastFor = "PT10S")
    public void expirePendingOrders() {
        int canceled = orderCancellationService.expirePendingOrders(
                LocalDateTime.now().minusMinutes(EXPIRE_MINUTES), BATCH_SIZE);
        if (canceled > 0) {
            log.info("결제 대기 주문 자동 취소: {}건", canceled);
        }
    }
}
