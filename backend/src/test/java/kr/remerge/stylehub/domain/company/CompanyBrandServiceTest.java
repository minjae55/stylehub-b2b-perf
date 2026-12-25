package kr.remerge.stylehub.domain.company;

import kr.remerge.stylehub.domain.company.dto.request.BrandRequest;
import kr.remerge.stylehub.domain.company.dto.response.BrandResponse;
import kr.remerge.stylehub.domain.company.entity.Brand;
import kr.remerge.stylehub.domain.company.repository.BrandRepository;
import kr.remerge.stylehub.domain.company.repository.CompanyRepository;
import kr.remerge.stylehub.domain.product.repository.ProductRepository;
import kr.remerge.stylehub.global.auth.dto.login.AuthUser;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CompanyBrandServiceTest {

    private static final int COMPANY_ID = 3;
    private static final AuthUser PRESIDENT = new AuthUser(1, COMPANY_ID, "PRESIDENT", "SELLER");

    @Mock BrandRepository brandRepository;
    @Mock CompanyRepository companyRepository;
    @Mock ProductRepository productRepository;
    @InjectMocks CompanyBrandService service;

    @Test
    void 브랜드명과_로고를_수정한다() {
        Brand brand = Brand.builder().brandId(10).brandName("OLD").build();
        when(brandRepository.findByBrandIdAndCompany_CompanyId(10, COMPANY_ID)).thenReturn(Optional.of(brand));

        BrandResponse response = service.updateBrand(10, new BrandRequest("  NEW  ", " "), PRESIDENT);

        assertThat(response.brandName()).isEqualTo("NEW");
        assertThat(response.brandLogoUrl()).isNull();
    }

    @Test
    void 상품이_있는_브랜드는_삭제할_수_없다() {
        Brand brand = Brand.builder().brandId(10).brandName("ROWEN").build();
        when(brandRepository.findByBrandIdAndCompany_CompanyId(10, COMPANY_ID)).thenReturn(Optional.of(brand));
        when(productRepository.existsByBrand_BrandId(10)).thenReturn(true);

        assertThatThrownBy(() -> service.deleteBrand(10, PRESIDENT))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.BRAND_IN_USE);
        verify(brandRepository, never()).delete(any());
    }

    @Test
    void 다른_회사_브랜드는_수정할_수_없다() {
        when(brandRepository.findByBrandIdAndCompany_CompanyId(10, COMPANY_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.updateBrand(10, new BrandRequest("X", null), PRESIDENT))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.BRAND_NOT_FOUND);
    }
}
