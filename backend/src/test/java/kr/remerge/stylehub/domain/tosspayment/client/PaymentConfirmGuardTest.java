package kr.remerge.stylehub.domain.tosspayment.client;

import io.github.resilience4j.bulkhead.Bulkhead;
import io.github.resilience4j.bulkhead.BulkheadConfig;
import io.github.resilience4j.bulkhead.BulkheadRegistry;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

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

@ExtendWith(OutputCaptureExtension.class)
class PaymentConfirmGuardTest {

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
            .permittedNumberOfCallsInHalfOpenState(1)
            .build());
    private final BulkheadRegistry bulkheadRegistry = BulkheadRegistry.of(BulkheadConfig.custom()
            .maxConcurrentCalls(1)
            .maxWaitDuration(Duration.ZERO)
            .build());
    private final PaymentConfirmGuard guard = new PaymentConfirmGuard(gateway, registry, bulkheadRegistry);

    @Test
    void 응답_없음이_절반을_넘으면_열리고_그_뒤로는_토스를_부르지_않는다() {
        given(gateway.confirm(request)).willReturn(ConfirmOutcome.unknown(new TimeoutException()));
        repeat(WINDOW);

        ConfirmOutcome outcome = guard.confirm(request);

        assertThat(state()).isEqualTo(CircuitBreaker.State.OPEN);
        assertThat(outcome.type()).isEqualTo(ConfirmOutcome.Type.NOT_ATTEMPTED);
        verify(gateway, times(WINDOW)).confirm(request);
    }

    @Test
    void 거절은_토스가_정상_응답한_것이라_실패로_세지_않는다() {
        given(gateway.confirm(request)).willReturn(ConfirmOutcome.rejected());
        repeat(WINDOW);

        assertThat(state()).isEqualTo(CircuitBreaker.State.CLOSED);
        assertThat(guard.confirm(request).type()).isEqualTo(ConfirmOutcome.Type.REJECTED);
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

        assertThatThrownBy(() -> guard.confirm(request)).isInstanceOf(IllegalStateException.class);
        assertThat(registry.circuitBreaker(PaymentConfirmGuard.NAME).getMetrics().getNumberOfFailedCalls()).isEqualTo(1);
    }

    @Test
    void 열린_상태에서는_게이트웨이를_한_번도_부르지_않는다() {
        registry.circuitBreaker(PaymentConfirmGuard.NAME).transitionToOpenState();

        assertThat(guard.confirm(request).type()).isEqualTo(ConfirmOutcome.Type.NOT_ATTEMPTED);
        verify(gateway, never()).confirm(any());
    }

    @Test
    void 벌크헤드가_가득_차면_토스를_부르지_않고_서킷_실패로도_세지_않는다() {
        bulkhead().tryAcquirePermission();

        ConfirmOutcome outcome = guard.confirm(request);

        assertThat(outcome.type()).isEqualTo(ConfirmOutcome.Type.NOT_ATTEMPTED);
        verify(gateway, never()).confirm(any());
        assertThat(registry.circuitBreaker(PaymentConfirmGuard.NAME).getMetrics().getNumberOfBufferedCalls()).isZero();
    }

    @Test
    void 호출이_끝나면_벌크헤드_자리를_돌려준다() {
        given(gateway.confirm(request)).willReturn(ConfirmOutcome.unknown(new TimeoutException()));
        guard.confirm(request);

        given(gateway.confirm(any())).willThrow(new IllegalStateException("boom"));
        assertThatThrownBy(() -> guard.confirm(request)).isInstanceOf(IllegalStateException.class);

        assertThat(bulkhead().getMetrics().getAvailableConcurrentCalls()).isEqualTo(1);
    }

    @Test
    void 반열림_상태에서_벌크헤드에_막히면_시험_호출_기회를_돌려준다() {
        CircuitBreaker circuitBreaker = registry.circuitBreaker(PaymentConfirmGuard.NAME);
        circuitBreaker.transitionToOpenState();
        circuitBreaker.transitionToHalfOpenState();
        bulkhead().tryAcquirePermission();

        assertThat(guard.confirm(request).type()).isEqualTo(ConfirmOutcome.Type.NOT_ATTEMPTED);

        bulkhead().onComplete();
        given(gateway.confirm(request)).willReturn(ConfirmOutcome.rejected());
        assertThat(guard.confirm(request).type()).isEqualTo(ConfirmOutcome.Type.REJECTED);
    }

    @Test
    void 열리면_바뀐_상태와_열린_이유를_로그로_남긴다(CapturedOutput output) {
        given(gateway.confirm(request)).willReturn(ConfirmOutcome.unknown(new TimeoutException()));
        repeat(WINDOW);

        assertThat(output).contains("토스 승인 서킷 상태 변경: CLOSED → OPEN (실패율 100.0%, 느린 응답 비율 0.0%, 집계 호출 10건)");
    }

    @Test
    void 반열림을_거쳐_다시_닫힐_때도_로그를_남긴다(CapturedOutput output) {
        CircuitBreaker circuitBreaker = registry.circuitBreaker(PaymentConfirmGuard.NAME);
        circuitBreaker.transitionToOpenState();
        circuitBreaker.transitionToHalfOpenState();
        given(gateway.confirm(request)).willReturn(ConfirmOutcome.rejected());

        guard.confirm(request);

        assertThat(output)
                .contains("토스 승인 서킷 상태 변경: OPEN → HALF_OPEN")
                .contains("토스 승인 서킷 상태 변경: HALF_OPEN → CLOSED");
    }

    private Bulkhead bulkhead() {
        return bulkheadRegistry.bulkhead(PaymentConfirmGuard.NAME);
    }

    private void repeat(int times) {
        for (int i = 0; i < times; i++) {
            guard.confirm(request);
        }
    }

    private CircuitBreaker.State state() {
        return registry.circuitBreaker(PaymentConfirmGuard.NAME).getState();
    }
}
