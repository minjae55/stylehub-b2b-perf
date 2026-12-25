package kr.remerge.stylehub.domain.user;

import kr.remerge.stylehub.domain.user.support.LoginClientInfo;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LoginClientInfoTest {

    private static final String MAC_CHROME =
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
    private static final String IPHONE_SAFARI =
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
    private static final String WINDOWS_EDGE =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";

    @Test
    void 데스크톱과_모바일_브라우저를_구분한다() {
        assertThat(LoginClientInfo.device(MAC_CHROME)).isEqualTo("desktop");
        assertThat(LoginClientInfo.client(MAC_CHROME)).isEqualTo("macOS · Chrome");

        assertThat(LoginClientInfo.device(IPHONE_SAFARI)).isEqualTo("mobile");
        assertThat(LoginClientInfo.client(IPHONE_SAFARI)).isEqualTo("iOS · Safari");

        // Edge UA에는 Chrome도 들어 있어서 Edge를 먼저 봐야 한다
        assertThat(LoginClientInfo.client(WINDOWS_EDGE)).isEqualTo("Windows · Edge");
    }

    @Test
    void UA가_없으면_알_수_없음() {
        assertThat(LoginClientInfo.device(null)).isEqualTo("unknown");
        assertThat(LoginClientInfo.client("")).isEqualTo("알 수 없음");
    }

    @Test
    void IP는_앞부분만_남긴다() {
        assertThat(LoginClientInfo.maskIp("211.234.12.88")).isEqualTo("211.234.*.*");
        assertThat(LoginClientInfo.maskIp("2001:db8:85a3::8a2e:370:7334")).isEqualTo("2001:db8:*");
        assertThat(LoginClientInfo.maskIp(null)).isEqualTo("-");
    }
}
