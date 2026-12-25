package kr.remerge.stylehub.domain.contract.pdf;

import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.DashedBorder;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Image;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.element.Text;
import com.itextpdf.layout.properties.BorderRadius;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.VerticalAlignment;
import kr.remerge.stylehub.domain.contract.entity.Contract;
import kr.remerge.stylehub.domain.contract.entity.ContractItem;
import kr.remerge.stylehub.domain.contract.entity.ContractSignature;
import kr.remerge.stylehub.domain.contract.enumtype.SignerRole;
import kr.remerge.stylehub.global.pdf.PdfDocumentGenerator;
import kr.remerge.stylehub.global.pdf.PdfStyle.ItemRow;
import kr.remerge.stylehub.global.pdf.PdfStyle.Pair;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import static kr.remerge.stylehub.global.pdf.PdfStyle.*;

@Component
@RequiredArgsConstructor
public class ContractPdfGenerator {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy.MM.dd");
    private static final DateTimeFormatter LONG_DATE = DateTimeFormatter.ofPattern("yyyy년 M월 d일");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy.MM.dd HH:mm");

    private final PdfDocumentGenerator pdfDocumentGenerator;

    public byte[] generate(
            Contract contract,
            List<ContractItem> items,
            List<ContractSignature> signatures
    ) {
        return pdfDocumentGenerator.generate(document -> {
            document.setMargins(36, 50, 46, 50);
            addContractContent(document, contract, items);
            addSignatures(document,
                    signedCell("구매자", contract.getBuyerCompanyName(), findSignature(signatures, SignerRole.BUYER)),
                    signedCell("판매자", contract.getSellerCompanyName(), findSignature(signatures, SignerRole.SELLER)));
            addHash(document, contract.getContractHash());
            footer(document, "StyleHub 전자계약 · " + contract.getContractNo());
        });
    }

    public byte[] generatePreview(
            Contract contract,
            List<ContractItem> items,
            String signatureText,
            String signatureImageUrl
    ) {
        return pdfDocumentGenerator.generate(document -> {
            document.setMargins(36, 50, 46, 50);
            addPreviewNotice(document);
            addContractContent(document, contract, items);
            Cell seller = signatureText != null && signatureImageUrl != null
                    ? previewCell("판매자", contract.getSellerCompanyName(), signatureText, signatureImageUrl)
                    : pendingCell("판매자", contract.getSellerCompanyName(), "서명 전");
            addSignatures(document,
                    pendingCell("구매자", contract.getBuyerCompanyName(), "서명 대기"),
                    seller);
            footer(document, "StyleHub 전자계약 미리보기 · " + contract.getContractNo());
        });
    }

    public byte[] generateBuyerPreview(
            Contract contract,
            List<ContractItem> items,
            ContractSignature sellerSignature,
            String buyerSignatureText,
            String buyerSignatureImageUrl
    ) {
        return pdfDocumentGenerator.generate(document -> {
            document.setMargins(36, 50, 46, 50);
            addPreviewNotice(document);
            addContractContent(document, contract, items);
            addSignatures(document,
                    previewCell("구매자", contract.getBuyerCompanyName(), buyerSignatureText, buyerSignatureImageUrl),
                    signedCell("판매자", contract.getSellerCompanyName(), sellerSignature));
            footer(document, "StyleHub 전자계약 미리보기 · " + contract.getContractNo());
        });
    }

    private void addPreviewNotice(Document document) {
        document.add(new Table(1).useAllAvailableWidth().setMarginBottom(14).addCell(new Cell()
                .setBorder(Border.NO_BORDER)
                .setBorderRadius(new BorderRadius(4))
                .setBackgroundColor(BLUE_SOFT)
                .setPadding(8)
                .add(text("미리보기 문서 · 판매자 발송 전에는 효력이 없습니다.", BLUE_DARK, 8.5f)
                        .simulateBold().setTextAlignment(TextAlignment.CENTER))));
    }

