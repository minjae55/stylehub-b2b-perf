package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.domain.address.Address;
import kr.remerge.stylehub.domain.address.AddressRepository;
import kr.remerge.stylehub.domain.cart.entity.CartItem;
import kr.remerge.stylehub.domain.cart.enumtype.CartType;
import kr.remerge.stylehub.domain.cart.repository.CartRepository;
import kr.remerge.stylehub.domain.category.entity.Category;
import kr.remerge.stylehub.domain.category.repository.CategoryRepository;
import kr.remerge.stylehub.domain.company.entity.Brand;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.company.enumtype.CompanyStatus;
import kr.remerge.stylehub.domain.company.enumtype.CompanyStoreType;
import kr.remerge.stylehub.domain.company.enumtype.SellerStatus;
import kr.remerge.stylehub.domain.company.repository.BrandRepository;
import kr.remerge.stylehub.domain.company.repository.CompanyRepository;
import kr.remerge.stylehub.domain.negotiation.entity.Negotiation;
import kr.remerge.stylehub.domain.negotiation.entity.NegotiationRequest;
import kr.remerge.stylehub.domain.negotiation.repository.NegotiationRequestRepository;
import kr.remerge.stylehub.domain.negotiation.repository.NegotiationRepository;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.entity.OrderItem;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.enumtype.OrderType;
import kr.remerge.stylehub.domain.order.enumtype.PaymentMethod;
import kr.remerge.stylehub.domain.order.repository.OrderItemRepository;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.product.entity.Product;
import kr.remerge.stylehub.domain.product.entity.ProductImage;
import kr.remerge.stylehub.domain.product.entity.ProductOption;
import kr.remerge.stylehub.domain.product.entity.ProductOptionValue;
import kr.remerge.stylehub.domain.product.repository.ProductImageRepository;
import kr.remerge.stylehub.domain.product.repository.ProductOptionRepository;
import kr.remerge.stylehub.domain.product.repository.ProductOptionValueRepository;
import kr.remerge.stylehub.domain.product.repository.ProductRepository;
import kr.remerge.stylehub.domain.quote.constant.QuoteStatusCode;
import kr.remerge.stylehub.domain.quote.entity.Quote;
import kr.remerge.stylehub.domain.quote.entity.QuoteItem;
import kr.remerge.stylehub.domain.quote.repository.QuoteItemRepository;
import kr.remerge.stylehub.domain.quote.repository.QuoteRepository;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequest;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingSupplier;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingStatus;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingSupplierStatus;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingRequestRepository;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingSupplierRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.enumtype.BusinessRole;
import kr.remerge.stylehub.domain.user.enumtype.UserRole;
import kr.remerge.stylehub.domain.user.enumtype.UserStatus;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import kr.remerge.stylehub.seed.demo.DemoCatalog.BrandDef;
import kr.remerge.stylehub.seed.demo.DemoCatalog.BuyerDef;
import kr.remerge.stylehub.seed.demo.DemoCatalog.CategoryDef;
import kr.remerge.stylehub.seed.demo.DemoCatalog.ItemDef;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

@Slf4j
@Component
@Profile("demo")
@RequiredArgsConstructor
public class DemoDataSeeder implements CommandLineRunner {

    private static final long BASE_SHIPPING_FEE = 3000L;
    private static final long FREE_SHIPPING_THRESHOLD = 300_000L;
    private static final int SAMPLE_MAX_QUANTITY = 5;

    private final CategoryRepository categoryRepository;
    private final CompanyRepository companyRepository;
    private final BrandRepository brandRepository;
    private final AddressRepository addressRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ProductOptionRepository productOptionRepository;
    private final ProductOptionValueRepository productOptionValueRepository;
    private final ProductImageRepository productImageRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartRepository cartRepository;
    private final SourcingRequestRepository sourcingRequestRepository;
    private final SourcingSupplierRepository sourcingSupplierRepository;
    private final QuoteRepository quoteRepository;
    private final QuoteItemRepository quoteItemRepository;
    private final NegotiationRepository negotiationRepository;
    private final NegotiationRequestRepository negotiationRequestRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${demo.image-base-url:/demo/products}")
    private String imageBaseUrl;

    private record Seller(Company company, Brand brand, User user, Address address) {
    }

    private record Buyer(Company company, User user, Address address) {
    }

