package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentGateway;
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
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.reactive.function.client.WebClientRequestException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TossPaymentServiceTest {

    private static final int BUYER_ID = 1;
    private static final String PAYMENT_KEY = "pk_test";

    @Mock
    private PaymentRecorder paymentRecorder;
    @Mock
    private PaymentGateway paymentGateway;

    @InjectMocks
    private TossPaymentService tossPaymentService;

    private final PaymentConfirmRequest request =
            new PaymentConfirmRequest(PAYMENT_KEY, "ORD-1", 30_000L, List.of("ORD-1"));

    @Test
    void confirmPayment_기록_토스승인_결과반영_순서로_처리한다() {
        PaymentResult result = mock(PaymentResult.class);
        PaymentResponse response = new PaymentResponse(PAYMENT_KEY, "ORD-1", PaymentStatus.DONE, null);
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(Optional.empty());
        given(paymentGateway.confirm(request)).willReturn(result);
        given(paymentRecorder.complete(PAYMENT_KEY, result)).willReturn(response);

        PaymentResponse actual = tossPaymentService.confirmPayment(BUYER_ID, request);

        InOrder inOrder = inOrder(paymentRecorder, paymentGateway);
        inOrder.verify(paymentRecorder).prepare(BUYER_ID, request);
        inOrder.verify(paymentGateway).confirm(request);
        inOrder.verify(paymentRecorder).complete(PAYMENT_KEY, result);
        assertThat(actual).isEqualTo(response);
    }

    @Test
    void confirmPayment_이미_처리된_결제면_토스를_호출하지_않고_그_결과를_돌려준다() {
        PaymentResponse processed = new PaymentResponse(PAYMENT_KEY, "ORD-1", PaymentStatus.DONE, null);
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(Optional.of(processed));

        PaymentResponse actual = tossPaymentService.confirmPayment(BUYER_ID, request);

        assertThat(actual).isEqualTo(processed);
        verify(paymentGateway, never()).confirm(any());
    }

    @Test
    void confirmPayment_토스가_승인을_거절하면_결제를_ABORTED로_바꾸고_거절_예외를_그대로_던진다() {
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(Optional.empty());
        given(paymentGateway.confirm(request)).willThrow(new BusinessException(ErrorCode.PAYMENT_CONFIRM_FAILED));

        assertError(ErrorCode.PAYMENT_CONFIRM_FAILED);
        verify(paymentRecorder).abort(PAYMENT_KEY);
        verify(paymentRecorder, never()).complete(any(), any());
    }

    @Test
    void confirmPayment_토스_서버오류면_승인요청중으로_남기고_PAYMENT_IN_PROGRESS_예외() {
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(Optional.empty());
        given(paymentGateway.confirm(request)).willThrow(new BusinessException(ErrorCode.PAYMENT_GATEWAY_ERROR));

        assertError(ErrorCode.PAYMENT_IN_PROGRESS);
        verify(paymentRecorder, never()).abort(any());
    }

    @Test
    void confirmPayment_타임아웃이면_승인요청중으로_남기고_PAYMENT_IN_PROGRESS_예외() {
        given(paymentRecorder.prepare(BUYER_ID, request)).willReturn(Optional.empty());
        given(paymentGateway.confirm(request)).willThrow(mock(WebClientRequestException.class));

        assertError(ErrorCode.PAYMENT_IN_PROGRESS);
        verify(paymentRecorder, never()).abort(any());
        verify(paymentRecorder, never()).complete(any(), any());
    }

    @Test
    void confirmPayment_같은_결제키가_동시에_저장되면_PAYMENT_IN_PROGRESS_예외와_토스를_호출하지_않는다() {
        given(paymentRecorder.prepare(BUYER_ID, request)).willThrow(new DataIntegrityViolationException("duplicate"));

        assertError(ErrorCode.PAYMENT_IN_PROGRESS);
        verify(paymentGateway, never()).confirm(any());
    }

    private void assertError(ErrorCode code) {
        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(code);
    }
}
