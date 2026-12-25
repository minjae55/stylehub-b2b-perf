package kr.remerge.stylehub.seed.demo;

import kr.remerge.stylehub.domain.company.repository.CompanyRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@ExtendWith(MockitoExtension.class)
class DemoSignatureFileTest {

    @Mock
    CompanyRepository companyRepository;

    @InjectMocks
    DemoDataSeeder seeder;

    @Test
    void 데이터가_이미_있어_시드를_건너뛰어도_서명_파일을_다시_만든다() throws Exception {
        Path file = Path.of(DemoSignatureImage.path());
        Files.delete(file);
        given(companyRepository.count()).willReturn(1L);

        seeder.run();

        assertThat(file).exists();
    }
}
