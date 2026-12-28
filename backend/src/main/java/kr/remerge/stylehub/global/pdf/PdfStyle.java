package kr.remerge.stylehub.global.pdf;

import com.itextpdf.kernel.colors.Color;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.geom.Rectangle;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.element.Text;
import com.itextpdf.layout.properties.BorderRadius;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.VerticalAlignment;

import java.util.List;

// 견적서·계약서·주문 내역서 PDF가 함께 쓰는 머리글·금액 띠·품목 표·꼬리말
public final class PdfStyle {

    public static final DeviceRgb INK = new DeviceRgb(15, 23, 42);
    public static final DeviceRgb TEXT = new DeviceRgb(51, 65, 85);
    public static final DeviceRgb MUTED = new DeviceRgb(100, 116, 139);
    public static final DeviceRgb FAINT = new DeviceRgb(148, 163, 184);
    public static final DeviceRgb BLUE = new DeviceRgb(37, 99, 235);
    public static final DeviceRgb BLUE_DARK = new DeviceRgb(29, 78, 216);
    public static final DeviceRgb BLUE_SOFT = new DeviceRgb(239, 246, 255);
    public static final DeviceRgb LINE = new DeviceRgb(226, 232, 240);
    public static final DeviceRgb LINE_STRONG = new DeviceRgb(203, 213, 225);
    public static final DeviceRgb SURFACE = new DeviceRgb(248, 250, 252);
    public static final DeviceRgb GREEN = new DeviceRgb(21, 128, 61);
    public static final DeviceRgb GREEN_SOFT = new DeviceRgb(220, 252, 231);

    public record Pair(String label, String value) {
    }

    public record ItemRow(String name, String option, Integer quantity, Long unitPrice, Long totalPrice) {
    }

    private PdfStyle() {
    }

    public static void header(Document document, String title, float letterSpacing, List<Pair> meta) {
        Table header = new Table(UnitValue.createPercentArray(new float[]{1.3f, 1})).useAllAvailableWidth();

        header.addCell(plain()
                .setVerticalAlignment(VerticalAlignment.TOP)
                .setPaddingBottom(10)
                .setBorderBottom(new SolidBorder(BLUE_DARK, 1.6f))
                .add(new Paragraph()
                        .add(new Text("Style").setFontColor(INK))
                        .add(new Text("Hub").setFontColor(BLUE))
                        .setFontSize(10).simulateBold().setMargin(0))
                .add(new Paragraph(title)
                        .setFontSize(22).simulateBold().setFontColor(INK)
                        .setCharacterSpacing(letterSpacing).setMarginTop(8)));

        Table metaBox = new Table(UnitValue.createPercentArray(new float[]{1, 1.6f})).useAllAvailableWidth();
        for (int i = 0; i < meta.size(); i++) {
            boolean last = i == meta.size() - 1;
            metaBox.addCell(metaCell(meta.get(i).label(), MUTED, TextAlignment.LEFT, last, false));
            metaBox.addCell(metaCell(meta.get(i).value(), INK, TextAlignment.RIGHT, last, true));
        }

        header.addCell(plain()
                .setPaddingBottom(10)
                .setBorderBottom(new SolidBorder(BLUE_DARK, 1.6f))
                .add(new Table(1).useAllAvailableWidth().addCell(new Cell()
                        .setBorder(new SolidBorder(LINE_STRONG, 0.7f))
                        .setBorderRadius(new BorderRadius(4))
                        .setPadding(0)
                        .add(metaBox))));

        document.add(header);
    }

    public static void totalBand(Document document, String label, String amount, List<Pair> sides) {
        float[] widths = new float[sides.size() + 1];
        widths[0] = 2.2f;
        for (int i = 1; i < widths.length; i++) {
            widths[i] = 1;
        }

        Table band = new Table(UnitValue.createPercentArray(widths)).useAllAvailableWidth();
        band.addCell(bandCell(true)
                .add(small(label, FAINT))
                .add(new Paragraph(amount).setFontSize(17).simulateBold().setFontColor(ColorConstants.WHITE).setMarginTop(2)));
        for (int i = 0; i < sides.size(); i++) {
            band.addCell(bandCell(false)
                    .setPaddingRight(i == sides.size() - 1 ? 16 : 6)
                    .setTextAlignment(TextAlignment.RIGHT)
                    .add(small(sides.get(i).label(), FAINT))
                    .add(new Paragraph(dash(sides.get(i).value())).setFontSize(10.5f).simulateBold()
                            .setFontColor(ColorConstants.WHITE).setMarginTop(2)));
        }

        document.add(new Table(1).useAllAvailableWidth().setMarginTop(12).addCell(new Cell()
                .setBorder(Border.NO_BORDER)
                .setBorderRadius(new BorderRadius(6))
                .setBackgroundColor(INK)
                .setPadding(0)
                .add(band)));
    }

