package kr.remerge.stylehub.domain.quote.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class QuoteCreateRequestValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void 상품명이_한_글자면_거절한다() {
        assertThat(validator.validate(request("ㅇ")))
                .extracting(violation -> violation.getPropertyPath().toString())
                .containsExactly("productName");
    }

    @Test
    void 상품명이_두_글자_이상이면_통과한다() {
        assertThat(validator.validate(request("코튼 셔츠"))).isEmpty();
    }

    private QuoteCreateRequest request(String productName) {
        return new QuoteCreateRequest(1, null, productName, null, null, 7, null, 3000L,
                LocalDateTime.now().plusDays(7), false, null,
                List.of(new QuoteCreateRequest.Item("화이트 / M", 10, 18000L, false)));
    }
}
