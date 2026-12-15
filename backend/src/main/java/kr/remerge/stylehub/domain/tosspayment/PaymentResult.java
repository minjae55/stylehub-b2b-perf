package kr.remerge.stylehub.domain.tosspayment;

import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;

public record PaymentResult (
    String mid,
    String version,
    String paymentKey,
    String orderId,
    String method, // 결제 수단
    Long totalAmount,
    String approvedAt,
    PaymentStatus status,
    VirtualAccountInfo virtualAccount
) {
    public record VirtualAccountInfo(
            String accountNumber,
            String bankCode,
            String customerName,
            String dueDate
    ){}
    }


