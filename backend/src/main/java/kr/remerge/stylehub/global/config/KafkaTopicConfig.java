package kr.remerge.stylehub.global.config;

import kr.remerge.stylehub.domain.order.event.OrderConfirmedEvent;
import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaTopicConfig {

    @Bean
    public NewTopic orderConfirmedTopic() {
        return TopicBuilder.name(OrderConfirmedEvent.TOPIC).partitions(3).replicas(1).build();
    }
}
