package kr.remerge.stylehub.domain.tosspayment.entity;

import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TossPaymentsTest {

    @Test
    void completeDeposit_입금대기_결제는_완료로_바뀌고_승인시각이_기록된다() {
        TossPayments payment = payment(PaymentStatus.WAITING_FOR_DEPOSIT);
        LocalDateTime approvedAt = LocalDateTime.of(2026, 12, 15, 10, 0);

        payment.completeDeposit(approvedAt);

        assertThat(payment.isDone()).isTrue();
        assertThat(payment.getApprovedAt()).isEqualTo(approvedAt);
    }

    @Test
    void completeDeposit_취소된_결제는_완료로_바꿀_수_없다() {
        TossPayments payment = payment(PaymentStatus.CANCELED);

        assertThatThrownBy(() -> payment.completeDeposit(LocalDateTime.now()))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_NOT_WAITING_DEPOSIT);
        assertThat(payment.isCanceled()).isTrue();
    }

    @Test
    void cancel_완료된_결제는_취소되고_사유와_시각이_기록된다() {
        TossPayments payment = payment(PaymentStatus.DONE);

        payment.cancel("단순 변심");

        assertThat(payment.isCanceled()).isTrue();
        assertThat(payment.getCancelReason()).isEqualTo("단순 변심");
        assertThat(payment.getCanceledAt()).isNotNull();
    }

    @Test
    void cancel_이미_취소된_결제는_다시_취소할_수_없다() {
        TossPayments payment = payment(PaymentStatus.CANCELED);

        assertThatThrownBy(() -> payment.cancel("사유"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_ALREADY_CANCELED);
    }

    @Test
    void cancel_입금대기_결제는_취소할_수_없다() {
        TossPayments payment = payment(PaymentStatus.WAITING_FOR_DEPOSIT);

        assertThatThrownBy(() -> payment.cancel("사유"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_NOT_CANCELABLE);
    }

    private TossPayments payment(PaymentStatus status) {
        return TossPayments.builder()
                .tossPaymentId("pk_test")
                .tossOrderId("ORD-1")
                .amount(30_000L)
                .status(status)
                .requestedAt(LocalDateTime.now())
                .build();
    }

    private static final Instant DUE = Instant.parse("2026-12-30T14:59:59Z");
    private static final String DUE_TEXT = "2026-12-30T23:59:59+09:00";

    @Test
    void isDepositOverdue_기한_1초_전이면_아직_만료가_아니다() {
        assertThat(waiting(DUE_TEXT).isDepositOverdue(DUE.minusSeconds(1))).isFalse();
    }

    @Test
    void isDepositOverdue_기한과_같은_시각이면_아직_만료가_아니다() {
        assertThat(waiting(DUE_TEXT).isDepositOverdue(DUE)).isFalse();
    }

    @Test
    void isDepositOverdue_기한_1초_뒤면_만료다() {
        assertThat(waiting(DUE_TEXT).isDepositOverdue(DUE.plusSeconds(1))).isTrue();
    }

    @Test
    void isDepositOverdue_기한이_없으면_만료로_보지_않는다() {
        assertThat(waiting(null).isDepositOverdue(DUE.plusSeconds(1))).isFalse();
    }

    @Test
    void isDepositOverdue_입금이_끝난_결제는_기한이_지나도_만료가_아니다() {
        TossPayments payment = TossPayments.builder()
                .tossPaymentId("pk").tossOrderId("ORD-1").amount(30_000L)
                .status(PaymentStatus.DONE).requestedAt(LocalDateTime.now()).vaDueDate(DUE_TEXT)
                .build();

        assertThat(payment.isDepositOverdue(DUE.plusSeconds(1))).isFalse();
    }

    @Test
    void expireDeposit_입금대기_결제는_만료로_바뀐다() {
        TossPayments payment = waiting(DUE_TEXT);

        payment.expireDeposit();

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.EXPIRED);
    }

    @Test
    void expireDeposit_입금이_끝난_결제는_만료시킬_수_없다() {
        TossPayments payment = payment(PaymentStatus.DONE);

        assertThatThrownBy(payment::expireDeposit)
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_NOT_WAITING_DEPOSIT);
        assertThat(payment.isDone()).isTrue();
    }

    private TossPayments waiting(String dueDate) {
        return TossPayments.builder()
                .tossPaymentId("pk").tossOrderId("ORD-1").amount(30_000L)
                .status(PaymentStatus.WAITING_FOR_DEPOSIT).requestedAt(LocalDateTime.now()).vaDueDate(dueDate)
                .build();
    }
}
