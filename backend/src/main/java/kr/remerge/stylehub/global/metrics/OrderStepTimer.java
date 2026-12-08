package kr.remerge.stylehub.global.metrics;

import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.stereotype.Component;

import java.util.function.Supplier;

// 주문 생성 단계별 소요 시간 측정용 (성능 분석)
@Component
public class OrderStepTimer {

    private final MeterRegistry meterRegistry;

    public OrderStepTimer(MeterRegistry meterRegistry) {
        this.meterRegistry = meterRegistry;
    }

    public <T> T record(String step, Supplier<T> body) {
        return timer(step).record(body);
    }

    public void run(String step, Runnable body) {
        timer(step).record(body);
    }

    private Timer timer(String step) {
        return Timer.builder("order.create.step")
                .tag("step", step)
                .publishPercentileHistogram()
                .register(meterRegistry);
    }
}
