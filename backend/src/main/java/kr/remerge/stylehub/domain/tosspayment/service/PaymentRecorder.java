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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentRecorder {

    private static final List<PaymentStatus> ACTIVE_STATUSES =
            List.of(PaymentStatus.IN_PROGRESS, PaymentStatus.WAITING_FOR_DEPOSIT, PaymentStatus.DONE);

    private final TossPaymentRepository tossPaymentRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final OrderStatusService orderStatusService;

    @Transactional
    public PaymentAttempt prepare(Integer userId, PaymentConfirmRequest request) {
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

        Optional<TossPayments> existing = tossPaymentRepository.findByTossPaymentId(request.paymentKey());
        if (existing.isPresent()) {
            return PaymentAttempt.alreadyProcessed(handleExisting(existing.get(), orders, buyer, request));
        }

        if (orders.stream().anyMatch(order -> order.getStatus() != OrderStatus.PENDING)) {
            throw new BusinessException(ErrorCode.INVALID_ORDER_STATUS);
        }

        // 주문 행을 잠근 뒤 확인하므로, 같은 주문에 다른 결제 키로 동시에 와도 하나만 토스 승인까지 간다
        if (tossPaymentRepository.existsByOrderNosAndStatusIn(orderNos, ACTIVE_STATUSES)) {
            throw new BusinessException(ErrorCode.PAYMENT_ORDER_ALREADY_IN_PAYMENT);
        }

        saveNew(TossPayments.inProgress(request.paymentKey(), request.orderId(), dbAmount, orderNos));
        return PaymentAttempt.newPayment();
    }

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

    private void saveNew(TossPayments payment) {
        try {
            tossPaymentRepository.saveAndFlush(payment);
        } catch (DataIntegrityViolationException e) {
            throw new BusinessException(ErrorCode.PAYMENT_IN_PROGRESS);
        }
    }

    private PaymentResponse handleExisting(TossPayments payment, List<Order> orders, User buyer, PaymentConfirmRequest request) {
        if (!payment.isFor(request.orderId(), request.amount())) {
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
