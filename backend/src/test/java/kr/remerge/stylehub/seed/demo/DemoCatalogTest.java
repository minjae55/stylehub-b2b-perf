package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.seed.demo.DemoCatalog.SubCategoryDef;
import kr.remerge.stylehub.seed.demo.DemoDataSeeder.ProductSpec;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class DemoCatalogTest {

    @Test
    void 상품마다_이미지_키가_겹치지_않는다() {
        List<String> imageKeys = DemoDataSeeder.productSpecs().stream().map(ProductSpec::imageKey).toList();

        assertThat(imageKeys).hasSize(53).doesNotHaveDuplicates();
    }

    @Test
    void 상품은_색상을_옵션으로_5가지씩_가진다() {
        DemoDataSeeder.productSpecs().forEach(spec -> assertThat(spec.colors()).as(spec.item().name()).hasSize(5).doesNotHaveDuplicates());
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
    void 중분류는_대분류마다_있고_이름이_겹치지_않는다() {
        List<String> parents = DemoCatalog.SUB_CATEGORIES.stream().map(SubCategoryDef::parent).toList();
        List<String> names = DemoCatalog.SUB_CATEGORIES.stream().flatMap(g -> g.names().stream()).toList();

        assertThat(parents).containsExactlyElementsOf(DemoCatalog.MAIN_CATEGORIES);
        assertThat(names).hasSize(33).doesNotHaveDuplicates().doesNotContainAnyElementsOf(DemoCatalog.MAIN_CATEGORIES);
    }

    @Test
    void 상품은_대분류에_속한_중분류에_연결된다() {
        Map<String, String> parentOf = new HashMap<>();
        DemoCatalog.SUB_CATEGORIES.forEach(g -> g.names().forEach(n -> parentOf.put(n, g.parent())));

        DemoDataSeeder.productSpecs().forEach(spec -> {
            String sub = spec.item().subCategory();
            assertThat(parentOf.containsKey(sub) || DemoCatalog.MAIN_CATEGORIES.contains(sub)).as(spec.item().name()).isTrue();
        });
    }
}