    private record SeededProduct(Product product, ProductOption firstOption, String imageUrl, String unit) {
    }

    @Override
    public void run(String... args) {
        if (companyRepository.count() > 0) {
            log.info("[DemoDataSeeder] 이미 데이터가 있어 건너뜁니다.");
            return;
        }

        String password = passwordEncoder.encode(DemoCatalog.PASSWORD);
        Map<String, Category> categories = createCategories();
        Map<String, Seller> sellers = createSellers(password);
        List<Buyer> buyers = createBuyers(password);
        List<SeededProduct> products = createProducts(categories, sellers);

        createOrders(buyers, products);
        createCart(buyers.get(0), products);
        createTrades(buyers.get(0), sellers, categories);

        log.info("[DemoDataSeeder] 데모 데이터 생성 완료: 판매사 {}곳, 바이어 {}곳, 상품 {}개",
                sellers.size(), buyers.size(), products.size());
    }

    private Map<String, Category> createCategories() {
        Map<String, Category> result = new LinkedHashMap<>();
        int sortOrder = 0;
        for (String name : DemoCatalog.MAIN_CATEGORIES) {
            result.put(name, categoryRepository.save(Category.builder()
                    .categoryName(name)
                    .depth(1)
                    .sortOrder(sortOrder++)
                    .isActive(true)
                    .build()));
        }
        for (Map.Entry<String, String> sub : DemoCatalog.SUB_CATEGORY_PARENTS.entrySet()) {
            result.put(sub.getKey(), categoryRepository.save(Category.builder()
                    .categoryName(sub.getKey())
                    .depth(2)
                    .parent(result.get(sub.getValue()))
                    .sortOrder(sortOrder++)
                    .isActive(true)
                    .build()));
        }
        return result;
    }

    private Map<String, Seller> createSellers(String password) {
        Map<String, Seller> result = new LinkedHashMap<>();
        int seq = 0;
        for (BrandDef def : DemoCatalog.BRANDS) {
            Company company = saveCompany(def.companyName(), def.representative(), seq, true);
            Address address = saveAddress(company, seq);
            Brand brand = brandRepository.save(Brand.builder().company(company).brandName(def.brandName()).build());
            String email = seq == 0 ? DemoCatalog.DEMO_SELLER_EMAIL : "seller-" + def.slug() + "@stylehub-demo.com";
            User user = saveUser(company, email, def.representative(), BusinessRole.SELLER, password, seq);
            result.put(def.brandName(), new Seller(company, brand, user, address));
            seq++;
        }
        return result;
    }

    private List<Buyer> createBuyers(String password) {
        List<Buyer> result = new ArrayList<>();
        int seq = DemoCatalog.BRANDS.size();
        for (BuyerDef def : DemoCatalog.BUYERS) {
            Company company = saveCompany(def.companyName(), def.userName(), seq, false);
            Address address = saveAddress(company, seq);
            User user = saveUser(company, def.email(), def.userName(), BusinessRole.BUYER, password, seq);
            result.add(new Buyer(company, user, address));
            seq++;
        }
        return result;
    }

    private Company saveCompany(String name, String representative, int seq, boolean seller) {
        return companyRepository.save(Company.builder()
                .name(name)
                .businessNumber(String.format("900-%02d-%05d", seq, seq))
                .representativeName(representative)
                .status(CompanyStatus.APPROVED)
                .sellerStatus(seller ? SellerStatus.APPROVED : SellerStatus.NONE)
                .storeType(CompanyStoreType.ONLINE)
                .baseShippingFee(BASE_SHIPPING_FEE)
                .freeShippingThreshold(FREE_SHIPPING_THRESHOLD)
                .address("서울특별시 성동구 데모로 " + (10 + seq))
                .createdAt(LocalDateTime.now())
                .build());
    }

    private Address saveAddress(Company company, int seq) {
        return addressRepository.save(Address.builder()
                .company(company)
                .addressName("본사")
                .zipcode("04790")
                .address("서울특별시 성동구 데모로 " + (10 + seq))
                .addressDetail((seq + 1) + "층")
                .build());
    }

    private User saveUser(Company company, String email, String name, BusinessRole businessRole,
                          String password, int seq) {
        return userRepository.save(User.builder()
                .company(company)
                .email(email)
                .password(password)
                .name(name)
                .phone(String.format("010-0000-%04d", seq))
                .role(UserRole.PRESIDENT)
                .businessRole(businessRole)
                .status(UserStatus.APPROVED)
                .build());
    }

