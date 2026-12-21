package kr.remerge.stylehub.domain.order.service;

import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class ShipDeadlinesTest {

    private static final LocalDateTime WEDNESDAY = LocalDateTime.of(2026, 12, 16, 15, 0);
    private static final LocalDateTime FRIDAY = LocalDateTime.of(2026, 12, 18, 15, 0);

    @Test
    void 결제_전이면_기한이_없다() {
        assertThat(ShipDeadlines.of(null, null, 2)).isNull();
    }

    @Test
    void 결제일부터_판매사_출고_소요일만큼_영업일을_더한다() {
        assertThat(ShipDeadlines.of(WEDNESDAY, null, 2)).isEqualTo(LocalDate.of(2026, 12, 18));
    }

    @Test
    void 주말은_세지_않는다() {
        assertThat(ShipDeadlines.of(FRIDAY, null, 1)).isEqualTo(LocalDate.of(2026, 12, 21));
    }

    @Test
    void 판매사_출고_소요일이_없으면_2영업일() {
        assertThat(ShipDeadlines.of(WEDNESDAY, null, null)).isEqualTo(LocalDate.of(2026, 12, 18));
    }

    @Test
    void 계약_주문은_계약_납기일을_따른다() {
        LocalDate deliveryDate = LocalDate.of(2027, 1, 15);
        assertThat(ShipDeadlines.of(WEDNESDAY, deliveryDate, 2)).isEqualTo(deliveryDate);
    }

    @Test
    void 기한_당일은_경과가_아니다() {
        LocalDate deadline = LocalDate.of(2026, 12, 18);
        assertThat(ShipDeadlines.isOverdue(OrderStatus.CONFIRMED, deadline, deadline)).isFalse();
        assertThat(ShipDeadlines.isOverdue(OrderStatus.PREPARING, deadline, deadline.plusDays(1))).isTrue();
    }

    @Test
    void 출고했거나_기한이_없으면_경과가_아니다() {
        LocalDate deadline = LocalDate.of(2026, 12, 18);
        assertThat(ShipDeadlines.isOverdue(OrderStatus.SHIPPED, deadline, deadline.plusDays(3))).isFalse();
        assertThat(ShipDeadlines.isOverdue(OrderStatus.PENDING, null, deadline.plusDays(3))).isFalse();
    }
}
