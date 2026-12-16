package kr.remerge.stylehub.domain.tosspayment.dto;

import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;

import java.util.List;

public record PaymentResponse(String paymentKey, String orderId, PaymentStatus status, VirtualAccountResponse virtualAccount) {

    public static PaymentResponse from(TossPayments payment) {
        VirtualAccountResponse virtualAccount = payment.getVaAccountNumber() != null
                ? new VirtualAccountResponse(
                        payment.getVaBankCode(),
                        payment.getVaAccountNumber(),
                        payment.getVaCustomerName(),
                        payment.getVaDueDate())
                : null;
        return new PaymentResponse(payment.getTossPaymentId(), payment.getTossOrderId(), payment.getStatus(), virtualAccount);
    }

    public record VirtualAccountResponse(
            String bankCode,
            String accountNumber,
            String customerName,
            String dueDate
    ){}
}

