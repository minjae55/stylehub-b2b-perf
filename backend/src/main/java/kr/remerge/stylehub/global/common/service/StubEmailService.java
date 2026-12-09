package kr.remerge.stylehub.global.common.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@Primary
@Profile("demo")
public class StubEmailService extends EmailService {

    public StubEmailService() {
        super(null);
    }

    @Override
    public void sendHtmlEmail(String to, String subject, String content) {
        log.info("[메일 발송 생략 (demo)] 수신처: {}, 제목: {}", to, subject);
    }
}
