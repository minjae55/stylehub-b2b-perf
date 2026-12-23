package kr.remerge.stylehub.global.auth;

import jakarta.servlet.http.Cookie;
import kr.remerge.stylehub.global.auth.jwt.JwtProperties;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import kr.remerge.stylehub.global.exception.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthControllerRefreshTest {

    @Test
    void 재발급에_실패해도_다른_탭이_받은_쿠키를_지우지_않는다() throws Exception {
        AuthService authService = mock(AuthService.class);
        given(authService.refresh("old-refresh-token"))
                .willThrow(new BusinessException(ErrorCode.REFRESH_TOKEN_EXPIRED));

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AuthController(authService, new JwtProperties()))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mockMvc.perform(post("/api/auth/refresh").cookie(new Cookie("refreshToken", "old-refresh-token")))
                .andExpect(status().isUnauthorized())
                .andExpect(header().doesNotExist(HttpHeaders.SET_COOKIE));
    }
}
