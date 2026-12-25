package kr.remerge.stylehub.domain.company.repository;

import kr.remerge.stylehub.domain.company.entity.CompanyBankAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CompanyBankAccountRepository extends JpaRepository<CompanyBankAccount, Integer> {

    List<CompanyBankAccount> findByCompany_CompanyIdAndDeletedAtIsNullOrderByBankAccountIdAsc(Integer companyId);

    Optional<CompanyBankAccount> findByBankAccountIdAndCompany_CompanyIdAndDeletedAtIsNull(Integer bankAccountId, Integer companyId);
}
