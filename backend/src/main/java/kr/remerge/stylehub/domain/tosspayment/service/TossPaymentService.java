package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.client.ConfirmOutcome;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentConfirmCircuitBreaker;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentResponse;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class TossPaymentService {

    private final PaymentRecorder paymentRecorder;
    private final PaymentConfirmCircuitBreaker paymentConfirmCircuitBreaker;

    public PaymentResponse confirmPayment(Integer userId, PaymentConfirmRequest request) {
        PaymentAttempt attempt = paymentRecorder.prepare(userId, request);
        if (attempt.isAlreadyProcessed()) {
            return attempt.processedResponse();
        }

        ConfirmOutcome outcome = paymentConfirmCircuitBreaker.confirm(request);
        return switch (outcome.type()) {
            case APPROVED -> paymentRecorder.complete(request.paymentKey(), outcome.result());
            case REJECTED -> {
                paymentRecorder.abort(request.paymentKey());
                throw new BusinessException(ErrorCode.PAYMENT_CONFIRM_FAILED);
            }
            case NOT_ATTEMPTED -> {
                paymentRecorder.abort(request.paymentKey());
                throw new BusinessException(ErrorCode.PAYMENT_GATEWAY_UNAVAILABLE);
            }
            case UNKNOWN -> {
                log.warn("결제 승인 결과를 알 수 없어 복구 대상으로 남김: paymentKey={}", request.paymentKey(), outcome.cause());
                throw new BusinessException(ErrorCode.PAYMENT_IN_PROGRESS);
            }
        };
    }
}
