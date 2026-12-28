package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.domain.address.Address;
import kr.remerge.stylehub.domain.address.AddressRepository;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.enumtype.BusinessRole;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DemoDefaultAddressBackfillTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final AddressRepository addressRepository = mock(AddressRepository.class);
    private final DemoDefaultAddressBackfill backfill = new DemoDefaultAddressBackfill(userRepository, addressRepository);

    @Test
    void 판매자는_출고지와_회사_반품지를_구매자는_수령지를_회사_첫_주소로_채운다() {
        Company sellerCompany = Company.builder().companyId(1).build();
        Company buyerCompany = Company.builder().companyId(2).build();
        Address sellerHq = Address.builder().addressId(10).company(sellerCompany).build();
        Address sellerWarehouse = Address.builder().addressId(11).company(sellerCompany).build();
        Address buyerHq = Address.builder().addressId(20).company(buyerCompany).build();
        User seller = User.builder().userId(1).company(sellerCompany).businessRole(BusinessRole.SELLER).build();
        User buyer = User.builder().userId(2).company(buyerCompany).businessRole(BusinessRole.BUYER).build();
        when(userRepository.findAll()).thenReturn(List.of(seller, buyer));
        when(addressRepository.findByCompany_CompanyIdAndDeletedAtIsNull(1)).thenReturn(List.of(sellerWarehouse, sellerHq));
        when(addressRepository.findByCompany_CompanyIdAndDeletedAtIsNull(2)).thenReturn(List.of(buyerHq));

        backfill.run();

        assertThat(seller.getDefaultShippingAddress()).isSameAs(sellerHq);
        assertThat(seller.getDefaultReceivingAddress()).isNull();
        assertThat(sellerCompany.getDefaultReturnAddress()).isSameAs(sellerHq);
        assertThat(buyer.getDefaultReceivingAddress()).isSameAs(buyerHq);
        assertThat(buyer.getDefaultShippingAddress()).isNull();
        assertThat(buyerCompany.getDefaultReturnAddress()).isNull();
    }

    @Test
    void 이미_정한_기본_주소는_바꾸지_않고_통합_회원은_둘_다_채운다() {
        Company company = Company.builder().companyId(1).build();
        Address first = Address.builder().addressId(10).company(company).build();
        Address chosen = Address.builder().addressId(11).company(company).build();
        User both = User.builder().userId(1).company(company).businessRole(BusinessRole.BOTH)
                .defaultShippingAddress(chosen).build();

        int filled = DemoDefaultAddressBackfill.fill(both, company, first);

        assertThat(filled).isEqualTo(2);
        assertThat(both.getDefaultShippingAddress()).isSameAs(chosen);
        assertThat(both.getDefaultReceivingAddress()).isSameAs(first);
        assertThat(company.getDefaultReturnAddress()).isSameAs(first);
    }

    @Test
    void 주소가_없는_회사의_회원은_건너뛴다() {
        Company company = Company.builder().companyId(3).build();
        User buyer = User.builder().userId(3).company(company).businessRole(BusinessRole.BUYER).build();
        when(userRepository.findAll()).thenReturn(List.of(buyer));
        when(addressRepository.findByCompany_CompanyIdAndDeletedAtIsNull(3)).thenReturn(List.of());

        backfill.run();

        assertThat(buyer.getDefaultReceivingAddress()).isNull();
    }
}
