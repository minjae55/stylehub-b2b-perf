package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.order.service.OrderStatusService;
import kr.remerge.stylehub.domain.tosspayment.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.PaymentResponse;
import kr.remerge.stylehub.domain.tosspayment.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.TossPaymentRepository;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

// 결제 승인 전후의 DB 기록만 맡는다. 토스 호출은 하지 않으며, 메서드마다 짧은 트랜잭션으로 끝난다
@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentRecorder {

    private final TossPaymentRepository tossPaymentRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final OrderStatusService orderStatusService;

    // 새 결제면 승인 요청 중으로 저장하고 빈 값을, 이미 처리된 결제면 그 결과를 돌려준다
    @Transactional
    public Optional<PaymentResponse> prepare(Integer userId, PaymentConfirmRequest request) {
        List<String> orderNos = request.orderIds().stream().distinct().toList();
        if (!orderNos.contains(request.orderId())) {
            throw new BusinessException(ErrorCode.PAYMENT_ORDER_MISMATCH);
        }

        List<Order> orders = orderRepository.findForPayment(orderNos, userId);
        if (orders.size() != orderNos.size()) {
            throw new BusinessException(ErrorCode.ORDER_NOT_FOUND);
        }

        User buyer = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        long dbAmount = orders.stream().mapToLong(Order::getTotalAmount).sum();
        if (request.amount() != dbAmount) {
            throw new BusinessException(ErrorCode.PAYMENT_AMOUNT_MISMATCH);
        }

        Optional<TossPayments> existing = tossPaymentRepository.findById(request.paymentKey());
        if (existing.isPresent()) {
            return Optional.of(handleExisting(existing.get(), orders, buyer, request));
        }

        if (orders.stream().anyMatch(order -> order.getStatus() != OrderStatus.PENDING)) {
            throw new BusinessException(ErrorCode.INVALID_ORDER_STATUS);
        }

        tossPaymentRepository.saveAndFlush(
                TossPayments.inProgress(request.paymentKey(), request.orderId(), dbAmount, orderNos));
        return Optional.empty();
    }

    // 승인 결과를 반영하고, 카드처럼 즉시 완료된 결제면 주문을 확정한다. 가상계좌 입금 대기는 웹훅에서 확정한다
    @Transactional
    public PaymentResponse complete(String paymentKey, PaymentResult result) {
        TossPayments payment = tossPaymentRepository.findForUpdate(paymentKey)
                .orElseThrow(() -> new BusinessException(ErrorCode.PAYMENT_NOT_FOUND));
        payment.approve(result);

        if (result.status() == PaymentStatus.DONE) {
            List<Order> orders = orderRepository.findForPayment(payment.getOrderIds());
            orderStatusService.confirmPayments(orders, orders.get(0).getBuyer());
        }

        log.info("결제 승인 처리: orderId={}, status={}", payment.getTossOrderId(), result.status());
        return PaymentResponse.from(payment);
    }

    @Transactional
    public void abort(String paymentKey) {
        tossPaymentRepository.findForUpdate(paymentKey).ifPresent(TossPayments::abort);
    }

    private PaymentResponse handleExisting(TossPayments payment, List<Order> orders, User buyer, PaymentConfirmRequest request) {
        if (!payment.getTossOrderId().equals(request.orderId())
                || !payment.getAmount().equals(request.amount())) {
            throw new BusinessException(ErrorCode.PAYMENT_ORDER_MISMATCH);
        }

        switch (payment.getStatus()) {
            case IN_PROGRESS -> throw new BusinessException(ErrorCode.PAYMENT_IN_PROGRESS);
            case ABORTED, EXPIRED -> throw new BusinessException(ErrorCode.PAYMENT_CONFIRM_FAILED);
            default -> { }
        }

        boolean allPending = orders.stream().allMatch(order -> order.getStatus() == OrderStatus.PENDING);
        boolean allConfirmed = orders.stream().allMatch(order -> order.getStatus() == OrderStatus.CONFIRMED);

        if (allPending && payment.getStatus() == PaymentStatus.DONE) {
            orderStatusService.confirmPayments(orders, buyer);
        } else if (allPending) {
            log.info("가상계좌 입금 대기 중 재요청: paymentKey={}", payment.getTossPaymentId());
        } else if (!allConfirmed) {
            throw new BusinessException(ErrorCode.PAYMENT_ORDER_STATE_MISMATCH);
        }

        return PaymentResponse.from(payment);
    }
}
