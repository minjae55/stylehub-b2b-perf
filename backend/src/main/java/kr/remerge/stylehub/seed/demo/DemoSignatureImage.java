package kr.remerge.stylehub.seed.demo;

import javax.imageio.ImageIO;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.Path2D;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

// 계약서 PDF는 서명 이미지를 경로로 읽는다. 데모 판매자·구매자 서명은 앱 안에서 그린 그림 하나를 같은 경로에 두고 쓴다.
public final class DemoSignatureImage {

    private static final Path FILE = Path.of(System.getProperty("java.io.tmpdir"), "stylehub-demo-signature.png");

    private DemoSignatureImage() {
    }

    public static synchronized String path() {
        if (!Files.exists(FILE)) {
            write();
        }
        return FILE.toString();
    }

    private static void write() {
        BufferedImage image = new BufferedImage(280, 108, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = image.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setColor(new Color(30, 58, 138));
        g.setStroke(new BasicStroke(5f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
        Path2D stroke = new Path2D.Double();
        stroke.moveTo(20, 74);
        stroke.curveTo(48, 10, 70, 18, 66, 70);
        stroke.curveTo(90, 26, 118, 30, 112, 66);
        stroke.curveTo(150, 22, 178, 40, 170, 64);
        stroke.curveTo(204, 30, 236, 52, 262, 40);
        g.draw(stroke);
        g.dispose();
        try {
            ImageIO.write(image, "png", FILE.toFile());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
