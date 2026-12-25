package kr.remerge.stylehub.domain.company.dto.response;

import kr.remerge.stylehub.domain.company.entity.CompanyBankAccount;

public record BankAccountResponse(
        Integer bankAccountId,
        String bankName,
        String accountNumber,
        String accountHolder,
        boolean isDefault,
        boolean isVerified
) {
    public static BankAccountResponse from(CompanyBankAccount account) {
        return new BankAccountResponse(
                account.getBankAccountId(),
                account.getBankName(),
                account.getAccountNumber(),
                account.getAccountHolder(),
                account.isDefault(),
                account.isVerified()
        );
    }
}
