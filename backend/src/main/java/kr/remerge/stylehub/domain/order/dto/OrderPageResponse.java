package kr.remerge.stylehub.domain.order.dto;

import org.springframework.data.domain.Page;

import java.util.List;

public record OrderPageResponse<T>(
        List<T> items,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean hasNext
) {
    public static <T> OrderPageResponse<T> of(Page<?> page, List<T> items) {
        return new OrderPageResponse<>(
                items,
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.hasNext()
        );
    }
}
