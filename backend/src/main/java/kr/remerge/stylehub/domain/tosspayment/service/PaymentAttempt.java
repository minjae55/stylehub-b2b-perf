package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentResponse;

public record PaymentAttempt(PaymentResponse processedResponse) {

    public static PaymentAttempt newPayment() {
        return new PaymentAttempt(null);
    }

    public static PaymentAttempt alreadyProcessed(PaymentResponse response) {
        return new PaymentAttempt(response);
    }

    public boolean isAlreadyProcessed() {
        return processedResponse != null;
    }
}
