package kr.remerge.stylehub.domain.company.repository;

import kr.remerge.stylehub.domain.company.entity.Brand;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BrandRepository extends JpaRepository<Brand,Integer> {

    List<Brand> findByCompany_CompanyIdOrderByBrandIdAsc(Integer companyId);

    Optional<Brand> findByBrandIdAndCompany_CompanyId(Integer brandId, Integer companyId);
}
