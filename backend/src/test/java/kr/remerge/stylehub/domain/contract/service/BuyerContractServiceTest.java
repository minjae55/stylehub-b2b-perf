package kr.remerge.stylehub.domain.contract.service;

import kr.remerge.stylehub.domain.contract.dto.BuyerContractListResponse;
import kr.remerge.stylehub.domain.contract.entity.Contract;
import kr.remerge.stylehub.domain.contract.enumtype.ContractStatus;
import kr.remerge.stylehub.domain.contract.repository.ContractRepository;
import kr.remerge.stylehub.domain.order.entity.Order;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.repository.OrderRepository;
import kr.remerge.stylehub.domain.order.service.ContractOrderService;
import kr.remerge.stylehub.domain.quote.entity.Quote;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class BuyerContractServiceTest {

    private static final Integer BUYER_ID = 1;

    @Mock
    private ContractRepository contractRepository;

    @Mock
    private OrderRepository orderRepository;

    @InjectMocks
    private BuyerContractService buyerContractService;

    @Test
    void getContracts_진행_중인_본주문이_있으면_주문_ID와_상태를_함께_준다() {
        Contract paid = contract(10);
        Contract unpaid = contract(20);
        Order order = mock(Order.class);
        given(order.getContract()).willReturn(paid);
        given(order.getOrderId()).willReturn(100);
        given(order.getStatus()).willReturn(OrderStatus.CONFIRMED);
        given(contractRepository.findByQuote_Buyer_UserIdOrderByCreatedAtDesc(BUYER_ID)).willReturn(List.of(paid, unpaid));
        given(orderRepository.findActiveContractOrders(List.of(10, 20), BUYER_ID, ContractOrderService.ACTIVE_ORDER_STATUSES))
                .willReturn(List.of(order));

        List<BuyerContractListResponse> responses = buyerContractService.getContracts(BUYER_ID);

        assertThat(responses).extracting(BuyerContractListResponse::orderId).containsExactly(100, null);
        assertThat(responses).extracting(BuyerContractListResponse::orderStatus).containsExactly(OrderStatus.CONFIRMED, null);
    }

    @Test
    void getContracts_계약이_없으면_주문을_조회하지_않는다() {
        given(contractRepository.findByQuote_Buyer_UserIdOrderByCreatedAtDesc(BUYER_ID)).willReturn(List.of());

        assertThat(buyerContractService.getContracts(BUYER_ID)).isEmpty();
        verify(orderRepository, never()).findActiveContractOrders(any(), any(), any());
    }

    private Contract contract(int contractId) {
        Contract contract = mock(Contract.class);
        Quote quote = mock(Quote.class);
        given(contract.getContractId()).willReturn(contractId);
        given(contract.getQuote()).willReturn(quote);
        given(contract.getStatus()).willReturn(ContractStatus.COMPLETED);
        return contract;
    }
}
