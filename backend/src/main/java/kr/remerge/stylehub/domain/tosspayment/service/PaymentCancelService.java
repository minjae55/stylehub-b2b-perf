package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelResponse;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;

import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentGateway;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.repository.TossPaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentCancelService {

    private final TossPaymentRepository paymentRepository;
    private final PaymentGateway paymentGateway;

    @Transactional
    public PaymentCancelResponse cancelCardPayment(String paymentKey, String cancelReason) {
        TossPayments payment = paymentRepository.findByTossPaymentId(paymentKey)
                .orElseThrow(() -> new BusinessException(ErrorCode.PAYMENT_NOT_FOUND));

        payment.validateCancelable();

        PaymentResult result = paymentGateway.cancel(payment.getTossPaymentId(), new PaymentCancelRequest(cancelReason));

        if (result == null || result.status() != PaymentStatus.CANCELED) {
            log.warn("토스 취소 응답 상태가 CANCELED가 아님: paymentKey={}, status={}",
                    paymentKey, result != null ? result.status() : null);
            throw new BusinessException(ErrorCode.PAYMENT_CANCEL_FAILED);
        }

        payment.cancel(cancelReason);

        return new PaymentCancelResponse(
                payment.getTossPaymentId(),
                payment.getStatus(),
                payment.getCanceledAt(),
                payment.getCancelReason()
        );
    }
}