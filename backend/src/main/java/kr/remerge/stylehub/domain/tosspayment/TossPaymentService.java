package kr.remerge.stylehub.domain.tosspayment;

import kr.remerge.stylehub.domain.tosspayment.service.PaymentRecorder;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.util.Optional;

// 결제 승인 순서만 정한다: 기록(트랜잭션) → 토스 승인(트랜잭션 밖) → 결과 반영(트랜잭션)
// 토스를 기다리는 동안 DB 커넥션을 쥐지 않는다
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
            // 같은 결제 키로 동시에 들어온 요청. 먼저 들어온 요청이 승인을 진행한다
            throw new BusinessException(ErrorCode.PAYMENT_IN_PROGRESS);
        }
    }

    // 타임아웃·토스 서버 오류는 승인됐는지 알 수 없다. 승인 요청 중으로 남기고 복구 스케줄러가 토스에 조회해 정리한다
    private BusinessException resultUnknown(PaymentConfirmRequest request, RuntimeException cause) {
        log.warn("결제 승인 결과를 알 수 없어 복구 대상으로 남김: paymentKey={}", request.paymentKey(), cause);
        return new BusinessException(ErrorCode.PAYMENT_IN_PROGRESS);
    }
}
