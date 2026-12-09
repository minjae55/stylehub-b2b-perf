package kr.remerge.stylehub.global.demo;

import com.fasterxml.jackson.databind.ObjectMapper;
import kr.remerge.stylehub.domain.company.client.OcrApiClient;
import kr.remerge.stylehub.domain.company.client.StubOcrApiClient;
import kr.remerge.stylehub.domain.company.dto.response.OcrResponse;
import kr.remerge.stylehub.domain.deliveryTracker.DeliveryTrackerClient;
import kr.remerge.stylehub.domain.deliveryTracker.DeliveryTrackingService;
import kr.remerge.stylehub.domain.deliveryTracker.StubDeliveryTrackerClient;
import kr.remerge.stylehub.global.common.service.EmailService;
import kr.remerge.stylehub.global.common.service.SmsService;
import kr.remerge.stylehub.global.common.service.StubEmailService;
import kr.remerge.stylehub.global.common.service.StubSmsService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.web.client.RestTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class DemoStubWiringTest {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withPropertyValues(
                    "coolsms.api.key=", "coolsms.api.secret=", "coolsms.api.from=",
                    "naver.ocr.url=", "naver.ocr.secret-key=",
                    "delivery.tracker.client-id=", "delivery.tracker.client-secret="
            )
            .withBean(JavaMailSender.class, JavaMailSenderImpl::new)
            .withBean(RestTemplate.class, RestTemplate::new)
            .withUserConfiguration(
                    SmsService.class, StubSmsService.class,
                    EmailService.class, StubEmailService.class,
                    OcrApiClient.class, StubOcrApiClient.class,
                    DeliveryTrackerClient.class, StubDeliveryTrackerClient.class
            );

    @Test
    void demo_프로필이면_외부_연동에_가짜_구현이_주입된다() {
        runner.withPropertyValues("spring.profiles.active=demo").run(context -> {
            assertThat(context.getBean(SmsService.class)).isInstanceOf(StubSmsService.class);
            assertThat(context.getBean(EmailService.class)).isInstanceOf(StubEmailService.class);
            assertThat(context.getBean(OcrApiClient.class)).isInstanceOf(StubOcrApiClient.class);
            assertThat(context.getBean(DeliveryTrackerClient.class)).isInstanceOf(StubDeliveryTrackerClient.class);
        });
    }

    @Test
    void demo_프로필이_아니면_실제_구현이_주입된다() {
        runner.run(context -> {
            assertThat(context.getBean(SmsService.class)).isNotInstanceOf(StubSmsService.class);
            assertThat(context.getBean(EmailService.class)).isNotInstanceOf(StubEmailService.class);
            assertThat(context.getBean(OcrApiClient.class)).isNotInstanceOf(StubOcrApiClient.class);
            assertThat(context.getBean(DeliveryTrackerClient.class)).isNotInstanceOf(StubDeliveryTrackerClient.class);
        });
    }

    @Test
    void 가짜_SMS_발송은_외부_호출_없이_성공한다() {
        assertThat(new StubSmsService().sendSms("010-1234-5678", "인증번호")).isTrue();
    }

    @Test
    void 가짜_OCR은_빈_인식_결과를_돌려준다() {
        OcrResponse response = new StubOcrApiClient().callOcr(null);

        assertThat(response.images()).hasSize(1);
        assertThat(response.extractBusinessNumber()).isEmpty();
        assertThat(response.extractCompanyName()).isEmpty();
    }

    @Test
    void 가짜_배송_조회_응답을_기존_파싱_로직이_읽을_수_있다() {
        DeliveryTrackingService service = new DeliveryTrackingService(
                new StubDeliveryTrackerClient(), new ObjectMapper(), null, null);

        var result = service.getTrackingInfo("kr.cjlogistics", "123");

        assertThat(result.lastEvent().status().name()).isEqualTo("접수");
        assertThat(result.events()).hasSize(1);
    }
}
