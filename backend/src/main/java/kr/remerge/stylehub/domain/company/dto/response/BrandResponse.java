package kr.remerge.stylehub.domain.company.dto.response;

import kr.remerge.stylehub.domain.company.entity.Brand;

import java.time.LocalDateTime;

public record BrandResponse(
        Integer brandId,
        String brandName,
        String brandLogoUrl,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static BrandResponse from(Brand brand) {
        return new BrandResponse(
                brand.getBrandId(),
                brand.getBrandName(),
                brand.getBrandLogoUrl(),
                brand.getCreatedAt(),
                brand.getUpdatedAt()
        );
    }
}
