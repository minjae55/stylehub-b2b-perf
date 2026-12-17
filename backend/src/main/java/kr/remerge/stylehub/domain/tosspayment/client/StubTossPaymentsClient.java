package kr.remerge.stylehub.domain.tosspayment.client;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.util.concurrent.TimeoutException;

// 부하 테스트에서 토스 대신 쓴다. delay-ms만큼 기다린 뒤 outcome대로 응답해 토스 지연·장애를 흉내 낸다
@Component
@Primary
@Profile("loadtest")
public class StubTossPaymentsClient implements PaymentGateway {

    private final long delayMs;
    private final ConfirmOutcome.Type outcome;

    public StubTossPaymentsClient(
            @Value("${loadtest.toss.delay-ms:0}") long delayMs,
            @Value("${loadtest.toss.outcome:APPROVED}") ConfirmOutcome.Type outcome
    ) {
        this.delayMs = delayMs;
        this.outcome = outcome;
    }

    @Override
    public ConfirmOutcome confirm(PaymentConfirmRequest request) {
        delay();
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

    private void delay() {
        if (delayMs <= 0) {
            return;
        }
        try {
            Thread.sleep(delayMs);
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
