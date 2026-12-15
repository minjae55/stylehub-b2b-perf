package kr.remerge.stylehub.domain.tosspayment;

import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.order.service.OrderStatusService;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
class TossPaymentServiceTest {

    private static final int BUYER_ID = 1;
    private static final String PAYMENT_KEY = "pk_test";
    private static final String ORDER_NO_1 = "ORD-1";
    private static final String ORDER_NO_2 = "ORD-2";

    @Mock
    private TossPaymentRepository tossPaymentRepository;
    @Mock
    private TossPaymentsClient tossPaymentsClient;
    @Mock
    private UserRepository userRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderStatusService orderStatusService;

    @InjectMocks
    private TossPaymentService tossPaymentService;

    private User buyer;
    private Order order1;
    private Order order2;

    @BeforeEach
    void setUp() {
        buyer = mock(User.class);
        lenient().when(buyer.getUserId()).thenReturn(BUYER_ID);
        lenient().when(userRepository.findById(BUYER_ID)).thenReturn(Optional.of(buyer));

        order1 = order(10_000L, OrderStatus.PENDING);
        order2 = order(20_000L, OrderStatus.PENDING);
    }

    @Test
    void confirmPayment_카드승인이_DONE이면_결제를_저장하고_주문을_확정한다() {
        givenOrders(order1, order2);
        given(tossPaymentsClient.confirm(any())).willReturn(result(30_000L, PaymentStatus.DONE));

        PaymentResponse response = tossPaymentService.confirmPayment(BUYER_ID, request(30_000L));

        ArgumentCaptor<TossPayments> saved = ArgumentCaptor.forClass(TossPayments.class);
        verify(tossPaymentRepository).save(saved.capture());
        assertThat(saved.getValue().getStatus()).isEqualTo(PaymentStatus.DONE);
        assertThat(saved.getValue().getOrderIds()).containsExactly(ORDER_NO_1, ORDER_NO_2);
        verify(orderStatusService).confirmPayments(List.of(order1, order2), buyer);
        assertThat(response.status()).isEqualTo(PaymentStatus.DONE);
    }

    @Test
    void confirmPayment_가상계좌_입금대기면_결제만_저장하고_주문은_확정하지_않는다() {
        givenOrders(order1, order2);
        given(tossPaymentsClient.confirm(any())).willReturn(result(30_000L, PaymentStatus.WAITING_FOR_DEPOSIT));

        PaymentResponse response = tossPaymentService.confirmPayment(BUYER_ID, request(30_000L));

        verify(tossPaymentRepository).save(any(TossPayments.class));
        verify(orderStatusService, never()).confirmPayments(any(), any());
        assertThat(response.status()).isEqualTo(PaymentStatus.WAITING_FOR_DEPOSIT);
    }

