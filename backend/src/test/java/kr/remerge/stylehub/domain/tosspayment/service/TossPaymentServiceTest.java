package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.client.ConfirmOutcome;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentConfirmGuard;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentResponse;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import java.util.concurrent.TimeoutException;

@ExtendWith(MockitoExtension.class)
class TossPaymentServiceTest {

    private static final int BUYER_ID = 1;
    private static final String PAYMENT_KEY = "pk_test";

    @Mock
    private PaymentRecorder paymentRecorder;
    @Mock
    private PaymentConfirmGuard paymentConfirmGuard;

    @InjectMocks
    private TossPaymentService tossPaymentService;

    private final PaymentConfirmRequest request =
            new PaymentConfirmRequest(PAYMENT_KEY, "ORD-1", 30_000L, List.of("ORD-1"));

    @Test
    void confirmPayment_기록_토스승인_결과반영_순서로_처리한다() {
        PaymentResult result = mock(PaymentResult.class);
        PaymentResponse response = new PaymentResponse(PAYMENT_KEY, "ORD-1", PaymentStatus.DONE, null);
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(PaymentAttempt.newPayment());
        given(paymentConfirmGuard.confirm(request)).willReturn(ConfirmOutcome.approved(result));
        given(paymentRecorder.complete(PAYMENT_KEY, result)).willReturn(response);

        PaymentResponse actual = tossPaymentService.confirmPayment(BUYER_ID, request);

        InOrder inOrder = inOrder(paymentRecorder, paymentConfirmGuard);
        inOrder.verify(paymentRecorder).prepare(BUYER_ID, request);
        inOrder.verify(paymentConfirmGuard).confirm(request);
        inOrder.verify(paymentRecorder).complete(PAYMENT_KEY, result);
        assertThat(actual).isEqualTo(response);
    }

    @Test
    void confirmPayment_이미_처리된_결제면_토스를_호출하지_않고_그_결과를_돌려준다() {
        PaymentResponse processed = new PaymentResponse(PAYMENT_KEY, "ORD-1", PaymentStatus.DONE, null);
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(PaymentAttempt.alreadyProcessed(processed));

        PaymentResponse actual = tossPaymentService.confirmPayment(BUYER_ID, request);

        assertThat(actual).isEqualTo(processed);
        verify(paymentConfirmGuard, never()).confirm(any());
    }

    @Test
    void confirmPayment_토스가_승인을_거절하면_결제를_ABORTED로_바꾸고_PAYMENT_CONFIRM_FAILED_예외() {
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(PaymentAttempt.newPayment());
        given(paymentConfirmGuard.confirm(request)).willReturn(ConfirmOutcome.rejected());

        assertError(ErrorCode.PAYMENT_CONFIRM_FAILED);
        verify(paymentRecorder).abort(PAYMENT_KEY);
        verify(paymentRecorder, never()).complete(any(), any());
    }

    @Test
    void confirmPayment_승인_결과를_모르면_승인요청중으로_남기고_PAYMENT_IN_PROGRESS_예외() {
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(PaymentAttempt.newPayment());
        given(paymentConfirmGuard.confirm(request)).willReturn(ConfirmOutcome.unknown(new RuntimeException("timeout")));

        assertError(ErrorCode.PAYMENT_IN_PROGRESS);
        verify(paymentRecorder, never()).abort(any());
        verify(paymentRecorder, never()).complete(any(), any());
    }

    @Test
    void confirmPayment_서킷이_열려_토스를_부르지_않았으면_결제를_ABORTED로_바꾸고_PAYMENT_GATEWAY_UNAVAILABLE_예외() {
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(PaymentAttempt.newPayment());
        given(paymentConfirmGuard.confirm(request)).willReturn(ConfirmOutcome.notAttempted());

        assertError(ErrorCode.PAYMENT_GATEWAY_UNAVAILABLE);
        verify(paymentRecorder).abort(PAYMENT_KEY);
        verify(paymentRecorder, never()).complete(any(), any());
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void confirmPayment_토스_응답_없음은_스택_트레이스_없이_한_줄로_남긴다(CapturedOutput output) {
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(PaymentAttempt.newPayment());
        given(paymentConfirmGuard.confirm(request)).willReturn(ConfirmOutcome.unknown(new TimeoutException("토스 응답 없음")));

        assertError(ErrorCode.PAYMENT_IN_PROGRESS);
        assertThat(output).contains("cause=TimeoutException: 토스 응답 없음").doesNotContain("\tat ");
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void confirmPayment_예상하지_못한_예외는_스택_트레이스를_남긴다(CapturedOutput output) {
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(PaymentAttempt.newPayment());
        given(paymentConfirmGuard.confirm(request)).willReturn(ConfirmOutcome.unknown(new IllegalStateException("응답 파싱 실패")));

        assertError(ErrorCode.PAYMENT_IN_PROGRESS);
        assertThat(output).contains("java.lang.IllegalStateException: 응답 파싱 실패").contains("\tat ");
    }

    private void assertError(ErrorCode code) {
        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(code);
    }
}
