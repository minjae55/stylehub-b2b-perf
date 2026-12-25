package kr.remerge.stylehub.domain.company;

import kr.remerge.stylehub.domain.company.dto.request.BankAccountRequest;
import kr.remerge.stylehub.domain.company.dto.response.BankAccountResponse;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.company.entity.CompanyBankAccount;
import kr.remerge.stylehub.domain.company.repository.CompanyBankAccountRepository;
import kr.remerge.stylehub.domain.company.repository.CompanyRepository;
import kr.remerge.stylehub.global.auth.dto.login.AuthUser;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 소속 회사 정산 계좌 관리. 기본 계좌는 회사당 하나만 두고, 삭제는 소프트 삭제다.
 * 1원 인증은 아직 없어서 인증 여부(isVerified)는 바꾸지 않는다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CompanyBankAccountService {

    private final CompanyBankAccountRepository bankAccountRepository;
    private final CompanyRepository companyRepository;

    public List<BankAccountResponse> getMyAccounts(AuthUser authUser) {
        return activeAccounts(requireCompanyId(authUser)).stream()
                .map(BankAccountResponse::from)
                .toList();
    }

    @Transactional
    public BankAccountResponse createAccount(BankAccountRequest request, AuthUser authUser) {
        CompanyPermissions.requireManager(authUser);
        Integer companyId = requireCompanyId(authUser);
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new BusinessException(ErrorCode.COMPANY_NOT_FOUND));

        // 첫 계좌는 자동으로 기본 계좌가 된다
        boolean first = activeAccounts(companyId).isEmpty();
        CompanyBankAccount account = bankAccountRepository.save(CompanyBankAccount.builder()
                .company(company)
                .bankName(request.bankName().trim())
                .accountNumber(request.accountNumber().trim())
                .accountHolder(request.accountHolder().trim())
                .isDefault(first)
                .build());
        return BankAccountResponse.from(account);
    }

    @Transactional
    public void setDefault(Integer bankAccountId, AuthUser authUser) {
        CompanyPermissions.requireManager(authUser);
        Integer companyId = requireCompanyId(authUser);
        CompanyBankAccount target = findMyAccount(bankAccountId, companyId);
        for (CompanyBankAccount account : activeAccounts(companyId)) {
            if (!account.getBankAccountId().equals(target.getBankAccountId())) {
                account.unsetDefault();
            }
        }
        target.setAsDefault();
    }

    @Transactional
    public void deleteAccount(Integer bankAccountId, AuthUser authUser) {
        CompanyPermissions.requireManager(authUser);
        Integer companyId = requireCompanyId(authUser);
        CompanyBankAccount target = findMyAccount(bankAccountId, companyId);
        boolean wasDefault = target.isDefault();
        target.unsetDefault();
        target.delete();

        // 기본 계좌를 지우면 남은 계좌 중 가장 먼저 등록한 것을 기본으로 올린다
        if (wasDefault) {
            activeAccounts(companyId).stream()
                    .filter(a -> !a.getBankAccountId().equals(bankAccountId))
                    .findFirst()
                    .ifPresent(CompanyBankAccount::setAsDefault);
        }
    }

    private List<CompanyBankAccount> activeAccounts(Integer companyId) {
        return bankAccountRepository.findByCompany_CompanyIdAndDeletedAtIsNullOrderByBankAccountIdAsc(companyId);
    }

    private CompanyBankAccount findMyAccount(Integer bankAccountId, Integer companyId) {
        return bankAccountRepository.findByBankAccountIdAndCompany_CompanyIdAndDeletedAtIsNull(bankAccountId, companyId)
                .orElseThrow(() -> new BusinessException(ErrorCode.BANK_ACCOUNT_NOT_FOUND));
    }

    private static Integer requireCompanyId(AuthUser authUser) {
        if (authUser.companyId() == null) {
            throw new BusinessException(ErrorCode.COMPANY_NOT_FOUND);
        }
        return authUser.companyId();
    }
}
