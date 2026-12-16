package kr.remerge.stylehub.domain.tosspayment.dto;

import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;

import java.time.LocalDateTime;

public record PaymentCancelResponse(
        String paymentKey,
        PaymentStatus status,
        LocalDateTime canceledAt,
        String cancelReason
) {}
