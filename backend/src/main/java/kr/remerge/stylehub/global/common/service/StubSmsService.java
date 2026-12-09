package kr.remerge.stylehub.global.common.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@Primary
@Profile("demo")
public class StubSmsService extends SmsService {

    public StubSmsService() {
        super("demo", "demo");
    }

    @Override
    public boolean sendSms(String phone, String messageContent) {
        log.info("[SMS 발송 생략 (demo)] 수신처: {}", phone);
        return true;
    }
}
