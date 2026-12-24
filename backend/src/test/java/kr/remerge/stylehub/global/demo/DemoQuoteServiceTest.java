package kr.remerge.stylehub.global.demo;

import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.quote.dto.QuoteCreateRequest;
import kr.remerge.stylehub.domain.quote.repository.QuoteRepository;
import kr.remerge.stylehub.domain.quote.service.QuoteService;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequest;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequestItem;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingSupplier;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingStatus;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingRequestItemRepository;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingRequestRepository;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingSupplierRepository;
import kr.remerge.stylehub.domain.sourcing.service.SourcingRequestService;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.enumtype.BusinessRole;
import kr.remerge.stylehub.domain.user.enumtype.UserStatus;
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

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DemoQuoteServiceTest {

    private static final AuthUser BUYER = new AuthUser(1, 10, "PRESIDENT", "BUYER");
    private static final int REQUEST_ID = 45;

    @Mock private SourcingRequestRepository requestRepository;
    @Mock private SourcingRequestItemRepository itemRepository;
    @Mock private SourcingSupplierRepository supplierRepository;
    @Mock private QuoteRepository quoteRepository;
    @Mock private UserRepository userRepository;
    @Mock private QuoteService quoteService;
    @Mock private SourcingRequestService sourcingRequestService;
    @InjectMocks private DemoQuoteService service;

    @Test
    void createsTwoDistinctQuotesAndDoesNotRepeat() {
        givenRequest(SourcingStatus.PENDING);
        SourcingSupplier assigned = SourcingSupplier.builder().sellerCompanyId(21).build();
        when(supplierRepository.findAllBySourcingRequest_SourcingRequestId(REQUEST_ID)).thenReturn(List.of(assigned));
        when(itemRepository.findBySourcingRequest_SourcingRequestId(REQUEST_ID)).thenReturn(List.of(
                SourcingRequestItem.builder().quantity(30).optionSummary("색상: 블랙").build()));
        when(userRepository.findByEmail(DemoCatalog.DEMO_SELLER_EMAIL)).thenReturn(Optional.of(seller(2, 21)));
        when(userRepository.findByEmail("seller-monodaily@stylehub-demo.com")).thenReturn(Optional.of(seller(3, 22)));
        when(quoteRepository.existsBySourcingRequest_SourcingRequestId(REQUEST_ID)).thenReturn(false, true);

        service.createExamples(BUYER, REQUEST_ID);
        service.createExamples(BUYER, REQUEST_ID);

        ArgumentCaptor<QuoteCreateRequest> quotes = ArgumentCaptor.forClass(QuoteCreateRequest.class);
        verify(quoteService, times(2)).createQuote(anyInt(), quotes.capture());
        assertThat(quotes.getAllValues()).extracting(QuoteCreateRequest::leadTimeDays).containsExactly(7, 4);
        assertThat(quotes.getAllValues()).extracting(quote -> quote.items().get(0).unitPrice())
                .containsExactly(15_000L, 16_500L);
        assertThat(quotes.getAllValues()).allSatisfy(quote -> {
            assertThat(quote.sourcingRequestId()).isEqualTo(REQUEST_ID);
            assertThat(quote.items().get(0).quantity()).isEqualTo(30);
        });
        verify(supplierRepository).save(any(SourcingSupplier.class));
        verify(sourcingRequestService, times(2)).getDetail(REQUEST_ID, 10, 1, "PRESIDENT");
    }

    @Test
    void createsFiveQuotesFromDistinctCompaniesWhenEnoughSellersExist() {
        givenRequest(SourcingStatus.PENDING);
        when(itemRepository.findBySourcingRequest_SourcingRequestId(REQUEST_ID)).thenReturn(List.of(
                SourcingRequestItem.builder().quantity(30).optionSummary("색상: 블랙").build()));
        when(quoteRepository.existsBySourcingRequest_SourcingRequestId(REQUEST_ID)).thenReturn(false);
        when(userRepository.findByEmail(DemoCatalog.DEMO_SELLER_EMAIL)).thenReturn(Optional.of(seller(2, 21)));
        List<String> others = DemoCatalog.BRANDS.stream().skip(1)
                .map(brand -> "seller-" + brand.slug() + "@stylehub-demo.com").toList();
        when(userRepository.findByEmail(others.get(0))).thenReturn(Optional.of(seller(3, 21)));
        for (int i = 1; i < others.size(); i++) {
            lenient().when(userRepository.findByEmail(others.get(i))).thenReturn(Optional.of(seller(3 + i, 22 + i)));
        }

        service.createExamples(BUYER, REQUEST_ID);

        ArgumentCaptor<Integer> sellerIds = ArgumentCaptor.forClass(Integer.class);
        ArgumentCaptor<QuoteCreateRequest> quotes = ArgumentCaptor.forClass(QuoteCreateRequest.class);
        verify(quoteService, times(5)).createQuote(sellerIds.capture(), quotes.capture());
        assertThat(sellerIds.getAllValues()).doesNotContain(3).doesNotHaveDuplicates();
        assertThat(quotes.getAllValues()).extracting(QuoteCreateRequest::leadTimeDays)
                .containsExactly(7, 4, 12, 6, 14);
        assertThat(quotes.getAllValues()).extracting(quote -> quote.items().get(0).unitPrice())
                .containsExactly(15_000L, 16_500L, 14_250L, 15_750L, 13_800L);
        verify(supplierRepository, times(5)).save(any(SourcingSupplier.class));
    }

    @Test
    void doesNotWriteQuotesForAnotherCompany() {
        givenRequest(SourcingStatus.PENDING);
        AuthUser anotherCompany = new AuthUser(2, 20, "PRESIDENT", "BUYER");

        assertThatThrownBy(() -> service.createExamples(anotherCompany, REQUEST_ID))
                .isInstanceOfSatisfying(BusinessException.class,
                        error -> assertThat(error.getErrorCode()).isEqualTo(ErrorCode.FORBIDDEN));
        verifyNoInteractions(quoteService, supplierRepository, sourcingRequestService);
    }

    @Test
    void doesNotAddQuotesToAWithdrawnRequest() {
        givenRequest(SourcingStatus.WITHDRAWN);

        service.createExamples(BUYER, REQUEST_ID);

        verifyNoInteractions(quoteService, supplierRepository);
    }

    @Test
    void refusesToCreateAPartialPairWhenOnlyOneSellerIsAvailable() {
        givenRequest(SourcingStatus.PENDING);
        when(userRepository.findByEmail(DemoCatalog.DEMO_SELLER_EMAIL)).thenReturn(Optional.of(seller(2, 21)));

        assertThatThrownBy(() -> service.createExamples(BUYER, REQUEST_ID))
                .isInstanceOfSatisfying(BusinessException.class,
                        error -> assertThat(error.getErrorCode()).isEqualTo(ErrorCode.SOURCING_SUPPLIER_NOT_FOUND));
        verifyNoInteractions(quoteService);
        verify(supplierRepository, never()).save(any(SourcingSupplier.class));
    }

    @Test
    void offerPrices_단가가_100원_미만이어도_견적마다_금액이_다르다() {
        assertThat(DemoQuoteService.offerPrices(15L, 5)).containsExactly(15L, 17L, 14L, 16L, 13L);
        assertThat(DemoQuoteService.offerPrices(1L, 5)).doesNotHaveDuplicates().allMatch(price -> price >= 1);
    }

    private void givenRequest(SourcingStatus status) {
        SourcingRequest request = SourcingRequest.builder().sourcingRequestId(REQUEST_ID).buyerCompanyId(10)
                .buyer(User.builder().userId(1).build()).status(status)
                .productName("린넨 셔츠").unitPrice(15_000L).build();
        when(requestRepository.findBySourcingRequestId(REQUEST_ID)).thenReturn(Optional.of(request));
    }

    private User seller(int id, int companyId) {
        return User.builder().userId(id).status(UserStatus.APPROVED).businessRole(BusinessRole.SELLER)
                .company(Company.builder().companyId(companyId).build()).build();
    }
}
