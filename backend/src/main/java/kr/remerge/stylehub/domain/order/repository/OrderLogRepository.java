package kr.remerge.stylehub.domain.order.repository;

import kr.remerge.stylehub.domain.order.entity.OrderLog;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface OrderLogRepository extends JpaRepository<OrderLog, Integer> {


    List<OrderLog> findByOrder_OrderIdOrderByCreatedAtAsc(Integer orderId);


    @Query("""
            select l.order.orderId as orderId, min(l.createdAt) as changedAt from OrderLog l
            where l.order.orderId in :orderIds and l.newStatus = :status
            group by l.order.orderId
            """)
    List<OrderStatusChangedAt> findFirstChangedAt(Collection<Integer> orderIds, OrderStatus status);

    interface OrderStatusChangedAt {
        Integer getOrderId();

        LocalDateTime getChangedAt();
    }
}
