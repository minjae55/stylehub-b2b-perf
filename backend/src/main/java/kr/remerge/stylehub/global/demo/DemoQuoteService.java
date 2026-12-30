package kr.remerge.stylehub.global.demo;

import kr.remerge.stylehub.domain.category.entity.Category;
import kr.remerge.stylehub.domain.category.repository.CategoryRepository;
import kr.remerge.stylehub.domain.company.entity.Brand;
import kr.remerge.stylehub.domain.company.repository.BrandRepository;
import kr.remerge.stylehub.domain.quote.dto.QuoteCreateRequest;
import kr.remerge.stylehub.domain.quote.repository.QuoteRepository;
import kr.remerge.stylehub.domain.quote.service.QuoteService;
import kr.remerge.stylehub.domain.sourcing.dto.SourcingRequestDto;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequest;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequestItem;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingSupplier;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingStatus;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingSupplierStatus;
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
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

@Profile("demo")
@Service
@RequiredArgsConstructor
public class DemoQuoteService {

    private record Offer(int priceDeltaPercent, int leadTimeDays) {
    }

    private static final List<Offer> OFFERS = List.of(
            new Offer(0, 7),
            new Offer(10, 4),
            new Offer(-5, 12),
            new Offer(5, 6),
            new Offer(-8, 14)
    );
    private static final int MIN_QUOTES = 2;

    static final List<String> SELLER_EMAILS = DemoCatalog.BRANDS.stream().map(DemoCatalog.BrandDef::email).toList();

    private final SourcingRequestRepository requestRepository;
    private final SourcingRequestItemRepository itemRepository;
    private final BrandRepository brandRepository;
    private final CategoryRepository categoryRepository;
    private final SourcingSupplierRepository supplierRepository;
    private final QuoteRepository quoteRepository;
    private final UserRepository userRepository;
    private final QuoteService quoteService;
    private final SourcingRequestService sourcingRequestService;

    @Transactional
    public SourcingRequestDto.DetailResponse createExamples(AuthUser actor, Integer requestId) {
        SourcingRequest request = requestRepository.findBySourcingRequestId(requestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.SOURCING_NOT_FOUND));
        verifyBuyer(actor, request);

        // The request lock serializes retries and concurrent calls before any quote is written.
        if (request.getStatus() == SourcingStatus.PENDING
                && !quoteRepository.existsBySourcingRequest_SourcingRequestId(requestId)) {
            LocalDateTime now = LocalDateTime.now();
            if (request.getExpiryDate() != null && request.getExpiryDate().isBefore(now.toLocalDate())) {
                throw new BusinessException(ErrorCode.INVALID_QUOTE_STATUS);
            }
            createQuotes(request, now);
        }

