package kr.remerge.stylehub.domain.company;

import kr.remerge.stylehub.domain.user.enumtype.UserRole;
import kr.remerge.stylehub.global.auth.dto.login.AuthUser;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;

final class CompanyPermissions {

    private CompanyPermissions() {
    }

    /** 회사 브랜드·정산 계좌 변경은 대표(PRESIDENT)나 관리자(ADMIN)만 할 수 있다 */
    static void requireManager(AuthUser authUser) {
        if (!UserRole.PRESIDENT.name().equals(authUser.role()) && !UserRole.ADMIN.name().equals(authUser.role())) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
    }
}
