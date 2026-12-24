package kr.remerge.stylehub.global.common;

import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
public class ImageUploadService {

    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(3);
    private static final Duration READ_TIMEOUT = Duration.ofSeconds(15);
    private static final long RETRY_DELAY_MS = 500;

    @Value("${supabase.url}")
    private String supabaseUrl;

    @Value("${supabase.key}")
    private String supabaseKey;

    @Value("${supabase.bucket}")
    private String bucket;

    @Value("${supabase.pdf-bucket}")
    private String pdfBucket;

    private final RestTemplate restTemplate;

    public ImageUploadService(RestTemplateBuilder restTemplateBuilder) {
        this.restTemplate = restTemplateBuilder
                .connectTimeout(CONNECT_TIMEOUT)
                .readTimeout(READ_TIMEOUT)
                .build();
    }

    public String upload(MultipartFile file, String folder) {
        String fileName = folder + "/" + UUID.randomUUID() + "." + getExtension(file.getOriginalFilename());
        return store(bucket, fileName, MediaType.parseMediaType(file.getContentType()), readBytes(file));
    }

    public String uploadPdf(MultipartFile file, String folder) {
        String fileName = folder + "/" + UUID.randomUUID() + "." + getExtension(file.getOriginalFilename());
        return store(pdfBucket, fileName, MediaType.parseMediaType(file.getContentType()), readBytes(file));
    }

    public String uploadPdf(byte[] pdfBytes, String folder) {
        if (pdfBytes == null || pdfBytes.length == 0) {
            throw new IllegalArgumentException("업로드할 PDF 데이터가 없습니다");
        }
        return store(pdfBucket, folder + "/" + UUID.randomUUID() + ".pdf", MediaType.APPLICATION_PDF, pdfBytes);
    }

    private String store(String targetBucket, String fileName, MediaType contentType, byte[] bytes) {
        String uploadUrl = supabaseUrl + "/storage/v1/object/" + targetBucket + "/" + fileName;
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(supabaseKey);
        headers.setContentType(contentType);
        HttpEntity<byte[]> entity = new HttpEntity<>(bytes, headers);

        try {
            send(uploadUrl, entity);
        } catch (HttpServerErrorException | ResourceAccessException first) {
            log.warn("[파일 저장소] 업로드 실패, 한 번 다시 시도: {}", first.getMessage());
            pause();
            try {
                send(uploadUrl, entity);
            } catch (HttpServerErrorException | ResourceAccessException second) {
                log.error("[파일 저장소] 다시 시도도 실패: {}", second.getMessage());
                throw new BusinessException(ErrorCode.FILE_STORAGE_UNAVAILABLE);
            }
        }
        return supabaseUrl + "/storage/v1/object/public/" + targetBucket + "/" + fileName;
    }

    private void send(String uploadUrl, HttpEntity<byte[]> entity) {
        restTemplate.exchange(uploadUrl, HttpMethod.POST, entity, String.class);
    }

    private void pause() {
        try {
            Thread.sleep(RETRY_DELAY_MS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BusinessException(ErrorCode.FILE_STORAGE_UNAVAILABLE);
        }
    }

    private byte[] readBytes(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new RuntimeException("파일 업로드 실패", e);
        }
    }

    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) return "jpg";
        String ext = filename.substring(filename.lastIndexOf(".") + 1).toLowerCase();
        if (!List.of("jpg", "jpeg", "png", "webp", "gif", "pdf").contains(ext)) return "jpg";
        return ext;
    }
}
