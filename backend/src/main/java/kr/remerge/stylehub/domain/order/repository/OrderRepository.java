package kr.remerge.stylehub.domain.order.repository;

import io.lettuce.core.dynamic.annotation.Param;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Integer> {

    // 결제를 시작하지 않은 채 시간이 지난 일반(장바구니) 주문. 토스 결제나 계좌이체 기록이 있으면 제외한다
    // 구매자 취소와 겹쳐 재고가 두 번 복구되지 않게 행을 잠근다
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT o FROM Order o
            WHERE o.status = kr.remerge.stylehub.domain.order.enumtype.OrderStatus.PENDING
              AND o.orderType = kr.remerge.stylehub.domain.order.enumtype.OrderType.NORMAL
              AND o.createdAt < :cutoff
              AND NOT EXISTS (SELECT 1 FROM TossPayments tp JOIN tp.orderIds tpo WHERE tpo = o.orderNo
                  AND tp.status NOT IN (kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus.ABORTED,
                                        kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus.EXPIRED))
              AND NOT EXISTS (SELECT 1 FROM BankTransferPayment bt JOIN bt.orderIds bto WHERE bto = o.orderId)
            ORDER BY o.createdAt
            """)
    List<Order> findExpiredPendingOrders(
            @org.springframework.data.repository.query.Param("cutoff") LocalDateTime cutoff,
            Pageable pageable
    );

    List<Order> findByOrderNoInAndBuyer_UserIdOrderByCreatedAtDesc(Collection<String> orderNos, Integer buyerId);

    // 판매사명 검색은 목록에 공개되는 판매사명만 대상으로 한다 (소싱 샘플은 최신 계약 체결 후 공개)
    @Query(value = """
            SELECT o FROM Order o
            WHERE o.buyer.userId = :buyerId
              AND o.status IN :statuses
              AND (:productKeyword IS NULL OR EXISTS (
                    SELECT 1 FROM OrderItem oi
                    WHERE oi.order = o AND oi.productName LIKE CONCAT('%', :productKeyword, '%')))
              AND (:sellerKeyword IS NULL OR (
                    o.sellerCompanyName LIKE CONCAT('%', :sellerKeyword, '%')
                    AND (o.orderType <> kr.remerge.stylehub.domain.order.enumtype.OrderType.CUSTOM
                         OR o.isSample = false
                         OR EXISTS (
                            SELECT 1 FROM Contract c
                            WHERE c.quote = o.quote
                              AND c.status = kr.remerge.stylehub.domain.contract.enumtype.ContractStatus.COMPLETED
                              AND c.version = (SELECT MAX(latest.version) FROM Contract latest WHERE latest.quote = o.quote)))))
            """)
    Page<Order> searchBuyerOrders(
            Integer buyerId,
            Collection<OrderStatus> statuses,
            String productKeyword,
            String sellerKeyword,
            Pageable pageable
    );

    @Query("SELECT o.status AS status, COUNT(o) AS count FROM Order o WHERE o.buyer.userId = :buyerId GROUP BY o.status")
    List<OrderStatusCount> countBuyerOrdersByStatus(Integer buyerId);

    @Query("""
            SELECT o FROM Order o
            WHERE o.sellerCompany.companyId = :companyId
              AND o.status IN :statuses
              AND (:keyword IS NULL OR o.orderNo LIKE CONCAT('%', :keyword, '%') OR EXISTS (
                    SELECT 1 FROM OrderItem oi
                    WHERE oi.order = o AND oi.productName LIKE CONCAT('%', :keyword, '%')))
            """)
    Page<Order> searchSellerCompanyOrders(
            Integer companyId,
            Collection<OrderStatus> statuses,
            String keyword,
            Pageable pageable
    );

    // 직원은 자기에게 배정된 항목이 있는 주문만 본다
    @Query("""
            SELECT o FROM Order o
            WHERE EXISTS (SELECT 1 FROM OrderItem mine WHERE mine.order = o AND mine.assignedUser.userId = :userId)
              AND o.status IN :statuses
              AND (:keyword IS NULL OR o.orderNo LIKE CONCAT('%', :keyword, '%') OR EXISTS (
                    SELECT 1 FROM OrderItem oi
                    WHERE oi.order = o AND oi.productName LIKE CONCAT('%', :keyword, '%')))
            """)
    Page<Order> searchAssignedOrders(
            Integer userId,
            Collection<OrderStatus> statuses,
            String keyword,
            Pageable pageable
    );

    @Query("SELECT o.status AS status, COUNT(o) AS count FROM Order o WHERE o.sellerCompany.companyId = :companyId GROUP BY o.status")
    List<OrderStatusCount> countSellerCompanyOrdersByStatus(Integer companyId);

    @Query("""
            SELECT o.status AS status, COUNT(o) AS count FROM Order o
            WHERE EXISTS (SELECT 1 FROM OrderItem mine WHERE mine.order = o AND mine.assignedUser.userId = :userId)
            GROUP BY o.status
            """)
    List<OrderStatusCount> countAssignedOrdersByStatus(Integer userId);

    List<Order> findBySellerCompany_CompanyIdAndStatusIn(Integer companyId, Collection<OrderStatus> statuses);

    @Query("""
            SELECT o FROM Order o
            WHERE EXISTS (SELECT 1 FROM OrderItem mine WHERE mine.order = o AND mine.assignedUser.userId = :userId)
              AND o.status IN :statuses
            """)
    List<Order> findAssignedOrdersByStatusIn(Integer userId, Collection<OrderStatus> statuses);

    Optional<Order> findByOrderIdAndBuyer_UserId(Integer orderId, Integer userId);

    // 취소용: 동시에 취소돼 재고가 두 번 복구되지 않게 행을 잠근다
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.orderId = :orderId AND o.buyer.userId = :userId")
    Optional<Order> findForCancel(
            @org.springframework.data.repository.query.Param("orderId") Integer orderId,
            @org.springframework.data.repository.query.Param("userId") Integer userId
    );

    Optional<Order>
    findFirstByContract_ContractIdAndBuyer_UserIdAndStatusOrderByCreatedAtDesc(
            Integer contractId,
            Integer buyerId,
            OrderStatus status
    );

    List<Order> findByOrderIdInAndBuyer_UserId(List<Integer> orderIds, Integer userId);


    @Query("""
    select count(o) > 0
    from Order o
    where o.quote.quoteId = :quoteId
      and o.buyer.userId = :buyerId
      and o.isSample = true
      and o.status in :statuses
    """)
    boolean existsActiveSampleOrder(
            @Param("quoteId") Integer quoteId,
            @Param("buyerId") Integer buyerId,
            @Param("statuses") List<OrderStatus> statuses
    );

    @Query("""
    select count(o) > 0
    from Order o
    where o.contract.contractId = :contractId
      and o.buyer.userId = :buyerId
      and o.isSample = false
      and o.status in :statuses
    """)
    boolean existsActiveContractOrder(
            @Param("contractId") Integer contractId,
            @Param("buyerId") Integer buyerId,
            @Param("statuses") List<OrderStatus> statuses
    );

    @Query("""
    select o from Order o
    where o.contract.contractId in :contractIds
      and o.buyer.userId = :buyerId
      and o.isSample = false
      and o.status in :statuses
    order by o.createdAt desc
    """)
    List<Order> findActiveContractOrders(
            @Param("contractIds") Collection<Integer> contractIds,
            @Param("buyerId") Integer buyerId,
            @Param("statuses") List<OrderStatus> statuses
    );

    // 결제 승인 전후로 주문 행을 잠가 자동 취소와 겹치지 않게 한다
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.orderNo IN :orderNos AND o.buyer.userId = :buyerId ORDER BY o.orderId")
    List<Order> findForPayment(@Param("orderNos") List<String> orderNos, @Param("buyerId") Integer buyerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.orderNo IN :orderNos ORDER BY o.orderId")
    List<Order> findForPayment(@Param("orderNos") List<String> orderNos);

    @EntityGraph(attributePaths = "quote")
    boolean existsByQuote_QuoteIdAndBuyer_UserIdAndIsSampleTrue(Integer quoteId, Integer buyerUserId);

    List<Order> findByQuote_QuoteIdInAndBuyer_UserIdAndIsSampleTrueOrderByCreatedAtDesc(
            List<Integer> quoteIds,
            Integer buyerId
    );

    // 바이어 견적 목록에서 "이미 본주문 결제까지 끝난 계약인지"를 판단해 결제 버튼을
    // 계속 노출하지 않도록 하기 위함 (샘플 주문 조회와 동일한 패턴).
    @EntityGraph(attributePaths = "quote")
    List<Order> findByQuote_QuoteIdInAndBuyer_UserIdAndIsSampleFalseOrderByCreatedAtDesc(
            List<Integer> quoteIds,
            Integer buyerId
    );

    // 협의 목록 화면에서 "이 협의 건으로 샘플 주문이 이미 생성됐는지"를 배지/링크로 보여주기 위해
    // 바이어 제한 없이 quoteId 목록으로 샘플 주문을 한 번에 조회한다.
    @EntityGraph(attributePaths = "quote")
    List<Order> findByQuote_QuoteIdInAndIsSampleTrueOrderByCreatedAtDesc(
            List<Integer> quoteIds
    );

    Optional<Order> findOneByOrderId(Integer orderId);

    List<Order> findByOrderNoIn(List<String> orderNos);

    // 여러 OrderStatus 조건(IN)에 맞는 주문 최신 5개 조회 (Limit 5)
    @Query("""
            
                    SELECT o FROM Order o
                    JOIN FETCH o.buyer b
                    JOIN FETCH o.sellerCompany c
                    WHERE b.company.companyId = :buyerCompanyId
              AND o.status IN :statuses
              AND (:role = 'PRESIDENT' OR b.userId = :userId)
                    ORDER BY o.createdAt DESC
            """)
    List<Order> findTop5BuyerOrders(
            @Param("buyerCompanyId") Integer buyerCompanyId,
            @Param("statuses") Collection<OrderStatus> statuses,
            @Param("userId") Integer userId,
            @Param("role") String role,
            Pageable pageable
    );

    // 여러 OrderStatus 조건(IN)에 맞는 주문의 전체 총 건수 조회
    @Query("""
            
                    SELECT COUNT(o) FROM Order o
            JOIN o.buyer b
            WHERE b.company.companyId = :buyerCompanyId
              AND (:role = 'PRESIDENT' OR b.userId = :userId)
              AND o.status IN :statuses
            """)
    long countAllBuyerOrders(
            @Param("buyerCompanyId") Integer buyerCompanyId,
            @Param("statuses") Collection<OrderStatus> statuses,
            @Param("userId") Integer userId,
            @Param("role") String role
    );

    // 임박 주문
    @Query("""
            SELECT o FROM Order o
            JOIN FETCH o.buyer b
            LEFT JOIN FETCH o.sellerCompany c
            WHERE b.userId = :buyerId
              AND o.status IN :statuses
              AND o.deliveredAt <= :urgentThresholdDate
            ORDER BY o.deliveredAt ASC
            """)
    List<Order> findTop5UrgentReceipts(
            @Param("buyerId") Integer buyerId,
            @Param("statuses") Collection<OrderStatus> statuses,
            @Param("urgentThresholdDate") LocalDateTime urgentThresholdDate,
            Pageable pageable
    );

    // [셀러 4, 5, 7] 주문 및 정산 내역 조회 (회사 ID 기준)
    @Query("""
            SELECT o FROM Order o
            JOIN FETCH o.buyer b
            WHERE o.sellerCompany.companyId = :sellerCompanyId
              AND o.status IN :statuses
            ORDER BY o.createdAt DESC
            """)
    List<Order> findTop5SellerOrders(
            @Param("sellerCompanyId") Integer sellerCompanyId,
            @Param("statuses") Collection<OrderStatus> statuses,
            Pageable pageable
    );

    @Query("select o.orderId as orderId, c.deliveryDate as deliveryDate from Order o join o.contract c where o.orderId in :orderIds")
    List<ContractDeliveryDate> findContractDeliveryDates(Collection<Integer> orderIds);

    interface ContractDeliveryDate {
        Integer getOrderId();

        LocalDate getDeliveryDate();
    }

    interface OrderStatusCount {
        OrderStatus getStatus();

        long getCount();

        static Map<OrderStatus, Long> toMap(List<OrderStatusCount> counts) {
            Map<OrderStatus, Long> byStatus = new EnumMap<>(OrderStatus.class);
            counts.forEach(count -> byStatus.put(count.getStatus(), count.getCount()));
            return byStatus;
        }
    }
}
