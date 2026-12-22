import {BuyerDashboardOverview} from "./BuyerDashboardOverview";
import {Link, useNavigate} from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  CheckSquare,
  FileText,
  Layers,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShoppingBag,
} from "lucide-react";
import {useEffect, useMemo, useState} from "react";
import {buyerService} from "@/api/buyer/buyer.service";
import type {
  BuyerDispute,
  BuyerNegotiationResponse,
  BuyerOrderResponse,
  BuyerQuoteResponse,
  BuyerSourcingResponse,
  UrgentReceipt,
} from "@/api/buyer/buyer.type";
import {useAuthStore} from "@/store/useAuthStore";

interface BuyerDashboardData {
  sourcingRequests: BuyerSourcingResponse;
  quotes: BuyerQuoteResponse;
  negotiations: BuyerNegotiationResponse;
  contracts: { contractId: number; status: string }[] | null;
  payments: BuyerOrderResponse;
  shippings: BuyerOrderResponse;
  receipts: UrgentReceipt[]; // 아직 배열 규격 유지
  disputes: BuyerDispute[];   // 아직 배열 규격 유지
}

const EMPTY_DATA: BuyerDashboardData = {
  sourcingRequests: {totalCount: 0, list: []},
  quotes: {totalCount: 0, list: []},
  negotiations: {totalCount: 0, list: []},
  contracts: [],
  payments: {totalCount: 0, list: []},
  shippings: {totalCount: 0, list: []},
  receipts: [],
  disputes: [],
};

