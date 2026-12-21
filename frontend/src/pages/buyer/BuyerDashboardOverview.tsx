import {useEffect, useState} from "react";
import {Link} from "react-router";
import {ArrowRight} from "lucide-react";
import {getNotifications, type NotificationResponse} from "@/api/notification/notification.service";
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

const initialTradeCount = 5;
const groups = ["전체", "견적", "협의", "계약·주문"] as const;

export function BuyerDashboardOverview({quotes, negotiations, contracts, payments, shippings, receipts, disputes}: Props) {
  const [filter, setFilter] = useState<(typeof groups)[number]>("전체");
  const [expanded, setExpanded] = useState(false);
  const [news, setNews] = useState<NotificationResponse[]>([]);
  const [newsStatus, setNewsStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    getNotifications(undefined, 6).then(result => {
      if (!active) return;
      setNews(result.items ?? []);
      setNewsStatus("ready");
    }).catch(() => {
      if (active) setNewsStatus("error");
    });
    return () => { active = false; };
  }, []);

  const metrics = [
    {label: "받은 견적", count: quotes.totalCount, detail: `오늘 확인할 견적 ${quotes.list.filter(q => q.isUrgent).length}건`, href: "/buyer/quotes"},
    {label: "협의 중", count: negotiations.totalCount, detail: `새 답변 ${negotiations.list.filter(n => n.hasUnread).length}건`, href: "/negotiations"},
    {label: "계약", count: contracts?.length, detail: "계약서 확인", href: "/buyer/contracts"},
    {label: "진행 중인 주문", count: payments.totalCount + shippings.totalCount + receipts.length,
      detail: `결제 대기 ${payments.totalCount}건 · 배송 중 ${shippings.totalCount}건`, href: "/buyer/orders"},
  ];
  const trades = [
    ...quotes.list.map(q => ({key: `quote-${q.quoteId}`, group: "견적", title: q.productName,
      detail: [q.companyName, q.totalAmount?.toLocaleString() && `${q.totalAmount.toLocaleString()}원`].filter(Boolean).join(" · "),
      action: "견적 확인", href: `/buyer/quotes/${q.quoteId}`})),
    ...negotiations.list.map(n => ({key: `negotiation-${n.negotiationId}`, group: "협의", title: n.productName || n.title,
      detail: n.lastMessage || n.sellerCompanyName, action: n.hasUnread ? "새 답변" : "협의 확인", href: "/negotiations"})),
    ...payments.list.map(o => ({key: `payment-${o.orderId}`, group: "계약·주문", title: o.productName,
      detail: "결제 대기", action: "주문 확인", href: `/buyer/orders/${o.orderId}`})),
    ...receipts.map(o => ({key: `receipt-${o.orderId}`, group: "계약·주문", title: o.productName,
      detail: "배송 완료", action: "수령 확인", href: `/buyer/orders/${o.orderId}`})),
    ...shippings.list.map(o => ({key: `shipping-${o.orderId}`, group: "계약·주문", title: o.productName,
      detail: "배송 중", action: "배송 확인", href: `/buyer/orders/${o.orderId}`})),
    ...disputes.map(d => ({key: `dispute-${d.disputeId}`, group: "계약·주문", title: d.title || d.productName,
      detail: d.sellerCompanyName, action: "이의 제기 확인", href: "/buyer/orders/disputes"})),
  ];
  const visible = filter === "전체" ? trades : trades.filter(t => t.group === filter);

  const shownTrades = expanded ? visible : visible.slice(0, initialTradeCount);
  const hiddenCount = Math.max(0, visible.length - initialTradeCount);

  return <>
    <section aria-label="구매 현황 요약" className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 lg:grid-cols-4">
      {metrics.map(m => <Link key={m.label} to={m.href} className="bg-white p-5 hover:bg-slate-50 sm:p-6">
        <span className="text-sm font-semibold text-slate-500">{m.label}</span>
        <p className="mt-3 text-3xl font-extrabold text-slate-950">
          {m.count ?? "—"}{m.count != null && <span className="ml-1 text-sm font-medium text-slate-500">건</span>}
        </p>
        <p className="mt-2 text-xs text-slate-500">{m.detail}</p>
      </Link>)}
    </section>
    <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-950">확인할 거래</h2>
        <div className="mt-3 flex gap-4 overflow-x-auto border-b border-slate-100" role="group" aria-label="거래 종류">
          {groups.map(group => <button key={group} type="button" aria-pressed={filter === group} onClick={() => { setFilter(group); setExpanded(false); }}
            className={`whitespace-nowrap border-b-2 py-3 text-sm font-semibold ${filter === group ? "border-blue-500 text-slate-950" : "border-transparent text-slate-500"}`}>
            {group} <span className="text-xs">{group === "전체" ? trades.length : trades.filter(t => t.group === group).length}</span>
          </button>)}
        </div>
        <ul id="buyer-dashboard-trades" className="divide-y divide-slate-100">
          {shownTrades.map(t => <li key={t.key}><Link to={t.href} className="group grid gap-2 py-5 sm:grid-cols-[65px_minmax(0,1fr)_auto] sm:items-center">
            <span className="text-xs text-slate-500">{t.group}</span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900">{t.title}</h3>
              <p className="mt-1 truncate text-xs text-slate-500">{t.detail}</p>
            </div>
            <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 group-hover:text-blue-600">{t.action}<ArrowRight size={14}/></span>
          </Link></li>)}
        </ul>
        {hiddenCount > 0 && <button
          type="button"
          aria-expanded={expanded}
          aria-controls="buyer-dashboard-trades"
          onClick={() => setExpanded(value => !value)}
          className="mt-2 w-full rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          {expanded ? "거래 접기" : `거래 ${hiddenCount}건 더 보기`}
        </button>}
        {!visible.length && <p className="py-12 text-center text-sm text-slate-500">확인할 거래가 없습니다.</p>}
      </section>
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-950">최근 거래 소식</h2>
        {news.length ? <ol className="mt-6 space-y-6 border-l border-slate-200 pl-5">
          {news.map((item, index) => <li key={item.notificationId} className="relative">
            <span aria-hidden="true" className={`absolute -left-[25px] top-1.5 size-2 rounded-full ${index === 0 ? "bg-blue-500" : "bg-slate-300"}`}/>
            <time dateTime={item.createdAt} className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString("ko-KR", {year: "2-digit", month: "2-digit", day: "2-digit"})}</time>
            <p className="mt-1 break-words text-sm leading-6 text-slate-800">{item.message}</p>
          </li>)}
        </ol> : <p className="py-8 text-center text-sm text-slate-500">
          {newsStatus === "loading" ? "소식을 불러오는 중입니다." : newsStatus === "error" ? "최근 소식을 불러오지 못했습니다." : "새로운 거래 소식이 없습니다."}
        </p>}
      </section>
    </div>
  </>;
}
