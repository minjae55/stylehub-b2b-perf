package kr.remerge.stylehub.domain.tosspayment.client;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.domain.tosspayment.enumtype.PaymentStatus;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import reactor.core.publisher.Mono;

import java.io.IOException;
import java.net.URI;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class TossPaymentsClientTest {

    private final PaymentConfirmRequest request =
            new PaymentConfirmRequest("pk_test", "ORD-1", 30_000L, List.of("ORD-1"));

    @Test
    void confirm_200이면_APPROVED와_승인결과() {
        ConfirmOutcome outcome = client(HttpStatus.OK,
                "{\"paymentKey\":\"pk_test\",\"orderId\":\"ORD-1\",\"totalAmount\":30000,\"status\":\"DONE\"}")
                .confirm(request);

        assertThat(outcome.type()).isEqualTo(ConfirmOutcome.Type.APPROVED);
        assertThat(outcome.result().status()).isEqualTo(PaymentStatus.DONE);
        assertThat(outcome.result().totalAmount()).isEqualTo(30_000L);
    }

    @Test
    void confirm_4xx면_REJECTED() {
        assertType(client(HttpStatus.BAD_REQUEST, "{\"code\":\"REJECT_CARD_PAYMENT\"}"), ConfirmOutcome.Type.REJECTED);
    }

    @Test
    void confirm_이미_처리된_결제면_UNKNOWN() {
        assertType(client(HttpStatus.BAD_REQUEST, "{\"code\":\"ALREADY_PROCESSED_PAYMENT\"}"), ConfirmOutcome.Type.UNKNOWN);
    }

    @Test
    void confirm_5xx면_UNKNOWN() {
        assertType(client(HttpStatus.INTERNAL_SERVER_ERROR, "{}"), ConfirmOutcome.Type.UNKNOWN);
    }

    @Test
    void confirm_연결_실패면_UNKNOWN() {
        TossPaymentsClient client = new TossPaymentsClient(WebClient.builder()
                .exchangeFunction(req -> Mono.error(new WebClientRequestException(
                        new IOException("timeout"), HttpMethod.POST, URI.create("/v1/payments/confirm"), HttpHeaders.EMPTY)))
                .build());

        assertType(client, ConfirmOutcome.Type.UNKNOWN);
    }

    private void assertType(TossPaymentsClient client, ConfirmOutcome.Type type) {
        assertThat(client.confirm(request).type()).isEqualTo(type);
    }

    private TossPaymentsClient client(HttpStatus status, String body) {
        return new TossPaymentsClient(WebClient.builder()
                .exchangeFunction(req -> Mono.just(ClientResponse.create(status)
                        .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                        .body(body)
                        .build()))
                .build());
    }
}
