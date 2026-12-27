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
    void 회사마다_서로_다른_실제_형식의_사업자번호가_있다() {
        List<String> names = Stream.concat(
                DemoCatalog.BRANDS.stream().map(DemoCatalog.BrandDef::companyName),
                DemoCatalog.BUYERS.stream().map(DemoCatalog.BuyerDef::companyName)).toList();
        List<String> numbers = IntStream.range(0, COMPANY_COUNT)
                .mapToObj(seq -> DemoDataSeeder.businessNumber(seq, names.get(seq))).toList();

        assertThat(numbers).doesNotHaveDuplicates()
                .allMatch(number -> number.matches("[1-8]\\d{2}-\\d{2}-\\d{5}"));
        assertThat(DemoDataSeeder.businessNumber(0, "(주)로웬아뜰리에")).matches("\\d{3}-(81|86)-\\d{5}");
    }

    @Test
    void 계정_이메일에_데모_표시가_없고_서로_다르다() {
        List<String> emails = Stream.concat(
                DemoCatalog.BRANDS.stream().map(DemoCatalog.BrandDef::email),
                DemoCatalog.BUYERS.stream().map(DemoCatalog.BuyerDef::email)).toList();

        assertThat(emails).doesNotHaveDuplicates()
                .allMatch(email -> email.endsWith("@" + DemoCatalog.EMAIL_DOMAIN))
                .noneMatch(email -> email.contains("demo") || email.contains("test"));
        assertThat(DemoCatalog.BRANDS.get(0).email()).isEqualTo(DemoCatalog.DEMO_SELLER_EMAIL);
    }

    @Test
    void 회사와_사람_이름에_데모_표시가_없다() {
        Stream<String> names = Stream.concat(
                DemoCatalog.BRANDS.stream().flatMap(b -> Stream.of(b.companyName(), b.representative())),
                DemoCatalog.BUYERS.stream().flatMap(b -> Stream.of(b.companyName(), b.userName())));

        assertThat(names).noneMatch(name -> name.contains("데모") || name.contains("예시") || name.contains("테스트"));
    }
}
