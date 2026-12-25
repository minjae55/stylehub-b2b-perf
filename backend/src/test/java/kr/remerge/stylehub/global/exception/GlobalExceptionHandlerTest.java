package kr.remerge.stylehub.global.exception;

import kr.remerge.stylehub.global.response.ApiResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GlobalExceptionHandlerTest {

    @Test
    void 없는_주소는_404로_응답한다() {
        ResponseEntity<ApiResponse<Void>> response = new GlobalExceptionHandler()
                .handleNoResourceFound(new NoResourceFoundException(HttpMethod.GET, "v3/api-docs"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(response.getBody().getCode()).isEqualTo(ErrorCode.NOT_FOUND.getCode());
    }

    @Test
    void 클라이언트가_연결을_끊으면_500_오류로_처리하지_않는다() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new DisconnectingController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mockMvc.perform(get("/disconnect"))
                .andExpect(status().isOk())
                .andExpect(content().string(""));
    }

    @Test
    void JSON_형식이_아닌_본문은_400으로_응답한다() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new EchoController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mockMvc.perform(post("/echo").contentType(MediaType.APPLICATION_JSON).content("not-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(ErrorCode.INVALID_INPUT.getCode()));
    }

    @Test
    void 본문이_비어_있으면_400으로_응답한다() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new EchoController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mockMvc.perform(post("/echo").contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(ErrorCode.INVALID_INPUT.getCode()));
    }

    @Test
    void 필수_파라미터가_없거나_형식이_틀리면_400으로_응답한다() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new ParamController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mockMvc.perform(get("/param"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(ErrorCode.INVALID_INPUT.getCode()));
        mockMvc.perform(get("/param").param("type", "XYZ"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(ErrorCode.INVALID_INPUT.getCode()));
    }

    @Test
    void 지원하지_않는_메서드는_405로_응답한다() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new EchoController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mockMvc.perform(get("/echo"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.code").value(ErrorCode.METHOD_NOT_ALLOWED.getCode()));
    }

    @RestController
    static class EchoController {
        record Body(String name) {}

        @PostMapping("/echo")
        String echo(@RequestBody Body body) {
            return body.name();
        }
    }

    @RestController
    static class DisconnectingController {
        @GetMapping("/disconnect")
        void disconnect() throws AsyncRequestNotUsableException {
            throw new AsyncRequestNotUsableException("ServletOutputStream failed to flush: Broken pipe");
        }
    }

    enum ParamType { READY, CUSTOM }

    @RestController
    static class ParamController {
        @GetMapping("/param")
        String param(@RequestParam ParamType type) {
            return type.name();
        }
    }
}
