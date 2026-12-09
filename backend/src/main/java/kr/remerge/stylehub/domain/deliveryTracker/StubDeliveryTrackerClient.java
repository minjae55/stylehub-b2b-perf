package kr.remerge.stylehub.domain.deliveryTracker;

import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@Component
@Primary
@Profile("demo")
public class StubDeliveryTrackerClient extends DeliveryTrackerClient {

    public StubDeliveryTrackerClient() {
        super(null);
    }

    @Override
    public Map<String, Object> track(String carrierId, String trackingNumber) {
        Map<String, Object> event = Map.of(
                "time", OffsetDateTime.now().toString(),
                "status", Map.of("code", "INFORMATION_RECEIVED", "name", "접수"),
                "description", "데모 환경에서는 실제 배송 조회를 하지 않습니다",
                "location", Map.of("name", "-")
        );
        return Map.of("data", Map.of("track", Map.of(
                "lastEvent", event,
                "events", Map.of("edges", List.of(Map.of("node", event)))
        )));
    }
}
