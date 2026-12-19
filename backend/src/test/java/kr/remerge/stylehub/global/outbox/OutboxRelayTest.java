package kr.remerge.stylehub.global.outbox;

import org.apache.kafka.clients.producer.ProducerRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Limit;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OutboxRelayTest {

    @Mock
    private OutboxEventRepository outboxEventRepository;
    @Mock
    private KafkaTemplate<String, String> kafkaTemplate;
    @Mock
    private TransactionTemplate transactionTemplate;

    @InjectMocks
    private OutboxRelay outboxRelay;

    private OutboxEvent event1;
    private OutboxEvent event2;
    private OutboxEvent event3;

    @BeforeEach
    void setUp() {
        event1 = event(1L, "ORD-1");
        event2 = event(2L, "ORD-2");
        event3 = event(3L, "ORD-3");

        lenient().doAnswer(invocation -> {
            Consumer<TransactionStatus> action = invocation.getArgument(0);
            action.accept(mock(TransactionStatus.class));
            return null;
        }).when(transactionTemplate).executeWithoutResult(any());
        lenient().when(outboxEventRepository.findAllById(any())).thenAnswer(invocation -> {
            List<Long> ids = invocation.getArgument(0);
            return List.of(event1, event2, event3).stream()
                    .filter(e -> ids.contains(e.getOutboxEventId()))
                    .toList();
        });
    }

    @Test
    void relay_대기중인_이벤트를_모두_보내면_모두_발행완료로_표시한다() {
        givenPending(event1, event2, event3);
        given(kafkaTemplate.send(any(ProducerRecord.class))).willReturn(success());

        outboxRelay.relay();

        assertThat(List.of(event1, event2, event3))
                .extracting(OutboxEvent::getStatus)
                .containsOnly(OutboxStatus.PUBLISHED);
    }

    @Test
    void relay_두번째_전송이_실패하면_첫번째만_발행완료로_표시한다() {
        givenPending(event1, event2, event3);
        given(kafkaTemplate.send(any(ProducerRecord.class))).willReturn(success(), failure());

        outboxRelay.relay();

        assertThat(event1.getStatus()).isEqualTo(OutboxStatus.PUBLISHED);
        assertThat(event2.getStatus()).isEqualTo(OutboxStatus.PENDING);
        assertThat(event3.getStatus()).isEqualTo(OutboxStatus.PENDING);
    }

    @Test
    void relay_두번째_전송이_실패하면_세번째는_보내지_않아_순서를_지킨다() {
        givenPending(event1, event2, event3);
        given(kafkaTemplate.send(any(ProducerRecord.class))).willReturn(success(), failure());

        outboxRelay.relay();

        verify(kafkaTemplate, times(2)).send(any(ProducerRecord.class));
    }

    @Test
    void relay_첫번째부터_실패하면_아무것도_발행완료로_표시하지_않는다() {
        givenPending(event1, event2);
        given(kafkaTemplate.send(any(ProducerRecord.class))).willReturn(failure());

        outboxRelay.relay();

        assertThat(List.of(event1, event2))
                .extracting(OutboxEvent::getStatus)
                .containsOnly(OutboxStatus.PENDING);
    }

    @Test
    void relay_메시지에_토픽_주문번호_키_내용_eventId_헤더를_싣는다() {
        givenPending(event1);
        given(kafkaTemplate.send(any(ProducerRecord.class))).willReturn(success());

        outboxRelay.relay();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<ProducerRecord<String, String>> captor = ArgumentCaptor.forClass(ProducerRecord.class);
        verify(kafkaTemplate).send(captor.capture());
        ProducerRecord<String, String> sent = captor.getValue();
        assertThat(sent.topic()).isEqualTo("order.confirmed");
        assertThat(sent.key()).isEqualTo("ORD-1");
        assertThat(sent.value()).isEqualTo("{\"orderNo\":\"ORD-1\"}");
        assertThat(new String(sent.headers().lastHeader("eventId").value(), StandardCharsets.UTF_8))
                .isEqualTo(event1.getEventId());
    }

    private void givenPending(OutboxEvent... events) {
        given(outboxEventRepository.findByStatusOrderByOutboxEventIdAsc(OutboxStatus.PENDING, Limit.of(100)))
                .willReturn(List.of(events));
    }

    private OutboxEvent event(Long id, String orderNo) {
        OutboxEvent event = OutboxEvent.pending("order.confirmed", orderNo, "{\"orderNo\":\"" + orderNo + "\"}");
        ReflectionTestUtils.setField(event, "outboxEventId", id);
        return event;
    }

    private CompletableFuture<SendResult<String, String>> success() {
        return CompletableFuture.completedFuture(null);
    }

    private CompletableFuture<SendResult<String, String>> failure() {
        return CompletableFuture.failedFuture(new RuntimeException("broker down"));
    }
}
