package kr.remerge.stylehub.seed.demo;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class DemoRealisticDataTest {

    private static final int COMPANY_COUNT = DemoCatalog.BRANDS.size() + DemoCatalog.BUYERS.size();

    @Test
    void 회사마다_서로_다른_주소와_전화번호가_있다() {
        assertThat(DemoDataSeeder.OFFICES).hasSize(COMPANY_COUNT);
        assertThat(DemoDataSeeder.OFFICES).extracting(DemoDataSeeder.Office::address).doesNotHaveDuplicates();

        List<String> phones = IntStream.range(0, COMPANY_COUNT).mapToObj(DemoDataSeeder::phone).toList();
        assertThat(phones).doesNotHaveDuplicates()
                .allMatch(phone -> phone.matches("010-\\d{4}-\\d{4}") && !phone.startsWith("010-0000"));
    }

    @Test
    void 회사마다_서로_다른_대표_연락처가_있다() {
        List<String> phones = IntStream.range(0, COMPANY_COUNT).mapToObj(DemoDataSeeder::companyPhone).toList();
        assertThat(phones).doesNotHaveDuplicates().allMatch(phone -> phone.matches("02-\\d{4}-\\d{4}"));
    }

    @Test
    void 번호는_실제_서비스와_같은_형식이다() {
        assertThat(DemoDataSeeder.tradeNo("ORD")).matches("ORD-\\d{8}-[0-9A-F]{8}");
        assertThat(DemoDataSeeder.tradeNo("QT")).matches("QT-\\d{8}-[0-9A-F]{8}");
        assertThat(DemoDataSeeder.tradeNo("CTR")).matches("CTR-\\d{8}-[0-9A-F]{8}");
        assertThat(DemoDataSeeder.sourcingNo()).matches("SR\\d{14}[0-9A-F]{6}");
    }

    @Test
    void 회사와_사람_이름에_데모_표시가_없다() {
        Stream<String> names = Stream.concat(
                DemoCatalog.BRANDS.stream().flatMap(b -> Stream.of(b.companyName(), b.representative())),
                DemoCatalog.BUYERS.stream().flatMap(b -> Stream.of(b.companyName(), b.userName())));

        assertThat(names).noneMatch(name -> name.contains("데모") || name.contains("예시") || name.contains("테스트"));
    }
}