    record ProductSpec(CategoryDef def, int categoryIndex, int itemIndex, ItemDef item) {
        String imageKey() {
            return def.imageKey() + "-" + (itemIndex + 1);
        }

        // 사진 속 색상을 첫 번째 옵션으로 두어 처음 보이는 옵션과 사진이 일치하게 한다
        List<String> colors() {
            List<String> base = item.variants() != null ? item.variants() : def.colors();
            String photoColor = DemoCatalog.PHOTO_COLORS.get(imageKey());
            if (photoColor == null || base.indexOf(photoColor) == 0) {
                return base;
            }
            List<String> colors = new ArrayList<>(List.of(photoColor));
            base.stream().filter(c -> !c.equals(photoColor)).limit(base.size() - 1L).forEach(colors::add);
            return colors;
        }
    }

    static List<ProductSpec> productSpecs() {
        List<ProductSpec> specs = new ArrayList<>();
        for (int c = 0; c < DemoCatalog.CATEGORIES.size(); c++) {
            CategoryDef def = DemoCatalog.CATEGORIES.get(c);
            for (int itemIndex = 0; itemIndex < def.items().size(); itemIndex++) {
                specs.add(new ProductSpec(def, c, itemIndex, def.items().get(itemIndex)));
            }
        }
        return specs;
    }

    // 신규 상품(최근 등록순)이 한 카테고리에 몰리지 않도록 카테고리를 번갈아 저장한다
    static List<Integer> saveOrder(List<ProductSpec> specs) {
        return IntStream.range(0, specs.size()).boxed()
                .sorted(Comparator.<Integer>comparingInt(i -> specs.get(i).itemIndex())
                        .thenComparingInt(i -> specs.get(i).categoryIndex()))
                .toList();
    }

    private List<SeededProduct> createProducts(Map<String, Category> categories, Map<String, Seller> sellers) {
        List<ProductSpec> specs = productSpecs();
        SeededProduct[] seeded = new SeededProduct[specs.size()];
        for (int index : saveOrder(specs)) {
            seeded[index] = createProduct(specs.get(index), categories, sellers);
        }
        return List.of(seeded);
    }

    private SeededProduct createProduct(ProductSpec spec, Map<String, Category> categories, Map<String, Seller> sellers) {
        CategoryDef def = spec.def();
        ItemDef item = spec.item();
        int itemIndex = spec.itemIndex();
        String imageUrl = imageBaseUrl + "/" + spec.imageKey() + ".jpg";
        Seller seller = sellers.get(sellerBrand(spec));
        Product product = productRepository.save(Product.builder()
                .seller(seller.user())
                .company(seller.company())
                .category(categories.get(def.name()))
                .brand(seller.brand())
                .productName(item.name())
                .season("2026 FW")
                .viewCount(40 + (itemIndex * 37 + spec.categoryIndex() * 53) % 400)
                .moq(item.moq())
                .unitPrice(item.price())
                .leadTimeDays(1 + (itemIndex + spec.categoryIndex()) % 6)
                .mainMaterial(item.material())
                .description(item.description())
                .sampleAvailable(true)
                .isActive(true)
                .build());

        ProductOption firstOption = createOptions(product, def, spec.colors(), itemIndex + spec.categoryIndex());
        productImageRepository.save(ProductImage.builder()
                .productOption(firstOption)
                .imageUrl(imageUrl)
                .sortOrder(0)
                .isMain(true)
                .build());
        return new SeededProduct(product, firstOption, imageUrl, def.unit());
    }

    private ProductOption createOptions(Product product, CategoryDef def, List<String> colors, int seed) {
        ProductOption first = null;
        int optionIndex = 0;
        for (String color : colors) {
            for (String size : def.sizes()) {
                ProductOption option = productOptionRepository.save(newOption(product, color, size, optionIndex++, seed));
                productOptionValueRepository.save(optionValue(option, "색상", color, 0));
                productOptionValueRepository.save(optionValue(option, "사이즈", size, 1));
                if (first == null) first = option;
            }
        }
        return first;
    }

