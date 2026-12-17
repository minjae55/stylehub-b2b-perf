package kr.remerge.stylehub.domain.order.service;

import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;

final class ShipDeadlines {

    static final int DEFAULT_SHIP_LEAD_DAYS = 2;

    private ShipDeadlines() {
    }

    static LocalDate of(LocalDateTime paidAt, LocalDate contractDeliveryDate, Integer shipLeadDays) {
        if (paidAt == null) {
            return null;
        }
        if (contractDeliveryDate != null) {
            return contractDeliveryDate;
        }
        return addBusinessDays(paidAt.toLocalDate(), shipLeadDays != null ? shipLeadDays : DEFAULT_SHIP_LEAD_DAYS);
    }

    static boolean isOverdue(OrderStatus status, LocalDate deadline, LocalDate today) {
        boolean notShipped = status == OrderStatus.CONFIRMED || status == OrderStatus.PREPARING;
        return notShipped && deadline != null && today.isAfter(deadline);
    }

    private static LocalDate addBusinessDays(LocalDate from, int days) {
        LocalDate date = from;
        int added = 0;
        while (added < days) {
            date = date.plusDays(1);
            if (date.getDayOfWeek() != DayOfWeek.SATURDAY && date.getDayOfWeek() != DayOfWeek.SUNDAY) {
                added++;
            }
        }
        return date;
    }
}
