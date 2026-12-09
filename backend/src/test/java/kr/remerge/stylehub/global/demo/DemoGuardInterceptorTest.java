package kr.remerge.stylehub.global.demo;

import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DemoGuardInterceptorTest {

    private final DemoGuardInterceptor interceptor = new DemoGuardInterceptor();

    @ParameterizedTest
    @CsvSource({
            "POST,/api/users/me/password",
            "DELETE,/api/users/me",
            "PATCH,/api/users/profile",
            "PATCH,/api/company/1",
            "PATCH,/api/company/3/role",
            "PATCH,/api/company/3/status",
            "POST,/api/auth/find-pw/reset",
            "POST,/api/auth/change-id/verify-otp",
            "POST,/api/auth/change-phone/send-otp"
    })
    void 계정과_회사_정보를_바꾸는_요청은_막는다(String method, String uri) {
        assertThat(interceptor.isBlocked(method, uri)).isTrue();
    }

    @ParameterizedTest
    @CsvSource({
            "GET,/api/users/me",
            "GET,/api/company/1",
            "POST,/api/auth/login",
            "POST,/api/auth/logout",
            "POST,/api/carts",
            "POST,/api/buyer/orders",
            "PUT,/api/addresses/1"
    })
    void 조회와_거래_기능은_그대로_둔다(String method, String uri) {
        assertThat(interceptor.isBlocked(method, uri)).isFalse();
    }

    @Test
    void 막힌_요청은_데모_전용_에러로_응답한다() {
        MockHttpServletRequest request = new MockHttpServletRequest("DELETE", "/api/users/me");

        assertThatThrownBy(() -> interceptor.preHandle(request, new MockHttpServletResponse(), new Object()))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.DEMO_READ_ONLY);
    }
}
