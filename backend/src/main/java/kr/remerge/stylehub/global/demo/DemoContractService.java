package kr.remerge.stylehub.global.demo;

import kr.remerge.stylehub.domain.contract.dto.SellerContractCreateRequest;
import kr.remerge.stylehub.domain.contract.dto.SellerContractSignRequest;
import kr.remerge.stylehub.domain.contract.entity.Contract;
import kr.remerge.stylehub.domain.contract.enumtype.ContractStatus;
import kr.remerge.stylehub.domain.contract.repository.ContractRepository;
import kr.remerge.stylehub.domain.contract.service.SellerContractService;
import kr.remerge.stylehub.domain.quote.entity.Quote;
import kr.remerge.stylehub.domain.quote.constant.QuoteStatusCode;
import kr.remerge.stylehub.domain.quote.repository.QuoteRepository;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingRequestRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import kr.remerge.stylehub.global.auth.dto.login.AuthUser;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import kr.remerge.stylehub.seed.demo.DemoSignatureImage;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Objects;
import java.util.Optional;

@Profile("demo")
@Service
@RequiredArgsConstructor
public class DemoContractService {

    private final QuoteRepository quoteRepository;
    private final SourcingRequestRepository requestRepository;
    private final ContractRepository contractRepository;
    private final UserRepository userRepository;
    private final SellerContractService sellerContractService;

    @Transactional
    public Integer createExample(AuthUser actor, Integer quoteId) {
        Quote quote = quoteRepository.findById(quoteId)
                .orElseThrow(() -> new BusinessException(ErrorCode.QUOTE_NOT_FOUND));
        // 같은 요청 행을 잠가 버튼을 여러 번 눌러도 계약서가 하나만 만들어지게 한다.
        DemoQuoteService.verifyBuyer(actor, requestRepository
                .findBySourcingRequestId(quote.getSourcingRequest().getSourcingRequestId())
                .orElseThrow(() -> new BusinessException(ErrorCode.SOURCING_NOT_FOUND)));

        Optional<Contract> existing = contractRepository.findFirstByQuote_QuoteIdOrderByVersionDesc(quoteId);
        if (existing.isPresent() && existing.get().getStatus() != ContractStatus.DRAFT) {
            return existing.get().getContractId();
        }
        if (!QuoteStatusCode.APPROVED.equals(quote.getStatus())) {
            throw new BusinessException(ErrorCode.INVALID_QUOTE_STATUS);
        }

        User seller = findSeller(quote);
        Integer contractId = sellerContractService.createContract(seller.getUserId(), new SellerContractCreateRequest(
                quoteId,
                quote.getProductName() + " 생산 계약",
                LocalDate.now().plusDays(quote.getLeadTimeDays() + 14L),
                "계약 체결 후 전액 선결제",
                "불량품은 수령 후 7일 안에 같은 수량으로 교환",
                null
        )).contractId();
        sellerContractService.signAndSend(seller.getUserId(), contractId,
                new SellerContractSignRequest(seller.getName(), DemoSignatureImage.path()),
                "127.0.0.1", "StyleHub demo");
        return contractId;
    }

    private User findSeller(Quote quote) {
        Integer companyId = quote.getCompany().getCompanyId();
        return DemoQuoteService.SELLER_EMAILS.stream()
                .map(userRepository::findByEmail)
                .flatMap(Optional::stream)
                .filter(user -> user.getCompany() != null
                        && Objects.equals(user.getCompany().getCompanyId(), companyId))
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN));
    }
}
