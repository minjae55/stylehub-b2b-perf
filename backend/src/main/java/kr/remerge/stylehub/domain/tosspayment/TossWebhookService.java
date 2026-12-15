package kr.remerge.stylehub.domain.tosspayment;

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
        // 1. 토스 API로 재조회하여 검증
        PaymentResult verified = paymentGateway.retrieve(payload.data().paymentKey());

        if (verified.status() != PaymentStatus.DONE) {
            log.info("입금 미완료 상태, 스킵: status={}", verified.status());
            return;
        }

        // 2. 우리 DB에서 가상계좌 결제 정보 조회
        TossPayments payment = tossPaymentRepository.findById(verified.paymentKey())
                .orElseThrow(() -> new IllegalArgumentException("결제 정보를 찾을 수 없습니다."));

        // 중복 웹훅(이미 완료)이나 취소된 결제는 할 일이 없다. 200으로 답해 토스가 재전송하지 않게 한다
        if (!payment.isWaitingForDeposit()) {
            log.info("입금 대기 결제가 아니라 스킵: paymentKey={}, status={}", verified.paymentKey(), payment.getStatus());
            return;
        }

        // 3. 엔티티에 저장되어 있는 주문 번호(orderIds) 추출
        List<String> orderNos = payment.getOrderIds();

        // 4. 유저 식별자 없이 주문 번호 리션을 통해 전체 주문 바로 조회
        List<Order> orders = orderRepository.findByOrderNoIn(orderNos);

        if (orders.isEmpty()) {
            throw new IllegalArgumentException("해당 결제에 매핑된 주문을 찾을 수 없습니다.");
        }

        // 5. 결제 상태부터 바꾼 뒤 주문을 확정한다
        LocalDateTime approvedAt = verified.approvedAt() != null
                ? OffsetDateTime.parse(verified.approvedAt()).toLocalDateTime()
                : LocalDateTime.now(); // 만약 토스 응답에 없으면 현재 시간 스냅샷

        payment.completeDeposit(approvedAt);

        // 6. 주문 상태 완료 처리 (주문 엔티티 내부의 buyer 객체를 활용)
        orderStatusService.confirmPayments(orders, orders.get(0).getBuyer());

        log.info("가상계좌 웹훅 입금 및 주문 승인 완료: paymentKey={}, orderCount={}", verified.paymentKey(), orders.size());
    }
}