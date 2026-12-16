package kr.remerge.stylehub.domain.tosspayment.entity;

import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import jakarta.persistence.*;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import lombok.*;
import kr.remerge.stylehub.domain.tosspayment.PaymentResult;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "toss_payments")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class TossPayments {

    @Id
    @Column(name = "toss_payment_id", length = 200)
    private String tossPaymentId; // 결제 키 (paymentKey)

    @Column(nullable = false)
    private Long amount;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "canceled_at")
    private LocalDateTime canceledAt;

    @Column(name = "cancel_resaon", length = 2000)
    private String cancelReason;

    @Column(length = 30)
    private String method;

    @Column(name = "requested_at", nullable = false)
    private LocalDateTime requestedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentStatus status;

    @Column(name = "toss_order_id", nullable = false, length = 64)
    private String tossOrderId; //

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "toss_payment_orders",
            joinColumns = @JoinColumn(name = "toss_payment_id")
    )
    @Column(name = "order_id")
    @Builder.Default
    private List<String> orderIds = new ArrayList<>();

    @Column(name = "va_bank_code", length = 10)
    private String vaBankCode;

    @Column(name = "va_account_number", length = 30)
    private String vaAccountNumber;

    @Column(name = "va_customer_name", length = 50)
    private String vaCustomerName;

    @Column(name = "va_due_date")
    private String vaDueDate;

    // 토스에 승인을 요청하기 전에 저장한다. 승인 결과를 모르는 동안 자동 취소 대상에서 빠진다
    public static TossPayments inProgress(String paymentKey, String tossOrderId, long amount, List<String> orderIds) {
        return TossPayments.builder()
                .tossPaymentId(paymentKey)
                .tossOrderId(tossOrderId)
                .amount(amount)
                .status(PaymentStatus.IN_PROGRESS)
                .requestedAt(LocalDateTime.now())
                .orderIds(new ArrayList<>(orderIds))
                .build();
    }

    public boolean isInProgress() {
        return this.status == PaymentStatus.IN_PROGRESS;
    }

    // 토스 승인 결과를 반영한다. 결과가 요청한 주문·금액과 다르면 반영하지 않는다
    public void approve(PaymentResult result) {
        if (!isInProgress()) {
            throw new BusinessException(ErrorCode.PAYMENT_ALREADY_PROCESSED);
        }
        if (!this.tossOrderId.equals(result.orderId()) || !this.amount.equals(result.totalAmount())) {
            throw new BusinessException(ErrorCode.PAYMENT_CONFIRM_RESULT_MISMATCH);
        }
        this.status = result.status();
        this.method = result.method();
        this.approvedAt = result.approvedAt() != null
                ? OffsetDateTime.parse(result.approvedAt()).toLocalDateTime()
                : null;
        if (result.virtualAccount() != null) {
            this.vaBankCode = result.virtualAccount().bankCode();
            this.vaAccountNumber = result.virtualAccount().accountNumber();
            this.vaCustomerName = result.virtualAccount().customerName();
            this.vaDueDate = result.virtualAccount().dueDate();
        }
    }

    // 토스가 승인을 거절했거나 승인 기한이 지났다. 주문은 결제 대기로 남아 자동 취소된다
    public void abort() {
        if (isInProgress()) {
            this.status = PaymentStatus.ABORTED;
        }
    }

    // 가상계좌 입금 완료. 입금 대기 상태에서만 바뀐다
    public void completeDeposit(LocalDateTime approvedAt) {
        if (this.status != PaymentStatus.WAITING_FOR_DEPOSIT) {
            throw new BusinessException(ErrorCode.PAYMENT_NOT_WAITING_DEPOSIT);
        }
        this.status = PaymentStatus.DONE;
        this.approvedAt = approvedAt;
    }

    // 토스에 취소를 요청하기 전에 호출한다
    public void validateCancelable() {
        if (isCanceled()) {
            throw new BusinessException(ErrorCode.PAYMENT_ALREADY_CANCELED);
        }
        if (!isDone()) {
            throw new BusinessException(ErrorCode.PAYMENT_NOT_CANCELABLE);
        }
    }

    public boolean isWaitingForDeposit() {
        return this.status == PaymentStatus.WAITING_FOR_DEPOSIT;
    }

    public void cancel(String cancelReason) {
        validateCancelable();
        this.status = PaymentStatus.CANCELED;
        this.canceledAt = LocalDateTime.now();
        this.cancelReason = cancelReason;
    }

    public boolean isDone() {
        return this.status == PaymentStatus.DONE;
    }

    public boolean isCanceled() {
        return this.status == PaymentStatus.CANCELED;
    }
}