package kr.remerge.stylehub.domain.company;

import kr.remerge.stylehub.domain.company.dto.request.BrandRequest;
import kr.remerge.stylehub.domain.company.dto.response.BrandResponse;
import kr.remerge.stylehub.domain.company.entity.Brand;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.company.repository.BrandRepository;
import kr.remerge.stylehub.domain.company.repository.CompanyRepository;
import kr.remerge.stylehub.domain.product.repository.ProductRepository;
import kr.remerge.stylehub.global.auth.dto.login.AuthUser;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 로그인한 사용자의 소속 회사 브랜드 관리. 조회는 소속 직원 누구나, 등록·수정·삭제는 대표(또는 관리자)만 한다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CompanyBrandService {

    private final BrandRepository brandRepository;
    private final CompanyRepository companyRepository;
    private final ProductRepository productRepository;

    public List<BrandResponse> getMyBrands(AuthUser authUser) {
        return brandRepository.findByCompany_CompanyIdOrderByBrandIdAsc(requireCompanyId(authUser))
                .stream()
                .map(BrandResponse::from)
                .toList();
    }

    @Transactional
    public BrandResponse createBrand(BrandRequest request, AuthUser authUser) {
        CompanyPermissions.requireManager(authUser);
        Company company = companyRepository.findById(requireCompanyId(authUser))
                .orElseThrow(() -> new BusinessException(ErrorCode.COMPANY_NOT_FOUND));

        Brand brand = brandRepository.save(Brand.builder()
                .company(company)
                .brandName(request.brandName().trim())
                .brandLogoUrl(blankToNull(request.brandLogoUrl()))
                .build());
        return BrandResponse.from(brand);
    }

    @Transactional
    public BrandResponse updateBrand(Integer brandId, BrandRequest request, AuthUser authUser) {
        CompanyPermissions.requireManager(authUser);
        Brand brand = findMyBrand(brandId, authUser);
        brand.updateName(request.brandName().trim());
        brand.updateLogoUrl(blankToNull(request.brandLogoUrl()));
        brandRepository.flush(); // updatedAt을 응답에 담으려고 바로 반영한다
        return BrandResponse.from(brand);
    }

    @Transactional
    public void deleteBrand(Integer brandId, AuthUser authUser) {
        CompanyPermissions.requireManager(authUser);
        Brand brand = findMyBrand(brandId, authUser);
        if (productRepository.existsByBrand_BrandId(brandId)) {
            throw new BusinessException(ErrorCode.BRAND_IN_USE);
        }
        brandRepository.delete(brand);
    }

    private Brand findMyBrand(Integer brandId, AuthUser authUser) {
        return brandRepository.findByBrandIdAndCompany_CompanyId(brandId, requireCompanyId(authUser))
                .orElseThrow(() -> new BusinessException(ErrorCode.BRAND_NOT_FOUND));
    }

    private static Integer requireCompanyId(AuthUser authUser) {
        if (authUser.companyId() == null) {
            throw new BusinessException(ErrorCode.COMPANY_NOT_FOUND);
        }
        return authUser.companyId();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
