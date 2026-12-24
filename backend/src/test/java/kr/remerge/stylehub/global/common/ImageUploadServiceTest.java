package kr.remerge.stylehub.global.common;

import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.client.MockServerRestTemplateCustomizer;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.ExpectedCount;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.HttpClientErrorException;

import java.net.SocketTimeoutException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.hamcrest.Matchers.startsWith;

class ImageUploadServiceTest {

    private static final String STORAGE = "https://storage.test";

    private ImageUploadService service;
    private MockRestServiceServer server;
    private final MockMultipartFile signature =
            new MockMultipartFile("file", "sign.png", "image/png", new byte[]{1, 2, 3});

    @BeforeEach
    void setUp() {
        MockServerRestTemplateCustomizer customizer = new MockServerRestTemplateCustomizer();
        service = new ImageUploadService(new RestTemplateBuilder(customizer));
        server = customizer.getServer();
        ReflectionTestUtils.setField(service, "supabaseUrl", STORAGE);
        ReflectionTestUtils.setField(service, "supabaseKey", "test-key");
        ReflectionTestUtils.setField(service, "bucket", "images");
        ReflectionTestUtils.setField(service, "pdfBucket", "pdfs");
    }

    @Test
    @DisplayName("저장소가 잠깐 544를 돌려줘도 한 번 다시 올려서 성공한다")
    void upload_일시장애_재시도로_성공() {
        server.expect(requestTo(startsWith(STORAGE + "/storage/v1/object/images/contract-signatures/")))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withStatus(HttpStatusCode.valueOf(544)));
        server.expect(requestTo(startsWith(STORAGE + "/storage/v1/object/images/contract-signatures/")))
                .andRespond(withSuccess());

        String url = service.upload(signature, "contract-signatures");

        assertThat(url).startsWith(STORAGE + "/storage/v1/object/public/images/contract-signatures/").endsWith(".png");
        server.verify();
    }

    @Test
    @DisplayName("다시 올려도 5xx면 503 파일 저장소 오류로 알린다")
    void upload_두번_5xx_503() {
        server.expect(ExpectedCount.times(2), requestTo(startsWith(STORAGE)))
                .andRespond(withStatus(HttpStatus.BAD_GATEWAY));

        assertThatThrownBy(() -> service.upload(signature, "contract-signatures"))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.FILE_STORAGE_UNAVAILABLE);
        assertThat(ErrorCode.FILE_STORAGE_UNAVAILABLE.getHttpStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        server.verify();
    }

    @Test
    @DisplayName("응답 시간 초과 같은 연결 실패도 한 번 다시 시도한다")
    void uploadPdf_시간초과_재시도로_성공() {
        server.expect(requestTo(startsWith(STORAGE + "/storage/v1/object/pdfs/contracts/7/")))
                .andRespond(withException(new SocketTimeoutException("Read timed out")));
        server.expect(requestTo(startsWith(STORAGE + "/storage/v1/object/pdfs/contracts/7/")))
                .andRespond(withSuccess());

        String url = service.uploadPdf(new byte[]{9}, "contracts/7");

        assertThat(url).startsWith(STORAGE + "/storage/v1/object/public/pdfs/contracts/7/").endsWith(".pdf");
        server.verify();
    }

    @Test
    @DisplayName("4xx는 다시 보내도 같으므로 다시 시도하지 않는다")
    void upload_4xx_재시도안함() {
        server.expect(ExpectedCount.once(), requestTo(startsWith(STORAGE)))
                .andRespond(withStatus(HttpStatus.BAD_REQUEST));

        assertThatThrownBy(() -> service.upload(signature, "contract-signatures"))
                .isInstanceOf(HttpClientErrorException.class);
        server.verify();
    }
}
