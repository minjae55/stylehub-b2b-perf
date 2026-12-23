package kr.remerge.stylehub.domain.tosspayment.service;

import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentGateway;
import kr.remerge.stylehub.domain.tosspayment.repository.TossPaymentRepository;
import kr.remerge.stylehub.domain.tosspayment.dto.TossWebhookPayload;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;

import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.order.service.OrderStatusService;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TossWebhookService {

    private final PaymentGateway paymentGateway;
    private final TossPaymentRepository tossPaymentRepository;
    private final OrderRepository orderRepository;
    private final OrderStatusService orderStatusService;

    @Transactional
    public void handle(TossWebhookPayload payload) {
        PaymentResult verified = paymentGateway.retrieve(payload.data().paymentKey());

        if (verified.status() != PaymentStatus.DONE) {
            log.info("입금 미완료 상태, 스킵: status={}", verified.status());
            return;
        }

        // 같은 웹훅이 동시에 오거나 입금 기한 정리와 겹쳐도 한 번만 처리되게 결제 행을 잠근다
        TossPayments payment = tossPaymentRepository.findForUpdate(verified.paymentKey())
                .orElseThrow(() -> new IllegalArgumentException("결제 정보를 찾을 수 없습니다."));

        if (!payment.isWaitingForDeposit()) {
            log.info("입금 대기 결제가 아니라 스킵: paymentKey={}, status={}", verified.paymentKey(), payment.getStatus());
            return;
        }

        List<String> orderNos = payment.getOrderIds();

        List<Order> orders = orderRepository.findByOrderNoIn(orderNos);

        if (orders.isEmpty()) {
            throw new IllegalArgumentException("해당 결제에 매핑된 주문을 찾을 수 없습니다.");
        }

        LocalDateTime approvedAt = verified.approvedAt() != null
                ? OffsetDateTime.parse(verified.approvedAt()).toLocalDateTime()
                : LocalDateTime.now();

        payment.completeDeposit(approvedAt);

        orderStatusService.confirmPayments(orders, orders.get(0).getBuyer());

        log.info("가상계좌 웹훅 입금 및 주문 승인 완료: paymentKey={}, orderCount={}", verified.paymentKey(), orders.size());
    }
}