function useBuyerDashboardData() {
  const [data, setData] = useState<BuyerDashboardData>(EMPTY_DATA);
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
          quotes,
          negotiations,
          contracts,
          payments,
          shippings,
          disputes,
          receipts,
        ] = await Promise.all([
          buyerService.getSourcingRequests(),
          buyerService.getReceivedQuotes(),
          buyerService.getNegotiations(),
          buyerService.getContracts().catch(() => null),
          buyerService.getPendingPayments(),
          buyerService.getShippingOrders(),
          buyerService.getActiveDisputes(),
          buyerService.getUrgentReceipts(),
        ]);
        if (!mounted) return;
        setData({sourcingRequests, quotes, negotiations, contracts, payments, shippings, disputes, receipts});
      } catch (e) {
        if (!mounted) return;
        console.error("Failed to load buyer dashboard data", e);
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

// ── Workspace Menu ───────────────────────────────────────────────────────────

function BuyerWorkspaceMenu({
                     sourcingRequests, quotes, negotiations, contracts, payments, shippings,
                   }: {
  sourcingRequests: BuyerSourcingResponse;
  quotes: BuyerQuoteResponse;
  negotiations: BuyerNegotiationResponse;
  contracts: { contractId: number; status: string }[] | null;
  payments: BuyerOrderResponse;
  shippings: BuyerOrderResponse;
}) {
  const urgentQuotes = quotes.list.filter((quote) => quote.isUrgent).length;
  const unreadNegotiations = negotiations.list.filter((item) => item.hasUnread).length;
  const cards = [
    {
      label: "소싱 요청", summary: `${sourcingRequests.totalCount}건 진행 중`,
      icon: <Plus size={16}/>,
      href: "/buyer/my-sourcing",
    },
    {
      label: "견적 관리", summary: `${quotes.totalCount}건 도착 · 오늘 확인할 견적 ${urgentQuotes}건`,
      icon: <FileText size={16}/>,
      href: "/buyer/quotes?status=REVIEW",
    },
    {
      label: "협의 관리", summary: `${negotiations.totalCount}건 진행 중 · 새 답변 ${unreadNegotiations}건`,
      icon: <MessageSquare size={16}/>,
      href: "/negotiations",
    },
    {
      label: "계약 관리", summary: contracts === null ? "계약 목록을 열어 확인" : `${contracts.length}건 · 계약서 확인`,
      icon: <CheckSquare size={16}/>,
      href: "/buyer/contracts",
    },
    {
      label: "주문 내역", summary: `결제 대기 ${payments.totalCount}건 · 배송 중 ${shippings.totalCount}건`,
      icon: <ShoppingBag size={16}/>,
      href: "/buyer/orders",
    },
  ];

  return (
      <nav aria-label="구매 메뉴" className="mb-5 grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-5">
        {cards.map((c) => (
            <Link
                key={c.label}
                to={c.href}
                className="group flex items-center gap-2.5 border-b border-r border-slate-100 p-3.5 transition last:border-r-0 hover:bg-slate-50 md:border-b-0 lg:p-4"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700 transition group-hover:bg-blue-50 group-hover:text-blue-700">
                {c.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{c.label}</span>
                  <ArrowRight size={14} className="shrink-0 text-slate-300 transition group-hover:text-blue-600"/>
                </div>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{c.summary}</p>
              </div>
            </Link>
        ))}
      </nav>
  );
}

// ── Panel: 수령 확인 (full-width, 긴급) ──────────────────────────────────────

type JobRole = "PRESIDENT" | "EMPLOYEE";
type BusinessRole = "BUYER" | "SELLER" | "BOTH";

const JOB_ROLE_BADGE: Record<JobRole, { label: string; className: string }> = {
  PRESIDENT: {label: "대표", className: "bg-purple-50 text-purple-700 border-purple-200"},
  EMPLOYEE: {label: "직원", className: "bg-slate-50 text-slate-600 border-slate-200"},
};

const BUSINESS_ROLE_BADGE: Record<BusinessRole, { label: string; className: string }> = {
  BUYER: {label: "구매 권한", className: "bg-blue-50 text-blue-700 border-blue-200"},
  SELLER: {label: "판매 권한", className: "bg-emerald-50 text-emerald-700 border-emerald-200"},
  BOTH: {label: "통합 권한", className: "bg-indigo-50 text-indigo-700 border-indigo-200"},
};

export function BuyerDashboard() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const businessRole = user?.businessRole as BusinessRole;
  const jobRole = user?.role as JobRole | undefined;
  const companyName = user?.companyName ?? "회사 미등록";
  const logoUrl = user?.logoUrl;
  const userName = user?.name ?? "구매자";

  const {
    sourcingRequests, quotes, negotiations, contracts, payments, shippings, receipts, disputes,
    isLoading, error,
  } = useBuyerDashboardData();

  // 💡 알림 종 모양 뱃지에 쓸 전체 건수 계산식도 totalCount 구조에 맞추어 보정
  const totalCount = useMemo(
      () => sourcingRequests.totalCount + quotes.totalCount + negotiations.totalCount + payments.totalCount + receipts.length + disputes.length,
      [sourcingRequests, quotes, negotiations, payments, receipts, disputes],
  );

  return (
      <div
          className="min-h-screen bg-[#f6f7f9] px-4 py-6 sm:px-6 lg:py-9"
          style={{
            "--primary": "#2868ff",
            "--primary-foreground": "#ffffff",
            "--secondary": "#eff6ff",
            "--secondary-foreground": "#17213d",
            "--muted": "#f1f5f9",
            "--muted-foreground": "#64748b",
            "--border": "#e2e8f0",
            "--ring": "#93c5fd",
          } as React.CSSProperties}
      >
      <div className="mx-auto max-w-[1280px]">
        {/* ── 헤더 ── */}
        <header className="relative isolate mb-4 overflow-hidden rounded-2xl bg-[#14233e] p-5 sm:px-7 sm:py-6">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#314b78,transparent_65%)]"/>
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-blue-100">구매자 대시보드</span>
                {jobRole && (
                    <span
                        className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${JOB_ROLE_BADGE[jobRole].className}`}>
                  {JOB_ROLE_BADGE[jobRole].label}
                </span>
                )}
                {businessRole && (
                    <span
                        className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${BUSINESS_ROLE_BADGE[businessRole].className}`}>
                  {BUSINESS_ROLE_BADGE[businessRole].label}
                </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/15 bg-white/10 text-blue-100">
                  {logoUrl ? <img src={logoUrl} alt={companyName} className="h-full w-full object-cover"/> : <Building2 size={21}/>}
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {companyName}
                  </h1>
                  <p className="mt-1 text-xs font-medium text-blue-100">{userName}님</p>
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-row flex-wrap items-center gap-2">
                <Link to="/products" className="flex h-10 items-center gap-2 rounded-xl bg-white px-3.5 text-xs font-bold text-slate-900 transition hover:bg-blue-50">
                  <Search size={15} aria-hidden="true"/>
                  도매 상품 찾기
                </Link>
                {businessRole === "BOTH" && (
                    <button
                        onClick={() => navigate("/seller")}
                        className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50"
                    >
                      <Layers size={13}/>
                      판매관리로 전환
                    </button>
                )}

                <div className="relative">
                  <button
                      className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                      aria-label={`알림 ${totalCount}건`}
                  >
                    <Bell size={16}/>
                  </button>
                  {totalCount > 0 && (
                      <span
                          className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-black text-white">
        {totalCount}
      </span>
                  )}
                </div>

                {jobRole === "PRESIDENT" && (
                    <Link
                        to="/settings"
                        className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        aria-label="회사 설정"
                    >
                      <Settings size={14}/>
                      회사 설정
                    </Link>
                )}
            </div>
          </div>
        </header>

        {error && (
            <div className="mb-5 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5">
              <AlertCircle size={15} className="text-red-500 shrink-0"/>
              <p className="text-sm font-semibold text-red-700">{error}</p>
            </div>
        )}

        {isLoading ? (
            <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
              불러오는 중...
            </div>
        ) : (
            <>
              <BuyerWorkspaceMenu
                  sourcingRequests={sourcingRequests}
                  quotes={quotes}
                  negotiations={negotiations}
                  contracts={contracts}
                  payments={payments}
                  shippings={shippings}
              />

              <BuyerDashboardOverview quotes={quotes} negotiations={negotiations} contracts={contracts}
                  payments={payments} shippings={shippings} receipts={receipts} disputes={disputes}/>
            </>
        )}
      </div>
      </div>
  );
}
