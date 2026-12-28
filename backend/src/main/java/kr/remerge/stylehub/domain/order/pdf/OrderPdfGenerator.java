package kr.remerge.stylehub.domain.order.pdf;

import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Text;
import kr.remerge.stylehub.domain.order.dto.buyer.BuyerOrderDetailItemResponse;
import kr.remerge.stylehub.domain.order.dto.buyer.BuyerOrderDetailResponse;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.enumtype.OrderType;
import kr.remerge.stylehub.domain.order.enumtype.PaymentMethod;
import kr.remerge.stylehub.global.pdf.PdfDocumentGenerator;
import kr.remerge.stylehub.global.pdf.PdfStyle.ItemRow;
import kr.remerge.stylehub.global.pdf.PdfStyle.Pair;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static kr.remerge.stylehub.global.pdf.PdfStyle.*;

// 바이어가 내려받는 구매 확인용 요약본. 법적 효력이 있는 계약서와 달리 서명·해시 없이 요청할 때마다 만든다
@Component
@RequiredArgsConstructor
public class OrderPdfGenerator {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy.MM.dd");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy.MM.dd HH:mm");

    private final PdfDocumentGenerator pdfDocumentGenerator;

    public byte[] generate(BuyerOrderDetailResponse order) {
        return pdfDocumentGenerator.generate(document -> {
            document.setMargins(36, 50, 46, 50);

            header(document, "주 문 내 역 서", 4, List.of(
                    new Pair("주문번호", order.orderNo()),
                    new Pair("주문일", format(order.createdAt(), DATE)),
                    new Pair("주문 상태", statusLabel(order.orderStatus())),
                    new Pair("주문 유형", typeLabel(order))
            ));

            document.add(new Paragraph()
                    .add(new Text(dash(order.buyerName()) + " 님").setFontSize(13).simulateBold().setFontColor(INK))
                    .add(new Text("   아래와 같이 주문 내역을 확인합니다.").setFontSize(9).setFontColor(MUTED))
                    .setMarginTop(12).setMarginBottom(8));

            parties(document, "판매자", List.of(
                    new Pair("상호", order.sellerCompanyName() == null ? "계약 체결 후 공개" : order.sellerCompanyName()),
                    new Pair("주문일시", format(order.createdAt(), DATE_TIME))
            ), "배송지", List.of(
                    new Pair("받는 분", order.receiverName()),
                    new Pair("연락처", order.receiverPhone()),
                    new Pair("주소", address(order)),
                    new Pair("요청사항", order.receiverMemo())
            ));

            totalBand(document, "총 결제 금액", won(order.totalAmount()), List.of(
                    new Pair("상품", quantitySummary(order.items())),
                    new Pair("결제 방식", paymentLabel(order.paymentMethod()))
            ));

            sectionTitle(document, "주문 상품");
            itemTable(document, order.items().stream().map(this::toRow).toList(),
                    order.subtotalAmount(), order.shippingFee(), "총 결제 금액", order.totalAmount());

            sectionTitle(document, "배송 정보");
            grid(document, List.of(
                    new Pair("택배사", order.carrier()),
                    new Pair("송장번호", order.trackingNumber()),
                    new Pair("배송 완료", format(order.deliveredAt(), DATE_TIME)),
                    new Pair("주문 상태", statusLabel(order.orderStatus()))
            ));

            sectionTitle(document, "안내");
            note(document, "본 문서는 구매 확인용 요약본이며, 세금계산서 등 법적 증빙 문서가 아닙니다.");

            footer(document, "StyleHub에서 발행한 주문 내역서 · " + order.orderNo());
        });
    }

    private ItemRow toRow(BuyerOrderDetailItemResponse item) {
        String option = Stream.of(item.brandName(), item.optionSummary())
                .filter(value -> value != null && !value.isBlank())
                .collect(Collectors.joining(" · "));
        return new ItemRow(item.productName(), option, item.quantity(), item.unitPrice(), item.totalPrice());
    }

    static String quantitySummary(List<BuyerOrderDetailItemResponse> items) {
        int quantity = items.stream().mapToInt(item -> item.quantity() == null ? 0 : item.quantity()).sum();
        return items.size() + "종 · " + number(quantity) + "개";
    }

    private String address(BuyerOrderDetailResponse order) {
        String value = Stream.of(
                        order.receiverZipcode() == null || order.receiverZipcode().isBlank() ? null : "(" + order.receiverZipcode() + ")",
                        order.receiverAddress(),
                        order.receiverAddressDetail())
                .filter(part -> part != null && !part.isBlank())
                .collect(Collectors.joining(" "));
        return value.isBlank() ? null : value;
    }

    static String statusLabel(OrderStatus status) {
        if (status == null) {
            return null;
        }
        return switch (status) {
            case PENDING -> "결제 대기";
            case CONFIRMED -> "주문 확정";
            case PREPARING -> "출고 준비";
            case SHIPPED -> "배송 중";
            case DELIVERED -> "배송 완료";
            case COMPLETED -> "거래 완료";
            case DISPUTE -> "이의 제기";
            case CANCELED -> "취소";
            case REFUNDED -> "환불 완료";
        };
    }

    private String typeLabel(BuyerOrderDetailResponse order) {
        if (Boolean.TRUE.equals(order.isSample())) {
            return "샘플 주문";
        }
        OrderType type = order.orderType();
        if (type == null) {
            return null;
        }
        return switch (type) {
            case NORMAL -> "일반 주문";
            case READY -> "기성 소싱";
            case CUSTOM -> "제작 소싱";
        };
    }

    private String paymentLabel(PaymentMethod method) {
        if (method == null) {
            return null;
        }
        return switch (method) {
            case CORP_CARD -> "법인카드";
            case TRANSFER -> "무통장 입금";
        };
    }

    private String format(LocalDateTime value, DateTimeFormatter formatter) {
        return value == null ? null : value.format(formatter);
    }
}
