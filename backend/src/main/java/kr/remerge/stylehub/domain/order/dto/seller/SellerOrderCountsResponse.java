package kr.remerge.stylehub.domain.order.dto.seller;

import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;

import java.util.Map;

public record SellerOrderCountsResponse(
        long total,
        Map<OrderStatus, Long> byStatus,
        long overdue
) {
}
