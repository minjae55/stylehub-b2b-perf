package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.order.service.OrderCancellationService;
import kr.remerge.stylehub.domain.order.service.OrderStatusService;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentGateway;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.domain.tosspayment.repository.TossPaymentRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DepositExpiryServiceTest {

    private static final String PAYMENT_KEY = "pk_test";
    private static final String DUE_TEXT = "2026-12-30T23:59:59+09:00";
    private static final Instant AFTER_DUE = Instant.parse("2026-12-31T00:00:00Z");
    private static final Instant BEFORE_DUE = Instant.parse("2026-12-30T00:00:00Z");

    @Mock
    private TossPaymentRepository tossPaymentRepository;
    @Mock
    private PaymentGateway paymentGateway;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderStatusService orderStatusService;
    @Mock
    private OrderCancellationService orderCancellationService;

    @InjectMocks
    private DepositExpiryService depositExpiryService;

    @Test
    void settle_기한이_지났고_토스도_입금전이면_결제를_만료하고_주문을_취소한다() {
        TossPayments payment = payment(PaymentStatus.WAITING_FOR_DEPOSIT);
        Order order = order();
        givenToss(PaymentStatus.WAITING_FOR_DEPOSIT);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));
        given(orderRepository.findByOrderNoIn(List.of("ORD-1"))).willReturn(List.of(order));

        boolean settled = depositExpiryService.settle(PAYMENT_KEY, AFTER_DUE);

        assertThat(settled).isTrue();
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.EXPIRED);
        verify(orderCancellationService).expireUnpaidDeposit(List.of(order));
    }

    @Test
    void settle_기한이_지났어도_토스가_입금완료면_만료하지_않고_주문을_확정한다() {
        TossPayments payment = payment(PaymentStatus.WAITING_FOR_DEPOSIT);
        Order order = order();
        givenToss(PaymentStatus.DONE);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));
        given(orderRepository.findByOrderNoIn(List.of("ORD-1"))).willReturn(List.of(order));

        boolean settled = depositExpiryService.settle(PAYMENT_KEY, AFTER_DUE);

        assertThat(settled).isTrue();
        assertThat(payment.isDone()).isTrue();
        verify(orderStatusService).confirmPayments(List.of(order), order.getBuyer());
        verify(orderCancellationService, never()).expireUnpaidDeposit(any());
    }

    @Test
    void settle_잠금을_기다리는_사이_웹훅이_먼저_처리했으면_아무것도_하지_않는다() {
        TossPayments payment = payment(PaymentStatus.DONE);
        givenToss(PaymentStatus.DONE);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));

        boolean settled = depositExpiryService.settle(PAYMENT_KEY, AFTER_DUE);

        assertThat(settled).isFalse();
        assertThat(payment.isDone()).isTrue();
        verify(orderStatusService, never()).confirmPayments(any(), any());
        verify(orderCancellationService, never()).expireUnpaidDeposit(any());
    }

    @Test
    void settle_기한_전이고_토스도_입금전이면_그대로_둔다() {
        TossPayments payment = payment(PaymentStatus.WAITING_FOR_DEPOSIT);
        givenToss(PaymentStatus.WAITING_FOR_DEPOSIT);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));

        boolean settled = depositExpiryService.settle(PAYMENT_KEY, BEFORE_DUE);

        assertThat(settled).isFalse();
        assertThat(payment.isWaitingForDeposit()).isTrue();
        verify(orderCancellationService, never()).expireUnpaidDeposit(any());
    }

    @Test
    void findOverdue_입금대기_중_기한이_지난_결제만_고른다() {
        TossPayments overdue = payment(PaymentStatus.WAITING_FOR_DEPOSIT, "pk_overdue", DUE_TEXT);
        TossPayments notYet = payment(PaymentStatus.WAITING_FOR_DEPOSIT, "pk_not_yet", "2027-01-30T23:59:59+09:00");
        TossPayments noDue = payment(PaymentStatus.WAITING_FOR_DEPOSIT, "pk_no_due", null);
        given(tossPaymentRepository.findByStatusOrderByRequestedAtAsc(eq(PaymentStatus.WAITING_FOR_DEPOSIT), any()))
                .willReturn(List.of(overdue, notYet, noDue));

        List<String> keys = depositExpiryService.findOverdue(AFTER_DUE, 50);

        assertThat(keys).containsExactly("pk_overdue");
    }

    private void givenToss(PaymentStatus status) {
        given(paymentGateway.retrieve(PAYMENT_KEY)).willReturn(new PaymentResult(
                "mid", "1.0", PAYMENT_KEY, "ORD-1", "가상계좌", 30_000L,
                "2026-12-30T10:00:00+09:00", status, null));
    }

    private TossPayments payment(PaymentStatus status) {
        return payment(status, PAYMENT_KEY, DUE_TEXT);
    }

    private TossPayments payment(PaymentStatus status, String key, String dueDate) {
        return TossPayments.builder()
                .tossPaymentId(key)
                .tossOrderId("ORD-1")
                .amount(30_000L)
                .status(status)
                .requestedAt(LocalDateTime.now())
                .orderIds(List.of("ORD-1"))
                .vaDueDate(dueDate)
                .build();
    }

    private Order order() {
        Order order = mock(Order.class);
        lenient().when(order.getBuyer()).thenReturn(mock(User.class));
        return order;
    }
}
