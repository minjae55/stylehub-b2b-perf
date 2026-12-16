package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.seed.demo.DemoDataSeeder.ProductSpec;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DemoCartSeedTest {

    private static final long FREE_SHIPPING_THRESHOLD = 300_000L;

    @Test
    void 같은_판매사_두_상품은_합쳐서_무료배송이_되고_다른_판매사_상품은_배송비가_붙는다() {
        List<ProductSpec> specs = DemoDataSeeder.productSpecs();
        List<Integer> cart = DemoDataSeeder.cartSpecIndices(specs);

        ProductSpec first = specs.get(cart.get(0));
        ProductSpec second = specs.get(cart.get(1));
        ProductSpec other = specs.get(cart.get(2));

        assertThat(DemoDataSeeder.sellerBrand(first)).isEqualTo(DemoDataSeeder.sellerBrand(second));
        assertThat(DemoDataSeeder.cartLineAmount(first)).isLessThan(FREE_SHIPPING_THRESHOLD);
        assertThat(DemoDataSeeder.cartLineAmount(second)).isLessThan(FREE_SHIPPING_THRESHOLD);
        assertThat(DemoDataSeeder.cartLineAmount(first) + DemoDataSeeder.cartLineAmount(second))
                .isGreaterThanOrEqualTo(FREE_SHIPPING_THRESHOLD);

        assertThat(DemoDataSeeder.sellerBrand(other)).isNotEqualTo(DemoDataSeeder.sellerBrand(first));
        assertThat(DemoDataSeeder.cartLineAmount(other)).isLessThan(FREE_SHIPPING_THRESHOLD);
        assertThat(other.def()).isNotSameAs(first.def()).isNotSameAs(second.def());
    }
}
