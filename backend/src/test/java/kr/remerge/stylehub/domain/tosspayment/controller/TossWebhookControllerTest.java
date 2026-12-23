package kr.remerge.stylehub.domain.tosspayment.controller;

import kr.remerge.stylehub.domain.tosspayment.service.TossWebhookService;
import kr.remerge.stylehub.global.exception.GlobalExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TossWebhookControllerTest {

    private TossWebhookService tossWebhookService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        tossWebhookService = mock(TossWebhookService.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new TossWebhookController(tossWebhookService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"eventType\":\"DEPOSIT_CALLBACK\"}", "{\"data\":{\"status\":\"DONE\"}}", "{\"data\":{\"paymentKey\":\" \"}}"})
    void 결제키가_없는_웹훅은_400으로_거르고_서비스를_부르지_않는다(String body) throws Exception {
        mockMvc.perform(post("/api/v1/payments/webhook").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("COMMON_001"));

        verify(tossWebhookService, never()).handle(any());
    }

    @Test
    void 결제키가_있는_웹훅은_서비스에_넘기고_200() throws Exception {
        mockMvc.perform(post("/api/v1/payments/webhook").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventType\":\"DEPOSIT_CALLBACK\",\"data\":{\"paymentKey\":\"pk_1\",\"status\":\"DONE\"}}"))
                .andExpect(status().isOk());

        verify(tossWebhookService).handle(any());
    }
}
