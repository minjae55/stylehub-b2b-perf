package kr.remerge.stylehub.domain.company.client;

import kr.remerge.stylehub.domain.company.dto.response.OcrResponse;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

// 인식 결과를 비워 돌려주므로 사업자 정보는 직접 입력한다
@Component
@Primary
@Profile("demo")
public class StubOcrApiClient extends OcrApiClient {

    @Override
    public OcrResponse callOcr(MultipartFile file) {
        return new OcrResponse(List.of(
                new OcrResponse.OcrImage("demo", "biz_license", "SUCCESS", "demo", List.of())
        ));
    }
}
