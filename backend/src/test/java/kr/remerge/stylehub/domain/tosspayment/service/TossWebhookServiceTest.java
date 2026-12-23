package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.client.PaymentGateway;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.repository.TossPaymentRepository;
import kr.remerge.stylehub.domain.tosspayment.dto.TossWebhookPayload;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.order.service.OrderStatusService;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.domain.user.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TossWebhookServiceTest {

    private static final String PAYMENT_KEY = "pk_test";

    @Mock
    private PaymentGateway paymentGateway;
    @Mock
    private TossPaymentRepository tossPaymentRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderStatusService orderStatusService;

    @InjectMocks
    private TossWebhookService tossWebhookService;

    @Test
    void handle_입금이_확인되면_결제를_완료하고_주문을_확정한다() {
        TossPayments payment = payment(PaymentStatus.WAITING_FOR_DEPOSIT);
        Order order = order();
        givenVerified(PaymentStatus.DONE);
        given(tossPaymentRepository.findByTossPaymentId(PAYMENT_KEY)).willReturn(Optional.of(payment));
        given(orderRepository.findByOrderNoIn(List.of("ORD-1"))).willReturn(List.of(order));

        tossWebhookService.handle(payload());

        assertThat(payment.isDone()).isTrue();
        verify(orderStatusService).confirmPayments(List.of(order), order.getBuyer());
    }

    @Test
    void handle_토스_조회결과가_입금전이면_아무것도_바꾸지_않는다() {
        givenVerified(PaymentStatus.WAITING_FOR_DEPOSIT);

        tossWebhookService.handle(payload());

        verify(tossPaymentRepository, never()).findById(any());
        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    @Test
    void handle_이미_완료된_결제면_중복_웹훅으로_보고_건너뛴다() {
        givenVerified(PaymentStatus.DONE);
        given(tossPaymentRepository.findByTossPaymentId(PAYMENT_KEY)).willReturn(Optional.of(payment(PaymentStatus.DONE)));

        tossWebhookService.handle(payload());

        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    @Test
    void handle_취소된_결제에_입금_웹훅이_오면_예외_없이_건너뛰고_주문을_확정하지_않는다() {
        TossPayments payment = payment(PaymentStatus.CANCELED);
        givenVerified(PaymentStatus.DONE);
        given(tossPaymentRepository.findByTossPaymentId(PAYMENT_KEY)).willReturn(Optional.of(payment));

        tossWebhookService.handle(payload());

        assertThat(payment.isCanceled()).isTrue();
        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    private void givenVerified(PaymentStatus status) {
        given(paymentGateway.retrieve(PAYMENT_KEY)).willReturn(new PaymentResult(
                "mid", "1.0", PAYMENT_KEY, "ORD-1", "가상계좌", 30_000L,
                "2026-12-15T10:00:00+09:00", status, null));
    }

    private TossWebhookPayload payload() {
        return new TossWebhookPayload(null, new TossWebhookPayload.Data(PAYMENT_KEY, "DONE", "ORD-1"));
    }

    private TossPayments payment(PaymentStatus status) {
        return TossPayments.builder()
                .tossPaymentId(PAYMENT_KEY)
                .tossOrderId("ORD-1")
                .amount(30_000L)
                .status(status)
                .requestedAt(LocalDateTime.now())
                .orderIds(List.of("ORD-1"))
                .build();
    }

    private Order order() {
        Order order = mock(Order.class);
        lenient().when(order.getBuyer()).thenReturn(mock(User.class));
        return order;
    }
}
