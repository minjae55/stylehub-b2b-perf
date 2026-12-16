package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.PaymentGateway;
import kr.remerge.stylehub.domain.tosspayment.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.TossPaymentRepository;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

// 승인 결과를 모른 채 남은 결제(IN_PROGRESS)를 토스에 조회해 정리한다
@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentRecoveryService {

    // 토스는 결제 인증 후 10분 안에만 승인할 수 있다
    private static final long APPROVAL_DEADLINE_MINUTES = 10;

    private final TossPaymentRepository tossPaymentRepository;
    private final PaymentGateway paymentGateway;
    private final PaymentRecorder paymentRecorder;

    public int recoverStuckPayments(LocalDateTime cutoff, int limit) {
        List<TossPayments> stuck = tossPaymentRepository.findByStatusAndRequestedAtBefore(
                PaymentStatus.IN_PROGRESS, cutoff, PageRequest.of(0, limit));

        int resolved = 0;
        for (TossPayments payment : stuck) {
            try {
                if (recover(payment)) {
                    resolved++;
                }
            } catch (RuntimeException e) {
                log.warn("결제 복구 실패, 다음 주기에 다시 시도: paymentKey={}", payment.getTossPaymentId(), e);
            }
        }
        return resolved;
    }

    private boolean recover(TossPayments payment) {
        String paymentKey = payment.getTossPaymentId();
        boolean pastDeadline = payment.getRequestedAt()
                .isBefore(LocalDateTime.now().minusMinutes(APPROVAL_DEADLINE_MINUTES));

        PaymentResult result;
        try {
            result = paymentGateway.retrieve(paymentKey);
        } catch (BusinessException e) {
            if (e.getErrorCode() == ErrorCode.PAYMENT_NOT_FOUND && pastDeadline) {
                paymentRecorder.abort(paymentKey);
                return true;
            }
            throw e;
        }

        PaymentStatus status = result.status();
        if (status == PaymentStatus.DONE || status == PaymentStatus.WAITING_FOR_DEPOSIT) {
            paymentRecorder.complete(paymentKey, result);
            return true;
        }
        if (status == PaymentStatus.READY || status == PaymentStatus.IN_PROGRESS) {
            if (!pastDeadline) {
                return false;
            }
        }
        paymentRecorder.abort(paymentKey);
        return true;
    }
}
