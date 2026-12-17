package kr.remerge.stylehub.domain.tosspayment.client;

public record ConfirmOutcome(Type type, PaymentResult result, Throwable cause) {

    public enum Type { APPROVED, REJECTED, UNKNOWN, NOT_ATTEMPTED }

    public static ConfirmOutcome approved(PaymentResult result) {
        return new ConfirmOutcome(Type.APPROVED, result, null);
    }

    public static ConfirmOutcome rejected() {
        return new ConfirmOutcome(Type.REJECTED, null, null);
    }

    public static ConfirmOutcome unknown(Throwable cause) {
        return new ConfirmOutcome(Type.UNKNOWN, null, cause);
    }

    public static ConfirmOutcome notAttempted() {
        return new ConfirmOutcome(Type.NOT_ATTEMPTED, null, null);
    }
}
