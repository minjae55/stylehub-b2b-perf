package kr.remerge.stylehub.global.outbox;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OutboxEventTest {

    @Test
    void pending_새_이벤트는_발행대기_상태이고_UUID_이벤트ID를_가진다() {
        OutboxEvent event = OutboxEvent.pending("order.confirmed", "ORD-1", "{}");

        assertThat(event.getStatus()).isEqualTo(OutboxStatus.PENDING);
        assertThat(UUID.fromString(event.getEventId())).isNotNull();
        assertThat(event.getPublishedAt()).isNull();
    }

    @Test
    void pending_이벤트마다_서로_다른_이벤트ID를_가진다() {
        OutboxEvent first = OutboxEvent.pending("order.confirmed", "ORD-1", "{}");
        OutboxEvent second = OutboxEvent.pending("order.confirmed", "ORD-1", "{}");

        assertThat(first.getEventId()).isNotEqualTo(second.getEventId());
    }

    @Test
    void markPublished_발행대기면_발행완료로_바뀌고_발행시각이_남는다() {
        OutboxEvent event = OutboxEvent.pending("order.confirmed", "ORD-1", "{}");

        event.markPublished();

        assertThat(event.getStatus()).isEqualTo(OutboxStatus.PUBLISHED);
        assertThat(event.getPublishedAt()).isNotNull();
    }

    @Test
    void markPublished_이미_발행됐으면_예외() {
        OutboxEvent event = OutboxEvent.pending("order.confirmed", "ORD-1", "{}");
        event.markPublished();

        assertThatThrownBy(event::markPublished).isInstanceOf(IllegalStateException.class);
    }
}
