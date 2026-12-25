package kr.remerge.stylehub.domain.quote.service;

import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.quote.constant.QuoteStatusCode;
import kr.remerge.stylehub.domain.quote.dto.QuoteCreateRequest;
import kr.remerge.stylehub.domain.quote.dto.QuoteCreateResponse;
import kr.remerge.stylehub.domain.quote.dto.QuoteDetailResponse;
import kr.remerge.stylehub.domain.quote.dto.QuoteReviseItem;
import kr.remerge.stylehub.domain.quote.entity.Quote;
import kr.remerge.stylehub.domain.quote.entity.QuoteItem;
import kr.remerge.stylehub.domain.quote.repository.QuoteItemRepository;
import kr.remerge.stylehub.domain.quote.repository.QuoteRepository;
import kr.remerge.stylehub.domain.quote.pdf.QuotePdfGenerator;
import kr.remerge.stylehub.domain.quote.pdf.QuotePdfParty;
import kr.remerge.stylehub.domain.company.repository.CompanyRepository;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequest;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingSupplier;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingStatus;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingSupplierStatus;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingRequestRepository;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingSupplierRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.enumtype.UserRole;
import kr.remerge.stylehub.domain.user.support.UserReader;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class QuoteService {

    private final QuoteRepository quoteRepository;
    private final QuoteItemRepository quoteItemRepository;
    private final UserReader userReader;
    private final SourcingRequestRepository sourcingRequestRepository;
    private final SourcingSupplierRepository sourcingSupplierRepository;
    private final QuotePdfGenerator quotePdfGenerator;
    private final CompanyRepository companyRepository;

    @Transactional
    public QuoteCreateResponse createQuote(
            Integer userId,
            QuoteCreateRequest request
    ) {

        User seller = userReader.getCompanyUser(userId);
        Company company = seller.getCompany();

        SourcingRequest sourcingRequest =
                findSourcingRequest(request.sourcingRequestId());

        SourcingSupplier supplier =
                findAssignedSupplier(sourcingRequest.getSourcingRequestId(),
                        company.getCompanyId()
                );

        validateQuoteSubmission(supplier);

        QuoteAmounts amounts =
                validateAndCalculateAmounts(request);

        LocalDateTime now = LocalDateTime.now();

        Quote quote = quoteRepository.save(
                buildQuote(
                        request,
                        sourcingRequest,
                        seller,
                        company,
                        amounts,
                        now
                )
        );

        quoteItemRepository.saveAll(
                buildQuoteItems(
                        request.items(),
                        quote,
                        now
                )
        );

        supplier.quote(quote);

        // 이 공급사의 배정 상태(SourcingSupplier)뿐 아니라 요청 전체 상태(SourcingRequest)도
        // 첫 견적이 들어온 시점에 PENDING -> QUOTED로 전이해야 바이어 쪽에 "견적수신"으로 표시됨.
        if (sourcingRequest.getStatus() == SourcingStatus.PENDING) {
            sourcingRequest.quote();
        }
        return QuoteCreateResponse.from(quote);

    }

    // 협의(재견적 요청)에 대한 셀러 응답으로 새 버전의 견적을 만든다.
    // sourcingRequest/buyer/seller/company 등 바뀌지 않는 식별 정보는 원본에서 그대로 물려받고,
    // 조건(리드타임/배송비/유효기간/셀러메모/품목)만 새로 반영해 parentQuote/version을 연결한다.
    @Transactional
    public Quote createRevisedQuote(
            Quote original,
            Integer leadTimeDays,
            Long shippingFee,
            LocalDateTime validUntil,
            String sellerMemo,
            List<QuoteReviseItem> items
    ) {

        boolean sampleAvailable = "AVAILABLE".equals(original.getSampleAvailable());
        boolean hasSampleItem = items.stream().anyMatch(item -> Boolean.TRUE.equals(item.sample()));
        if (sampleAvailable != hasSampleItem) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }

        LocalDateTime now = LocalDateTime.now();

        long subtotalAmount = items.stream()
                .mapToLong(item -> item.unitPrice() * item.quantity())
                .sum();

        long totalAmount = subtotalAmount + shippingFee;

        Quote revisedQuote = quoteRepository.save(
                Quote.builder()
                        .quoteNo(createQuoteNo(now))
                        .sourcingRequest(original.getSourcingRequest())
                        .buyer(original.getBuyer())
                        .seller(original.getSeller())
                        .company(original.getCompany())
                        .companyName(original.getCompanyName())
                        .buyerName(original.getBuyerName())
                        .sellerName(original.getSellerName())
                        .parentQuote(original)
                        .version(original.getVersion() + 1)
                        .brandName(original.getBrandName())
                        .productName(original.getProductName())
                        .categoryName(original.getCategoryName())
                        .material(original.getMaterial())
                        .leadTimeDays(leadTimeDays)
                        .deliveryCompany(original.getDeliveryCompany())
                        .shippingFee(shippingFee)
                        .validUntil(validUntil)
                        .sampleAvailable(original.getSampleAvailable())
                        .sellerMemo(sellerMemo)
                        .subtotalAmount(subtotalAmount)
                        .totalAmount(totalAmount)
                        .status(QuoteStatusCode.SUBMITTED)
                        .createdAt(now)
                        .submittedAt(now)
                        .build()
        );

        List<QuoteItem> revisedItems = items.stream()
                .map(item -> QuoteItem.builder()
                        .quote(revisedQuote)
                        .optionSummary(item.optionSummary())
                        .quantity(item.quantity())
                        .unitPrice(item.unitPrice())
                        .totalPrice(item.unitPrice() * item.quantity())
                        .isSample(item.sample())
                        .createdAt(now)
                        .build()
                )
                .toList();

        quoteItemRepository.saveAll(revisedItems);

        // 원본은 새 버전으로 대체되어 더 이상 별도 행으로 노출되거나 채택/거절 등의 액션
        // 대상이 되면 안 되므로 SUPERSEDED로 전환한다. (목록 조회 시 체인의 최신 버전만 보여주는
        // 필터링과 짝을 이루는 처리 — QuoteBuyerService/QuoteSellerService의 getQuoteList 참고)
        original.changeStatus(QuoteStatusCode.SUPERSEDED);

        return revisedQuote;
    }

    private void validateQuoteSubmission(SourcingSupplier supplier) {
        if (supplier.getStatus() == SourcingSupplierStatus.QUOTED) {
            throw new BusinessException(ErrorCode.QUOTE_ALREADY_SUBMITTED);
        }

        boolean canSubmit =
                supplier.getStatus() == SourcingSupplierStatus.SUGGESTED
                        || supplier.getStatus() == SourcingSupplierStatus.RECOMMENDED;

        if (!canSubmit) {
            throw new BusinessException(ErrorCode.INVALID_QUOTE_STATUS);
        }
    }

    @Transactional
    public QuoteDetailResponse getQuoteDetail(
            Integer userId,
            Integer quoteId
    ) {
        User user = userReader.getUserWithCompany(userId);

        Quote quote = quoteRepository.findById(quoteId)
                .orElseThrow(() -> new BusinessException(ErrorCode.QUOTE_NOT_FOUND));

        validateQuoteAccess(user, quote);

        if (Objects.equals(
                quote.getBuyer().getUserId(),
                user.getUserId()
        )) {
            quote.markViewed();
        }

        List<QuoteItem> items
                = quoteItemRepository.findByQuote_QuoteId(quoteId);

        Integer companyId = user.getCompany() == null
                ? null
                : user.getCompany().getCompanyId();

        return QuoteDetailResponse.from(
                quote,
                items,
                companyId,
                userId,
                user.getRole().name()
        );
    }

    @Transactional
    public byte[] generateQuotePdf(Integer userId, Integer quoteId) {
        QuoteDetailResponse detail = getQuoteDetail(userId, quoteId);
        Quote quote = quoteRepository.findById(quoteId)
                .orElseThrow(() -> new BusinessException(ErrorCode.QUOTE_NOT_FOUND));
        Company buyerCompany = companyRepository
                .findById(quote.getSourcingRequest().getBuyerCompanyId())
                .orElse(null);

        return quotePdfGenerator.generate(
                detail,
                QuotePdfParty.of(quote.getCompany(), detail.companyName(), detail.sellerName()),
                QuotePdfParty.of(buyerCompany, null, detail.buyerName())
        );
    }

    private void validateQuoteAccess(User user, Quote quote) {

        boolean isAdmin = user.getRole() == UserRole.ADMIN;

        boolean isBuyer = Objects.equals(
                quote.getBuyer().getUserId(),
                user.getUserId()
        );

        boolean isBuyerCompanyPresident =
                user.getRole() == UserRole.PRESIDENT
                        && user.getCompany() != null
                        && Objects.equals(
                        quote.getBuyer().getCompany().getCompanyId(),
                        user.getCompany().getCompanyId()
                );

        boolean isSeller = Objects.equals(
                quote.getSeller().getUserId(),
                user.getUserId()
        );

        boolean isSellerCompanyPresident =
                user.getRole() == UserRole.PRESIDENT
                        && user.getCompany() != null
                        && Objects.equals(
                        quote.getCompany().getCompanyId(),
                        user.getCompany().getCompanyId()
                );

        boolean allowed =  isAdmin
                || isBuyer
                || isSeller
                || isSellerCompanyPresident;

        if (!allowed) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }



    }

    private List<QuoteItem> buildQuoteItems(
            List<QuoteCreateRequest.Item> items,
            Quote quote,
            LocalDateTime now
    ) {

        return items.stream()
                .map(item -> QuoteItem.builder()
                        .quote(quote)
                        .optionSummary(item.optionSummary())
                        .quantity(item.quantity())
                        .unitPrice(item.unitPrice())
                        .totalPrice(
                                item.unitPrice() * item.quantity()
                        )
                        .isSample(item.sample())
                        .createdAt(now)
                        .build()
                )
                .toList();


    }

    private Quote buildQuote(QuoteCreateRequest request, SourcingRequest sourcingRequest, User seller, Company company, QuoteAmounts amounts, LocalDateTime now) {
        return Quote.builder()
                .quoteNo(createQuoteNo(now))
                .sourcingRequest(sourcingRequest)
                .buyer(sourcingRequest.getBuyer())
                .seller(seller)
                .company(company)
                .companyName(company.getName())
                .buyerName(
                        sourcingRequest.getBuyer().getName()
                )
                .sellerName(seller.getName())
                .brandName(request.brandName())
                .productName(request.productName())
                .categoryName(request.categoryName())
                .material(request.material())
                .leadTimeDays(request.leadTimeDays())
                .deliveryCompany(request.deliveryCompany())
                .shippingFee(request.shippingFee())
                .validUntil(request.validUntil())
                .sampleAvailable(
                        Boolean.TRUE.equals(
                                request.sampleAvailable()
                        )
                                ? "AVAILABLE"
                                : "UNAVAILABLE"
                )
                .sellerMemo(request.sellerMemo())
                .subtotalAmount(
                        amounts.subtotalAmount()
                )
                .totalAmount(amounts.totalAmount())
                .status(QuoteStatusCode.SUBMITTED)
                .createdAt(now)
                .submittedAt(now)
                .build();
    }

    private String createQuoteNo(LocalDateTime now) {
        String date = now.format(DateTimeFormatter.ofPattern("yyyyMMdd"));

        String randomValue = UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 8)
                .toUpperCase();

        return "QT-" + date + "-" + randomValue;

    }

    private QuoteAmounts validateAndCalculateAmounts(
            QuoteCreateRequest request
    ) {
        long subtotalAmount = 0L;
        boolean hasSampleItem = false;

        for (QuoteCreateRequest.Item item : request.items()) {
            long itemTotalPrice =
                    item.unitPrice() * item.quantity();

            subtotalAmount += itemTotalPrice;

            if (Boolean.TRUE.equals(item.sample())) {
                hasSampleItem = true;
            }
        }

        if (Boolean.TRUE.equals(request.sampleAvailable()) != hasSampleItem) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }

        long totalAmount =
                subtotalAmount + request.shippingFee();

        return new QuoteAmounts(
                subtotalAmount,
                totalAmount
        );
    }

    private SourcingSupplier findAssignedSupplier(
            Integer sourcingRequestId,
            Integer companyId
    ) {
        return sourcingSupplierRepository
                .findBySourcingRequest_SourcingRequestIdAndSellerCompanyIdAndStatusIn(
                        sourcingRequestId,
                        companyId,
                        List.of(
                                SourcingSupplierStatus.SUGGESTED,
                                SourcingSupplierStatus.RECOMMENDED
                        )
                )
                .orElseThrow(() ->
                        new BusinessException(ErrorCode.FORBIDDEN)
                );
    }

    private SourcingRequest findSourcingRequest(
            Integer sourcingRequestId
    ) {
        return sourcingRequestRepository.findById(sourcingRequestId)
                .orElseThrow(() ->
                        new BusinessException(ErrorCode.SOURCING_NOT_FOUND)
                );
    }

    private record QuoteAmounts(
            long subtotalAmount,
            long totalAmount
    ) {
    }
}
