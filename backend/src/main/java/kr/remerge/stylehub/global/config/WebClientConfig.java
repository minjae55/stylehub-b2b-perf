package kr.remerge.stylehub.global.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.reactive.function.client.WebClient;

import io.netty.channel.ChannelOption;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;
import java.util.Base64;

@Configuration
public class WebClientConfig {

    @Value("${toss.secret-key}") // application.yml에 정의된 Secret Key
    private String secretKey;

    @Bean
    public WebClient tossWebClient() {
        // 토스페이먼츠 인증을 위한 Base64 인코딩
        String encodedAuth = Base64.getEncoder().encodeToString((secretKey + ":").getBytes());

        // 토스 문서 권장: 결제 API 읽기 타임아웃 60초. 트랜잭션 밖에서 호출하므로 기다리는 동안 DB 커넥션은 쓰지 않는다
        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 3_000)
                .responseTimeout(Duration.ofSeconds(60));

        return WebClient.builder()
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .baseUrl("https://api.tosspayments.com")
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Basic " + encodedAuth)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }
}
