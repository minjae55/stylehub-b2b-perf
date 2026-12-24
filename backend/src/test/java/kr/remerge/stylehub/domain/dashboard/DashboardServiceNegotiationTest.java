package kr.remerge.stylehub.domain.dashboard;

import kr.remerge.stylehub.domain.company.entity.Company;
import kr.remerge.stylehub.domain.dashboard.dto.buyer.BuyerNegotiationDashboardListResponse;
import kr.remerge.stylehub.domain.negotiation.entity.Negotiation;
import kr.remerge.stylehub.domain.negotiation.repository.NegotiationRepository;
import kr.remerge.stylehub.domain.negotiation.repository.NegotiationRequestRepository;
import kr.remerge.stylehub.domain.quote.entity.Quote;
import kr.remerge.stylehub.domain.quote.repository.QuoteItemRepository;
import kr.remerge.stylehub.domain.user.entity.User;
import kr.remerge.stylehub.domain.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceNegotiationTest {

    @Mock private NegotiationRepository negotiationRepository;
    @Mock private NegotiationRequestRepository negotiationRequestRepository;
    @Mock private QuoteItemRepository quoteItemRepository;
    @Mock private UserRepository userRepository;
    @InjectMocks private DashboardService dashboardService;

    @Test
    void 협의_항목의_공급사는_판매자_이름이_아니라_회사명으로_보인다() {
        Quote quote = Quote.builder().productName("울 혼방 하프 코트").companyName("(주)노드랩").build();
        Negotiation withQuote = new Negotiation("QUOTE", quote, null, 1, 7, "단가 협의");
        Negotiation withoutQuote = new Negotiation("PRODUCT", null, null, 1, 9, "납기 협의");
        User seller = User.builder().userId(9).name("이하린")
                .company(Company.builder().name("하루니트").build()).build();

        when(negotiationRepository.countAllBuyerNegotiations(eq(10), anyList(), anyInt(), anyString())).thenReturn(2L);
        when(negotiationRepository.findTop5BuyerNegotiations(eq(10), anyList(), anyInt(), anyString(), any()))
                .thenReturn(List.of(withQuote, withoutQuote));
        when(userRepository.findAllById(Set.of(9))).thenReturn(List.of(seller));

        BuyerNegotiationDashboardListResponse response =
                dashboardService.getBuyerNegotiations(10, 1, "PRESIDENT", "OPEN");

        assertThat(response.list()).extracting("sellerCompanyName").containsExactly("(주)노드랩", "하루니트");
    }
}
