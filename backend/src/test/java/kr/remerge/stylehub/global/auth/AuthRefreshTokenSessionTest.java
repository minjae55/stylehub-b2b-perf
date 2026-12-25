package kr.remerge.stylehub.global.auth;

import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.company.enumtype.CompanyStatus;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.enumtype.BusinessRole;
import kr.remerge.stylehub.domain.user.enumtype.UserRole;
import kr.remerge.stylehub.domain.user.enumtype.UserStatus;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import kr.remerge.stylehub.domain.user.LoginHistoryService;
import kr.remerge.stylehub.global.auth.dto.login.LoginRequest;
import kr.remerge.stylehub.global.auth.jwt.JwtProperties;
import kr.remerge.stylehub.global.auth.jwt.JwtProvider;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.common.RedisRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willAnswer;
import static org.mockito.Mockito.mock;

class AuthRefreshTokenSessionTest {

    private static final LoginRequest DEMO_LOGIN = new LoginRequest("demo-buyer@stylehub.test", "demo1234", false);

    private final Map<String, String> redis = new HashMap<>();
    private AuthService authService;

    @BeforeEach
    void setUp() {
        RedisRepository redisRepository = mock(RedisRepository.class);
        willAnswer(inv -> redis.put(inv.getArgument(0), inv.getArgument(1))).given(redisRepository).save(anyString(), anyString(), any());
        given(redisRepository.get(anyString())).willAnswer(inv -> redis.get(inv.<String>getArgument(0)));
        given(redisRepository.delete(anyString())).willAnswer(inv -> redis.remove(inv.<String>getArgument(0)) != null);

        JwtProperties properties = new JwtProperties();
        properties.setSecret("test-secret-key-for-refresh-token-session-test-0123456789");
        properties.setAccessTokenExpiration(1_800_000);
        properties.setRefreshTokenExpiration(1_209_600_000);

        Company company = mock(Company.class);
        given(company.getCompanyId()).willReturn(3);
        given(company.getStatus()).willReturn(CompanyStatus.APPROVED);
        User user = mock(User.class);
        given(user.getUserId()).willReturn(11);
        given(user.getPassword()).willReturn("encoded");
        given(user.getCompany()).willReturn(company);
        given(user.getStatus()).willReturn(UserStatus.APPROVED);
        given(user.getRole()).willReturn(UserRole.PRESIDENT);
        given(user.getBusinessRole()).willReturn(BusinessRole.BUYER);

        UserRepository userRepository = mock(UserRepository.class);
        given(userRepository.findByEmail(DEMO_LOGIN.email())).willReturn(Optional.of(user));
        given(userRepository.findById(11)).willReturn(Optional.of(user));
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        given(passwordEncoder.matches(DEMO_LOGIN.password(), "encoded")).willReturn(true);

        authService = new AuthService(redisRepository, new JwtProvider(properties), userRepository,
                mock(LoginHistoryService.class), passwordEncoder, properties, null, null);
    }

    @Test
    void 같은_계정으로_나중에_로그인한_사람이_있어도_먼저_로그인한_사람의_재발급이_된다() {
        String first = authService.login(DEMO_LOGIN, "1.1.1.1", "ua").refreshToken();
        authService.login(DEMO_LOGIN, "2.2.2.2", "ua");

        assertThat(authService.refresh(first).accessToken()).isNotBlank();
    }

    @Test
    void 한_곳에서_로그아웃해도_같은_계정의_다른_로그인은_유지된다() {
        String first = authService.login(DEMO_LOGIN, "1.1.1.1", "ua").refreshToken();
        String second = authService.login(DEMO_LOGIN, "2.2.2.2", "ua").refreshToken();

        authService.logout(11, second);

        assertThat(authService.refresh(first).accessToken()).isNotBlank();
        assertThatThrownBy(() -> authService.refresh(second)).isInstanceOf(BusinessException.class);
    }

    @Test
    void 비밀번호를_바꾸면_이전에_발급한_리프레시_토큰은_모두_거절된다() {
        String first = authService.login(DEMO_LOGIN, "1.1.1.1", "ua").refreshToken();
        String second = authService.login(DEMO_LOGIN, "2.2.2.2", "ua").refreshToken();

        authService.logoutAll(11);

        assertThatThrownBy(() -> authService.refresh(first)).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> authService.refresh(second)).isInstanceOf(BusinessException.class);
    }
}
