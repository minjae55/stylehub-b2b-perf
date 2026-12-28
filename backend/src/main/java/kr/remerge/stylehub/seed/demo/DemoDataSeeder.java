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
import kr.remerge.stylehub.domain.company.entity.CompanyBankAccount;
import kr.remerge.stylehub.domain.company.repository.BrandRepository;
import kr.remerge.stylehub.domain.company.repository.CompanyBankAccountRepository;
import kr.remerge.stylehub.domain.company.repository.CompanyRepository;
import kr.remerge.stylehub.domain.negotiation.entity.Negotiation;
import kr.remerge.stylehub.domain.negotiation.entity.NegotiationRequest;
import kr.remerge.stylehub.domain.negotiation.repository.NegotiationRequestRepository;
import kr.remerge.stylehub.domain.negotiation.repository.NegotiationRepository;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.entity.OrderItem;
import kr.remerge.stylehub.domain.order.entity.OrderLog;
import kr.remerge.stylehub.domain.order.enumtype.OrderLogMemo;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.enumtype.OrderType;
import kr.remerge.stylehub.domain.order.enumtype.PaymentMethod;
import kr.remerge.stylehub.domain.order.repository.OrderItemRepository;
import kr.remerge.stylehub.domain.order.repository.OrderLogRepository;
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
import kr.remerge.stylehub.domain.quote.dto.QuoteReviseItem;
import kr.remerge.stylehub.domain.quote.entity.Quote;
import kr.remerge.stylehub.domain.quote.entity.QuoteItem;
import kr.remerge.stylehub.domain.quote.repository.QuoteItemRepository;
import kr.remerge.stylehub.domain.quote.repository.QuoteRepository;
import kr.remerge.stylehub.domain.quote.service.QuoteService;
import kr.remerge.stylehub.domain.contract.entity.Contract;
import kr.remerge.stylehub.domain.contract.entity.ContractItem;
import kr.remerge.stylehub.domain.contract.entity.ContractSignature;
import kr.remerge.stylehub.domain.contract.enumtype.SignerRole;
import kr.remerge.stylehub.domain.contract.repository.ContractItemRepository;
import kr.remerge.stylehub.domain.contract.repository.ContractRepository;
import kr.remerge.stylehub.domain.contract.repository.ContractSignatureRepository;
import kr.remerge.stylehub.domain.contract.support.ContractHashGenerator;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequest;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingRequestItem;
import kr.remerge.stylehub.domain.sourcing.entity.SourcingSupplier;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingStatus;
import kr.remerge.stylehub.domain.sourcing.enumtype.SourcingSupplierStatus;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingRequestRepository;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingSupplierRepository;
import kr.remerge.stylehub.domain.sourcing.repository.SourcingRequestItemRepository;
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
import kr.remerge.stylehub.global.notification.entity.Notification;
import kr.remerge.stylehub.global.notification.enumtype.NotificationType;
import kr.remerge.stylehub.global.notification.repository.NotificationRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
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
    private final CompanyBankAccountRepository companyBankAccountRepository;
    private final AddressRepository addressRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ProductOptionRepository productOptionRepository;
    private final ProductOptionValueRepository productOptionValueRepository;
    private final ProductImageRepository productImageRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final OrderLogRepository orderLogRepository;
    private final ContractRepository contractRepository;
    private final ContractItemRepository contractItemRepository;
    private final ContractSignatureRepository contractSignatureRepository;
    private final ContractHashGenerator contractHashGenerator;
    private final NotificationRepository notificationRepository;
    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;
    private final CartRepository cartRepository;
    private final SourcingRequestRepository sourcingRequestRepository;
    private final SourcingSupplierRepository sourcingSupplierRepository;
    private final SourcingRequestItemRepository sourcingRequestItemRepository;
    private final QuoteRepository quoteRepository;
    private final QuoteItemRepository quoteItemRepository;
    private final NegotiationRepository negotiationRepository;
    private final NegotiationRequestRepository negotiationRequestRepository;
    private final QuoteService quoteService;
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
        // 저장된 서명 기록은 이 파일 경로를 가리키므로, 데이터가 이미 있어도 새 컨테이너마다 파일을 만들어 둔다.
        DemoSignatureImage.path();
        if (companyRepository.count() > 0) {
            log.info("[DemoDataSeeder] 이미 데이터가 있어 건너뜁니다.");
            return;
        }

        String password = passwordEncoder.encode(DemoCatalog.PASSWORD);
        Map<String, Category> categories = createCategories();
        Map<String, Seller> sellers = createSellers(password);
        List<Buyer> buyers = createBuyers(password);
        List<SeededProduct> products = createProducts(categories, sellers);

        List<Order> orders = createOrders(buyers, products, sellers.get(DEMO_SELLER_BRAND).company());
        createCart(buyers.get(0), products);
        DemoTrades trades = createTrades(buyers.get(0), sellers, categories);
        createNotifications(buyers, sellers, orders, trades);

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
        for (DemoCatalog.SubCategoryDef group : DemoCatalog.SUB_CATEGORIES) {
            Category parent = result.get(group.parent());
            for (String name : group.names()) {
                result.put(name, categoryRepository.save(Category.builder()
                        .categoryName(name)
                        .depth(2)
                        .parent(parent)
                        .sortOrder(sortOrder++)
                        .isActive(true)
                        .build()));
            }
        }
        return result;
    }

    private Map<String, Seller> createSellers(String password) {
        Map<String, Seller> result = new LinkedHashMap<>();
        int seq = 0;
        for (BrandDef def : DemoCatalog.BRANDS) {
            Company company = saveCompany(def.companyName(), def.representative(), seq, true);
            Address address = saveAddress(company, seq);
            company.updateDefaultReturnAddress(address);
            companyRepository.save(company);
            saveBankAccount(company, seq);
            Brand brand = brandRepository.save(Brand.builder().company(company).brandName(def.brandName()).build());
            User user = saveUser(company, def.email(), def.representative(), BusinessRole.SELLER, password, seq, address);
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
            saveBankAccount(company, seq);
            User user = saveUser(company, def.email(), def.userName(), BusinessRole.BUYER, password, seq, address);
            result.add(new Buyer(company, user, address));
            seq++;
        }
        return result;
    }

    record Office(String zipcode, String address, String detail) {
    }

    // 판매사 10곳, 바이어 3곳 순서
    static final List<Office> OFFICES = List.of(
            new Office("04781", "서울특별시 성동구 성수이로 113", "4층"),
            new Office("02581", "서울특별시 동대문구 왕산로 64", "2층"),
            new Office("04563", "서울특별시 중구 마장로 22", "7층 712호"),
            new Office("06028", "서울특별시 강남구 압구정로10길 31", "3층"),
            new Office("04044", "서울특별시 마포구 와우산로 94", "5층"),
            new Office("04799", "서울특별시 성동구 연무장길 41", "2층"),
            new Office("13494", "경기도 성남시 분당구 판교역로 166", "B동 9층"),
            new Office("04558", "서울특별시 중구 을지로 281", "11층 1104호"),
            new Office("03997", "서울특별시 마포구 동교로 186", "3층"),
            new Office("48058", "부산광역시 해운대구 센텀중앙로 79", "15층"),
            new Office("06164", "서울특별시 강남구 테헤란로 521", "18층"),
            new Office("03147", "서울특별시 종로구 인사동길 12", "4층"),
            new Office("07326", "서울특별시 영등포구 여의대로 108", "26층")
    );

    // 실제 서비스(BuyerOrderService, QuoteService, ContractService, SourcingRequestService)와 같은 번호 형식
    static String tradeNo(String prefix) {
        return prefix + "-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + randomCode(8);
    }

    static String sourcingNo() {
        return "SR" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss")) + randomCode(6);
    }

    private static String randomCode(int length) {
        return UUID.randomUUID().toString().replace("-", "").substring(0, length).toUpperCase();
    }

    static String phone(int seq) {
        return String.format("010-%04d-%04d", 2847 + seq * 613 % 7000, 1093 + seq * 4271 % 8900);
    }

    static String companyPhone(int seq) {
        return String.format("02-%04d-%04d", 3100 + seq * 37 % 800, 1200 + seq * 733 % 8700);
    }

    // 법인은 가운데 자리 81·86, 개인은 01~79. 실제 번호와 겹치지 않도록 검증 숫자(끝자리)는 맞추지 않는다
    static String businessNumber(int seq, String companyName) {
        int n = seq + 5;
        int middle = companyName.startsWith("(주)") ? (seq % 2 == 0 ? 81 : 86) : 10 + n * 7 % 60;
        return String.format("%03d-%02d-%05d", 101 + n * 67 % 798, middle, 10000 + n * 3571 % 89999);
    }

    private Company saveCompany(String name, String representative, int seq, boolean seller) {
        return companyRepository.save(Company.builder()
                .name(name)
                .businessNumber(businessNumber(seq, name))
                .representativeName(representative)
                .representativePhone(companyPhone(seq))
                .status(CompanyStatus.APPROVED)
                .sellerStatus(seller ? SellerStatus.APPROVED : SellerStatus.NONE)
                .storeType(CompanyStoreType.ONLINE)
                .baseShippingFee(BASE_SHIPPING_FEE)
                .freeShippingThreshold(FREE_SHIPPING_THRESHOLD)
                .avgLeadTimeDays(seller ? 1 + seq % 3 : null)
                .address(OFFICES.get(seq).address())
                .createdAt(LocalDateTime.now())
                .build());
    }

    private Address saveAddress(Company company, int seq) {
        return addressRepository.save(Address.builder()
                .company(company)
                .addressName("본사")
                .zipcode(OFFICES.get(seq).zipcode())
                .address(OFFICES.get(seq).address())
                .addressDetail(OFFICES.get(seq).detail())
                .build());
    }

    static final List<String> DEMO_BANKS = List.of("국민은행", "신한은행", "우리은행", "하나은행", "기업은행", "농협은행");

    // 정산 계좌 탭이 비지 않도록 회사마다 인증된 기본 계좌 하나를 둔다. 계좌번호는 형식만 맞춘 예시 값이다
    private void saveBankAccount(Company company, int seq) {
        companyBankAccountRepository.save(CompanyBankAccount.builder()
                .company(company)
                .bankName(DEMO_BANKS.get(seq % DEMO_BANKS.size()))
                .accountNumber(String.format("%03d-%06d-%02d-%03d", 100 + seq * 37 % 900, 204817 + seq * 7919, seq % 100, 100 + seq))
                .accountHolder(company.getName())
                .isDefault(true)
                .isVerified(true)
                .build());
    }

    private User saveUser(Company company, String email, String name, BusinessRole businessRole,
                          String password, int seq, Address address) {
        return userRepository.save(User.builder()
                .company(company)
                .email(email)
                .password(password)
                .name(name)
                .phone(phone(seq))
                .role(UserRole.PRESIDENT)
                .businessRole(businessRole)
                .defaultShippingAddress(businessRole == BusinessRole.SELLER ? address : null)
                .defaultReceivingAddress(businessRole == BusinessRole.BUYER ? address : null)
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
                .category(categories.get(item.subCategory()))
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
                .sku(String.format("P%06d-%02d", product.getProductId(), optionIndex + 1))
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
    private static final String DEMO_SELLER_BRAND = "ATELIER ROWEN";

    private List<Order> createOrders(List<Buyer> buyers, List<SeededProduct> products, Company demoSellerCompany) {
        List<Order> orders = new ArrayList<>();
        List<OrderStatus> statuses = List.of(
                OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.SHIPPED, OrderStatus.DELIVERED,
                OrderStatus.COMPLETED, OrderStatus.COMPLETED, OrderStatus.SHIPPED, OrderStatus.CONFIRMED
        );
        int orderSeq = 1;
        for (int i = 0; i < statuses.size(); i++) {
            orders.add(createOrder(buyers.get(0), products, i * 23, statuses.get(i), orderSeq++));
        }
        for (int i = 0; i < 4; i++) {
            Buyer buyer = buyers.get(1 + i % 2);
            orders.add(createOrder(buyer, products, i * 41 + 7, statuses.get(i), orderSeq++));
        }
        int demoSellerProduct = IntStream.range(0, products.size())
                .filter(i -> products.get(i).product().getCompany().getCompanyId().equals(demoSellerCompany.getCompanyId()))
                .findFirst()
                .orElseThrow();
        List<OrderStatus> demoSellerStatuses = List.of(OrderStatus.CONFIRMED, OrderStatus.PREPARING, OrderStatus.SHIPPED);
        for (int i = 0; i < demoSellerStatuses.size(); i++) {
            orders.add(createOrder(buyers.get(1 + i % 2), products, demoSellerProduct, demoSellerStatuses.get(i), orderSeq++));
        }
        return orders;
    }

    private Order createOrder(Buyer buyer, List<SeededProduct> products, int startIndex,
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
                .orderNo(tradeNo("ORD"))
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
        backdatePayment(order, buyer, LocalDateTime.now().minusDays(orderSeq * 3L % 7));
        return order;
    }

    private void backdatePayment(Order order, Buyer buyer, LocalDateTime paidAt) {
        OrderLog log = orderLogRepository.save(OrderLog.createStatusLog(
                order, OrderStatus.PENDING, OrderStatus.CONFIRMED, buyer.user(), OrderLogMemo.PAYMENT_CONFIRMED));
        transactionTemplate.executeWithoutResult(status -> {
            jdbcTemplate.update("UPDATE order_logs SET created_at = ? WHERE order_log_id = ?", paidAt, log.getOrderLogId());
            jdbcTemplate.update("UPDATE orders SET created_at = ? WHERE order_id = ?", paidAt, order.getOrderId());
        });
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

    enum NegotiationStage { REQUESTED, RESPONDED, AGREED, CLOSED }

    record NegotiationPlan(int quoteIndex, NegotiationStage stage) {
    }

    static final int BUYER_SIGN_PENDING_QUOTE_INDEX = 9;

    // 데모 판매자(ATELIER ROWEN) 견적은 0, 9번. 0번은 판매자가 응답할 차례, 4번은 구매자가 수락·거절할 차례다
    static final List<NegotiationPlan> NEGOTIATION_PLANS = List.of(
            new NegotiationPlan(0, NegotiationStage.REQUESTED),
            new NegotiationPlan(4, NegotiationStage.RESPONDED),
            new NegotiationPlan(9, NegotiationStage.AGREED),
            new NegotiationPlan(2, NegotiationStage.AGREED),
            new NegotiationPlan(6, NegotiationStage.CLOSED),
            new NegotiationPlan(11, NegotiationStage.REQUESTED)
    );

    record Need(String productName, String category, String material, long unitPrice, int quantity, List<String> brands) {
    }

    // 마지막 요청은 견적 전이라 데모 판매자가 새 견적을 써 볼 수 있다
    static final List<Need> NEEDS = List.of(
            new Need("울 혼방 하프 코트", "코트", "울 60% 폴리에스터 40%", 52000, 150, List.of("ATELIER ROWEN", "NORD LAB")),
            new Need("오버핏 기모 맨투맨", "후드/맨투맨", "면 80% 폴리에스터 20%", 12000, 300, List.of("PLAIN & CO", "MONO DAILY")),
            new Need("미니 레더 크로스백", "가방/백", "소가죽", 26000, 100, List.of("SEOUL FORM", "MARE STUDIO")),
            new Need("하이웨이스트 요가 레깅스", "스포츠레깅스", "나일론 75% 폴리우레탄 25%", 14000, 400, List.of("LUMEN", "NORD LAB")),
            new Need("캐시미어 블렌드 머플러", "스카프/머플러", "캐시미어 20% 울 80%", 18000, 200, List.of("OBJECT 9")),
            new Need("세미 와이드 데님 팬츠", "진/데님", "면 98% 폴리우레탄 2%", 21000, 250, List.of("ATELIER ROWEN", "MONO DAILY")),
            new Need("레더 첼시 부츠", "부츠/앵클부츠", "소가죽", 45000, 80, List.of("SOFT ARCHIVE")),
            new Need("린넨 블렌드 셔츠 자켓", "재킷/블레이저", "린넨 55% 면 45%", 24000, 200, List.of())
    );

    private record DemoQuote(Quote quote, long unitPrice, int quantity, int leadTimeDays) {
    }

    record DemoTrades(List<Quote> quotes, List<Contract> contracts) {
    }

    private DemoTrades createTrades(Buyer buyer, Map<String, Seller> sellers, Map<String, Category> categories) {
        Seller demoSeller = sellers.get(DEMO_SELLER_BRAND);
        List<DemoQuote> quotes = new ArrayList<>();
        for (Need need : NEEDS) {
            SourcingRequest request = sourcingRequestRepository.save(SourcingRequest.builder()
                    .sourcingNo(sourcingNo())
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
            sourcingRequestItemRepository.save(SourcingRequestItem.builder()
                    .sourcingRequest(request)
                    .optionSummary(QUOTE_OPTION_SUMMARY)
                    .quantity(need.quantity())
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
                long subtotal = unitPrice * need.quantity() + unitPrice * SAMPLE_QUANTITY;
                int leadTimeDays = 7 + b * 3;
                LocalDateTime now = LocalDateTime.now();
                Quote quote = quoteRepository.save(Quote.builder()
                        .quoteNo(tradeNo("QT"))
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
                        .leadTimeDays(leadTimeDays)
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
                        .optionSummary(QUOTE_OPTION_SUMMARY)
                        .quantity(need.quantity())
                        .unitPrice(unitPrice)
                        .totalPrice(unitPrice * need.quantity())
                        .createdAt(now)
                        .isSample(false)
                        .build());
                quoteItemRepository.save(QuoteItem.builder()
                        .quote(quote)
                        .optionSummary(SAMPLE_OPTION_SUMMARY)
                        .quantity(SAMPLE_QUANTITY)
                        .unitPrice(unitPrice)
                        .totalPrice(unitPrice * SAMPLE_QUANTITY)
                        .createdAt(now)
                        .isSample(true)
                        .build());
                sourcingSupplierRepository.save(SourcingSupplier.builder()
                        .sourcingRequest(request)
                        .sellerCompanyId(seller.company().getCompanyId())
                        .status(SourcingSupplierStatus.QUOTED)
                        .quote(quote)
                        .approvedAt(now)
                        .respondedAt(now)
                        .build());
                quotes.add(new DemoQuote(quote, unitPrice, need.quantity(), leadTimeDays));
            }
        }

        List<Contract> contracts = new ArrayList<>();
        int contractSeq = 1;
        for (NegotiationPlan plan : NEGOTIATION_PLANS) {
            DemoQuote demoQuote = quotes.get(plan.quoteIndex());
            Quote agreedQuote = createNegotiation(demoQuote, plan.stage());
            if (agreedQuote != null) {
                boolean buyerSigned = plan.quoteIndex() != BUYER_SIGN_PENDING_QUOTE_INDEX;
                contracts.add(createContract(agreedQuote, demoQuote.quote().getSourcingRequest(), buyer, buyerSigned, contractSeq++));
            }
        }
        return new DemoTrades(quotes.stream().map(DemoQuote::quote).toList(), contracts);
    }

    record DemoNotice(NotificationType type, int hoursAgo, boolean read, String message, String referenceType, Integer referenceId) {
        DemoNotice(NotificationType type, int hoursAgo, boolean read, String message) {
            this(type, hoursAgo, read, message, null, null);
        }
    }

    private static Integer quoteIdOf(DemoTrades trades, String productName) {
        return trades.quotes().stream().filter(q -> q.getProductName().equals(productName))
                .map(Quote::getQuoteId).findFirst().orElse(null);
    }

    private static Integer contractIdOf(DemoTrades trades, String productName) {
        return trades.contracts().stream().filter(c -> c.getQuote().getProductName().equals(productName))
                .map(Contract::getContractId).findFirst().orElse(null);
    }

    // 같은 상태의 주문이 여러 건이면 nth번째(0부터) 주문을 가리킨다
    private static Integer orderIdOf(List<Order> orders, Buyer buyer, OrderStatus status, int nth) {
        return orders.stream()
                .filter(o -> o.getBuyer().getUserId().equals(buyer.user().getUserId()) && o.getStatus() == status)
                .skip(nth).map(Order::getOrderId).findFirst().orElse(null);
    }

    // 시드 거래(견적·협의·계약·주문)와 맞는 알림을 회사별로 넣어 대시보드 "최근 거래 소식"과 헤더 알림을 채운다
    private void createNotifications(List<Buyer> buyers, Map<String, Seller> sellers, List<Order> orders, DemoTrades trades) {
        Buyer demoBuyer = buyers.get(0);
        Map<Integer, List<DemoNotice>> byCompany = new LinkedHashMap<>();
        byCompany.put(demoBuyer.company().getCompanyId(), List.of(
                new DemoNotice(NotificationType.ORDER_DELIVERED, 70, true, "주문하신 상품의 배송이 완료되었습니다.",
                        "ORDER", orderIdOf(orders, demoBuyer, OrderStatus.DELIVERED, 0)),
                new DemoNotice(NotificationType.QUOTE_RECEIVED, 52, true, "오버핏 기모 맨투맨 견적이 새로 도착했습니다.",
                        "QUOTE", quoteIdOf(trades, "오버핏 기모 맨투맨")),
                new DemoNotice(NotificationType.QUOTE_RECEIVED, 46, true, "울 혼방 하프 코트 견적이 새로 도착했습니다.",
                        "QUOTE", quoteIdOf(trades, "울 혼방 하프 코트")),
                new DemoNotice(NotificationType.ORDER_SHIPPED, 30, true, "주문하신 상품이 발송되었습니다. 운송장 번호를 확인해 보세요.",
                        "ORDER", orderIdOf(orders, demoBuyer, OrderStatus.SHIPPED, 0)),
                new DemoNotice(NotificationType.QUOTE_RECEIVED, 20, false, "레더 첼시 부츠 견적이 새로 도착했습니다.",
                        "QUOTE", quoteIdOf(trades, "레더 첼시 부츠")),
                new DemoNotice(NotificationType.QUOTE_NEGOTIATING, 9, false, "미니 레더 크로스백 협의 요청에 공급사가 답변했습니다.",
                        "QUOTE", quoteIdOf(trades, "미니 레더 크로스백")),
                new DemoNotice(NotificationType.CONTRACT_CREATED, 5, false, "세미 와이드 데님 팬츠 계약서가 도착했습니다. 서명해 주세요.",
                        "CONTRACT", contractIdOf(trades, "세미 와이드 데님 팬츠")),
                new DemoNotice(NotificationType.ORDER_SHIPPED, 2, false, "주문하신 상품이 발송되었습니다. 운송장 번호를 확인해 보세요.",
                        "ORDER", orderIdOf(orders, demoBuyer, OrderStatus.SHIPPED, 1))));
        byCompany.put(sellers.get(DEMO_SELLER_BRAND).company().getCompanyId(), List.of(
                new DemoNotice(NotificationType.ORDER_CONFIRMED, 60, true, "새 주문이 결제되어 확정되었습니다. 출고를 준비해 주세요."),
                new DemoNotice(NotificationType.QUOTE_APPROVED, 40, true, "바이어가 세미 와이드 데님 팬츠 견적 조건에 합의했습니다."),
                new DemoNotice(NotificationType.ORDER_CONFIRMED, 26, true, "새 주문이 결제되어 확정되었습니다. 출고를 준비해 주세요."),
                new DemoNotice(NotificationType.SOURCING_ASSIGNED, 14, false, "린넨 블렌드 셔츠 자켓 소싱 요청이 배정되었습니다. 견적을 보내 보세요."),
                new DemoNotice(NotificationType.QUOTE_NEGOTIATING, 6, false, "바이어가 울 혼방 하프 코트 견적에 협의를 요청했습니다."),
                new DemoNotice(NotificationType.ORDER_CONFIRMED, 3, false, "새 주문이 결제되어 확정되었습니다. 출고를 준비해 주세요.")));
        byCompany.put(sellers.get("PLAIN & CO").company().getCompanyId(), List.of(
                new DemoNotice(NotificationType.QUOTE_APPROVED, 34, true, "바이어가 오버핏 기모 맨투맨 견적 조건에 합의했습니다."),
                new DemoNotice(NotificationType.CONTRACT_SIGNED, 12, false, "바이어가 오버핏 기모 맨투맨 계약서에 서명했습니다.")));
        byCompany.put(sellers.get("SOFT ARCHIVE").company().getCompanyId(), List.of(
                new DemoNotice(NotificationType.QUOTE_NEGOTIATING, 8, false, "바이어가 레더 첼시 부츠 견적에 협의를 요청했습니다.")));
        for (int i = 1; i < buyers.size(); i++) {
            byCompany.put(buyers.get(i).company().getCompanyId(), List.of(
                    new DemoNotice(NotificationType.ORDER_SHIPPED, 28 + i, true, "주문하신 상품이 발송되었습니다. 운송장 번호를 확인해 보세요."),
                    new DemoNotice(NotificationType.ORDER_DELIVERED, 10 + i, false, "주문하신 상품의 배송이 완료되었습니다.")));
        }

        LocalDateTime now = LocalDateTime.now();
        List<Notification> notifications = new ArrayList<>();
        byCompany.forEach((companyId, notices) -> notices.forEach(notice -> notifications.add(Notification.builder()
                .type(notice.type())
                .message(notice.message())
                .referenceType(notice.referenceId() != null ? notice.referenceType() : null)
                .referenceId(notice.referenceId())
                .targetCompanyId(companyId)
                .isRead(notice.read())
                .createdAt(now.minusHours(notice.hoursAgo()))
                .build())));
        // 목록은 id 역순으로 보이므로 오래된 알림부터 저장한다
        notifications.sort(Comparator.comparing(Notification::getCreatedAt));
        notificationRepository.saveAll(notifications);
    }

    private Contract createContract(Quote quote, SourcingRequest request, Buyer buyer, boolean buyerSigned, int seq) {
        List<QuoteItem> items = quoteItemRepository.findByQuote_QuoteId(quote.getQuoteId()).stream()
                .filter(item -> !Boolean.TRUE.equals(item.getIsSample()))
                .toList();
        long contractAmount = items.stream().mapToLong(QuoteItem::getTotalPrice).sum() + quote.getShippingFee();
        Contract contract = Contract.createDraftFromQuote(
                quote,
                tradeNo("CTR"),
                quote.getProductName() + " 생산 계약",
                contractAmount,
                LocalDate.now().plusDays(quote.getLeadTimeDays() + 14L),
                "계약 체결 후 전액 선결제",
                "불량품은 수령 후 7일 안에 같은 수량으로 교환",
                null
        );
        contract.sellerSign();
        if (buyerSigned) {
            contract.buyerSign();
            contract.complete();
        }
        contractRepository.save(contract);
        List<ContractItem> contractItems = contractItemRepository.saveAll(items.stream()
                .map(item -> new ContractItem(contract, null, null, quote.getProductName(),
                        item.getOptionSummary(), quote.getMaterial(), item.getQuantity(), item.getUnitPrice()))
                .toList());
        // 구매자 서명 때 계약 해시와 판매자 서명 기록을 확인하므로, 실제 서명과 같은 기록을 남긴다.
        String hash = contractHashGenerator.generateHash(contract, contractItems);
        contract.updateContractHash(hash);
        contractRepository.save(contract);
        contractSignatureRepository.save(signature(contract, quote.getSeller(), SignerRole.SELLER, hash));
        if (buyerSigned) {
            contractSignatureRepository.save(signature(contract, buyer.user(), SignerRole.BUYER, hash));
        }
        request.trade();
        sourcingRequestRepository.save(request);
        if (buyerSigned) {
            createContractOrder(contract, contractItems, buyer, seq);
        }
        return contract;
    }

    private ContractSignature signature(Contract contract, User signer, SignerRole role, String hash) {
        return new ContractSignature(contract, signer, role, signer.getName(), DemoSignatureImage.path(),
                hash, "127.0.0.1", "StyleHub demo seed");
    }

    private void createContractOrder(Contract contract, List<ContractItem> contractItems, Buyer buyer, int seq) {
        Company sellerCompany = contract.getCompany();
        Order order = orderRepository.save(Order.builder()
                .orderNo(tradeNo("ORD"))
                .buyer(buyer.user())
                .sellerCompany(sellerCompany)
                .contract(contract)
                .quote(contract.getQuote())
                .orderType(OrderType.CUSTOM)
                .status(OrderStatus.CONFIRMED)
                .sellerCompanyName(contract.getSellerCompanyName())
                .isSample(false)
                .subtotalAmount(contract.getContractAmount() - contract.getShippingFee())
                .shippingFee(contract.getShippingFee())
                .totalAmount(contract.getContractAmount())
                .paymentMethod(PaymentMethod.CORP_CARD)
                .receiverName(buyer.user().getName())
                .receiverPhone(buyer.user().getPhone())
                .receiverZipcode(buyer.address().getZipcode())
                .receiverAddress(buyer.address().getAddress())
                .receiverAddressDetail(buyer.address().getAddressDetail())
                .senderName(sellerCompany.getName())
                .build());
        orderItemRepository.saveAll(contractItems.stream()
                .map(item -> OrderItem.builder()
                        .order(order)
                        .assignedUser(contract.getQuote().getSeller())
                        .productName(item.getProductName())
                        .optionSummary(item.getOptionSummary())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .totalPrice(item.getTotalPrice())
                        .build())
                .toList());
        orderLogRepository.saveAll(List.of(
                OrderLog.createStatusLog(order, null, OrderStatus.PENDING, buyer.user(), OrderLogMemo.ORDER_CREATED),
                OrderLog.createStatusLog(order, OrderStatus.PENDING, OrderStatus.CONFIRMED, buyer.user(), OrderLogMemo.PAYMENT_CONFIRMED)
        ));
    }

    private static final String QUOTE_OPTION_SUMMARY = "색상: 블랙 / 사이즈: 혼합";
    private static final String SAMPLE_OPTION_SUMMARY = "샘플: 블랙 / M";
    private static final int SAMPLE_QUANTITY = 1;

    // NegotiationService의 협의 생성·응답·수락·거절과 같은 순서로 상태를 바꾼다
    private Quote createNegotiation(DemoQuote demoQuote, NegotiationStage stage) {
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
        int desiredLeadTimeDays = Math.max(demoQuote.leadTimeDays() - 2, 1);
        NegotiationRequest request = negotiationRequestRepository.save(new NegotiationRequest(
                negotiation,
                quote,
                null,
                String.format("%d장 기준으로 단가를 %,d원까지 맞춰 주실 수 있을까요? 납기도 며칠 당겨 주시면 바로 발주하겠습니다.",
                        demoQuote.quantity(), desiredUnitPrice),
                desiredUnitPrice,
                desiredLeadTimeDays
        ));
        quote.changeStatus(QuoteStatusCode.NEGOTIATING);
        quoteRepository.save(quote);
        if (stage == NegotiationStage.REQUESTED) {
            return null;
        }

        long revisedUnitPrice = revisedUnitPrice(demoQuote.unitPrice(), desiredUnitPrice);
        String sellerMemo = String.format("원단 수급 일정을 조정해 단가 %,d원, 납기 %d일로 맞춰 드릴 수 있습니다.",
                revisedUnitPrice, desiredLeadTimeDays);
        Quote revisedQuote = quoteService.createRevisedQuote(
                quote,
                desiredLeadTimeDays,
                quote.getShippingFee(),
                LocalDateTime.now().plusDays(14),
                sellerMemo,
                List.of(
                        new QuoteReviseItem(QUOTE_OPTION_SUMMARY, demoQuote.quantity(), revisedUnitPrice, false),
                        new QuoteReviseItem(SAMPLE_OPTION_SUMMARY, SAMPLE_QUANTITY, demoQuote.unitPrice(), true)
                )
        );
        quoteRepository.save(quote);
        request.respondWithQuote(revisedQuote, sellerMemo);

        if (stage == NegotiationStage.AGREED) {
            request.accept();
            negotiation.agree();
            revisedQuote.changeStatus(QuoteStatusCode.APPROVED);
            quoteRepository.save(revisedQuote);
        } else if (stage == NegotiationStage.CLOSED) {
            request.cancel();
            negotiation.close();
        }
        negotiationRequestRepository.save(request);
        negotiationRepository.save(negotiation);
        return stage == NegotiationStage.AGREED ? revisedQuote : null;
    }

    // 견적 단가와 희망 단가의 중간을 500원 단위로 내린다
    static long revisedUnitPrice(long quotedUnitPrice, long desiredUnitPrice) {
        return (quotedUnitPrice + desiredUnitPrice) / 2 / 500 * 500;
    }

    // 견적 단가에서 8% 낮춘 금액을 500원 단위로 내린다
    static long desiredUnitPrice(long quotedUnitPrice) {
        return (quotedUnitPrice * 92 / 100) / 500 * 500;
    }
}