        return sourcingRequestService.getDetail(requestId, actor.companyId(), actor.userId(), actor.role());
    }

    static void verifyBuyer(AuthUser actor, SourcingRequest request) {
        boolean buyerRole = "BUYER".equals(actor.businessRole()) || "BOTH".equals(actor.businessRole());
        boolean owner = request.getBuyer().getUserId().equals(actor.userId());
        if (!buyerRole || !request.getBuyerCompanyId().equals(actor.companyId())
                || !(owner || "PRESIDENT".equals(actor.role()))) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
    }

    private void createQuotes(SourcingRequest request, LocalDateTime now) {
        Integer requestId = request.getSourcingRequestId();
        var assignments = supplierRepository.findAllBySourcingRequest_SourcingRequestId(requestId)
                .stream().collect(Collectors.toMap(SourcingSupplier::getSellerCompanyId, Function.identity()));

        List<User> sellers = SELLER_EMAILS.stream()
                .map(userRepository::findByEmail)
                .flatMap(Optional::stream)
                .filter(user -> user.getStatus() == UserStatus.APPROVED
                        && user.getBusinessRole() == BusinessRole.SELLER && user.getCompany() != null)
                .filter(user -> !Objects.equals(user.getCompany().getCompanyId(), request.getBuyerCompanyId()))
                .filter(user -> canUseAssignment(assignments.get(user.getCompany().getCompanyId())))
                .filter(distinctCompany())
                .limit(OFFERS.size())
                .toList();

        if (sellers.size() < MIN_QUOTES) {
            throw new BusinessException(ErrorCode.SOURCING_SUPPLIER_NOT_FOUND);
        }

        List<SourcingRequestItem> items = itemRepository.findBySourcingRequest_SourcingRequestId(requestId);
        long quantity = items.stream().mapToLong(SourcingRequestItem::getQuantity).sum();
        long unitPrice = unitPrice(request, quantity);
        // 유효기간은 분 단위가 붙으면 읽기 어려워서 7일 뒤 오후 6시로 맞춘다
        LocalDateTime validUntil = now.toLocalDate().plusDays(7).atTime(18, 0);
        if (request.getExpiryDate() != null) {
            LocalDateTime expiry = request.getExpiryDate().atTime(23, 59, 59);
            if (expiry.isBefore(validUntil)) {
                validUntil = expiry;
            }
        }

        List<Long> prices = offerPrices(unitPrice, sellers.size());
        for (int i = 0; i < sellers.size(); i++) {
            User seller = sellers.get(i);
            submit(request, seller, assignments.containsKey(seller.getCompany().getCompanyId()),
                    items, prices.get(i), OFFERS.get(i).leadTimeDays(), validUntil);
        }
    }

    // 정수 나눗셈(unitPrice / 100)은 100원 미만 단가에서 0이 되어 모든 견적이 같은 금액이 됐다.
    // 비율을 곱해 반올림하고, 같은 금액이 나오면 할인 견적은 내리고 할증 견적은 올려 견적마다 다르게 한다.
    static List<Long> offerPrices(long unitPrice, int count) {
        Set<Long> used = new HashSet<>();
        List<Long> prices = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            int delta = OFFERS.get(i).priceDeltaPercent();
            long price = Math.max(1L, Math.round(unitPrice * (100.0 + delta) / 100.0));
            boolean down = delta < 0;
            while (used.contains(price)) {
                if (down && price > 1) {
                    price--;
                } else {
                    down = false;
                    price++;
                }
            }
            used.add(price);
            prices.add(price);
        }
        return prices;
    }

    private static Predicate<User> distinctCompany() {
        Set<Integer> seen = new HashSet<>();
        return user -> seen.add(user.getCompany().getCompanyId());
    }

    private boolean canUseAssignment(SourcingSupplier assignment) {
        return assignment == null || (assignment.getQuote() == null
                && (assignment.getStatus() == SourcingSupplierStatus.SUGGESTED
                || assignment.getStatus() == SourcingSupplierStatus.RECOMMENDED));
    }

    private long unitPrice(SourcingRequest request, long quantity) {
        long price = request.getUnitPrice() != null ? request.getUnitPrice()
                : request.getTotalBudget() != null ? request.getTotalBudget() / Math.max(quantity, 1L) : 15_000L;
        return Math.max(1L, Math.min(price, Long.MAX_VALUE / Math.max(200L, quantity) / 2));
    }

    private void submit(SourcingRequest request, User seller, boolean assigned, List<SourcingRequestItem> items,
                        long price, int leadTimeDays, LocalDateTime validUntil) {
        if (!assigned) {
            supplierRepository.save(SourcingSupplier.builder()
                    .sourcingRequest(request)
                    .sellerCompanyId(seller.getCompany().getCompanyId())
                    .build());
        }

        List<QuoteCreateRequest.Item> quoteItems = items.isEmpty()
                ? List.of(new QuoteCreateRequest.Item("요청 사양 기준", 1, price, false))
                : items.stream().map(item -> new QuoteCreateRequest.Item(
                        item.getOptionSummary(), item.getQuantity(), price, false)).toList();

        // 견적서의 브랜드·카테고리가 "-"로 비지 않도록 공급사 대표 브랜드와 요청 카테고리 이름을 채운다.
        String brandName = brandRepository.findByCompany_CompanyIdOrderByBrandIdAsc(seller.getCompany().getCompanyId())
                .stream().map(Brand::getBrandName).filter(Objects::nonNull).findFirst()
                .orElse(request.getBrandName());
        String categoryName = request.getCategoryId() == null ? null
                : categoryRepository.findById(request.getCategoryId()).map(Category::getCategoryName).orElse(null);

        quoteService.createQuote(seller.getUserId(), new QuoteCreateRequest(
                request.getSourcingRequestId(), brandName, request.getProductName(), categoryName,
                request.getMainMaterial(), leadTimeDays, null, 0L, validUntil, false,
                "요청 사양 기준 견적입니다. 원단 수급에 따라 납기가 2~3일 달라질 수 있습니다.", quoteItems));
    }
}
