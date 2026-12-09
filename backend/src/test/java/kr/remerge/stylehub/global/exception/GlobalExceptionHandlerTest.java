package kr.remerge.stylehub.global.exception;

import kr.remerge.stylehub.global.response.ApiResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    @Test
    void 없는_주소는_404로_응답한다() {
        ResponseEntity<ApiResponse<Void>> response = new GlobalExceptionHandler()
                .handleNoResourceFound(new NoResourceFoundException(HttpMethod.GET, "v3/api-docs"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(response.getBody().getCode()).isEqualTo(ErrorCode.NOT_FOUND.getCode());
    }
}
