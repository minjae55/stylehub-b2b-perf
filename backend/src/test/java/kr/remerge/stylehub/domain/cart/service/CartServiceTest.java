package kr.remerge.stylehub.domain.cart.service;

import kr.remerge.stylehub.domain.cart.dto.CartAddRequest;
import kr.remerge.stylehub.domain.cart.entity.CartItem;
import kr.remerge.stylehub.domain.cart.enumtype.CartType;
import kr.remerge.stylehub.domain.cart.repository.CartRepository;
import kr.remerge.stylehub.domain.product.entity.ProductOption;
import kr.remerge.stylehub.domain.product.repository.ProductOptionRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartRepository cartRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ProductOptionRepository productOptionRepository;

    @InjectMocks
    private CartService cartService;

    private final User user = mock(User.class);
    private final ProductOption option = mock(ProductOption.class);
    private final CartAddRequest request = new CartAddRequest(5, 3, CartType.NORMAL);

    @Test
    @DisplayName("장바구니에 없던 옵션을 담으면 새로 저장한 항목의 ID를 돌려준다")
    void addToCart_새옵션_저장한항목ID반환() {
        given(userRepository.findById(1)).willReturn(Optional.of(user));
        given(productOptionRepository.findById(5)).willReturn(Optional.of(option));
        given(cartRepository.findByUserAndProductOptionAndCartType(user, option, CartType.NORMAL))
                .willReturn(Optional.empty());
        given(cartRepository.save(any(CartItem.class))).willAnswer(invocation -> {
            CartItem saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "cartItemId", 42);
            return saved;
        });

        Integer cartItemId = cartService.addToCart(1, request);

        assertThat(cartItemId).isEqualTo(42);
    }

    @Test
    @DisplayName("이미 담긴 옵션이면 수량을 더하고 그 항목의 ID를 돌려준다")
    void addToCart_이미담긴옵션_수량더하고기존ID반환() {
        CartItem existing = new CartItem(user, option, 2, CartType.NORMAL);
        ReflectionTestUtils.setField(existing, "cartItemId", 7);
        given(userRepository.findById(1)).willReturn(Optional.of(user));
        given(productOptionRepository.findById(5)).willReturn(Optional.of(option));
        given(cartRepository.findByUserAndProductOptionAndCartType(user, option, CartType.NORMAL))
                .willReturn(Optional.of(existing));

        Integer cartItemId = cartService.addToCart(1, request);

        assertThat(cartItemId).isEqualTo(7);
        assertThat(existing.getQuantity()).isEqualTo(5);
    }
}
