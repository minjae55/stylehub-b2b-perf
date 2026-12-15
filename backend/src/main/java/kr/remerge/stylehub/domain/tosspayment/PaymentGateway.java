package kr.remerge.stylehub.domain.tosspayment;

// 결제 대행사(PG)와의 통신만 맡는다. 결제 규칙과 DB 저장은 모른다.
public interface PaymentGateway {

    PaymentResult confirm(PaymentConfirmRequest request);

    PaymentResult retrieve(String paymentKey);

    PaymentResult cancel(String paymentKey, PaymentCancelRequest request);
}
