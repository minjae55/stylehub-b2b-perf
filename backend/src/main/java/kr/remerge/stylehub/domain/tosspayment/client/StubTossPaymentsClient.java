package kr.remerge.stylehub.domain.tosspayment.client;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeoutException;
import java.util.function.DoubleSupplier;

// 부하 테스트에서 토스 대신 쓴다. delay-ms만큼 기다린 뒤 outcome대로 응답해 토스 지연·장애를 흉내 낸다
// unknown-rate: 요청마다 이 비율만큼 무응답으로 바꾼다 (일부만 실패하는 장애)
// outage-after-ms / outage-for-ms: 첫 승인 요청 뒤 after만큼 지나면 for 동안 outage-delay-ms 기다린 뒤 무응답 (죽었다 살아나는 장애)
@Slf4j
@Component
@Primary
@Profile("loadtest")
public class StubTossPaymentsClient implements PaymentGateway {

    private final long delayMs;
    private final ConfirmOutcome.Type outcome;
    private final double unknownRate;
    private final long outageAfterMs;
    private final long outageForMs;
    private final long outageDelayMs;
    private final DoubleSupplier random;
    private volatile long firstCallAt = -1;

    @Autowired
    public StubTossPaymentsClient(
            @Value("${loadtest.toss.delay-ms:0}") long delayMs,
            @Value("${loadtest.toss.outcome:APPROVED}") ConfirmOutcome.Type outcome,
            @Value("${loadtest.toss.unknown-rate:0}") double unknownRate,
            @Value("${loadtest.toss.outage-after-ms:-1}") long outageAfterMs,
            @Value("${loadtest.toss.outage-for-ms:0}") long outageForMs,
            @Value("${loadtest.toss.outage-delay-ms:0}") long outageDelayMs
    ) {
        this(delayMs, outcome, unknownRate, outageAfterMs, outageForMs, outageDelayMs,
                () -> ThreadLocalRandom.current().nextDouble());
    }

    public StubTossPaymentsClient(long delayMs, ConfirmOutcome.Type outcome) {
        this(delayMs, outcome, 0, -1, 0, 0, () -> 1.0);
    }

    StubTossPaymentsClient(long delayMs, ConfirmOutcome.Type outcome, double unknownRate,
                           long outageAfterMs, long outageForMs, long outageDelayMs, DoubleSupplier random) {
        this.delayMs = delayMs;
        this.outcome = outcome;
        this.unknownRate = unknownRate;
        this.outageAfterMs = outageAfterMs;
        this.outageForMs = outageForMs;
        this.outageDelayMs = outageDelayMs;
        this.random = random;
    }

    @Override
    public ConfirmOutcome confirm(PaymentConfirmRequest request) {
        if (inOutage()) {
            sleep(outageDelayMs);
            return ConfirmOutcome.unknown(new TimeoutException("토스 응답 없음 (부하 테스트 스텁, 장애 구간)"));
        }
        delay();
        if (unknownRate > 0 && random.getAsDouble() < unknownRate) {
            return ConfirmOutcome.unknown(new TimeoutException("토스 응답 없음 (부하 테스트 스텁, 무응답 비율)"));
        }
        return switch (outcome) {
            case APPROVED -> ConfirmOutcome.approved(
                    result(request.paymentKey(), request.orderId(), request.amount(), PaymentStatus.DONE));
            case REJECTED -> ConfirmOutcome.rejected();
            case UNKNOWN -> ConfirmOutcome.unknown(new TimeoutException("토스 응답 없음 (부하 테스트 스텁)"));
            case NOT_ATTEMPTED -> throw new IllegalStateException("NOT_ATTEMPTED는 서킷 브레이커가 정하는 결과라 스텁 설정으로 쓸 수 없다");
        };
    }

    @Override
    public PaymentResult retrieve(String paymentKey) {
        return result(paymentKey, null, null, PaymentStatus.DONE);
    }

    @Override
    public PaymentResult cancel(String paymentKey, PaymentCancelRequest request) {
        return result(paymentKey, null, null, PaymentStatus.CANCELED);
    }

    private boolean inOutage() {
        if (outageAfterMs < 0) {
            return false;
        }
        long now = System.currentTimeMillis();
        if (firstCallAt < 0) {
            synchronized (this) {
                if (firstCallAt < 0) {
                    firstCallAt = now;
                    log.warn("가짜 토스 장애 구간: 첫 승인 요청 {}ms 뒤부터 {}ms 동안", outageAfterMs, outageForMs);
                }
            }
        }
        long elapsed = now - firstCallAt;
        return elapsed >= outageAfterMs && elapsed < outageAfterMs + outageForMs;
    }

    private void delay() {
        sleep(delayMs);
    }

    private void sleep(long ms) {
        if (ms <= 0) {
            return;
        }
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private PaymentResult result(String paymentKey, String orderId, Long amount, PaymentStatus status) {
        return new PaymentResult(
                "test_mid",
                "1_0",
                paymentKey,
                orderId,
                "카드",
                amount,
                OffsetDateTime.now().toString(),
                status,
                null
        );
    }
}
