package kr.remerge.stylehub.domain.tosspayment.client;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;

@Component
@Primary
@Profile("loadtest")
public class StubTossPaymentsClient implements PaymentGateway {

    @Override
    public ConfirmOutcome confirm(PaymentConfirmRequest request) {
        return ConfirmOutcome.approved(result(request.paymentKey(), request.orderId(), request.amount(), PaymentStatus.DONE));
    }

    @Override
    public PaymentResult retrieve(String paymentKey) {
        return result(paymentKey, null, null, PaymentStatus.DONE);
    }

    @Override
    public PaymentResult cancel(String paymentKey, PaymentCancelRequest request) {
        return result(paymentKey, null, null, PaymentStatus.CANCELED);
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
