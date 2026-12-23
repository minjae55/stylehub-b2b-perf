package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.order.service.OrderStatusService;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentResponse;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.repository.TossPaymentRepository;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.dao.DataIntegrityViolationException;
import org.mockito.ArgumentCaptor;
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
class PaymentRecorderTest {

    private static final int BUYER_ID = 1;
    private static final String PAYMENT_KEY = "pk_test";
    private static final String ORDER_NO_1 = "ORD-1";
    private static final String ORDER_NO_2 = "ORD-2";

    @Mock
    private TossPaymentRepository tossPaymentRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private OrderStatusService orderStatusService;

    @InjectMocks
    private PaymentRecorder paymentRecorder;

    private User buyer;
    private Order order1;
    private Order order2;

    @BeforeEach
    void setUp() {
        buyer = mock(User.class);
        lenient().when(userRepository.findById(BUYER_ID)).thenReturn(Optional.of(buyer));

        order1 = order(10_000L, OrderStatus.PENDING);
        order2 = order(20_000L, OrderStatus.PENDING);
    }

    @Test
    void prepare_새_결제면_승인요청중으로_저장하고_새_결제로_돌려준다() {
        givenOrders(order1, order2);

        PaymentAttempt attempt = paymentRecorder.prepare(BUYER_ID, request(30_000L));

        ArgumentCaptor<TossPayments> saved = ArgumentCaptor.forClass(TossPayments.class);
        verify(tossPaymentRepository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getStatus()).isEqualTo(PaymentStatus.IN_PROGRESS);
        assertThat(saved.getValue().getAmount()).isEqualTo(30_000L);
        assertThat(saved.getValue().getOrderIds()).containsExactly(ORDER_NO_1, ORDER_NO_2);
        assertThat(attempt.isAlreadyProcessed()).isFalse();
        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    @Test
    void prepare_같은_결제키가_동시에_저장되면_PAYMENT_IN_PROGRESS_예외() {
        givenOrders(order1, order2);
        given(tossPaymentRepository.saveAndFlush(any())).willThrow(new DataIntegrityViolationException("duplicate"));

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(30_000L)), ErrorCode.PAYMENT_IN_PROGRESS);
    }

    @Test
    void prepare_요청금액이_주문합계와_다르면_PAYMENT_AMOUNT_MISMATCH_예외() {
        givenOrders(order1, order2);

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(1_000L)), ErrorCode.PAYMENT_AMOUNT_MISMATCH);
        verify(tossPaymentRepository, never()).saveAndFlush(any());
    }

    @Test
    void prepare_대표주문번호가_주문목록에_없으면_PAYMENT_ORDER_MISMATCH_예외() {
        PaymentConfirmRequest request = new PaymentConfirmRequest(PAYMENT_KEY, "ORD-X", 30_000L, List.of(ORDER_NO_1, ORDER_NO_2));

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request), ErrorCode.PAYMENT_ORDER_MISMATCH);
    }

    @Test
    void prepare_구매자의_주문이_아닌_번호가_섞이면_ORDER_NOT_FOUND_예외() {
        givenOrders(order1);

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(30_000L)), ErrorCode.ORDER_NOT_FOUND);
    }

    @Test
    void prepare_결제대기가_아닌_주문이_있으면_INVALID_ORDER_STATUS_예외() {
        givenOrders(order1, order(20_000L, OrderStatus.CANCELED));

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(30_000L)), ErrorCode.INVALID_ORDER_STATUS);
        verify(tossPaymentRepository, never()).saveAndFlush(any());
    }

    @Test
    void prepare_같은_주문에_다른_결제키의_진행중_결제가_있으면_PAYMENT_ORDER_ALREADY_IN_PAYMENT_예외() {
        givenOrders(order1, order2);
        given(tossPaymentRepository.existsByOrderNosAndStatusIn(List.of(ORDER_NO_1, ORDER_NO_2),
                List.of(PaymentStatus.IN_PROGRESS, PaymentStatus.WAITING_FOR_DEPOSIT, PaymentStatus.DONE)))
                .willReturn(true);

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(30_000L)), ErrorCode.PAYMENT_ORDER_ALREADY_IN_PAYMENT);
        verify(tossPaymentRepository, never()).saveAndFlush(any());
    }

    @Test
    void prepare_이미_저장된_DONE_결제를_다시_요청하면_결제대기_주문을_확정하고_결과를_돌려준다() {
        givenOrders(order1, order2);
        givenSaved(payment(PaymentStatus.DONE, 30_000L));

        PaymentAttempt attempt = paymentRecorder.prepare(BUYER_ID, request(30_000L));

        verify(orderStatusService).confirmPayments(List.of(order1, order2), buyer);
        assertThat(attempt.processedResponse().status()).isEqualTo(PaymentStatus.DONE);
        verify(tossPaymentRepository, never()).saveAndFlush(any());
    }

    @Test
    void prepare_이미_확정된_주문의_결제를_다시_요청하면_아무것도_바꾸지_않고_응답한다() {
        givenOrders(order(10_000L, OrderStatus.CONFIRMED), order(20_000L, OrderStatus.CONFIRMED));
        givenSaved(payment(PaymentStatus.DONE, 30_000L));

        PaymentAttempt attempt = paymentRecorder.prepare(BUYER_ID, request(30_000L));

        verify(orderStatusService, never()).confirmPayments(any(), any());
        assertThat(attempt.isAlreadyProcessed()).isTrue();
    }

    @Test
    void prepare_입금대기_결제를_다시_요청하면_주문을_확정하지_않는다() {
        givenOrders(order1, order2);
        givenSaved(payment(PaymentStatus.WAITING_FOR_DEPOSIT, 30_000L));

        paymentRecorder.prepare(BUYER_ID, request(30_000L));

        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    @Test
    void prepare_승인요청중인_결제를_다시_요청하면_PAYMENT_IN_PROGRESS_예외() {
        givenOrders(order1, order2);
        givenSaved(payment(PaymentStatus.IN_PROGRESS, 30_000L));

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(30_000L)), ErrorCode.PAYMENT_IN_PROGRESS);
    }

    @Test
    void prepare_승인이_거절된_결제를_다시_요청하면_PAYMENT_CONFIRM_FAILED_예외() {
        givenOrders(order1, order2);
        givenSaved(payment(PaymentStatus.ABORTED, 30_000L));

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(30_000L)), ErrorCode.PAYMENT_CONFIRM_FAILED);
    }

    @Test
    void prepare_저장된_결제와_금액이_다르면_PAYMENT_ORDER_MISMATCH_예외() {
        givenOrders(order1, order2);
        givenSaved(payment(PaymentStatus.DONE, 5_000L));

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(30_000L)), ErrorCode.PAYMENT_ORDER_MISMATCH);
    }

    @Test
    void prepare_함께_결제한_주문의_상태가_섞여_있으면_PAYMENT_ORDER_STATE_MISMATCH_예외() {
        givenOrders(order1, order(20_000L, OrderStatus.CONFIRMED));
        givenSaved(payment(PaymentStatus.DONE, 30_000L));

        assertError(() -> paymentRecorder.prepare(BUYER_ID, request(30_000L)), ErrorCode.PAYMENT_ORDER_STATE_MISMATCH);
    }

    @Test
    void complete_카드승인이_DONE이면_결제를_완료하고_주문을_확정한다() {
        TossPayments payment = payment(PaymentStatus.IN_PROGRESS, 30_000L);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));
        when(order1.getBuyer()).thenReturn(buyer);
        given(orderRepository.findForPayment(List.of(ORDER_NO_1, ORDER_NO_2))).willReturn(List.of(order1, order2));

        PaymentResponse response = paymentRecorder.complete(PAYMENT_KEY, result(30_000L, PaymentStatus.DONE));

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.DONE);
        assertThat(payment.getMethod()).isEqualTo("카드");
        verify(orderStatusService).confirmPayments(List.of(order1, order2), buyer);
        assertThat(response.status()).isEqualTo(PaymentStatus.DONE);
    }

    @Test
    void complete_가상계좌_입금대기면_결제만_바꾸고_주문은_확정하지_않는다() {
        TossPayments payment = payment(PaymentStatus.IN_PROGRESS, 30_000L);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));

        paymentRecorder.complete(PAYMENT_KEY, result(30_000L, PaymentStatus.WAITING_FOR_DEPOSIT));

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.WAITING_FOR_DEPOSIT);
        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    @Test
    void complete_토스응답_금액이_다르면_PAYMENT_CONFIRM_RESULT_MISMATCH_예외와_승인요청중으로_남긴다() {
        TossPayments payment = payment(PaymentStatus.IN_PROGRESS, 30_000L);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));

        assertError(() -> paymentRecorder.complete(PAYMENT_KEY, result(29_000L, PaymentStatus.DONE)),
                ErrorCode.PAYMENT_CONFIRM_RESULT_MISMATCH);
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.IN_PROGRESS);
        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    @Test
    void complete_이미_반영된_결제면_PAYMENT_ALREADY_PROCESSED_예외와_주문을_다시_확정하지_않는다() {
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment(PaymentStatus.DONE, 30_000L)));

        assertError(() -> paymentRecorder.complete(PAYMENT_KEY, result(30_000L, PaymentStatus.DONE)),
                ErrorCode.PAYMENT_ALREADY_PROCESSED);
        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    @Test
    void abort_승인요청중인_결제를_ABORTED로_바꾼다() {
        TossPayments payment = payment(PaymentStatus.IN_PROGRESS, 30_000L);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));

        paymentRecorder.abort(PAYMENT_KEY);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.ABORTED);
    }

    @Test
    void abort_이미_완료된_결제는_바꾸지_않는다() {
        TossPayments payment = payment(PaymentStatus.DONE, 30_000L);
        given(tossPaymentRepository.findForUpdate(PAYMENT_KEY)).willReturn(Optional.of(payment));

        paymentRecorder.abort(PAYMENT_KEY);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.DONE);
    }

    private void assertError(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call)
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(code);
    }

    private void givenOrders(Order... orders) {
        given(orderRepository.findForPayment(List.of(ORDER_NO_1, ORDER_NO_2), BUYER_ID)).willReturn(List.of(orders));
    }

    private void givenSaved(TossPayments payment) {
        given(tossPaymentRepository.findByTossPaymentId(PAYMENT_KEY)).willReturn(Optional.of(payment));
    }

    private Order order(long totalAmount, OrderStatus status) {
        Order order = mock(Order.class);
        lenient().when(order.getTotalAmount()).thenReturn(totalAmount);
        lenient().when(order.getStatus()).thenReturn(status);
        return order;
    }

    private PaymentConfirmRequest request(long amount) {
        return new PaymentConfirmRequest(PAYMENT_KEY, ORDER_NO_1, amount, List.of(ORDER_NO_1, ORDER_NO_2));
    }

    private PaymentResult result(long totalAmount, PaymentStatus status) {
        return new PaymentResult("mid", "1.0", PAYMENT_KEY, ORDER_NO_1, "카드", totalAmount,
                "2026-12-15T10:00:00+09:00", status, null);
    }

    private TossPayments payment(PaymentStatus status, long amount) {
        return TossPayments.builder()
                .tossPaymentId(PAYMENT_KEY)
                .tossOrderId(ORDER_NO_1)
                .amount(amount)
                .status(status)
                .requestedAt(LocalDateTime.now())
                .orderIds(List.of(ORDER_NO_1, ORDER_NO_2))
                .build();
    }
}