    private void addContractContent(Document document, Contract contract, List<ContractItem> items) {
        header(document, "상품 공급 계약서", 3, List.of(
                new Pair("계약번호", contract.getContractNo()),
                new Pair("계약일", contract.getCreatedAt() == null ? null : contract.getCreatedAt().format(DATE)),
                new Pair("관련 견적", contract.getQuote().getQuoteNo())
        ));

        document.add(new Paragraph()
                .add(new Text("구매자 "))
                .add(new Text(dash(contract.getBuyerCompanyName())).simulateBold().setFontColor(INK))
                .add(new Text("(이하 \"구매자\")과 판매자 "))
                .add(new Text(dash(contract.getSellerCompanyName())).simulateBold().setFontColor(INK))
                .add(new Text("(이하 \"판매자\")은 아래 상품 공급에 관해 다음과 같이 계약합니다."))
                .setFontSize(9.5f).setFontColor(TEXT).setMultipliedLeading(1.6f)
                .setMarginTop(12).setMarginBottom(0));

        int totalQuantity = items.stream().mapToInt(item -> item.getQuantity() == null ? 0 : item.getQuantity()).sum();
        totalBand(document, "총 계약 금액", won(contract.getContractAmount()), List.of(
                new Pair("납품 기한", contract.getDeliveryDate() == null ? null : contract.getDeliveryDate().format(DATE)),
                new Pair("총 수량", number(totalQuantity) + "개")
        ));

        sectionTitle(document, "계약 품목");
        long shippingFee = contract.getShippingFee() == null ? 0L : contract.getShippingFee();
        itemTable(document,
                items.stream().map(item -> new ItemRow(item.getProductName(), item.getOptionSummary(),
                        item.getQuantity(), item.getUnitPrice(), item.getTotalPrice())).toList(),
                contract.getContractAmount() - shippingFee, shippingFee, "총 계약 금액", contract.getContractAmount());

        addTerms(document, contract, shippingFee);
    }

    private void addTerms(Document document, Contract contract, long shippingFee) {
        sectionTitle(document, "계약 조건");

        List<Pair> terms = new ArrayList<>();
        terms.add(new Pair("납품", "판매자는 "
                + (contract.getDeliveryDate() == null ? "약정한 날" : contract.getDeliveryDate().format(LONG_DATE))
                + "까지 계약 상품을 납품합니다."));
        terms.add(new Pair("대금 지급", contract.getPaymentTerms()));
        terms.add(new Pair("반품·교환", contract.getReturnPolicy()));
        if (contract.getSpecialTerms() != null && !contract.getSpecialTerms().isBlank()) {
            terms.add(new Pair("특약", contract.getSpecialTerms()));
        }
        terms.add(new Pair("배송비", "배송비는 " + won(shippingFee) + "입니다."));

        Table table = new Table(UnitValue.createPercentArray(new float[]{1, 9})).useAllAvailableWidth();
        for (int i = 0; i < terms.size(); i++) {
            table.addCell(new Cell().setBorder(Border.NO_BORDER).setBorderBottom(new SolidBorder(LINE, 0.6f))
                    .setPaddings(5, 4, 5, 0)
                    .add(text("제" + (i + 1) + "조", BLUE_DARK, 9).simulateBold()));
            table.addCell(new Cell().setBorder(Border.NO_BORDER).setBorderBottom(new SolidBorder(LINE, 0.6f))
                    .setPaddings(5, 0, 5, 0)
                    .add(new Paragraph()
                            .add(new Text(terms.get(i).label()).simulateBold().setFontColor(INK))
                            .add(new Text("  ·  " + dash(terms.get(i).value())).setFontColor(TEXT))
                            .setFontSize(9).setMargin(0).setMultipliedLeading(1.45f)));
        }
        document.add(table);
    }

    private void addSignatures(Document document, Cell buyer, Cell seller) {
        Table table = new Table(UnitValue.createPercentArray(new float[]{1, 0.05f, 1}))
                .useAllAvailableWidth().setMarginTop(12).setKeepTogether(true);
        table.addCell(plain().add(box(buyer)));
        table.addCell(plain());
        table.addCell(plain().add(box(seller)));
        document.add(table);
    }

    private Table box(Cell content) {
        return new Table(1).useAllAvailableWidth().addCell(content
                .setBorder(new SolidBorder(LINE_STRONG, 0.7f))
                .setBorderRadius(new BorderRadius(6))
                .setPaddings(9, 14, 9, 14));
    }