    public static void sectionTitle(Document document, String title) {
        document.add(new Paragraph(title)
                .setFontSize(10.5f).simulateBold().setFontColor(INK)
                .setBorderLeft(new SolidBorder(BLUE, 2.4f))
                .setPaddingLeft(7)
                .setMarginTop(12).setMarginBottom(5)
                .setKeepWithNext(true));
    }

    public static void itemTable(Document document, List<ItemRow> rows, Long subtotal, Long shippingFee,
                                 String totalLabel, Long total) {
        Table table = new Table(UnitValue.createPercentArray(new float[]{0.5f, 4.4f, 1, 1.4f, 1.6f}))
                .useAllAvailableWidth();

        headCell(table, "No", TextAlignment.CENTER);
        headCell(table, "상품 · 옵션", TextAlignment.LEFT);
        headCell(table, "수량", TextAlignment.RIGHT);
        headCell(table, "단가", TextAlignment.RIGHT);
        headCell(table, "금액", TextAlignment.RIGHT);

        for (int i = 0; i < rows.size(); i++) {
            ItemRow row = rows.get(i);
            table.addCell(bodyCell(TextAlignment.CENTER).add(text(String.valueOf(i + 1), MUTED, 8.5f)));
            Cell name = bodyCell(TextAlignment.LEFT).add(text(dash(row.name()), INK, 9));
            if (row.option() != null && !row.option().isBlank()) {
                name.add(text(row.option(), MUTED, 8));
            }
            table.addCell(name);
            table.addCell(bodyCell(TextAlignment.RIGHT).add(text(number(row.quantity()), INK, 9)));
            table.addCell(bodyCell(TextAlignment.RIGHT).add(text(number(row.unitPrice()), INK, 9)));
            table.addCell(bodyCell(TextAlignment.RIGHT).add(text(number(row.totalPrice()), INK, 9)));
        }

        sumRow(table, "상품 금액", number(subtotal), false);
        sumRow(table, "배송비", number(shippingFee), false);
        sumRow(table, totalLabel, won(total), true);
        document.add(table);
    }

    public static void grid(Document document, List<Pair> pairs) {
        Table table = new Table(UnitValue.createPercentArray(new float[]{1, 2, 1, 2})).useAllAvailableWidth()
                .setBorderTop(new SolidBorder(LINE_STRONG, 0.7f));
        for (Pair pair : pairs) {
            table.addCell(new Cell().setBorder(Border.NO_BORDER).setBorderBottom(new SolidBorder(LINE, 0.6f))
                    .setBackgroundColor(SURFACE).setPadding(6).add(text(pair.label(), MUTED, 8.5f)));
            table.addCell(new Cell().setBorder(Border.NO_BORDER).setBorderBottom(new SolidBorder(LINE, 0.6f))
                    .setPadding(6).add(text(dash(pair.value()), INK, 9)));
        }
        if (pairs.size() % 2 == 1) {
            table.addCell(new Cell(1, 2).setBorder(Border.NO_BORDER).setBorderBottom(new SolidBorder(LINE, 0.6f)));
        }
        document.add(table);
    }

    // 공급자·수신자처럼 두 당사자 정보를 좌우 상자로 나란히 놓는다
    public static void parties(Document document, String leftTitle, List<Pair> leftRows,
                               String rightTitle, List<Pair> rightRows) {
        Table parties = new Table(UnitValue.createPercentArray(new float[]{1, 0.06f, 1})).useAllAvailableWidth();
        parties.addCell(plain().add(partyBox(leftTitle, leftRows)));
        parties.addCell(plain());
        parties.addCell(plain().add(partyBox(rightTitle, rightRows)));
        document.add(parties);
    }

    public static void note(Document document, String content) {
        document.add(new Table(1).useAllAvailableWidth().addCell(new Cell()
                .setBorder(Border.NO_BORDER)
                .setBorderLeft(new SolidBorder(FAINT, 2.4f))
                .setBackgroundColor(SURFACE)
                .setPadding(10).setPaddingLeft(13)
                .add(new Paragraph(content).setFontSize(9).setFontColor(TEXT).setMultipliedLeading(1.4f))));
    }

