package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.domain.product.entity.Product;
import kr.remerge.stylehub.domain.product.entity.ProductOption;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DemoSampleOptionTest {

    @Test
    void 샘플_가능한_데모_상품의_옵션은_샘플_가격과_최대_수량이_채워져_장바구니에_담을_수_있다() {
        Product product = Product.builder()
                .unitPrice(27_000L)
                .sampleAvailable(true)
                .build();

        ProductOption option = DemoDataSeeder.newOption(product, "블랙", "FREE", 0, 0);

        assertThat(option.getSamplePrice()).isEqualTo(27_000L);
        assertThat(option.getSampleMaxQuantity()).isEqualTo(5);
    }
}
