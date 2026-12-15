package kr.remerge.stylehub.seed.demo;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DemoNegotiationSeedTest {

    @Test
    void desiredUnitPrice_견적_단가보다_8퍼센트_낮게_500원_단위로_내린다() {
        assertThat(DemoDataSeeder.desiredUnitPrice(52_000)).isEqualTo(47_500);
        assertThat(DemoDataSeeder.desiredUnitPrice(26_000)).isEqualTo(23_500);
    }
}
