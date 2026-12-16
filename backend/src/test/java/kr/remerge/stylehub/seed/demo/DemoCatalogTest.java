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
    void 상품은_사진마다_하나씩_40개가_만들어지고_색상은_옵션으로_5가지씩_가진다() {
        var specs = DemoDataSeeder.productSpecs();

        assertThat(specs).hasSize(40);
        specs.forEach(spec -> assertThat(spec.colors()).as(spec.item().name()).hasSize(5).doesNotHaveDuplicates());
    }

    @Test
    void 모든_사진에_색상이_정해져_있고_첫_번째_색상_옵션이_사진_색상이다() {
        DemoDataSeeder.productSpecs().forEach(spec -> {
            String photoColor = DemoCatalog.PHOTO_COLORS.get(spec.imageKey());
            assertThat(photoColor).as(spec.imageKey()).isNotNull();
            assertThat(spec.colors().get(0)).as(spec.imageKey()).isEqualTo(photoColor);
        });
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

    @Test
    void 대분류는_프론트_상품_목록의_id_순서와_같다() {
        assertThat(DemoCatalog.MAIN_CATEGORIES).containsExactly(
                "상의", "하의", "원피스/세트", "아우터", "이너/언더웨어", "스포츠/애슬레저", "액세서리", "신발");
    }

    @Test
    void 상품_카테고리는_대분류이거나_대분류에_속한_하위_분류다() {
        DemoCatalog.SUB_CATEGORY_PARENTS.values()
                .forEach(parent -> assertThat(DemoCatalog.MAIN_CATEGORIES).contains(parent));

        DemoCatalog.CATEGORIES.forEach(c -> assertThat(
                DemoCatalog.MAIN_CATEGORIES.contains(c.name()) || DemoCatalog.SUB_CATEGORY_PARENTS.containsKey(c.name()))
                .as(c.name()).isTrue());
    }
}