    private Cell signedCell(String role, String companyName, ContractSignature signature) {
        Cell cell = new Cell();
        cell.add(roleLine(role, "서명 완료", true));
        cell.add(companyLine(companyName));
        cell.add(signatureArea(imageOf(signature.getSignatureImageUrl(), role)));
        cell.add(signerInfo(signature.getSignatureText(),
                signature.getSignedAt() == null ? null : signature.getSignedAt().format(DATE_TIME)));
        return cell;
    }

    private Cell previewCell(String role, String companyName, String signatureText, String signatureImageUrl) {
        Cell cell = new Cell();
        cell.add(roleLine(role, "서명 미리보기", false));
        cell.add(companyLine(companyName));
        cell.add(signatureArea(imageOf(signatureImageUrl, role)));
        cell.add(signerInfo(signatureText, null));
        return cell;
    }

    private Cell pendingCell(String role, String companyName, String status) {
        Cell cell = new Cell();
        cell.add(roleLine(role, status, false));
        cell.add(companyLine(companyName));
        cell.add(signatureArea(text("서명 전", FAINT, 8.5f)));
        cell.add(signerInfo(null, null));
        return cell;
    }

    private Table roleLine(String role, String status, boolean done) {
        Table line = new Table(UnitValue.createPercentArray(new float[]{1, 1})).useAllAvailableWidth();
        line.addCell(plain().setVerticalAlignment(VerticalAlignment.MIDDLE)
                .add(small(role, BLUE_DARK).simulateBold().setCharacterSpacing(1)));
        line.addCell(badge(status, done));
        return line;
    }

    private Paragraph companyLine(String companyName) {
        return text(dash(companyName), INK, 11).simulateBold().setMarginTop(4);
    }

    private Table signatureArea(Image image) {
        return signatureArea(signatureCell().add(image));
    }

    private Table signatureArea(Paragraph placeholder) {
        return signatureArea(signatureCell().add(placeholder));
    }

    private Table signatureArea(Cell cell) {
        return new Table(1).useAllAvailableWidth().setMarginTop(2).setMarginBottom(5).addCell(cell);
    }

    private Cell signatureCell() {
        return new Cell().setBorder(Border.NO_BORDER)
                .setBorderBottom(new DashedBorder(LINE_STRONG, 0.7f))
                .setHeight(44).setPadding(0).setPaddingBottom(4)
                .setVerticalAlignment(VerticalAlignment.MIDDLE);
    }

    private Table signerInfo(String signer, String signedAt) {
        Table info = new Table(UnitValue.createPercentArray(new float[]{1, 2.6f})).useAllAvailableWidth();
        info.addCell(plain().add(text("서명자", MUTED, 8)));
        info.addCell(plain().add(text(dash(signer), INK, 8.5f)));
        info.addCell(plain().setPaddingTop(1).add(text("서명일시", MUTED, 8)));
        info.addCell(plain().setPaddingTop(1).add(text(dash(signedAt), INK, 8.5f)));
        return info;
    }

    private Image imageOf(String signatureImageUrl, String role) {
        try {
            return new Image(ImageDataFactory.create(signatureImageUrl)).setMaxWidth(130).setMaxHeight(40);
        } catch (Exception exception) {
            throw new IllegalStateException(role + " 서명 이미지를 불러오지 못했습니다.", exception);
        }
    }

    private void addHash(Document document, String hash) {
        if (hash == null || hash.isBlank()) {
            return;
        }
        String shortHash = hash.length() > 24 ? hash.substring(0, 16) + " … " + hash.substring(hash.length() - 8) : hash;
        document.add(new Table(1).useAllAvailableWidth().setMarginTop(8).addCell(new Cell()
                .setBorder(Border.NO_BORDER)
                .setBorderRadius(new BorderRadius(4))
                .setBackgroundColor(SURFACE)
                .setPaddings(7, 10, 7, 10)
                .add(text("문서 확인값(SHA-256) " + shortHash + "  ·  서명할 때의 계약 내용과 같은지 확인하는 값이에요.", MUTED, 7.5f))));
    }

    private ContractSignature findSignature(List<ContractSignature> signatures, SignerRole signerRole) {
        return signatures.stream()
                .filter(signature -> signature.getSignerRole() == signerRole)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(signerRole + " 서명 정보가 없습니다."));
    }
}