    @Test
    void confirmPayment_요청금액이_주문합계와_다르면_PAYMENT_AMOUNT_MISMATCH_예외와_토스를_호출하지_않는다() {
        givenOrders(order1, order2);

        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request(1_000L)))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_AMOUNT_MISMATCH);
        verify(tossPaymentsClient, never()).confirm(any());
    }

    @Test
    void confirmPayment_대표주문번호가_주문목록에_없으면_PAYMENT_ORDER_MISMATCH_예외() {
        PaymentConfirmRequest request = new PaymentConfirmRequest(PAYMENT_KEY, "ORD-X", 30_000L, List.of(ORDER_NO_1, ORDER_NO_2));

        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_ORDER_MISMATCH);
        verify(tossPaymentsClient, never()).confirm(any());
    }

    @Test
    void confirmPayment_구매자의_주문이_아닌_번호가_섞이면_ORDER_NOT_FOUND_예외() {
        given(orderRepository.findByOrderNoInAndBuyer_UserId(List.of(ORDER_NO_1, ORDER_NO_2), BUYER_ID))
                .willReturn(List.of(order1));

        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request(30_000L)))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.ORDER_NOT_FOUND);
        verify(tossPaymentsClient, never()).confirm(any());
    }

    @Test
    void confirmPayment_결제대기가_아닌_주문이_있으면_INVALID_ORDER_STATUS_예외와_토스를_호출하지_않는다() {
        Order canceled = order(20_000L, OrderStatus.CANCELED);
        givenOrders(order1, canceled);

        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request(30_000L)))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.INVALID_ORDER_STATUS);
        verify(tossPaymentsClient, never()).confirm(any());
    }

    @Test
    void confirmPayment_토스응답_금액이_다르면_PAYMENT_CONFIRM_RESULT_MISMATCH_예외와_결제를_저장하지_않는다() {
        givenOrders(order1, order2);
        given(tossPaymentsClient.confirm(any())).willReturn(result(29_000L, PaymentStatus.DONE));

        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request(30_000L)))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_CONFIRM_RESULT_MISMATCH);
        verify(tossPaymentRepository, never()).save(any());
    }

    @Test
    void confirmPayment_이미_저장된_DONE_결제를_다시_요청하면_토스를_호출하지_않고_결제대기_주문을_확정한다() {
        givenOrders(order1, order2);
        given(tossPaymentRepository.findById(PAYMENT_KEY)).willReturn(Optional.of(savedPayment(PaymentStatus.DONE, 30_000L)));

        PaymentResponse response = tossPaymentService.confirmPayment(BUYER_ID, request(30_000L));

        verify(tossPaymentsClient, never()).confirm(any());
        verify(orderStatusService).confirmPayments(List.of(order1, order2), buyer);
        assertThat(response.status()).isEqualTo(PaymentStatus.DONE);
    }

    @Test
    void confirmPayment_이미_확정된_주문의_결제를_다시_요청하면_아무것도_바꾸지_않고_응답한다() {
        Order confirmed1 = order(10_000L, OrderStatus.CONFIRMED);
        Order confirmed2 = order(20_000L, OrderStatus.CONFIRMED);
        givenOrders(confirmed1, confirmed2);
        given(tossPaymentRepository.findById(PAYMENT_KEY)).willReturn(Optional.of(savedPayment(PaymentStatus.DONE, 30_000L)));

        PaymentResponse response = tossPaymentService.confirmPayment(BUYER_ID, request(30_000L));

        verify(tossPaymentsClient, never()).confirm(any());
        verify(orderStatusService, never()).confirmPayments(any(), any());
        assertThat(response.status()).isEqualTo(PaymentStatus.DONE);
    }

    @Test
    void confirmPayment_입금대기_결제를_다시_요청하면_주문을_확정하지_않는다() {
        givenOrders(order1, order2);
        given(tossPaymentRepository.findById(PAYMENT_KEY))
                .willReturn(Optional.of(savedPayment(PaymentStatus.WAITING_FOR_DEPOSIT, 30_000L)));

        tossPaymentService.confirmPayment(BUYER_ID, request(30_000L));

        verify(orderStatusService, never()).confirmPayments(any(), any());
    }

    @Test
    void confirmPayment_저장된_결제와_금액이_다르면_PAYMENT_ORDER_MISMATCH_예외() {
        givenOrders(order1, order2);
        given(tossPaymentRepository.findById(PAYMENT_KEY)).willReturn(Optional.of(savedPayment(PaymentStatus.DONE, 5_000L)));

        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request(30_000L)))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_ORDER_MISMATCH);
    }

    @Test
    void confirmPayment_함께_결제한_주문의_상태가_섞여_있으면_PAYMENT_ORDER_STATE_MISMATCH_예외() {
        Order confirmed = order(20_000L, OrderStatus.CONFIRMED);
        givenOrders(order1, confirmed);
        given(tossPaymentRepository.findById(PAYMENT_KEY)).willReturn(Optional.of(savedPayment(PaymentStatus.DONE, 30_000L)));

        assertThatThrownBy(() -> tossPaymentService.confirmPayment(BUYER_ID, request(30_000L)))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.PAYMENT_ORDER_STATE_MISMATCH);
    }

    private void givenOrders(Order... orders) {
        given(orderRepository.findByOrderNoInAndBuyer_UserId(List.of(ORDER_NO_1, ORDER_NO_2), BUYER_ID))
                .willReturn(List.of(orders));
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

    private TossPayments savedPayment(PaymentStatus status, long amount) {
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
