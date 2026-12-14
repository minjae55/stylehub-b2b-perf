package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.seed.demo.DemoDataSeeder.ProductSpec;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DemoProductSaveOrderTest {

    @Test
    void 최근_등록된_18개는_모두_다른_이미지의_상품이다() {
        List<ProductSpec> specs = DemoDataSeeder.productSpecs();
        List<Integer> order = DemoDataSeeder.saveOrder(specs);

        List<String> latest18Images = order.subList(order.size() - 18, order.size()).stream()
                .map(i -> specs.get(i).def().imageKey() + "-" + specs.get(i).itemIndex())
                .toList();

        assertThat(order).hasSize(200).doesNotHaveDuplicates();
        assertThat(latest18Images).doesNotHaveDuplicates();
    }
}
