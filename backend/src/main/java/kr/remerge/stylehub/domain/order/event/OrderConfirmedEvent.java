package kr.remerge.stylehub.domain.order.event;

public record OrderConfirmedEvent(Integer orderId, String orderNo, Integer sellerCompanyId) {

    public static final String TOPIC = "order.confirmed";
}
