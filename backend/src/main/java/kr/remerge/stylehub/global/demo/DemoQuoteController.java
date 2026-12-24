package kr.remerge.stylehub.global.demo;

import kr.remerge.stylehub.domain.sourcing.dto.SourcingRequestDto;
import kr.remerge.stylehub.global.auth.dto.login.AuthUser;
import kr.remerge.stylehub.global.auth.security.LoginUser;
import kr.remerge.stylehub.global.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@Profile("demo")
@RestController
@RequiredArgsConstructor
public class DemoQuoteController {

    private final DemoQuoteService demoQuoteService;
    private final DemoContractService demoContractService;

    @PostMapping("/api/sourcing/requests/{requestId}/demo-quotes")
    public ApiResponse<SourcingRequestDto.DetailResponse> createExamples(
            @LoginUser AuthUser actor, @PathVariable Integer requestId) {
        return ApiResponse.success(demoQuoteService.createExamples(actor, requestId));
    }

    @PostMapping("/api/buyer/quotes/{quoteId}/demo-contract")
    public ApiResponse<Integer> createExampleContract(
            @LoginUser AuthUser actor, @PathVariable Integer quoteId) {
        return ApiResponse.success(demoContractService.createExample(actor, quoteId));
    }
}
