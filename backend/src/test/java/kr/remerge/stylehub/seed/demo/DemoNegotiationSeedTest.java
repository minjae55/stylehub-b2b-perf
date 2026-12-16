package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.seed.demo.DemoDataSeeder.NegotiationPlan;
import kr.remerge.stylehub.seed.demo.DemoDataSeeder.NegotiationStage;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DemoNegotiationSeedTest {

    @Test
    void desiredUnitPrice_견적_단가보다_8퍼센트_낮게_500원_단위로_내린다() {
        assertThat(DemoDataSeeder.desiredUnitPrice(52_000)).isEqualTo(47_500);
        assertThat(DemoDataSeeder.desiredUnitPrice(26_000)).isEqualTo(23_500);
    }

    @Test
    void revisedUnitPrice_견적_단가와_희망_단가의_중간을_500원_단위로_내린다() {
        assertThat(DemoDataSeeder.revisedUnitPrice(52_000, 47_500)).isEqualTo(49_500);
    }

    @Test
    void 협의는_네_가지_단계를_모두_보여_주고_데모_판매자가_응답할_요청이_있다() {
        int quoteCount = DemoDataSeeder.NEEDS.stream().mapToInt(n -> n.brands().size()).sum();
        List<NegotiationPlan> plans = DemoDataSeeder.NEGOTIATION_PLANS;

        assertThat(quoteCount).isEqualTo(12);
        assertThat(plans).extracting(NegotiationPlan::quoteIndex).doesNotHaveDuplicates().allMatch(i -> i < quoteCount);
        assertThat(plans).extracting(NegotiationPlan::stage).contains(NegotiationStage.values());
        assertThat(DemoDataSeeder.NEEDS.get(0).brands().get(0)).isEqualTo("ATELIER ROWEN");
        assertThat(plans.get(0)).isEqualTo(new NegotiationPlan(0, NegotiationStage.REQUESTED));
    }
}
