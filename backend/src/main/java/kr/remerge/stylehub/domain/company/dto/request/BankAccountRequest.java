package kr.remerge.stylehub.domain.company.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record BankAccountRequest(
        @NotBlank(message = "은행을 선택해 주세요.")
        @Size(max = 50)
        String bankName,

        @NotBlank(message = "계좌번호를 입력해 주세요.")
        @Pattern(regexp = "^[0-9-]{8,30}$", message = "계좌번호는 숫자와 '-'만 입력해 주세요.")
        String accountNumber,

        @NotBlank(message = "예금주를 입력해 주세요.")
        @Size(max = 50)
        String accountHolder
) {
}
