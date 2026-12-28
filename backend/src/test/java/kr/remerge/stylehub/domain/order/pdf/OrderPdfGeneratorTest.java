package kr.remerge.stylehub.domain.order.pdf;

import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfReader;
import com.itextpdf.kernel.pdf.canvas.parser.PdfTextExtractor;
import kr.remerge.stylehub.domain.order.dto.buyer.BuyerOrderDetailItemResponse;
import kr.remerge.stylehub.domain.order.dto.buyer.BuyerOrderDetailResponse;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.enumtype.OrderType;
import kr.remerge.stylehub.domain.order.enumtype.PaymentMethod;
import kr.remerge.stylehub.global.pdf.KoreanPdfFontProvider;
import kr.remerge.stylehub.global.pdf.PdfDocumentGenerator;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class OrderPdfGeneratorTest {

    private final OrderPdfGenerator generator =
            new OrderPdfGenerator(new PdfDocumentGenerator(new KoreanPdfFontProvider()));

    @Test
    void 견적서와_같은_양식으로_주문_정보와_금액을_적는다() throws Exception {
        byte[] pdf = generator.generate(order("(주)로웬아뜰리에", "CJ대한통운", "6012-3344-8890"));
        Files.write(Path.of("build", "order-receipt-sample.pdf"), pdf);

        String text = extract(pdf);
        assertThat(text).contains("주 문 내 역 서", "ORD-20261228-0001", "한지수 님", "(주)로웬아뜰리에",
                "(04781) 서울특별시 성동구 성수이로", "113 4층", "2종 · 80개", "법인카드", "배송 중",
                "ATELIER ROWEN · 블랙 / M", "1,260,000원", "CJ대한통운", "구매 확인용 요약본", "1 / 1");
    }

    @Test
    void 판매사가_비공개면_계약_체결_후_공개로_적고_빈_배송_정보는_대시로_둔다() throws Exception {
        String text = extract(generator.generate(order(null, null, null)));

        assertThat(text).contains("계약 체결 후 공개").doesNotContain("null");
    }

    @Test
    void 상품_종류와_전체_수량을_요약한다() {
        assertThat(OrderPdfGenerator.quantitySummary(order(null, null, null).items())).isEqualTo("2종 · 80개");
    }

    private BuyerOrderDetailResponse order(String seller, String carrier, String trackingNumber) {
        return new BuyerOrderDetailResponse(1, "ORD-20261228-0001", OrderType.NORMAL, false, OrderStatus.SHIPPED,
                LocalDateTime.of(2026, 12, 28, 10, 30), "한지수", seller, PaymentMethod.CORP_CARD,
                "한지수", "010-2481-3307", "04781", "서울특별시 성동구 성수이로 113", "4층", "부재 시 경비실",
                carrier, trackingNumber, null, 1_250_000L, 0L, 10_000L, 1_260_000L,
                List.of(
                        new BuyerOrderDetailItemResponse(1, "울 블렌드 싱글 코트", "ATELIER ROWEN", "블랙 / M",
                                30, 25_000L, 750_000L, null, 11),
                        new BuyerOrderDetailItemResponse(2, "코튼 셔츠", "MONO DAILY", null,
                                50, 10_000L, 500_000L, null, 12)),
                List.of());
    }

    private String extract(byte[] pdf) throws Exception {
        try (PdfDocument document = new PdfDocument(new PdfReader(new ByteArrayInputStream(pdf)))) {
            StringBuilder text = new StringBuilder();
            for (int page = 1; page <= document.getNumberOfPages(); page++) {
                text.append(PdfTextExtractor.getTextFromPage(document.getPage(page))).append('\n');
            }
            return text.toString();
        }
    }
}
