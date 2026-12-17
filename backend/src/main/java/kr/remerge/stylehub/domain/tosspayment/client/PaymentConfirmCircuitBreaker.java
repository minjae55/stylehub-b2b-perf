package kr.remerge.stylehub.domain.tosspayment.client;

import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

// 토스 승인 호출의 성공·실패를 세다가, 응답 없음·느린 응답이 많아지면 한동안 토스를 부르지 않고 바로 NOT_ATTEMPTED를 돌려준다.
// 거절(REJECTED)은 토스가 정상 응답한 것이라 실패로 세지 않는다.
@Component
public class PaymentConfirmCircuitBreaker {

    static final String NAME = "tossConfirm";

    private final PaymentGateway paymentGateway;
    private final CircuitBreaker circuitBreaker;

    public PaymentConfirmCircuitBreaker(PaymentGateway paymentGateway, CircuitBreakerRegistry registry) {
        this.paymentGateway = paymentGateway;
        this.circuitBreaker = registry.circuitBreaker(NAME);
    }

    public ConfirmOutcome confirm(PaymentConfirmRequest request) {
        if (!circuitBreaker.tryAcquirePermission()) {
            return ConfirmOutcome.notAttempted();
        }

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
