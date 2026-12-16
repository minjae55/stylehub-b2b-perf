package kr.remerge.stylehub.global.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;
import java.time.Duration;

// 프론트 빌드 결과를 같은 서버에서 제공한다.
// 없는 파일 중 화면 경로(/products/1 등)는 index.html로 돌려주고, API·파일 요청은 그대로 404가 된다.
// 빌드 파일(assets)은 이름에 해시가 붙어 오래 캐시하고, index.html은 새 배포를 바로 받도록 매번 확인한다.
@Configuration
public class SpaResourceConfig implements WebMvcConfigurer {

    static final CacheControl BUILD_ASSETS = CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable();
    static final CacheControl IMAGES = CacheControl.maxAge(Duration.ofDays(1)).cachePublic();
    static final CacheControl PAGES = CacheControl.noCache();

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/assets/**")
                .addResourceLocations("classpath:/static/assets/")
                .setCacheControl(BUILD_ASSETS);
        registry.addResourceHandler("/images/**")
                .addResourceLocations("classpath:/static/images/")
                .setCacheControl(IMAGES);
        registry.addResourceHandler("/demo/**")
                .addResourceLocations("classpath:/static/demo/")
                .setCacheControl(IMAGES);
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .setCacheControl(PAGES)
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        Resource requested = location.createRelative(resourcePath);
                        if (requested.exists() && requested.isReadable()) {
                            return requested;
                        }
                        if (isScreenPath(resourcePath)) {
                            Resource index = new ClassPathResource("/static/index.html");
                            return index.exists() ? index : null;
                        }
                        return null;
                    }
                });
    }

    static boolean isScreenPath(String path) {
        return !path.startsWith("api/")
                && !path.startsWith("actuator")
                && !path.startsWith("ws")
                && !path.substring(path.lastIndexOf('/') + 1).contains(".");
    }
}
