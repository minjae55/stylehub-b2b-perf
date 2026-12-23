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
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class DepositExpiryService {

    private final TossPaymentRepository tossPaymentRepository;
    private final PaymentGateway paymentGateway;
    private final OrderRepository orderRepository;
    private final OrderStatusService orderStatusService;
    private final OrderCancellationService orderCancellationService;

    public List<String> findOverdue(Instant now, int limit) {
        return tossPaymentRepository
                .findByStatusOrderByRequestedAtAsc(PaymentStatus.WAITING_FOR_DEPOSIT, PageRequest.of(0, limit))
                .stream()
                .filter(payment -> payment.isDepositOverdue(now))
                .map(TossPayments::getTossPaymentId)
                .toList();
    }

    // 웹훅을 놓쳤을 수 있으니 만료 전에 토스에 실제 상태를 묻고, 입금됐으면 확정한다
    @Transactional
    public boolean settle(String paymentKey, Instant now) {
        PaymentResult result = paymentGateway.retrieve(paymentKey);

        TossPayments payment = tossPaymentRepository.findForUpdate(paymentKey)
                .orElseThrow(() -> new BusinessException(ErrorCode.PAYMENT_NOT_FOUND));
        if (!payment.isWaitingForDeposit()) {
            return false;
        }

        List<Order> orders = orderRepository.findByOrderNoIn(payment.getOrderIds());

        if (result.status() == PaymentStatus.DONE) {
            payment.completeDeposit(approvedAt(result));
            orderStatusService.confirmPayments(orders, orders.get(0).getBuyer());
            log.info("입금 기한 확인 중 입금 확인, 주문 확정: paymentKey={}", paymentKey);
            return true;
        }
        if (!payment.isDepositOverdue(now)) {
            return false;
        }

        payment.expireDeposit();
        orderCancellationService.expireUnpaidDeposit(orders);
        log.info("입금 기한 초과, 결제 만료와 주문 취소: paymentKey={}, orderCount={}", paymentKey, orders.size());
        return true;
    }

    private LocalDateTime approvedAt(PaymentResult result) {
        return result.approvedAt() != null
                ? OffsetDateTime.parse(result.approvedAt()).toLocalDateTime()
                : LocalDateTime.now();
    }
}
