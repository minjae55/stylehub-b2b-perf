package kr.remerge.stylehub.domain.negotiation.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class NegotiationCreateRequestValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void 요청_내용이_한_글자면_거절한다() {
        assertThat(validator.validate(request("ㅇ")))
                .extracting(violation -> violation.getPropertyPath().toString())
                .containsExactly("content");
    }

    @Test
    void 요청_내용이_두_글자_이상이면_통과한다() {
        assertThat(validator.validate(request("단가 조정 부탁드려요"))).isEmpty();
    }

    private NegotiationCreateRequest request(String content) {
        return new NegotiationCreateRequest(1, null, content, null, null, "QUOTE");
    }
}
