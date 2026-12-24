package kr.remerge.stylehub.domain.product.repository;

import jakarta.persistence.EntityManager;
import kr.remerge.stylehub.domain.category.entity.Category;
import kr.remerge.stylehub.domain.company.entity.Brand;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.product.entity.Product;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.enumtype.BusinessRole;
import kr.remerge.stylehub.global.config.JpaConfig;
import kr.remerge.stylehub.support.TestFixtures;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:mysql://localhost:3308/stylehub_test?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Seoul",
        "spring.datasource.username=root",
        "spring.datasource.password=local1234",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.show-sql=false"
})
@Import(JpaConfig.class)
// 여러 스레드가 커밋된 상품 행을 함께 봐야 하므로 테스트 트랜잭션을 쓰지 않는다
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class ProductViewCountTest {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private EntityManager em;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private PlatformTransactionManager txManager;

    @Test
    void 동시에_20번_조회해도_조회수가_20_오른다() throws Exception {
        TransactionTemplate tx = new TransactionTemplate(txManager);
        Integer productId = tx.execute(status -> createProduct());
        int threads = 20;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();

        for (int i = 0; i < threads; i++) {
            results.add(pool.submit(() -> {
                start.await();
                return tx.execute(status -> productRepository.increaseViewCount(productId));
            }));
        }
        start.countDown();
        for (Future<Integer> result : results) {
            assertThat(result.get()).isEqualTo(1);
        }
        pool.shutdown();

        Integer viewCount = jdbc.queryForObject("SELECT view_count FROM products WHERE product_id = ?", Integer.class, productId);
        assertThat(viewCount).isEqualTo(5 + threads);
    }

    @Test
    void 없는_상품이면_바뀐_행이_없다() {
        Integer updated = new TransactionTemplate(txManager).execute(status -> productRepository.increaseViewCount(-1));

        assertThat(updated).isZero();
    }

    private Integer createProduct() {
        TestFixtures fixtures = new TestFixtures(em);
        String suffix = String.valueOf(System.nanoTime());
        Company company = fixtures.createCompany("조회수공급사" + suffix, "VC-" + suffix);
        User seller = fixtures.createUser("vc" + suffix + "@test.com", "판매자", company, BusinessRole.SELLER);
        Category category = Category.builder().categoryName("조회수" + suffix).depth(1).build();
        em.persist(category);
        Brand brand = Brand.builder().company(company).brandName("조회수브랜드" + suffix).build();
        em.persist(brand);
        Product product = Product.builder()
                .seller(seller)
                .company(company)
                .category(category)
                .brand(brand)
                .productName("조회수 상품")
                .moq(1)
                .unitPrice(1000L)
                .viewCount(5)
                .build();
        em.persist(product);
        return product.getProductId();
    }
}
