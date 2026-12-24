package kr.remerge.stylehub.global.demo;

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
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;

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

    private static final List<String> SELLER_EMAILS = Stream.concat(
            Stream.of(DemoCatalog.DEMO_SELLER_EMAIL),
            DemoCatalog.BRANDS.stream().skip(1).map(brand -> "seller-" + brand.slug() + "@stylehub-demo.com")
    ).toList();

    private final SourcingRequestRepository requestRepository;
    private final SourcingRequestItemRepository itemRepository;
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

    private void verifyBuyer(AuthUser actor, SourcingRequest request) {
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
        LocalDateTime validUntil = now.plusDays(7);
        if (request.getExpiryDate() != null) {
            LocalDateTime expiry = request.getExpiryDate().atTime(23, 59, 59);
            if (expiry.isBefore(validUntil)) {
                validUntil = expiry;
            }
        }

        for (int i = 0; i < sellers.size(); i++) {
            User seller = sellers.get(i);
            Offer offer = OFFERS.get(i);
            long price = Math.max(1L, unitPrice + unitPrice / 100 * offer.priceDeltaPercent());
            submit(request, seller, assignments.containsKey(seller.getCompany().getCompanyId()),
                    items, price, offer.leadTimeDays(), validUntil);
        }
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

        quoteService.createQuote(seller.getUserId(), new QuoteCreateRequest(
                request.getSourcingRequestId(), request.getBrandName(), request.getProductName(), null,
                request.getMainMaterial(), leadTimeDays, null, 0L, validUntil, false,
                "요청 사양 기준 견적입니다. 원단 수급에 따라 납기가 2~3일 달라질 수 있습니다.", quoteItems));
    }
}
