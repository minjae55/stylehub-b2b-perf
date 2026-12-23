package kr.remerge.stylehub.domain.tosspayment.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TossWebhookPayload(
        String eventType,
        @NotNull @Valid Data data
) {
    public record Data(@NotBlank String paymentKey, String status, String orderId) {}
}
