package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.domain.address.Address;
import kr.remerge.stylehub.domain.address.AddressRepository;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.enumtype.BusinessRole;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

// 시더는 데이터가 있으면 건너뛰므로, 이미 들어간 데모 회원의 빈 기본 주소는 시작할 때마다 여기서 채운다
@Slf4j
@Profile("demo")
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
@RequiredArgsConstructor
public class DemoDefaultAddressBackfill implements CommandLineRunner {

    private final UserRepository userRepository;
    private final AddressRepository addressRepository;

    @Override
    @Transactional
    public void run(String... args) {
        Map<Integer, Optional<Address>> firstAddressByCompany = new HashMap<>();
        int filled = 0;
        for (User user : userRepository.findAll()) {
            Company company = user.getCompany();
            Address first = firstAddressByCompany.computeIfAbsent(company.getCompanyId(), this::firstAddress).orElse(null);
            if (first == null) {
                continue;
            }
            filled += fill(user, company, first);
        }
        if (filled > 0) {
            log.info("[DemoDefaultAddressBackfill] 비어 있던 기본 주소 {}건을 회사 첫 주소로 채웠습니다.", filled);
        }
    }

    static int fill(User user, Company company, Address address) {
        BusinessRole role = user.getBusinessRole();
        boolean sells = role == BusinessRole.SELLER || role == BusinessRole.BOTH;
        boolean buys = role == BusinessRole.BUYER || role == BusinessRole.BOTH;
        int filled = 0;
        if (sells && user.getDefaultShippingAddress() == null) {
            user.updateDefaultShippingAddress(address);
            filled++;
        }
        if (buys && user.getDefaultReceivingAddress() == null) {
            user.updateDefaultReceivingAddress(address);
            filled++;
        }
        if (sells && company.getDefaultReturnAddress() == null) {
            company.updateDefaultReturnAddress(address);
            filled++;
        }
        return filled;
    }

    private Optional<Address> firstAddress(Integer companyId) {
        return addressRepository.findByCompany_CompanyIdAndDeletedAtIsNull(companyId).stream()
                .min(Comparator.comparing(Address::getAddressId));
    }
}
