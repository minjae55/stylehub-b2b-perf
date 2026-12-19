package kr.remerge.stylehub.global.notification.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import kr.remerge.stylehub.global.notification.NotificationMessage;
import kr.remerge.stylehub.global.notification.entity.Notification;
import kr.remerge.stylehub.global.notification.enumtype.NotificationType;
import kr.remerge.stylehub.global.notification.repository.NotificationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    private static final String EVENT_ID = "11111111-1111-1111-1111-111111111111";

    @Mock
    private NotificationRepository notificationRepository;
    @Mock
    private StringRedisTemplate redisTemplate;

    private NotificationService notificationService;

    private final NotificationMessage message =
            NotificationMessage.toCompany(NotificationType.ORDER_CONFIRMED, 100, 1, "ORDER");

    @BeforeEach
    void setUp() {
        notificationService = new NotificationService(notificationRepository, redisTemplate, new ObjectMapper());
    }

    @Test
    void sendOnce_처음_받은_이벤트면_이벤트ID와_함께_알림을_저장한다() {
        given(notificationRepository.existsByEventId(EVENT_ID)).willReturn(false);

        boolean sent = notificationService.sendOnce(EVENT_ID, message);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        assertThat(sent).isTrue();
        assertThat(captor.getValue().getEventId()).isEqualTo(EVENT_ID);
        assertThat(captor.getValue().getTargetCompanyId()).isEqualTo(100);
        assertThat(captor.getValue().getType()).isEqualTo(NotificationType.ORDER_CONFIRMED);
    }

    @Test
    void sendOnce_처음_받은_이벤트면_실시간_알림을_발행한다() {
        given(notificationRepository.existsByEventId(EVENT_ID)).willReturn(false);

        notificationService.sendOnce(EVENT_ID, message);

        verify(redisTemplate).convertAndSend(eq("notification"), anyString());
    }

    @Test
    void sendOnce_이미_처리한_이벤트면_저장도_발행도_하지_않는다() {
        given(notificationRepository.existsByEventId(EVENT_ID)).willReturn(true);

        boolean sent = notificationService.sendOnce(EVENT_ID, message);

        assertThat(sent).isFalse();
        verify(notificationRepository, never()).save(any());
        verify(redisTemplate, never()).convertAndSend(anyString(), anyString());
    }
}
