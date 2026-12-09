package kr.remerge.stylehub.domain.category;

import kr.remerge.stylehub.domain.category.dto.response.CategoryResponse;
import kr.remerge.stylehub.domain.category.entity.Category;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class CategoryResponseTest {

    @ParameterizedTest
    @CsvSource({"상의,의류", "하의,의류", "아우터,의류", "니트,의류", "원피스,의류", "가방,잡화", "신발,잡화", "액세서리,잡화"})
    void 카테고리_이름으로_그룹을_정한다(String name, String group) {
        Category category = Category.builder().categoryName(name).depth(1).build();

        assertThat(CategoryResponse.from(category).group()).isEqualTo(group);
    }
}
