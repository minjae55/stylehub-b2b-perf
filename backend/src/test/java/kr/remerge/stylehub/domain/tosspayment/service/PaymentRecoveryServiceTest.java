package kr.remerge.stylehub.domain.tosspayment.service;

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
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentRecoveryServiceTest {

    @Mock
    private TossPaymentRepository tossPaymentRepository;
    @Mock
    private PaymentGateway paymentGateway;
    @Mock
    private PaymentRecorder paymentRecorder;

    @InjectMocks
    private PaymentRecoveryService paymentRecoveryService;

    @Test
    void recover_토스에서_승인됐으면_결과를_반영한다() {
        givenStuck(stuck("pk_1", 3));
        PaymentResult result = result(PaymentStatus.DONE);
        given(paymentGateway.retrieve("pk_1")).willReturn(result);

        int resolved = recover();

        verify(paymentRecorder).complete("pk_1", result);
        assertThat(resolved).isEqualTo(1);
    }

    @Test
    void recover_가상계좌_입금대기면_결과를_반영한다() {
        givenStuck(stuck("pk_1", 3));
        PaymentResult result = result(PaymentStatus.WAITING_FOR_DEPOSIT);
        given(paymentGateway.retrieve("pk_1")).willReturn(result);

        recover();

        verify(paymentRecorder).complete("pk_1", result);
    }

    @Test
    void recover_토스에_결제가_없고_승인기한_10분이_지났으면_ABORTED로_바꾼다() {
        givenStuck(stuck("pk_1", 11));
        given(paymentGateway.retrieve("pk_1")).willThrow(new BusinessException(ErrorCode.PAYMENT_NOT_FOUND));

        int resolved = recover();

        verify(paymentRecorder).abort("pk_1");
        assertThat(resolved).isEqualTo(1);
    }

    @Test
    void recover_토스에_결제가_없어도_승인기한_전이면_그대로_둔다() {
        givenStuck(stuck("pk_1", 9));
        given(paymentGateway.retrieve("pk_1")).willThrow(new BusinessException(ErrorCode.PAYMENT_NOT_FOUND));

        int resolved = recover();

        verify(paymentRecorder, never()).abort(any());
        assertThat(resolved).isZero();
    }

    @Test
    void recover_아직_승인되지_않았고_승인기한_전이면_그대로_둔다() {
        givenStuck(stuck("pk_1", 9));
        given(paymentGateway.retrieve("pk_1")).willReturn(result(PaymentStatus.READY));

        int resolved = recover();

        verify(paymentRecorder, never()).abort(any());
        verify(paymentRecorder, never()).complete(any(), any());
        assertThat(resolved).isZero();
    }

    @Test
    void recover_아직_승인되지_않은_채_승인기한이_지났으면_ABORTED로_바꾼다() {
        givenStuck(stuck("pk_1", 11));
        given(paymentGateway.retrieve("pk_1")).willReturn(result(PaymentStatus.READY));

        recover();

        verify(paymentRecorder).abort("pk_1");
    }

    @Test
    void recover_토스에서_승인이_실패한_결제는_기한과_상관없이_ABORTED로_바꾼다() {
        givenStuck(stuck("pk_1", 3));
        given(paymentGateway.retrieve("pk_1")).willReturn(result(PaymentStatus.ABORTED));

        recover();

        verify(paymentRecorder).abort("pk_1");
    }

    @Test
    void recover_한_건이_실패해도_다음_건을_계속_정리한다() {
        givenStuck(stuck("pk_1", 3), stuck("pk_2", 3));
        given(paymentGateway.retrieve("pk_1")).willThrow(new BusinessException(ErrorCode.PAYMENT_GATEWAY_ERROR));
        PaymentResult result = result(PaymentStatus.DONE);
        given(paymentGateway.retrieve("pk_2")).willReturn(result);

        int resolved = recover();

        verify(paymentRecorder).complete("pk_2", result);
        verify(paymentRecorder, never()).abort(any());
        assertThat(resolved).isEqualTo(1);
    }

    private int recover() {
        return paymentRecoveryService.recoverStuckPayments(LocalDateTime.now().minusMinutes(2), 50);
    }

    private void givenStuck(TossPayments... payments) {
        given(tossPaymentRepository.findByStatusAndRequestedAtBefore(eq(PaymentStatus.IN_PROGRESS), any(), any()))
                .willReturn(List.of(payments));
    }

    private TossPayments stuck(String paymentKey, long minutesAgo) {
        return TossPayments.builder()
                .tossPaymentId(paymentKey)
                .tossOrderId("ORD-1")
                .amount(30_000L)
                .status(PaymentStatus.IN_PROGRESS)
                .requestedAt(LocalDateTime.now().minusMinutes(minutesAgo))
                .orderIds(List.of("ORD-1"))
                .build();
    }

    private PaymentResult result(PaymentStatus status) {
        return new PaymentResult("mid", "1.0", "pk", "ORD-1", "카드", 30_000L, null, status, null);
    }
}
