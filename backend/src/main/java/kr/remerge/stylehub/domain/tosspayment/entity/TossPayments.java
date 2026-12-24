package kr.remerge.stylehub.domain.tosspayment.entity;

import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import jakarta.persistence.*;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import lombok.*;
import kr.remerge.stylehub.domain.tosspayment.client.PaymentResult;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "toss_payments", uniqueConstraints =
        @UniqueConstraint(name = "uk_toss_payments_toss_payment_id", columnNames = "toss_payment_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class TossPayments {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // 토스가 발급한 paymentKey. 외부 값이라 PK로 쓰지 않고 유일성만 보장한다
    @Column(name = "toss_payment_id", length = 200, nullable = false)
    private String tossPaymentId;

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
    private String tossOrderId;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "toss_payment_orders",
            joinColumns = @JoinColumn(name = "payment_id"),
            foreignKey = @ForeignKey(name = "fk_toss_payment_orders_payment"),
            indexes = @Index(name = "idx_toss_payment_orders_order_id", columnList = "order_id")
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

    public void approve(PaymentResult result) {
        if (!isInProgress()) {
            throw new BusinessException(ErrorCode.PAYMENT_ALREADY_PROCESSED);
        }
        if (!isFor(result.orderId(), result.totalAmount())) {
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

    public boolean isFor(String tossOrderId, Long amount) {
        return this.tossOrderId.equals(tossOrderId) && this.amount.equals(amount);
    }

    public void abort() {
        if (isInProgress()) {
            this.status = PaymentStatus.ABORTED;
        }
    }

    public void completeDeposit(LocalDateTime approvedAt) {
        if (this.status != PaymentStatus.WAITING_FOR_DEPOSIT) {
            throw new BusinessException(ErrorCode.PAYMENT_NOT_WAITING_DEPOSIT);
        }
        this.status = PaymentStatus.DONE;
        this.approvedAt = approvedAt;
    }

    // 입금 기한은 토스가 준 시각 문자열(예: 2026-12-30T23:59:59+09:00)이다. 기한이 없으면 만료시키지 않는다
    public boolean isDepositOverdue(Instant now) {
        return isWaitingForDeposit()
                && vaDueDate != null
                && OffsetDateTime.parse(vaDueDate).toInstant().isBefore(now);
    }

    public void expireDeposit() {
        if (!isWaitingForDeposit()) {
            throw new BusinessException(ErrorCode.PAYMENT_NOT_WAITING_DEPOSIT);
        }
        this.status = PaymentStatus.EXPIRED;
    }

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