    static ProductOption newOption(Product product, String color, String size, int optionIndex, int seed) {
        return ProductOption.builder()
                .product(product)
                .optionLabel(color + " / " + size)
                .sku("DEMO-" + product.getProductId() + "-" + (optionIndex + 1))
                .stockQuantity(300 + (seed * 71 + optionIndex * 97) % 500)
                .additionalPrice(0L)
                .samplePrice(product.getUnitPrice())
                .sampleMaxQuantity(SAMPLE_MAX_QUANTITY)
                .isActive(true)
                .build();
    }

    private ProductOptionValue optionValue(ProductOption option, String name, String value, int sortOrder) {
        return ProductOptionValue.builder()
                .productOption(option)
                .optionName(name)
                .optionValue(value)
                .sortOrder(sortOrder)
                .createdAt(LocalDateTime.now())
                .build();
    }

    // 데모 구매자 주문 8건, 다른 바이어 주문 4건. 같은 판매사 상품끼리 한 주문으로 묶는다.
    private void createOrders(List<Buyer> buyers, List<SeededProduct> products) {
        List<OrderStatus> statuses = List.of(
                OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.SHIPPED, OrderStatus.DELIVERED,
                OrderStatus.COMPLETED, OrderStatus.COMPLETED, OrderStatus.SHIPPED, OrderStatus.CONFIRMED
        );
        int orderSeq = 1;
        for (int i = 0; i < statuses.size(); i++) {
            createOrder(buyers.get(0), products, i * 23, statuses.get(i), orderSeq++);
        }
        for (int i = 0; i < 4; i++) {
            Buyer buyer = buyers.get(1 + i % 2);
            createOrder(buyer, products, i * 41 + 7, statuses.get(i), orderSeq++);
        }
    }

    private void createOrder(Buyer buyer, List<SeededProduct> products, int startIndex,
                             OrderStatus status, int orderSeq) {
        SeededProduct anchor = products.get(startIndex % products.size());
        Company sellerCompany = anchor.product().getCompany();
        List<SeededProduct> picked = products.stream()
                .filter(p -> p.product().getCompany().getCompanyId().equals(sellerCompany.getCompanyId()))
                .skip(orderSeq % 3)
                .limit(1 + orderSeq % 3)
                .toList();

        int quantityMultiplier = 1 + orderSeq % 2;
        long subtotal = picked.stream()
                .mapToLong(p -> p.product().getUnitPrice() * p.product().getMoq() * quantityMultiplier)
                .sum();

        long shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0L : BASE_SHIPPING_FEE;
        LocalDateTime now = LocalDateTime.now();
        Order order = orderRepository.save(Order.builder()
                .orderNo(String.format("DEMO-%04d", orderSeq))
                .buyer(buyer.user())
                .sellerCompany(sellerCompany)
                .sellerCompanyName(sellerCompany.getName())
                .orderType(OrderType.NORMAL)
                .status(status)
                .subtotalAmount(subtotal)
                .shippingFee(shippingFee)
                .totalAmount(subtotal + shippingFee)
                .paymentMethod(PaymentMethod.CORP_CARD)
                .receiverName(buyer.user().getName())
                .receiverPhone(buyer.user().getPhone())
                .receiverZipcode(buyer.address().getZipcode())
                .receiverAddress(buyer.address().getAddress())
                .receiverAddressDetail(buyer.address().getAddressDetail())
                .senderName(sellerCompany.getName())
                .shippedAt(isShipped(status) ? now : null)
                .deliveredAt(isDelivered(status) ? now : null)
                .build());

        List<OrderItem> items = new ArrayList<>();
        for (SeededProduct p : picked) {
            int quantity = p.product().getMoq() * quantityMultiplier;
            items.add(OrderItem.builder()
                    .order(order)
                    .product(p.product())
                    .productOption(p.firstOption())
                    .assignedUser(p.product().getSeller())
                    .productName(p.product().getProductName())
                    .optionSummary(p.firstOption().getOptionLabel())
                    .quantity(quantity)
                    .unitPrice(p.product().getUnitPrice())
                    .totalPrice(p.product().getUnitPrice() * quantity)
                    .productImageUrl(p.imageUrl())
                    .build());
        }
        orderItemRepository.saveAll(items);
    }

    private boolean isShipped(OrderStatus status) {
        return status == OrderStatus.SHIPPED || isDelivered(status);
    }

