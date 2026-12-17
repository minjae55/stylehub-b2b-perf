package kr.remerge.stylehub.domain.tosspayment.client;

import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeoutException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class PaymentConfirmCircuitBreakerTest {

    private static final int WINDOW = 10;

    private final PaymentConfirmRequest request = new PaymentConfirmRequest("pk-1", "ORD-1", 10_000L, List.of("ORD-1"));
    private final PaymentGateway gateway = mock(PaymentGateway.class);
    private final CircuitBreakerRegistry registry = CircuitBreakerRegistry.of(CircuitBreakerConfig.custom()
            .slidingWindowSize(WINDOW)
            .minimumNumberOfCalls(WINDOW)
            .failureRateThreshold(50)
            .slowCallDurationThreshold(Duration.ofMillis(50))
            .slowCallRateThreshold(50)
            .waitDurationInOpenState(Duration.ofMinutes(1))
            .build());
    private final PaymentConfirmCircuitBreaker breaker = new PaymentConfirmCircuitBreaker(gateway, registry);

    @Test
    void 응답_없음이_절반을_넘으면_열리고_그_뒤로는_토스를_부르지_않는다() {
        given(gateway.confirm(request)).willReturn(ConfirmOutcome.unknown(new TimeoutException()));
        repeat(WINDOW);

        ConfirmOutcome outcome = breaker.confirm(request);

        assertThat(state()).isEqualTo(CircuitBreaker.State.OPEN);
        assertThat(outcome.type()).isEqualTo(ConfirmOutcome.Type.NOT_ATTEMPTED);
        verify(gateway, times(WINDOW)).confirm(request);
    }

    @Test
    void 거절은_토스가_정상_응답한_것이라_실패로_세지_않는다() {
        given(gateway.confirm(request)).willReturn(ConfirmOutcome.rejected());
        repeat(WINDOW);

        assertThat(state()).isEqualTo(CircuitBreaker.State.CLOSED);
        assertThat(breaker.confirm(request).type()).isEqualTo(ConfirmOutcome.Type.REJECTED);
    }

    @Test
    void 승인이라도_느린_응답이_절반을_넘으면_열린다() {
        given(gateway.confirm(request)).willAnswer(invocation -> {
            Thread.sleep(60);
            return ConfirmOutcome.approved(mock(PaymentResult.class));
        });
        repeat(WINDOW);

        assertThat(state()).isEqualTo(CircuitBreaker.State.OPEN);
    }

    @Test
    void 게이트웨이가_예외를_던지면_실패로_세고_예외는_그대로_던진다() {
        given(gateway.confirm(any())).willThrow(new IllegalStateException("boom"));

        assertThatThrownBy(() -> breaker.confirm(request)).isInstanceOf(IllegalStateException.class);
        assertThat(registry.circuitBreaker(PaymentConfirmCircuitBreaker.NAME).getMetrics().getNumberOfFailedCalls()).isEqualTo(1);
    }

    @Test
    void 열린_상태에서는_게이트웨이를_한_번도_부르지_않는다() {
        registry.circuitBreaker(PaymentConfirmCircuitBreaker.NAME).transitionToOpenState();

        assertThat(breaker.confirm(request).type()).isEqualTo(ConfirmOutcome.Type.NOT_ATTEMPTED);
        verify(gateway, never()).confirm(any());
    }

    private void repeat(int times) {
        for (int i = 0; i < times; i++) {
            breaker.confirm(request);
        }
    }

    private CircuitBreaker.State state() {
        return registry.circuitBreaker(PaymentConfirmCircuitBreaker.NAME).getState();
    }
}
