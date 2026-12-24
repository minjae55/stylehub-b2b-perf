package kr.remerge.stylehub.domain.order.controller;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

final class OrderPaging {

    static final int MAX_SIZE = 100;

    private OrderPaging() {
    }

    static Pageable latestFirst(int page, int size) {
        return PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_SIZE),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("orderId"))
        );
    }
}