    private boolean isDelivered(OrderStatus status) {
        return status == OrderStatus.DELIVERED || status == OrderStatus.COMPLETED;
    }

    private void createCart(Buyer buyer, List<SeededProduct> products) {
        List<CartItem> items = new ArrayList<>();
        for (int index : cartSpecIndices(productSpecs())) {
            SeededProduct p = products.get(index);
            items.add(new CartItem(buyer.user(), p.firstOption(), p.product().getMoq(), CartType.NORMAL));
        }
        cartRepository.saveAll(items);
    }

    static String sellerBrand(ProductSpec spec) {
        List<String> brands = spec.def().brands();
        return brands.get(spec.itemIndex() % brands.size());
    }

    static long cartLineAmount(ProductSpec spec) {
        return spec.item().price() * spec.item().moq();
    }

    // 같은 판매사 상품 2개(각각은 무료배송 기준 미만, 합치면 기준 이상)와 다른 카테고리·다른 판매사 상품 1개(기준 미만)를 담는다
    static List<Integer> cartSpecIndices(List<ProductSpec> specs) {
        List<Integer> belowThreshold = IntStream.range(0, specs.size())
                .filter(i -> cartLineAmount(specs.get(i)) < FREE_SHIPPING_THRESHOLD)
                .boxed()
                .toList();

        for (int a = 0; a < belowThreshold.size(); a++) {
            for (int b = a + 1; b < belowThreshold.size(); b++) {
                ProductSpec first = specs.get(belowThreshold.get(a));
                ProductSpec second = specs.get(belowThreshold.get(b));
                boolean sameSeller = sellerBrand(first).equals(sellerBrand(second));
                if (!sameSeller
                        || cartLineAmount(first) + cartLineAmount(second) < FREE_SHIPPING_THRESHOLD) {
                    continue;
                }
                String bundleSeller = sellerBrand(first);
                for (int other : belowThreshold) {
                    ProductSpec otherSpec = specs.get(other);
                    if (!sellerBrand(otherSpec).equals(bundleSeller)
                            && otherSpec.def() != first.def() && otherSpec.def() != second.def()) {
                        return List.of(belowThreshold.get(a), belowThreshold.get(b), other);
                    }
                }
            }
        }
        throw new IllegalStateException("묶음 무료배송을 보여 줄 장바구니 상품 조합이 없습니다.");
    }

