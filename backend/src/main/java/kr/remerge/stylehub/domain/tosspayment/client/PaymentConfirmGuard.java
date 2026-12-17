package kr.remerge.stylehub.domain.tosspayment.client;

import io.github.resilience4j.bulkhead.Bulkhead;
import io.github.resilience4j.bulkhead.BulkheadRegistry;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

// 토스 승인 호출 앞을 지킨다.
// 서킷 브레이커: 응답 없음·느린 응답이 많아지면 한동안 토스를 부르지 않는다. 거절(REJECTED)은 정상 응답이라 실패로 세지 않는다.
// 벌크헤드: 동시에 토스를 기다리는 요청 수를 제한해, 서킷이 열리기 전에도 톰캣 스레드가 모두 묶이지 않게 한다.
@Component
public class PaymentConfirmGuard {

    static final String NAME = "tossConfirm";

    private final PaymentGateway paymentGateway;
    private final CircuitBreaker circuitBreaker;
    private final Bulkhead bulkhead;

    public PaymentConfirmGuard(PaymentGateway paymentGateway,
                               CircuitBreakerRegistry circuitBreakerRegistry,
                               BulkheadRegistry bulkheadRegistry) {
        this.paymentGateway = paymentGateway;
        this.circuitBreaker = circuitBreakerRegistry.circuitBreaker(NAME);
        this.bulkhead = bulkheadRegistry.bulkhead(NAME);
    }

    public ConfirmOutcome confirm(PaymentConfirmRequest request) {
        if (!circuitBreaker.tryAcquirePermission()) {
            return ConfirmOutcome.notAttempted();
        }
        if (!bulkhead.tryAcquirePermission()) {
            circuitBreaker.releasePermission();
            return ConfirmOutcome.notAttempted();
        }

        try {
            return callAndRecord(request);
        } finally {
            bulkhead.onComplete();
        }
    }

    private ConfirmOutcome callAndRecord(PaymentConfirmRequest request) {
        long start = System.nanoTime();
        ConfirmOutcome outcome;
        try {
            outcome = paymentGateway.confirm(request);
        } catch (RuntimeException e) {
            circuitBreaker.onError(System.nanoTime() - start, TimeUnit.NANOSECONDS, e);
            throw e;
        }
        long elapsed = System.nanoTime() - start;

        if (outcome.type() == ConfirmOutcome.Type.UNKNOWN) {
            circuitBreaker.onError(elapsed, TimeUnit.NANOSECONDS, outcome.cause());
        } else {
            circuitBreaker.onSuccess(elapsed, TimeUnit.NANOSECONDS);
        }
        return outcome;
    }
}
