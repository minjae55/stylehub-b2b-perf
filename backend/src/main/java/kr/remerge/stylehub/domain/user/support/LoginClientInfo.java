package kr.remerge.stylehub.domain.user.support;

import java.util.Locale;

/**
 * 접속 기록 화면용으로 User-Agent와 IP를 사람이 읽을 정도로만 줄인다.
 */
public final class LoginClientInfo {

    private LoginClientInfo() {
    }

    /** desktop, mobile, unknown 중 하나 */
    public static String device(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return "unknown";
        String ua = userAgent.toLowerCase(Locale.ROOT);
        if (ua.contains("mobi") || ua.contains("iphone") || ua.contains("android") || ua.contains("ipad")) {
            return "mobile";
        }
        if (ua.contains("windows") || ua.contains("macintosh") || ua.contains("mac os") || ua.contains("linux") || ua.contains("cros")) {
            return "desktop";
        }
        return "unknown";
    }

    /** 예: "macOS · Chrome". 알 수 없으면 "알 수 없음" */
    public static String client(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return "알 수 없음";
        String ua = userAgent.toLowerCase(Locale.ROOT);
        String os = os(ua);
        String browser = browser(ua);
        if (os == null && browser == null) return "알 수 없음";
        if (os == null) return browser;
        if (browser == null) return os;
        return os + " · " + browser;
    }

    private static String os(String ua) {
        if (ua.contains("iphone") || ua.contains("ipad")) return "iOS";
        if (ua.contains("android")) return "Android";
        if (ua.contains("windows")) return "Windows";
        if (ua.contains("mac os") || ua.contains("macintosh")) return "macOS";
        if (ua.contains("cros")) return "ChromeOS";
        if (ua.contains("linux")) return "Linux";
        return null;
    }

    // 순서가 중요하다: Edge·Whale·삼성 인터넷 UA에도 Chrome이, Chrome UA에도 Safari가 들어 있다
    private static String browser(String ua) {
        if (ua.contains("edg/")) return "Edge";
        if (ua.contains("whale/")) return "Whale";
        if (ua.contains("samsungbrowser/")) return "Samsung Internet";
        if (ua.contains("opr/") || ua.contains("opera")) return "Opera";
        if (ua.contains("firefox/") || ua.contains("fxios/")) return "Firefox";
        if (ua.contains("chrome/") || ua.contains("crios/")) return "Chrome";
        if (ua.contains("safari/")) return "Safari";
        if (ua.contains("k6/")) return "k6";
        return null;
    }

    /** IPv4는 앞 두 자리(211.234.*.*), IPv6는 앞 두 묶음만 남긴다 */
    public static String maskIp(String ip) {
        if (ip == null || ip.isBlank()) return "-";
        if (ip.contains(":")) {
            String[] parts = ip.split(":");
            return parts.length >= 2 ? parts[0] + ":" + parts[1] + ":*" : "*";
        }
        String[] parts = ip.split("\\.");
        if (parts.length != 4) return "*";
        return parts[0] + "." + parts[1] + ".*.*";
    }
}
