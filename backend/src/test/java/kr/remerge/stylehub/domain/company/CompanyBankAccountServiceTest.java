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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CompanyBankAccountServiceTest {

    private static final int COMPANY_ID = 7;
    private static final AuthUser PRESIDENT = new AuthUser(1, COMPANY_ID, "PRESIDENT", "SELLER");
    private static final AuthUser EMPLOYEE = new AuthUser(2, COMPANY_ID, "EMPLOYEE", "SELLER");

    @Mock CompanyBankAccountRepository bankAccountRepository;
    @Mock CompanyRepository companyRepository;
    @InjectMocks CompanyBankAccountService service;

    private CompanyBankAccount account(int id, boolean isDefault) {
        return CompanyBankAccount.builder()
                .bankAccountId(id).bankName("국민은행").accountNumber("123-456789-01").accountHolder("스타일허브")
                .isDefault(isDefault).build();
    }

    @Test
    void 첫_계좌는_기본_계좌로_등록된다() {
        when(companyRepository.findById(COMPANY_ID)).thenReturn(Optional.of(mock(Company.class)));
        when(bankAccountRepository.findByCompany_CompanyIdAndDeletedAtIsNullOrderByBankAccountIdAsc(COMPANY_ID)).thenReturn(List.of());
        when(bankAccountRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        BankAccountResponse response = service.createAccount(
                new BankAccountRequest("국민은행", "123-456789-01", "스타일허브"), PRESIDENT);

        assertThat(response.isDefault()).isTrue();
        assertThat(response.isVerified()).isFalse();
    }

    @Test
    void 기본_계좌를_바꾸면_기존_기본_계좌는_해제된다() {
        CompanyBankAccount first = account(1, true);
        CompanyBankAccount second = account(2, false);
        when(bankAccountRepository.findByBankAccountIdAndCompany_CompanyIdAndDeletedAtIsNull(2, COMPANY_ID)).thenReturn(Optional.of(second));
        when(bankAccountRepository.findByCompany_CompanyIdAndDeletedAtIsNullOrderByBankAccountIdAsc(COMPANY_ID)).thenReturn(List.of(first, second));

        service.setDefault(2, PRESIDENT);

        assertThat(first.isDefault()).isFalse();
        assertThat(second.isDefault()).isTrue();
    }

    @Test
    void 기본_계좌를_지우면_남은_계좌가_기본이_된다() {
        CompanyBankAccount first = account(1, true);
        CompanyBankAccount second = account(2, false);
        when(bankAccountRepository.findByBankAccountIdAndCompany_CompanyIdAndDeletedAtIsNull(1, COMPANY_ID)).thenReturn(Optional.of(first));
        when(bankAccountRepository.findByCompany_CompanyIdAndDeletedAtIsNullOrderByBankAccountIdAsc(COMPANY_ID)).thenReturn(List.of(second));

        service.deleteAccount(1, PRESIDENT);

        assertThat(first.getDeletedAt()).isNotNull();
        assertThat(first.isDefault()).isFalse();
        assertThat(second.isDefault()).isTrue();
    }

    @Test
    void 직원은_계좌를_바꿀_수_없다() {
        assertThatThrownBy(() -> service.deleteAccount(1, EMPLOYEE))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.FORBIDDEN);
        verifyNoInteractions(bankAccountRepository);
    }

    @Test
    void 다른_회사_계좌는_찾을_수_없다() {
        when(bankAccountRepository.findByBankAccountIdAndCompany_CompanyIdAndDeletedAtIsNull(99, COMPANY_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.setDefault(99, PRESIDENT))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.BANK_ACCOUNT_NOT_FOUND);
    }
}
