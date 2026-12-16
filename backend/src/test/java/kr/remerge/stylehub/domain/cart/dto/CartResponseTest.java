package kr.remerge.stylehub.domain.cart.dto;

import kr.remerge.stylehub.domain.cart.entity.CartItem;
import kr.remerge.stylehub.domain.cart.enumtype.CartType;
import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.product.entity.Product;
import kr.remerge.stylehub.domain.product.entity.ProductImage;
import kr.remerge.stylehub.domain.product.entity.ProductOption;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

class CartResponseTest {

    private static final String MAIN_IMAGE = "https://img/main.jpg";

    @Test
    void from_이미지가_없는_색상_옵션이면_상품_대표_이미지를_쓴다() {
        Product product = product();
        ProductOption withImage = option(product);
        ProductOption withoutImage = option(product);
        withImage.getImages().add(image(withImage, MAIN_IMAGE, true));

        CartResponse response = CartResponse.from(cartItem(withoutImage));

        assertThat(response.imageUrl()).isEqualTo(MAIN_IMAGE);
    }

    @Test
    void from_옵션에_이미지가_있으면_그_옵션_이미지를_쓴다() {
        Product product = product();
        ProductOption first = option(product);
        ProductOption second = option(product);
        first.getImages().add(image(first, MAIN_IMAGE, true));
        second.getImages().add(image(second, "https://img/blue.jpg", false));

        CartResponse response = CartResponse.from(cartItem(second));

        assertThat(response.imageUrl()).isEqualTo("https://img/blue.jpg");
    }

    private Product product() {
        return Product.builder()
                .company(mock(Company.class))
                .productName("코트")
                .unitPrice(10_000L)
                .options(new ArrayList<>())
                .build();
    }

    private ProductOption option(Product product) {
        ProductOption option = ProductOption.builder()
                .product(product)
                .images(new ArrayList<>())
                .optionValues(new ArrayList<>())
                .build();
        product.getOptions().add(option);
        return option;
    }

    private ProductImage image(ProductOption option, String url, boolean main) {
        return ProductImage.builder().productOption(option).imageUrl(url).isMain(main).sortOrder(0).build();
    }

    private CartItem cartItem(ProductOption option) {
        CartItem item = mock(CartItem.class);
        given(item.getProductOption()).willReturn(option);
        given(item.getCartType()).willReturn(CartType.NORMAL);
        given(item.getQuantity()).willReturn(1);
        return item;
    }
}
