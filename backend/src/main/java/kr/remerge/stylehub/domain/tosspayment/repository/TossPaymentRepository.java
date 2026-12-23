package kr.remerge.stylehub.domain.tosspayment.repository;

import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.tosspayment.entity.TossPayments;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TossPaymentRepository extends JpaRepository<TossPayments, Long> {

    Optional<TossPayments> findByTossPaymentId(String tossPaymentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM TossPayments p WHERE p.tossPaymentId = :paymentKey")
    Optional<TossPayments> findForUpdate(@Param("paymentKey") String paymentKey);

    List<TossPayments> findByStatusAndRequestedAtBefore(PaymentStatus status, LocalDateTime cutoff, Pageable pageable);

    List<TossPayments> findByStatusOrderByRequestedAtAsc(PaymentStatus status, Pageable pageable);

    @Query("""
            SELECT COUNT(p) > 0 FROM TossPayments p JOIN p.orderIds orderNo
            WHERE orderNo IN :orderNos AND p.status IN :statuses
            """)
    boolean existsByOrderNosAndStatusIn(@Param("orderNos") List<String> orderNos,
                                        @Param("statuses") List<PaymentStatus> statuses);
}
