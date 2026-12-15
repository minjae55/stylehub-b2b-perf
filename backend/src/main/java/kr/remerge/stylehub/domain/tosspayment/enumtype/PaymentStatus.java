package kr.remerge.stylehub.domain.tosspayment.enumtype;

// 토스페이먼츠 결제 상태 값과 이름을 맞춘다
public enum PaymentStatus {
    READY,
    IN_PROGRESS,
    WAITING_FOR_DEPOSIT,
    DONE,
    CANCELED,
    PARTIAL_CANCELED,
    ABORTED,
    EXPIRED
}
