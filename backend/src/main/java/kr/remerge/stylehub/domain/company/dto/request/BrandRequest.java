package kr.remerge.stylehub.domain.company.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BrandRequest(
        @NotBlank(message = "브랜드명을 입력해 주세요.")
        @Size(max = 100, message = "브랜드명은 100자 이하로 입력해 주세요.")
        String brandName,

        @Size(max = 2000)
        String brandLogoUrl
) {
}
