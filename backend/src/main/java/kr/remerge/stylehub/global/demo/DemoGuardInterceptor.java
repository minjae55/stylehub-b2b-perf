package kr.remerge.stylehub.global.demo;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.List;

public class DemoGuardInterceptor implements HandlerInterceptor {

    private record Rule(String method, String pattern) {
    }

    static final List<Rule> BLOCKED = List.of(
            new Rule("POST", "/api/users/me/password"),
            new Rule("DELETE", "/api/users/me"),
            new Rule("PATCH", "/api/users/profile"),
            new Rule("PATCH", "/api/company/*"),
            new Rule("PATCH", "/api/company/*/role"),
            new Rule("PATCH", "/api/company/*/status"),
            new Rule("POST", "/api/auth/find-pw/**"),
            new Rule("POST", "/api/auth/change-id/**"),
            new Rule("POST", "/api/auth/change-phone/**")
    );

    private final AntPathMatcher matcher = new AntPathMatcher();

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (isBlocked(request.getMethod(), request.getRequestURI())) {
            throw new BusinessException(ErrorCode.DEMO_READ_ONLY);
        }
        return true;
    }

    boolean isBlocked(String method, String uri) {
        return BLOCKED.stream()
                .anyMatch(rule -> rule.method().equalsIgnoreCase(method) && matcher.match(rule.pattern(), uri));
    }
}
