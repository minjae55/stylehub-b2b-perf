package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;

import kr.remerge.stylehub.domain.tosspayment.dto.TossPaymentDto;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.exception.PaymentCancelException;
import kr.remerge.stylehub.domain.tosspayment.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.PaymentGateway;
import kr.remerge.stylehub.domain.tosspayment.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.TossPaymentRepository;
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
    public TossPaymentDto.CancelResult cancelCardPayment(String paymentKey, String cancelReason) {
        TossPayments payment = paymentRepository.findById(paymentKey)
                .orElseThrow(() -> new IllegalArgumentException("결제 정보를 찾을 수 없습니다."));

        if (payment.isCanceled()) {
            throw new IllegalStateException("이미 취소된 결제입니다.");
        }
        if (!payment.isDone()) {
            throw new IllegalStateException("완료된 결제만 취소할 수 있습니다.");
        }

        PaymentResult result = paymentGateway.cancel(payment.getTossPaymentId(), new PaymentCancelRequest(cancelReason));

        if (result == null || result.status() != PaymentStatus.CANCELED) {
            throw new PaymentCancelException("토스 응답 상태가 CANCELED가 아닙니다: "
                    + (result != null ? result.status() : "응답 없음"));
        }

        payment.markAsCanceled(cancelReason);

        return new TossPaymentDto.CancelResult(
                payment.getTossPaymentId(),
                payment.getStatus(),
                payment.getCanceledAt(),
                payment.getCancelReason()
        );
    }
}