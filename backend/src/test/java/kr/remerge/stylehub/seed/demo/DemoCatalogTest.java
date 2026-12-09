package kr.remerge.stylehub.seed.demo;

import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class DemoCatalogTest {

    @Test
    void 카테고리마다_상품_종류_5개로_이미지_40장에_대응한다() {
        List<String> imageNames = DemoCatalog.CATEGORIES.stream()
                .flatMap(c -> java.util.stream.IntStream.rangeClosed(1, c.items().size())
                        .mapToObj(i -> c.imageKey() + "-" + i + ".jpg"))
                .toList();

        assertThat(DemoCatalog.CATEGORIES).hasSize(8);
        assertThat(imageNames).hasSize(40).doesNotHaveDuplicates();
    }

    @Test
    void 상품은_200개가_만들어진다() {
        int count = DemoCatalog.CATEGORIES.stream()
                .flatMap(c -> c.items().stream()
                        .map(i -> i.variants() != null ? i.variants().size() : c.colors().size()))
                .mapToInt(Integer::intValue)
                .sum();

        assertThat(count).isEqualTo(200);
    }

    @Test
    void 카테고리가_참조하는_브랜드는_모두_정의돼_있다() {
        Set<String> brandNames = new HashSet<>();
        DemoCatalog.BRANDS.forEach(b -> brandNames.add(b.brandName()));

        DemoCatalog.CATEGORIES.forEach(c -> assertThat(brandNames).containsAll(c.brands()));
    }

    @Test
    void 모든_브랜드가_상품을_하나_이상_가진다() {
        Set<String> used = new HashSet<>();
        DemoCatalog.CATEGORIES.forEach(c -> used.addAll(c.brands()));

        DemoCatalog.BRANDS.forEach(b -> assertThat(used).contains(b.brandName()));
    }

    @Test
    void 데모_계정은_첫_브랜드와_첫_바이어에_배정된다() {
        assertThat(DemoCatalog.BUYERS.get(0).email()).isEqualTo(DemoCatalog.DEMO_BUYER_EMAIL);
        assertThat(DemoCatalog.BRANDS.get(0).brandName()).isEqualTo("ATELIER ROWEN");
    }
}
