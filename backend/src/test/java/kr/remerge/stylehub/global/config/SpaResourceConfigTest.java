package kr.remerge.stylehub.global.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class SpaResourceConfigTest {

    @ParameterizedTest
    @ValueSource(strings = {"", "products", "products/12", "buyer/orders/3", "login"})
    void 화면_경로는_index_html로_넘긴다(String path) {
        assertThat(SpaResourceConfig.isScreenPath(path)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"api/products", "actuator/prometheus", "ws", "demo/products/top-9.jpg", "assets/index.js", "favicon.ico"})
    void API와_파일_요청은_넘기지_않는다(String path) {
        assertThat(SpaResourceConfig.isScreenPath(path)).isFalse();
    }

    @Test
    void 해시가_붙은_빌드_파일은_1년_이미지는_하루_화면은_매번_확인한다() {
        assertThat(SpaResourceConfig.BUILD_ASSETS.getHeaderValue()).isEqualTo("max-age=31536000, public, immutable");
        assertThat(SpaResourceConfig.IMAGES.getHeaderValue()).isEqualTo("max-age=86400, public");
        assertThat(SpaResourceConfig.PAGES.getHeaderValue()).isEqualTo("no-cache");
    }
}