    // 데모 구매자의 소싱 요청 4건, 받은 견적 4건, 그중 2건은 가격 협의 중
    // 마지막 요청은 견적 전이라 데모 판매자(ATELIER ROWEN)가 새 견적을 써 볼 수 있다
    private void createTrades(Buyer buyer, Map<String, Seller> sellers, Map<String, Category> categories) {
        record Need(String productName, String category, String material, long unitPrice, int quantity, List<String> brands) {
        }
        List<Need> needs = List.of(
                new Need("울 혼방 하프 코트", "아우터", "울 60% 폴리에스터 40%", 52000, 150, List.of("ATELIER ROWEN", "NORD LAB")),
                new Need("오버핏 기모 맨투맨", "상의", "면 80% 폴리에스터 20%", 12000, 300, List.of("PLAIN & CO")),
                new Need("미니 레더 크로스백", "액세서리", "소가죽", 26000, 100, List.of("SEOUL FORM")),
                new Need("린넨 블렌드 셔츠 자켓", "상의", "린넨 55% 면 45%", 24000, 200, List.of())
        );
        Seller demoSeller = sellers.get("ATELIER ROWEN");

        int sourcingSeq = 1;
        int quoteSeq = 1;
        record DemoQuote(Quote quote, long unitPrice, int quantity, int leadTimeDays) {
        }
        List<DemoQuote> quotes = new ArrayList<>();
        for (Need need : needs) {
            SourcingRequest request = sourcingRequestRepository.save(SourcingRequest.builder()
                    .sourcingNo(String.format("DEMO-SRC-%03d", sourcingSeq++))
                    .buyer(buyer.user())
                    .buyerCompanyId(buyer.company().getCompanyId())
                    .type("READY")
                    .status(need.brands().isEmpty() ? SourcingStatus.PENDING : SourcingStatus.QUOTED)
                    .productName(need.productName())
                    .needSample("N")
                    .mainMaterial(need.material())
                    .unitPrice(need.unitPrice())
                    .deliveryDate(LocalDate.now().plusDays(30))
                    .expiryDate(LocalDate.now().plusDays(14))
                    .totalBudget(need.unitPrice() * need.quantity())
                    .categoryId(categories.get(need.category()).getCategoryId())
                    .detail(need.productName() + " " + need.quantity() + "장 기준으로 단가와 납기 견적을 받고 싶습니다.")
                    .build());

            if (need.brands().isEmpty()) {
                sourcingSupplierRepository.save(SourcingSupplier.builder()
                        .sourcingRequest(request)
                        .sellerCompanyId(demoSeller.company().getCompanyId())
                        .status(SourcingSupplierStatus.RECOMMENDED)
                        .approvedAt(LocalDateTime.now())
                        .build());
            }

            for (int b = 0; b < need.brands().size(); b++) {
                Seller seller = sellers.get(need.brands().get(b));
                long unitPrice = need.unitPrice() + (b * 1500L);
                long subtotal = unitPrice * need.quantity();
                LocalDateTime now = LocalDateTime.now();
                Quote quote = quoteRepository.save(Quote.builder()
                        .quoteNo(String.format("DEMO-QT-%03d", quoteSeq++))
                        .sourcingRequest(request)
                        .buyer(buyer.user())
                        .seller(seller.user())
                        .company(seller.company())
                        .companyName(seller.company().getName())
                        .buyerName(buyer.user().getName())
                        .sellerName(seller.user().getName())
                        .version(1)
                        .productName(need.productName())
                        .material(need.material())
                        .leadTimeDays(7 + b * 3)
                        .shippingFee(0L)
                        .validUntil(now.plusDays(14))
                        .sampleAvailable("AVAILABLE")
                        .subtotalAmount(subtotal)
                        .totalAmount(subtotal)
                        .status(QuoteStatusCode.SUBMITTED)
                        .createdAt(now)
                        .submittedAt(now)
                        .build());
                quoteItemRepository.save(QuoteItem.builder()
                        .quote(quote)
                        .optionSummary("색상: 블랙 / 사이즈: 혼합")
                        .quantity(need.quantity())
                        .unitPrice(unitPrice)
                        .totalPrice(subtotal)
                        .createdAt(now)
                        .isSample(false)
                        .build());
                sourcingSupplierRepository.save(SourcingSupplier.builder()
                        .sourcingRequest(request)
                        .sellerCompanyId(seller.company().getCompanyId())
                        .status(SourcingSupplierStatus.QUOTED)
                        .quote(quote)
                        .approvedAt(now)
                        .respondedAt(now)
                        .build());
                quotes.add(new DemoQuote(quote, unitPrice, need.quantity(), 7 + b * 3));
            }
        }

        // 데모 판매자(ATELIER ROWEN)의 견적과 SEOUL FORM 견적에 협의를 연다.
        // 실제 협의 생성(NegotiationService.createQuoteNegotiation)처럼 바이어 요청을 함께 만들고 견적을 협의 중으로 바꾼다
        for (DemoQuote demoQuote : List.of(quotes.get(0), quotes.get(3))) {
            Quote quote = demoQuote.quote();
            Negotiation negotiation = negotiationRepository.save(new Negotiation(
                    "QUOTE",
                    quote,
                    null,
                    quote.getBuyer().getUserId(),
                    quote.getSeller().getUserId(),
                    quote.getProductName() + " 단가 협의"
            ));
            long desiredUnitPrice = desiredUnitPrice(demoQuote.unitPrice());
            negotiationRequestRepository.save(new NegotiationRequest(
                    negotiation,
                    quote,
                    null,
                    String.format("%d장 기준으로 단가를 %,d원까지 맞춰 주실 수 있을까요? 납기도 며칠 당겨 주시면 바로 발주하겠습니다.",
                            demoQuote.quantity(), desiredUnitPrice),
                    desiredUnitPrice,
                    Math.max(demoQuote.leadTimeDays() - 2, 1)
            ));
            quote.changeStatus(QuoteStatusCode.NEGOTIATING);
            quoteRepository.save(quote);
        }
    }

    // 견적 단가에서 8% 낮춘 금액을 500원 단위로 내린다
    static long desiredUnitPrice(long quotedUnitPrice) {
        return (quotedUnitPrice * 92 / 100) / 500 * 500;
    }
}
