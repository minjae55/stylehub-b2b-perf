package kr.remerge.stylehub.domain.quote.pdf;

import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.element.Text;
import com.itextpdf.layout.properties.BorderRadius;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import kr.remerge.stylehub.domain.quote.constant.QuoteStatusCode;
import kr.remerge.stylehub.domain.quote.dto.QuoteDetailResponse;
import kr.remerge.stylehub.domain.quote.dto.QuoteItemResponse;
import kr.remerge.stylehub.global.pdf.PdfDocumentGenerator;
import kr.remerge.stylehub.global.pdf.PdfStyle;
import kr.remerge.stylehub.global.pdf.PdfStyle.ItemRow;
import kr.remerge.stylehub.global.pdf.PdfStyle.Pair;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

import static kr.remerge.stylehub.global.pdf.PdfStyle.*;

@Component
@RequiredArgsConstructor
public class QuotePdfGenerator {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy.MM.dd");

    private static final Map<String, String> STATUS_LABELS = Map.of(
            QuoteStatusCode.SUBMITTED, "제출됨",
            QuoteStatusCode.NEGOTIATING, "협의 중",
            QuoteStatusCode.SAMPLE_REQUESTED, "샘플 요청",
            QuoteStatusCode.APPROVED, "승인됨",
            QuoteStatusCode.REJECTED, "거절됨",
            QuoteStatusCode.EXPIRED, "기한 만료",
            QuoteStatusCode.NOT_SELECTED, "미선정",
            QuoteStatusCode.SUPERSEDED, "새 버전으로 대체됨"
    );

    private final PdfDocumentGenerator pdfDocumentGenerator;

    public byte[] generate(QuoteDetailResponse quote, QuotePdfParty supplier, QuotePdfParty receiver) {
        return pdfDocumentGenerator.generate(document -> {
            document.setMargins(36, 50, 46, 50);

            header(document, "견 적 서", 6, List.of(
                    new Pair("견적번호", quote.quoteNo()),
                    new Pair("제출일", format(quote.submittedAt())),
                    new Pair("유효기한", format(quote.validUntil())),
                    new Pair("소싱 요청", "#" + quote.sourcingRequestId())
            ));

            document.add(new Paragraph()
                    .add(new Text(dash(receiver.companyName()) + " 귀하").setFontSize(13).simulateBold().setFontColor(INK))
                    .add(new Text("   아래와 같이 견적합니다.").setFontSize(9).setFontColor(MUTED))
                    .setMarginTop(12).setMarginBottom(8));

            addParties(document, supplier, receiver);

            totalBand(document, "최종 견적 금액", won(quote.totalAmount()), List.of(
                    new Pair("예상 출고", quote.leadTimeDays() == null ? null : quote.leadTimeDays() + "일"),
                    new Pair("샘플", Boolean.TRUE.equals(quote.sampleAvailable()) ? "제공 가능" : "제공 안 함")
            ));

            sectionTitle(document, "품목");
            itemTable(document, quote.items().stream().map(item -> toRow(quote, item)).toList(),
                    quote.subtotalAmount(), quote.shippingFee(), "합계", quote.totalAmount());

            sectionTitle(document, "공급 조건");
            grid(document, List.of(
                    new Pair("브랜드", quote.brandName()),
                    new Pair("소재", quote.material()),
                    new Pair("배송사", quote.deliveryCompany()),
                    new Pair("상태", STATUS_LABELS.getOrDefault(quote.status(), quote.status()))
            ));

            if (quote.sellerMemo() != null && !quote.sellerMemo().isBlank()) {
                sectionTitle(document, "공급자 메모");
                note(document, quote.sellerMemo());
            }

            document.add(new Paragraph()
                    .add(new Text("공급자  ").setFontColor(MUTED))
                    .add(new Text(dash(supplier.companyName())).simulateBold().setFontColor(INK))
                    .add(new Text("  대표 " + dash(supplier.representativeName()) + "  (인)").setFontColor(INK))
                    .setFontSize(10).setTextAlignment(TextAlignment.RIGHT).setMarginTop(16));

            footer(document, "StyleHub에서 발행한 견적서 · " + quote.quoteNo());
        });
    }

    private void addParties(Document document, QuotePdfParty supplier, QuotePdfParty receiver) {
        Table parties = new Table(UnitValue.createPercentArray(new float[]{1, 0.06f, 1})).useAllAvailableWidth();
        parties.addCell(plain().add(partyBox("공급자", List.of(
                new Pair("상호", supplier.companyName()),
                new Pair("대표자", supplier.representativeName()),
                new Pair("사업자번호", supplier.businessNumber()),
                new Pair("연락처", supplier.phone())
        ))));
        parties.addCell(plain());
        parties.addCell(plain().add(partyBox("수신자", List.of(
                new Pair("상호", receiver.companyName()),
                new Pair("담당자", receiver.contactName()),
                new Pair("사업자번호", receiver.businessNumber()),
                new Pair("연락처", receiver.phone())
        ))));
        document.add(parties);
    }

    private Table partyBox(String title, List<Pair> rows) {
        Table inner = new Table(UnitValue.createPercentArray(new float[]{1, 2.4f})).useAllAvailableWidth();
        inner.addCell(new Cell(1, 2).setBorder(Border.NO_BORDER).setBackgroundColor(BLUE_SOFT)
                .setPaddings(5, 10, 5, 10).add(small(title, BLUE_DARK).simulateBold().setCharacterSpacing(1)));
        for (int i = 0; i < rows.size(); i++) {
            float top = i == 0 ? 6 : 1;
            float bottom = i == rows.size() - 1 ? 6 : 1;
            inner.addCell(new Cell().setBorder(Border.NO_BORDER).setPaddings(top, 10, bottom, 10)
                    .add(text(rows.get(i).label(), MUTED, 8.5f)));
            inner.addCell(new Cell().setBorder(Border.NO_BORDER).setPaddings(top, 10, bottom, 10)
                    .add(text(dash(rows.get(i).value()), INK, 9)));
        }
        return new Table(1).useAllAvailableWidth().addCell(new Cell()
                .setBorder(new SolidBorder(LINE, 0.7f))
                .setBorderRadius(new BorderRadius(4))
                .setPadding(0)
                .add(inner));
    }

    private ItemRow toRow(QuoteDetailResponse quote, QuoteItemResponse item) {
        String option = Boolean.TRUE.equals(item.isSample())
                ? "[샘플] " + dash(item.optionSummary())
                : item.optionSummary();
        return new ItemRow(quote.productName(), option, item.quantity(), item.unitPrice(), item.totalPrice());
    }

    private String format(java.time.LocalDateTime value) {
        return value == null ? null : value.format(DATE);
    }
}
