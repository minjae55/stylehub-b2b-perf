package kr.remerge.stylehub.global.demo;

import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.contract.dto.SellerContractCreateRequest;
import kr.remerge.stylehub.domain.contract.dto.SellerContractCreateResponse;
import kr.remerge.stylehub.domain.contract.dto.SellerContractSignRequest;
import kr.remerge.stylehub.domain.contract.entity.Contract;
import kr.remerge.stylehub.domain.contract.enumtype.ContractStatus;
import kr.remerge.stylehub.domain.contract.repository.ContractRepository;
import kr.remerge.stylehub.domain.contract.service.SellerContractService;
import kr.remerge.stylehub.domain.quote.constant.QuoteStatusCode;
import kr.remerge.stylehub.domain.quote.entity.Quote;
import kr.remerge.stylehub.domain.quote.repository.QuoteRepository;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequest;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingRequestRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import kr.remerge.stylehub.global.auth.dto.login.AuthUser;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import kr.remerge.stylehub.seed.demo.DemoCatalog;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DemoContractServiceTest {

    private static final AuthUser BUYER = new AuthUser(1, 10, "PRESIDENT", "BUYER");
    private static final int QUOTE_ID = 17;
    private static final int REQUEST_ID = 45;
    private static final int SELLER_COMPANY_ID = 21;

    @Mock private QuoteRepository quoteRepository;
    @Mock private SourcingRequestRepository requestRepository;
    @Mock private ContractRepository contractRepository;
    @Mock private UserRepository userRepository;
    @Mock private SellerContractService sellerContractService;
    @InjectMocks private DemoContractService service;

    @Test
    void createExample_승인된_견적이면_판매사가_계약서를_만들고_서명해_보낸다() {
        givenQuote(QuoteStatusCode.APPROVED, 10);
        when(contractRepository.findFirstByQuote_QuoteIdOrderByVersionDesc(QUOTE_ID)).thenReturn(Optional.empty());
        when(userRepository.findByEmail(DemoCatalog.DEMO_SELLER_EMAIL)).thenReturn(Optional.of(
                User.builder().userId(2).name("이도윤").company(Company.builder().companyId(SELLER_COMPANY_ID).build()).build()));
        when(sellerContractService.createContract(eq(2), any()))
                .thenReturn(new SellerContractCreateResponse(301, QUOTE_ID, "린넨 셔츠 생산 계약", ContractStatus.DRAFT));

        Integer contractId = service.createExample(BUYER, QUOTE_ID);

        assertThat(contractId).isEqualTo(301);
        ArgumentCaptor<SellerContractCreateRequest> created = ArgumentCaptor.forClass(SellerContractCreateRequest.class);
        verify(sellerContractService).createContract(eq(2), created.capture());
        assertThat(created.getValue().quoteId()).isEqualTo(QUOTE_ID);
        assertThat(created.getValue().deliveryDate()).isEqualTo(LocalDate.now().plusDays(7 + 14));
        ArgumentCaptor<SellerContractSignRequest> signed = ArgumentCaptor.forClass(SellerContractSignRequest.class);
        verify(sellerContractService).signAndSend(eq(2), eq(301), signed.capture(), anyString(), anyString());
        assertThat(signed.getValue().signatureText()).isEqualTo("이도윤");
        assertThat(Files.exists(Path.of(signed.getValue().signatureImageUrl()))).isTrue();
    }

    @Test
    void createExample_이미_보낸_계약서가_있으면_새로_만들지_않는다() {
        givenQuote(QuoteStatusCode.APPROVED, 10);
        Contract sent = mock(Contract.class);
        when(sent.getStatus()).thenReturn(ContractStatus.SELLER_SIGNED);
        when(sent.getContractId()).thenReturn(301);
        when(contractRepository.findFirstByQuote_QuoteIdOrderByVersionDesc(QUOTE_ID)).thenReturn(Optional.of(sent));

        assertThat(service.createExample(BUYER, QUOTE_ID)).isEqualTo(301);
        verifyNoInteractions(sellerContractService);
    }

    @Test
    void createExample_승인_전_견적이면_거절한다() {
        givenQuote(QuoteStatusCode.SUBMITTED, 10);
        when(contractRepository.findFirstByQuote_QuoteIdOrderByVersionDesc(QUOTE_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.createExample(BUYER, QUOTE_ID))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.INVALID_QUOTE_STATUS));
        verifyNoInteractions(sellerContractService);
    }

    @Test
    void createExample_다른_회사_요청의_견적이면_거절한다() {
        givenQuote(QuoteStatusCode.APPROVED, 99);

        assertThatThrownBy(() -> service.createExample(BUYER, QUOTE_ID))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.FORBIDDEN));
        verifyNoInteractions(sellerContractService, contractRepository);
    }

    private void givenQuote(String status, int buyerCompanyId) {
        SourcingRequest request = SourcingRequest.builder().sourcingRequestId(REQUEST_ID).buyerCompanyId(buyerCompanyId)
                .buyer(User.builder().userId(1).build()).productName("린넨 셔츠").build();
        Quote quote = Quote.builder().quoteId(QUOTE_ID).sourcingRequest(request).status(status)
                .productName("린넨 셔츠").leadTimeDays(7)
                .company(Company.builder().companyId(SELLER_COMPANY_ID).build()).build();
        when(quoteRepository.findById(QUOTE_ID)).thenReturn(Optional.of(quote));
        when(requestRepository.findBySourcingRequestId(REQUEST_ID)).thenReturn(Optional.of(request));
    }
}
