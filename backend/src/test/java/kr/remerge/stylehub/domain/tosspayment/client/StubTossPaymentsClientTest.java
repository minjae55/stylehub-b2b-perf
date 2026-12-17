package kr.remerge.stylehub.domain.tosspayment.client;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.concurrent.TimeoutException;

import static org.assertj.core.api.Assertions.assertThat;

class StubTossPaymentsClientTest {

    private final PaymentConfirmRequest request = new PaymentConfirmRequest("pk-1", "ORD-1", 10_000L, List.of("ORD-1"));

    @Test
    void 기본값은_바로_승인한다() {
        ConfirmOutcome outcome = new StubTossPaymentsClient(0, ConfirmOutcome.Type.APPROVED).confirm(request);

        assertThat(outcome.type()).isEqualTo(ConfirmOutcome.Type.APPROVED);
        assertThat(outcome.result().status()).isEqualTo(PaymentStatus.DONE);
        assertThat(outcome.result().totalAmount()).isEqualTo(10_000L);
    }

    @Test
    void 장애_모드는_지연_뒤_응답_없음으로_끝난다() {
        long start = System.nanoTime();

        ConfirmOutcome outcome = new StubTossPaymentsClient(200, ConfirmOutcome.Type.UNKNOWN).confirm(request);

        assertThat((System.nanoTime() - start) / 1_000_000).isGreaterThanOrEqualTo(200);
        assertThat(outcome.type()).isEqualTo(ConfirmOutcome.Type.UNKNOWN);
        assertThat(outcome.cause()).isInstanceOf(TimeoutException.class);
    }

    @Test
    void 거절_모드는_거절로_끝난다() {
        ConfirmOutcome outcome = new StubTossPaymentsClient(0, ConfirmOutcome.Type.REJECTED).confirm(request);

        assertThat(outcome.type()).isEqualTo(ConfirmOutcome.Type.REJECTED);
    }
}
