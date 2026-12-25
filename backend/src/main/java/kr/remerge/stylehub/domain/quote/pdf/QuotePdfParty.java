package kr.remerge.stylehub.domain.quote.pdf;

import kr.remerge.stylehub.domain.company.entity.Company;

public record QuotePdfParty(
        String companyName,
        String representativeName,
        String contactName,
        String businessNumber,
        String phone
) {
    public static QuotePdfParty of(Company company, String fallbackName, String contactName) {
        if (company == null) {
            return new QuotePdfParty(fallbackName, null, contactName, null, null);
        }
        return new QuotePdfParty(
                company.getName(),
                company.getRepresentativeName(),
                contactName,
                formatBusinessNumber(company.getBusinessNumber()),
                company.getRepresentativePhone()
        );
    }

    private static String formatBusinessNumber(String value) {
        if (value == null) {
            return null;
        }
        String digits = value.replaceAll("\\D", "");
        return digits.length() == 10
                ? digits.substring(0, 3) + "-" + digits.substring(3, 5) + "-" + digits.substring(5)
                : value;
    }
}
