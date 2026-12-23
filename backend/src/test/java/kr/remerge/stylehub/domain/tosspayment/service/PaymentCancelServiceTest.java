package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelResponse;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentGateway;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.repository.TossPaymentRepository;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class PaymentCancelServiceTest {

    private static final String PAYMENT_KEY = "pk_test";

    @Mock
    private TossPaymentRepository paymentRepository;
    @Mock
    private PaymentGateway paymentGateway;

    @InjectMocks
    private PaymentCancelService paymentCancelService;

    @Test
    void cancelCardPayment_완료된_결제를_토스가_취소하면_결제를_취소_상태로_바꾼다() {
        TossPayments payment = payment(PaymentStatus.DONE);
        given(paymentRepository.findByTossPaymentId(PAYMENT_KEY)).willReturn(Optional.of(payment));
        given(paymentGateway.cancel(eq(PAYMENT_KEY), any(PaymentCancelRequest.class)))
                .willReturn(result(PaymentStatus.CANCELED));

        PaymentCancelResponse response = paymentCancelService.cancelCardPayment(PAYMENT_KEY, "단순 변심");

        assertThat(payment.isCanceled()).isTrue();
        assertThat(payment.getCancelReason()).isEqualTo("단순 변심");
        assertThat(response.status()).isEqualTo(PaymentStatus.CANCELED);
    }

    @Test
    void cancelCardPayment_완료되지_않은_결제는_토스를_호출하지_않고_예외() {
        given(paymentRepository.findByTossPaymentId(PAYMENT_KEY))
                .willReturn(Optional.of(payment(PaymentStatus.WAITING_FOR_DEPOSIT)));

        assertThatThrownBy(() -> paymentCancelService.cancelCardPayment(PAYMENT_KEY, "사유"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_NOT_CANCELABLE);
        verify(paymentGateway, never()).cancel(any(), any());
    }

    @Test
    void cancelCardPayment_토스_응답이_CANCELED가_아니면_예외와_결제_상태를_바꾸지_않는다() {
        TossPayments payment = payment(PaymentStatus.DONE);
        given(paymentRepository.findByTossPaymentId(PAYMENT_KEY)).willReturn(Optional.of(payment));
        given(paymentGateway.cancel(eq(PAYMENT_KEY), any(PaymentCancelRequest.class)))
                .willReturn(result(PaymentStatus.DONE));

        assertThatThrownBy(() -> paymentCancelService.cancelCardPayment(PAYMENT_KEY, "사유"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_CANCEL_FAILED);
        assertThat(payment.isDone()).isTrue();
    }

    private TossPayments payment(PaymentStatus status) {
        return TossPayments.builder()
                .tossPaymentId(PAYMENT_KEY)
                .tossOrderId("ORD-1")
                .amount(30_000L)
                .status(status)
                .requestedAt(LocalDateTime.now())
                .build();
    }

    private PaymentResult result(PaymentStatus status) {
        return new PaymentResult("mid", "1.0", PAYMENT_KEY, "ORD-1", "카드", 30_000L, null, status, null);
    }
}
