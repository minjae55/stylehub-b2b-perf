package kr.remerge.stylehub.domain.tosspayment.entity;

import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import org.junit.jupiter.api.Test;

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
                .isInstanceOf(IllegalStateException.class);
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
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("이미 취소된 결제입니다.");
    }

    @Test
    void cancel_입금대기_결제는_취소할_수_없다() {
        TossPayments payment = payment(PaymentStatus.WAITING_FOR_DEPOSIT);

        assertThatThrownBy(() -> payment.cancel("사유"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("완료된 결제만 취소할 수 있습니다.");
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
}