    public static Cell badge(String label, boolean done) {
        return new Cell().setBorder(Border.NO_BORDER).setPadding(0)
                .add(new Paragraph(label)
                        .setFontSize(7.5f).simulateBold()
                        .setFontColor(done ? GREEN : MUTED)
                        .setBackgroundColor(done ? GREEN_SOFT : SURFACE)
                        .setBorderRadius(new BorderRadius(8))
                        .setTextAlignment(TextAlignment.CENTER)
                        .setWidth(label.length() * 7.8f + 14)
                        .setHorizontalAlignment(HorizontalAlignment.RIGHT)
                        .setPaddings(1.5f, 0, 1.5f, 0)
                        .setMargin(0));
    }

    // 모든 쪽 아래에 "왼쪽 문구 · 쪽 번호 / 전체 쪽 수"를 적는다
    public static void footer(Document document, String label) {
        int pages = document.getPdfDocument().getNumberOfPages();
        for (int page = 1; page <= pages; page++) {
            Rectangle size = document.getPdfDocument().getPage(page).getPageSize();
            float left = document.getLeftMargin();
            float right = size.getWidth() - document.getRightMargin();
            float y = 24;
            document.showTextAligned(text(label, FAINT, 7.5f), left, y, page, TextAlignment.LEFT, VerticalAlignment.BOTTOM, 0);
            document.showTextAligned(text(page + " / " + pages, FAINT, 7.5f), right, y, page, TextAlignment.RIGHT, VerticalAlignment.BOTTOM, 0);
        }
    }

    public static Paragraph text(String value, Color color, float size) {
        return new Paragraph(value).setFontSize(size).setFontColor(color).setMargin(0).setMultipliedLeading(1.12f);
    }

    public static Paragraph small(String value, Color color) {
        return text(value, color, 8);
    }

    public static Cell plain() {
        return new Cell().setBorder(Border.NO_BORDER).setPadding(0);
    }

    public static String won(Long value) {
        return number(value) + "원";
    }

    public static String number(Number value) {
        return String.format("%,d", value == null ? 0L : value.longValue());
    }

    public static String dash(String value) {
        return value == null || value.isBlank() ? "-" : value;
    }

    private static Table partyBox(String title, List<Pair> rows) {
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

    private static Cell metaCell(String value, Color color, TextAlignment alignment, boolean last, boolean bold) {
        Paragraph paragraph = text(dash(value), color, 8.5f);
        if (bold) {
            paragraph.simulateBold();
        }
        Cell cell = new Cell().setBorder(Border.NO_BORDER).setPaddings(4, 9, 4, 9)
                .setTextAlignment(alignment).add(paragraph);
        if (!last) {
            cell.setBorderBottom(new SolidBorder(LINE, 0.6f));
        }
        return cell;
    }

    private static Cell bandCell(boolean first) {
        return new Cell().setBorder(Border.NO_BORDER)
                .setVerticalAlignment(VerticalAlignment.MIDDLE)
                .setPaddings(10, 6, 10, first ? 16 : 6);
    }

    private static void headCell(Table table, String value, TextAlignment alignment) {
        table.addHeaderCell(new Cell()
                .setBorder(Border.NO_BORDER)
                .setBorderTop(new SolidBorder(LINE_STRONG, 0.7f))
                .setBorderBottom(new SolidBorder(LINE_STRONG, 0.7f))
                .setBackgroundColor(SURFACE)
                .setPaddings(6, 8, 6, 8)
                .setTextAlignment(alignment)
                .add(text(value, MUTED, 8).simulateBold()));
    }

    private static Cell bodyCell(TextAlignment alignment) {
        return new Cell().setBorder(Border.NO_BORDER)
                .setBorderBottom(new SolidBorder(LINE, 0.6f))
                .setPaddings(5, 8, 5, 8)
                .setVerticalAlignment(VerticalAlignment.MIDDLE)
                .setTextAlignment(alignment);
    }

    private static void sumRow(Table table, String label, String value, boolean total) {
        Cell labelCell = new Cell(1, 4).setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT)
                .setPaddings(total ? 6 : 3, 8, 3, 8);
        Cell valueCell = new Cell().setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT)
                .setPaddings(total ? 6 : 3, 8, 3, 8);
        if (total) {
            labelCell.setBorderTop(new SolidBorder(INK, 1.1f)).add(text(label, INK, 10).simulateBold());
            valueCell.setBorderTop(new SolidBorder(INK, 1.1f)).add(text(value, INK, 10).simulateBold());
        } else {
            labelCell.add(text(label, MUTED, 8.5f));
            valueCell.add(text(value, INK, 9));
        }
        table.addCell(labelCell);
        table.addCell(valueCell);
    }
}
