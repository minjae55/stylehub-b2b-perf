import {Link, useNavigate} from "react-router";
import {AlertCircle, ArrowRight, Bell, Building2, FileText, Inbox, MessageSquare, Plus, Settings, ShoppingBag, Truck} from "lucide-react";
import {useEffect, useState} from "react";
import {sellerService} from "@/api/seller/seller.service";
import type {
  QuoteDraft, SellerDispute, SellerNegotiation, SellerSettlement, SellerShipment, SellerSourcingRequest,
} from "@/api/seller/seller.type";
import {useAuthStore} from "@/store/useAuthStore";
import {DashboardOverview, formatAmount, formatDate, formatTradePartner} from "../dashboard/DashboardOverview";

interface SellerDashboardData {
    sourcingRequests: SellerSourcingRequest[];
    quoteDrafts: QuoteDraft[];
    negotiations: SellerNegotiation[];
    shipments: SellerShipment[];
    disputes: SellerDispute[];
    settlements: SellerSettlement[];
}

const EMPTY_DATA: SellerDashboardData = {
    sourcingRequests: [],
    quoteDrafts: [],
    negotiations: [],
    shipments: [],
    disputes: [],
    settlements: [],
};

function useSellerDashboardData() {
    const [data, setData] = useState<SellerDashboardData>(EMPTY_DATA);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;

        (async () => {
            setIsLoading(true);
            setError(null);
            try {
                const [
                    sourcingRequests,
                    quoteDrafts,
                    negotiations,
                    shipments,
                    disputes,
                    settlements,
                ] = await Promise.all([
                    sellerService.getNewSourcingRequests(),
                    sellerService.getQuoteDrafts(),
                    sellerService.getNegotiations(),
                    sellerService.getPendingShipments(),
                    sellerService.getActiveDisputes(),
                    sellerService.getPendingSettlements(),
                ]);
                if (!mounted) return;
                setData({sourcingRequests, quoteDrafts, negotiations, shipments, disputes, settlements});
            } catch (e) {
                if (!mounted) return;
                console.error("Failed to load seller dashboard data", e);
                setError("데이터를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.");
            } finally {
                if (mounted) setIsLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);

    return {...data, isLoading, error};
}

const groups = ["전체", "요청·견적", "협의", "출고", "이의제기"] as const;
const sourcingPath = "/seller/sourcing-requests";
const pendingOrdersPath = "/seller/orders?status=SHIPMENT_PENDING";

export function SellerDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const businessRole = user?.businessRole;
  const companyName = user?.companyName ?? "회사 미등록";
  const userName = user?.name ?? "판매자";
  const logoUrl = user?.logoUrl;
  const {sourcingRequests, quoteDrafts, negotiations, shipments, disputes, settlements, isLoading, error} = useSellerDashboardData();

  const dueCount = shipments.filter(item => item.isDue).length;
  const overdueCount = shipments.filter(item => item.isOverdue).length;
  const newRequestCount = sourcingRequests.filter(item => item.isNew).length;
  const unreadCount = negotiations.filter(item => item.hasNewMessage).length;
  const overdueDraftCount = quoteDrafts.filter(item => item.deadline && item.isOverdue).length;
  const totalCount = sourcingRequests.length + quoteDrafts.length + negotiations.length + shipments.length + disputes.length;
  const menu = [
    {label: "소싱 요청", summary: `신규 요청 ${newRequestCount}건`, icon: Inbox, href: sourcingPath},
    {label: "견적 관리", summary: `작성 중 ${quoteDrafts.length}건`, icon: FileText, href: "/seller/quotes"},
    {label: "협의 관리", summary: `새 답변 ${unreadCount}건`, icon: MessageSquare, href: "/negotiations"},
    {label: "주문 관리", summary: `출고 대기 ${shipments.length}건`, icon: Truck, href: "/seller/orders"},
    {label: "상품 관리", summary: "등록 상품 확인", icon: ShoppingBag, href: "/seller/products"},
  ];
  const metrics = [
    {label: "받은 소싱 요청", count: sourcingRequests.length, detail: `오늘 받은 요청 ${newRequestCount}건`, href: sourcingPath},
    {label: "작성 중인 견적", count: quoteDrafts.length, detail: `마감일 도달 ${overdueDraftCount}건`, href: sourcingPath},
    {label: "협의 중", count: negotiations.length, detail: `새 답변 ${unreadCount}건`, href: "/negotiations"},
    {label: "출고 대기", count: shipments.length, detail: `기한 경과 ${overdueCount}건 · 임박 ${dueCount}건`, href: pendingOrdersPath},
  ];
  const shipmentTrades = [...shipments].sort((a, b) => Number(b.isOverdue) - Number(a.isOverdue)).map(item => ({
    key: `order-${item.orderId}`, group: "출고", groupTone: "bg-emerald-50 text-emerald-800",
    title: item.productName,
    detail: [item.buyerName, item.qty ? `${item.qty}개` : null, item.isOverdue ? "출고 기한 경과" : item.isDue ? "출고 기한 임박" : "출고 준비"].filter(Boolean).join(" · "),
    amount: formatAmount(item.subtotalAmount), date: formatDate(item.shipByDate, "출고 기한"),
    urgent: item.isOverdue || item.isDue, action: "출고 확인", href: `/seller/orders/${item.orderId}`,
  }));
  const trades = [
    ...shipmentTrades.filter(item => item.urgent),
    ...sourcingRequests.map(item => ({
      key: `request-${item.sourcingRequestId}`, group: "요청·견적", groupTone: "bg-blue-50 text-blue-800",
      title: item.productName, detail: [formatTradePartner(item.buyerCompanyName), item.qty ? `${item.qty}개` : null, item.isNew && "신규 요청"].filter(Boolean).join(" · "),
      amount: item.totalBudget != null ? `예산 ${formatAmount(item.totalBudget)}` : undefined,
      date: formatDate(item.expiresAt, "요청 마감"), action: "요청 확인", href: `/seller/sourcing-detail/${item.sourcingRequestId}`,
    })),
    ...quoteDrafts.map(item => ({
      key: `quote-${item.quoteId}`, group: "요청·견적", groupTone: "bg-blue-50 text-blue-800",
      title: item.productName, detail: [formatTradePartner(item.buyerName), "견적 작성 중"].filter(Boolean).join(" · "),
      amount: formatAmount(item.totalAmount), date: formatDate(item.deadline, "견적 마감"), urgent: item.isOverdue,
      action: "견적 확인", href: sourcingPath,
    })),
    ...negotiations.map(item => ({
      key: `negotiation-${item.negotiationId}`, group: "협의", groupTone: "bg-violet-50 text-violet-800",
      title: item.productName || item.title, detail: item.buyerName || item.lastMessage,
      date: formatDate(item.lastMessageAt, "최근 협의"), action: item.hasNewMessage ? "답변 보기" : "협의 확인", href: "/negotiations",
    })),
    ...shipmentTrades.filter(item => !item.urgent),
    ...disputes.map(item => ({
      key: `dispute-${item.disputeId}`, group: "이의제기", groupTone: "bg-rose-50 text-rose-800",
      title: item.productName || item.title, detail: item.buyerName,
      date: formatDate(item.createdAt, "접수일"), action: "이의제기 확인", href: `/seller/disputes/${item.disputeId}`,
    })),
  ];

  return (
    <div className="min-h-screen bg-[#f6f7f9] px-4 py-6 sm:px-6 lg:py-9">
      <div className="mx-auto max-w-[1280px]">
        <header className="relative isolate mb-4 overflow-hidden rounded-2xl bg-[#14233e] p-5 sm:px-7 sm:py-6">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#314b78,transparent_65%)]"/>
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-blue-100">판매자 대시보드</span>
                {user?.role && (
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {user.role === "PRESIDENT" ? "대표" : user.role === "EMPLOYEE" ? "직원" : "관리자"}
                  </span>
                )}
                {businessRole && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {businessRole === "BOTH" ? "통합 권한" : "판매 권한"}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/15 bg-white/10 text-blue-100">
                  {logoUrl ? <img src={logoUrl} alt={companyName} className="h-full w-full object-cover"/> : <Building2 size={21} aria-hidden="true"/>}
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{companyName}</h1>
                  <p className="mt-1 text-xs font-medium text-blue-100">{userName}님</p>
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link to="/seller/products/new" className="flex h-10 items-center gap-2 rounded-xl bg-white px-3.5 text-xs font-bold text-slate-900 transition hover:bg-blue-50">
                <Plus size={15} aria-hidden="true"/> 상품 등록
              </Link>
              {businessRole === "BOTH" && (
                <button type="button" onClick={() => navigate("/buyer")} className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition hover:bg-blue-50">
                  <ShoppingBag size={13} aria-hidden="true"/> 구매관리로 전환
                </button>
              )}
              <div className="relative">
                <button type="button" aria-label={`알림 ${totalCount}건`} className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-blue-50 hover:text-blue-700">
                  <Bell size={16} aria-hidden="true"/>
                </button>
                {totalCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-black text-white">
                    {totalCount}
                  </span>
                )}
              </div>
              {user?.role === "PRESIDENT" && (
                <Link to="/settings" className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-700">
                  <Settings size={14} aria-hidden="true"/> 회사 설정
                </Link>
              )}
            </div>
          </div>
        </header>

        {error && (
          <div role="alert" className="mb-5 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-semibold text-rose-700">
            <AlertCircle size={15} className="shrink-0" aria-hidden="true"/>{error}
          </div>
        )}
        {isLoading ? (
          <p className="py-24 text-center text-sm text-slate-500">불러오는 중…</p>
        ) : !error && (
          <>
            <nav aria-label="판매 메뉴" className="mb-5 grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-5">
              {menu.map(({label, summary, icon: Icon, href}) => (
                <Link key={label} to={href} className="group flex items-center gap-2.5 border-b border-r border-slate-100 p-3.5 transition last:border-r-0 hover:bg-slate-50 md:border-b-0 lg:p-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700 transition group-hover:bg-blue-50 group-hover:text-blue-700">
                    <Icon size={16} aria-hidden="true"/>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-sm font-bold text-slate-900">
                      {label}<ArrowRight size={14} className="shrink-0 text-slate-300" aria-hidden="true"/>
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-4 text-slate-500">{summary}</span>
                  </span>
                </Link>
              ))}
            </nav>
            <DashboardOverview title="확인할 업무" itemName="업무" groups={groups} trades={trades} metrics={metrics}/>
            <SettlementSummary settlements={settlements}/>
          </>
        )}
      </div>
    </div>
  );
}

function SettlementSummary({settlements}: {settlements: SellerSettlement[]}) {
  const total = settlements.reduce((sum, item) => sum + (item.finalAmount ?? 0), 0);

  return (
    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-950">정산 현황</h2>
        <p className="text-sm text-slate-600">예정 정산액 <strong className="text-slate-950">{formatAmount(total)}</strong></p>
      </div>
      {settlements.length > 0 ? (
        <ul className="mt-3 divide-y divide-slate-100">
          {settlements.slice(0, 5).map(item => (
            <li key={item.settlementId} className="flex flex-wrap justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-bold text-slate-900">{item.productName}</p>
                <p className="text-xs text-slate-500">{[item.buyerName, formatDate(item.confirmedAt, "확정일")].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-slate-900">{formatAmount(item.finalAmount)}</p>
                {item.platformFee != null && <p className="text-xs text-slate-500">수수료 {formatAmount(item.platformFee)} 차감</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-slate-500">정산 예정 건이 없습니다.</p>}
    </section>
  );
}
