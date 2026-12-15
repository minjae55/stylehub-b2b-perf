package kr.remerge.stylehub.domain.tosspayment.dto;

import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TossCancelResponseDto(
        String paymentKey,
        String orderId,
        PaymentStatus status,   // CANCELED / PARTIAL_CANCELED 등
        Long balanceAmount
) {}
