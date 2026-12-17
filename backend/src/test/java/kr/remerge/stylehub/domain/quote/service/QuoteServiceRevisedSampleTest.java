package kr.remerge.stylehub.domain.quote.service;

import kr.remerge.stylehub.domain.quote.dto.QuoteReviseItem;
import kr.remerge.stylehub.domain.quote.entity.Quote;
import kr.remerge.stylehub.domain.quote.repository.QuoteRepository;
import kr.remerge.stylehub.global.exception.BusinessException;
import kr.remerge.stylehub.global.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class QuoteServiceRevisedSampleTest {

    @Mock
    private QuoteRepository quoteRepository;

    @InjectMocks
    private QuoteService quoteService;

    private final QuoteReviseItem mainItem = new QuoteReviseItem("블랙 / 혼합", 300, 26_000L, false);
    private final QuoteReviseItem sampleItem = new QuoteReviseItem("샘플: 블랙 / M", 1, 26_000L, true);

    @Test
    void createRevisedQuote_샘플_가능_견적인데_샘플_품목을_빼면_INVALID_INPUT() {
        Quote original = quoteWithSample("AVAILABLE");

        assertRevisedInvalid(original, List.of(mainItem));
    }

    @Test
    void createRevisedQuote_샘플_불가_견적에_샘플_품목을_넣으면_INVALID_INPUT() {
        Quote original = quoteWithSample("UNAVAILABLE");

        assertRevisedInvalid(original, List.of(mainItem, sampleItem));
    }

    private void assertRevisedInvalid(Quote original, List<QuoteReviseItem> items) {
        assertThatThrownBy(() -> quoteService.createRevisedQuote(
                original, 5, 0L, LocalDateTime.now().plusDays(14), "메모", items))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.INVALID_INPUT);
        verifyNoInteractions(quoteRepository);
    }

    private Quote quoteWithSample(String sampleAvailable) {
        Quote quote = mock(Quote.class);
        given(quote.getSampleAvailable()).willReturn(sampleAvailable);
        return quote;
    }
}
