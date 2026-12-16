package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentGateway;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentResponse;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class TossPaymentService {

    private final PaymentRecorder paymentRecorder;
    private final PaymentGateway paymentGateway;

    public PaymentResponse confirmPayment(Integer userId, PaymentConfirmRequest request) {
        Optional<PaymentResponse> processed = prepare(userId, request);
        if (processed.isPresent()) {
            return processed.get();
        }

        PaymentResult result;
        try {
            result = paymentGateway.confirm(request);
        } catch (BusinessException e) {
            if (e.getErrorCode() == ErrorCode.PAYMENT_CONFIRM_FAILED) {
                paymentRecorder.abort(request.paymentKey());
                throw e;
            }
            throw resultUnknown(request, e);
        } catch (RuntimeException e) {
            throw resultUnknown(request, e);
        }

        return paymentRecorder.complete(request.paymentKey(), result);
    }

    private Optional<PaymentResponse> prepare(Integer userId, PaymentConfirmRequest request) {
        try {
            return paymentRecorder.prepare(userId, request);
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException(ErrorCode.PAYMENT_IN_PROGRESS);
        }
    }

    private BusinessException resultUnknown(PaymentConfirmRequest request, RuntimeException cause) {
        log.warn("결제 승인 결과를 알 수 없어 복구 대상으로 남김: paymentKey={}", request.paymentKey(), cause);
        return new BusinessException(ErrorCode.PAYMENT_IN_PROGRESS);
    }
}
