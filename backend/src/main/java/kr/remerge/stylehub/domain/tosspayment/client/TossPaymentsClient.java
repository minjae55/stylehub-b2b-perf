package kr.remerge.stylehub.domain.tosspayment.client;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentConfirmRequest;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Slf4j
@Component
@RequiredArgsConstructor
public class TossPaymentsClient implements PaymentGateway {
    private final WebClient tossWebClient;

    @Override
    public ConfirmOutcome confirm(PaymentConfirmRequest request) {
        TossConfirmRequest tossRequest = new TossConfirmRequest(
                request.paymentKey(),
                request.orderId(),
                request.amount()
        );

        return tossWebClient.post()
                .uri("/v1/payments/confirm")
                .bodyValue(tossRequest)
                .exchangeToMono(this::toOutcome)
                .onErrorResume(e -> Mono.just(ConfirmOutcome.unknown(e)))
                .block();
    }

    private Mono<ConfirmOutcome> toOutcome(ClientResponse response) {
        if (response.statusCode().is2xxSuccessful()) {
            return response.bodyToMono(PaymentResult.class).map(ConfirmOutcome::approved);
        }
        if (response.statusCode().is4xxClientError()) {
            return response.bodyToMono(String.class).defaultIfEmpty("").map(this::rejectedOrUnknown);
        }
        return Mono.just(ConfirmOutcome.unknown(new BusinessException(ErrorCode.PAYMENT_GATEWAY_ERROR)));
    }

    private ConfirmOutcome rejectedOrUnknown(String errorBody) {
        log.warn("토스 결제 승인 거절: {}", errorBody);
        if (errorBody.contains("ALREADY_PROCESSED_PAYMENT")) {
            return ConfirmOutcome.unknown(new BusinessException(ErrorCode.PAYMENT_ALREADY_PROCESSED));
        }
        return ConfirmOutcome.rejected();
    }

    private record TossConfirmRequest(
            String paymentKey,
            String orderId,
            Long amount
    ) {
    }

    @Override
    public PaymentResult retrieve(String paymentKey) {
        return tossWebClient.get()
                .uri("/v1/payments/{paymentKey}", paymentKey)
                .retrieve()
                .onStatus(status -> status.value() == 404, response ->
                        Mono.error(new BusinessException(ErrorCode.PAYMENT_NOT_FOUND))
                )
                .onStatus(HttpStatusCode::isError, response ->
                        response.bodyToMono(String.class)
                                .flatMap(errorBody -> Mono.error(
                                        new RuntimeException("결제 조회 실패: " + errorBody)
                                ))
                )
                .bodyToMono(PaymentResult.class)
                .block();
    }

    @Override
    public PaymentResult cancel(String paymentKey, PaymentCancelRequest request) {
        return tossWebClient.post()
                .uri("/v1/payments/{paymentKey}/cancel", paymentKey)
                .bodyValue(request)
                .retrieve()
                .onStatus(HttpStatusCode::isError, response ->
                        response.bodyToMono(String.class)
                                .flatMap(errorBody -> {
                                    log.warn("토스 결제 취소 실패: {}", errorBody);
                                    return Mono.error(new BusinessException(ErrorCode.PAYMENT_CANCEL_FAILED));
                                })
                )
                .bodyToMono(PaymentResult.class)
                .block();
    }
}
