import {DashboardOverview, formatAmount, formatDate} from "../dashboard/DashboardOverview";
import {notificationLink, tradeTones as tones} from "@/utils/notificationLink";
import {useAuthStore} from "@/store/useAuthStore";
import type {BuyerContractSummary, BuyerDispute, BuyerNegotiationResponse, BuyerOrderResponse, BuyerQuoteResponse, UrgentReceipt} from "@/api/buyer/buyer.type";

type Props = {
  quotes: BuyerQuoteResponse;
  negotiations: BuyerNegotiationResponse;
  contracts: BuyerContractSummary[] | null;
  payments: BuyerOrderResponse;
  shippings: BuyerOrderResponse;
  receipts: UrgentReceipt[];
  disputes: BuyerDispute[];
};

const groups = ["전체", "견적", "협의", "계약", "주문"] as const;
const contractActions: Record<string, string> = {SELLER_SIGNED: "서명하기", BUYER_SIGNED: "체결 확인"};

export function BuyerDashboardOverview({quotes, negotiations, contracts, payments, shippings, receipts, disputes}: Props) {
  const businessRole = useAuthStore((state) => state.user?.businessRole);
  const metrics = [
    {label: "받은 견적", count: quotes.totalCount, detail: `오늘 확인할 견적 ${quotes.list.filter(q => q.isUrgent).length}건`, href: "/buyer/quotes"},
    {label: "협의 중", count: negotiations.totalCount, detail: `새 답변 ${negotiations.list.filter(n => n.hasUnread).length}건`, href: "/negotiations"},
    {label: "계약", count: contracts?.length, detail: `서명 필요 ${contracts?.filter(c => c.status === "SELLER_SIGNED").length ?? 0}건`, href: "/buyer/contracts"},
    {label: "진행 중인 주문", count: payments.totalCount + shippings.totalCount + receipts.length,
      detail: `결제 대기 ${payments.totalCount}건 · 배송 중 ${shippings.totalCount}건`, href: "/buyer/orders"},
  ];
  const trades = [
    ...quotes.list.map(q => ({key: `quote-${q.quoteId}`, group: "견적", groupTone: tones.견적, title: q.productName,
      detail: q.companyName ?? "", amount: formatAmount(q.totalAmount), date: formatDate(q.expiresAt, "유효기간"),
      mine: true, dueAt: q.expiresAt, action: "견적 확인", href: `/buyer/quotes/${q.quoteId}`})),
    ...negotiations.list.map(n => ({key: `negotiation-${n.negotiationId}`, group: "협의", groupTone: tones.협의, title: n.productName || n.title,
      detail: n.sellerCompanyName || n.lastMessage, amount: undefined, date: formatDate(n.updatedAt, "최근 협의"), mine: !!n.hasUnread, action: n.hasUnread ? "새 답변" : "협의 확인", href: "/negotiations"})),
    ...(contracts ?? []).filter(c => contractActions[c.status]).map(c => ({key: `contract-${c.contractId}`, group: "계약", groupTone: tones.계약,
      title: c.productName || c.contractNo, detail: [c.sellerCompanyName, c.status === "SELLER_SIGNED" ? "서명 필요" : "체결 처리 중"].filter(Boolean).join(" · "),
      amount: formatAmount(c.contractAmount), date: formatDate(c.createdAt, "작성일"), mine: c.status === "SELLER_SIGNED", action: contractActions[c.status], href: `/buyer/contracts/${c.contractId}/sign`})),
    ...payments.list.map(o => ({key: `payment-${o.orderId}`, group: "주문", groupTone: tones.주문, title: o.productName,
      detail: [o.sellerCompanyName, "결제 대기"].filter(Boolean).join(" · "),
      amount: formatAmount(o.totalAmount), date: formatDate(o.confirmedAt, "주문일"), mine: true, action: "주문 확인", href: `/buyer/orders/${o.orderId}`})),
    ...receipts.map(o => ({key: `receipt-${o.orderId}`, group: "주문", groupTone: tones.주문, title: o.productName,
      detail: [o.sellerCompanyName, "배송 완료"].filter(Boolean).join(" · "), amount: undefined,
      date: o.daysElapsed != null ? `배송 완료 ${o.daysElapsed}일 지남` : undefined, urgent: o.daysElapsed >= 5, mine: true, action: "수령 확인", href: `/buyer/orders/${o.orderId}`})),
    ...shippings.list.map(o => ({key: `shipping-${o.orderId}`, group: "주문", groupTone: tones.주문, title: o.productName,
      detail: [o.sellerCompanyName, "배송 중"].filter(Boolean).join(" · "),
      amount: formatAmount(o.totalAmount), date: formatDate(o.confirmedAt, "주문일"), mine: false, action: "배송 확인", href: `/buyer/orders/${o.orderId}`})),
    ...disputes.map(d => ({key: `dispute-${d.disputeId}`, group: "주문", groupTone: tones.주문, title: d.title || d.productName,
      detail: d.sellerCompanyName, amount: undefined, date: formatDate(d.createdAt, "접수일"), mine: false, action: "이의 제기 확인", href: "/buyer/orders/disputes"})),
  ];
  return <DashboardOverview title="확인할 거래" itemName="거래" groups={groups} trades={trades} metrics={metrics} newsLink={item => notificationLink(item, businessRole)}/>;
}
