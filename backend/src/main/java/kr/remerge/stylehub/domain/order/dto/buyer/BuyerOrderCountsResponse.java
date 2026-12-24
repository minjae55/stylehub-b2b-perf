package kr.remerge.stylehub.domain.order.dto.buyer;

import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;

import java.util.Map;

public record BuyerOrderCountsResponse(
        long total,
        Map<OrderStatus, Long> byStatus
) {
}
