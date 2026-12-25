package kr.remerge.stylehub.domain.user.dto.response;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 접속 기록 화면 응답. 데모 계정은 여러 방문자가 함께 쓰므로 IP는 앞 두 자리만 내보낸다.
 */
public record LoginHistoryResponse(
        LocalDateTime lastLoginAt,
        String lastLoginIp,
        List<Record> records
) {
    public record Record(
            Long id,
            String ip,
            String device,
            String client,
            LocalDateTime loginAt,
            boolean success
    ) {
    }
}
