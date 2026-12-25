package kr.remerge.stylehub.domain.user;

import kr.remerge.stylehub.domain.user.dto.response.LoginHistoryResponse;
import kr.remerge.stylehub.domain.user.entity.LoginHistory;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.repository.LoginHistoryRepository;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import kr.remerge.stylehub.domain.user.support.LoginClientInfo;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LoginHistoryService {

    private final LoginHistoryRepository loginHistoryRepository;
    private final UserRepository userRepository;

    /** 로그인 성공 기록. 로그인 트랜잭션 안에서 함께 저장한다 */
    @Transactional
    public void recordSuccess(User user, String ip, String userAgent) {
        loginHistoryRepository.save(new LoginHistory(user, ip, userAgent, true));
    }

    /**
     * 로그인 실패 기록. 로그인은 실패하면 예외로 롤백되므로 별도 트랜잭션으로 남긴다.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordFailure(Integer userId, String ip, String userAgent) {
        loginHistoryRepository.save(new LoginHistory(userRepository.getReferenceById(userId), ip, userAgent, false));
    }

    @Transactional(readOnly = true)
    public LoginHistoryResponse getMyHistory(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        var records = loginHistoryRepository.findTop20ByUser_UserIdOrderByCreatedAtDescLoginHistoryIdDesc(userId)
                .stream()
                .map(h -> new LoginHistoryResponse.Record(
                        h.getLoginHistoryId(),
                        LoginClientInfo.maskIp(h.getIpAddress()),
                        LoginClientInfo.device(h.getUserAgent()),
                        LoginClientInfo.client(h.getUserAgent()),
                        h.getCreatedAt(),
                        h.isSuccess()))
                .toList();

        return new LoginHistoryResponse(
                user.getLastLoginAt(),
                user.getLastLoginIp() == null ? null : LoginClientInfo.maskIp(user.getLastLoginIp()),
                records);
    }
}
