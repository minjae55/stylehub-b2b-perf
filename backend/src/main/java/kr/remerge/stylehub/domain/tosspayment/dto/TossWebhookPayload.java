package kr.remerge.stylehub.domain.tosspayment.dto;

public record TossWebhookPayload(
        String eventType,
        Data data
) {
    public record Data(String paymentKey, String status, String orderId) {}
}
