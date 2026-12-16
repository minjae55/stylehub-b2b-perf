package kr.remerge.stylehub.domain.tosspayment.client;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
public interface PaymentGateway {

    ConfirmOutcome confirm(PaymentConfirmRequest request);

    PaymentResult retrieve(String paymentKey);

    PaymentResult cancel(String paymentKey, PaymentCancelRequest request);
}
