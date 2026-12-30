import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  CreditCard,
  FileText,
  FileSearch,
  Inbox,
  MoreHorizontal,
  FlaskConical,
  LoaderCircle,
  MessageSquareText,
  Search,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "@/api/axios";
import { quoteThemeStyle } from "./quoteTheme";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";

const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

type QuoteStatus =
  | "SUBMITTED"
  | "NEGOTIATING"
  | "SAMPLE_REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "NOT_SELECTED"
  | "EXPIRED";

type SampleOrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "DISPUTE"
  | "CANCELED"
  | "REFUNDED";

type ContractStatus =
  | "DRAFT"
  | "SELLER_SIGNED"
  | "BUYER_SIGNED"
  | "COMPLETED"
  | "CANCELED"
  | "EXPIRED";

type BuyerQuote = {
  quoteId: number;
  quoteNo: string;
  sourcingRequestId: number;
  productName: string;
  companyName: string | null;
  totalAmount: number;
  leadTimeDays: number;
  validUntil: string;
  sampleAvailable: boolean;
  status: QuoteStatus;
  submittedAt: string;
  viewedAt?: string | null;
  sampleOrderId: number | null;
  sampleOrderStatus: SampleOrderStatus | null;
  contractId: number | null;
  contractName: string | null;
  contractStatus: ContractStatus | null;
  // 계약 완료(양측 서명)와 결제 완료는 별개라서, 실제 본주문(샘플 아님) 존재 여부를
  // 별도로 받아 "결제하러 가기" 버튼을 계속 보여줄지 판단한다.
  orderId: number | null;
  orderStatus: SampleOrderStatus | null;
  version: number;
  parentQuoteId: number | null;
  previousTotalAmount: number | null;
  previousLeadTimeDays: number | null;
};

type QuoteRevisionItem = {
  quoteItemId: number;
  optionSummary: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  isSample: boolean;
};

type QuoteRevisionDetail = {
  quoteId: number;
  quoteNo: string;
  productName: string;
  version: number;
  parentQuoteId: number | null;
  totalAmount: number;
  subtotalAmount: number;
  shippingFee: number;
  leadTimeDays: number;
  sampleAvailable: boolean;
  status: QuoteStatus;
  submittedAt: string;
  canManage: boolean;
  items: QuoteRevisionItem[];
  previousTotalAmount: number | null;
  previousSubtotalAmount: number | null;
  previousShippingFee: number | null;
  previousLeadTimeDays: number | null;
};

type QuoteRevisionComparison = {
  quote: BuyerQuote;
  current: QuoteRevisionDetail;
  previous: QuoteRevisionDetail;
};

type QuoteFilter = "ALL" | "REVIEW" | "APPROVED" | "CLOSED";

type PendingAction = {
  quote: BuyerQuote;
  status: "APPROVED" | "REJECTED" | "NEGOTIATING";
};

const filters: Array<{ value: QuoteFilter; label: string }> = [
  { value: "ALL", label: "전체" },
  { value: "REVIEW", label: "검토 중" },
  { value: "APPROVED", label: "채택 완료" },
  { value: "CLOSED", label: "종료" },
];


function formatPrice(value: number) {
  return `${value.toLocaleString()}원`;
}

// 이전 견적(협의 이전 버전) 대비 금액/납기가 얼마나 바뀌었는지 보여준다.
function PriceDelta({
  before,
  after,
  unit = "원",
}: {
  before: number;
  after: number;
  unit?: string;
}) {
  const diff = after - before;

  if (diff === 0) {
    return (
      <span className="text-[11px] font-bold text-slate-400">
        (변동 없음)
      </span>
    );
  }

  const decreased = diff < 0;

  return (
    <span
      className={`text-[11px] font-black ${
        decreased ? "text-blue-600" : "text-red-600"
      }`}
    >
      {decreased ? "▼" : "▲"}
      {Math.abs(diff).toLocaleString()}
      {unit}
    </span>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function getRemainingDays(value: string) {
  const today = new Date();
  const end = new Date(value);

  today.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  return Math.ceil(
    (end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
}

function getSampleOrderDisplay(status: SampleOrderStatus | null) {
  switch (status) {
    case "PENDING":
      return {
        label: "샘플 결제 대기",
        className: "border-amber-200 bg-amber-50 text-amber-700",
      };
    case "CONFIRMED":
    case "PREPARING":
      return {
        label: "샘플 결제 완료",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    case "SHIPPED":
      return {
        label: "샘플 배송 중",
        className: "border-blue-200 bg-blue-50 text-blue-700",
      };
    case "DELIVERED":
    case "COMPLETED":
      return {
        label: "샘플 수령 완료",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    case "DISPUTE":
      return {
        label: "샘플 확인 필요",
        className: "border-red-200 bg-red-50 text-red-700",
      };
    default:
      return null;
  }
}

function getQuoteResultDisplay(
  status: QuoteStatus,
  contractStatus: ContractStatus | null,
) {
  switch (status) {
    case "APPROVED":
      if (
        contractStatus === "BUYER_SIGNED"
        || contractStatus === "COMPLETED"
      ) {
        return {
          label: "계약 체결 완료",
          className: "border-emerald-200 bg-emerald-50 text-emerald-700",
          icon: <CheckCircle2 size={13} />,
        };
      }

      if (
        contractStatus === "CANCELED"
        || contractStatus === "EXPIRED"
      ) {
        return {
          label: "계약 종료",
          className: "border-slate-200 bg-slate-100 text-slate-600",
          icon: <X size={13} />,
        };
      }

      return {
        label: "계약서 수신 대기",
        className: "border-blue-200 bg-blue-50 text-blue-700",
        icon: <Clock3 size={13} />,
      };
    case "REJECTED":
      return {
        label: "거절 완료",
        className: "border-red-200 bg-red-50 text-red-700",
        icon: <X size={13} />,
      };
    case "NOT_SELECTED":
      return {
        label: "미채택",
        className: "border-slate-200 bg-slate-100 text-slate-600",
        icon: <X size={13} />,
      };
    case "EXPIRED":
      return {
        label: "기간 만료",
        className: "border-slate-200 bg-slate-100 text-slate-500",
        icon: <Clock3 size={13} />,
      };
    default:
      return null;
  }
}

function matchesFilter(status: QuoteStatus, filter: QuoteFilter) {
  if (filter === "ALL") return true;
  if (filter === "REVIEW") {
    return (
      status === "SUBMITTED" ||
      status === "NEGOTIATING" ||
      status === "SAMPLE_REQUESTED"
    );
  }
  if (filter === "APPROVED") return status === "APPROVED";
  return (
    status === "REJECTED" ||
    status === "NOT_SELECTED" ||
    status === "EXPIRED"
  );
}

export default function BuyerQuoteList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [quotes, setQuotes] = useState<BuyerQuote[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [negotiationContent, setNegotiationContent] = useState("");
  const [negotiationType, setNegotiationType] = useState("");
  const [revisionComparison, setRevisionComparison] =
    useState<QuoteRevisionComparison | null>(null);
  const [revisionLoadingId, setRevisionLoadingId] = useState<number | null>(null);
  // 소싱 요청별 견적 그룹은 기본적으로 접혀 있고, 헤더를 눌러야 펼쳐진다.
  // 다만 견적서 상세 페이지에서 "견적 목록"으로 돌아온 경우엔, 방금 보고 온 견적서가 속한
  // 소싱 요청 그룹은 접히지 않고 계속 펼쳐진 채로 보여야 하므로 URL의 expandedGroup 값으로
  // 초기 상태를 잡는다 (QuoteDetail.tsx에서 뒤로가기 링크에 이 값을 실어서 넘겨줌).
  const [expandedGroupIds, setExpandedGroupIds] = useState<Set<number>>(() => {
    const initialGroup = searchParams.get("expandedGroup");
    return initialGroup ? new Set([Number(initialGroup)]) : new Set();
  });

  const toggleGroup = (sourcingRequestId: number) => {
    setExpandedGroupIds((current) => {
      const next = new Set(current);
      if (next.has(sourcingRequestId)) {
        next.delete(sourcingRequestId);
      } else {
        next.add(sourcingRequestId);
      }
      return next;
    });
  };


  const requestedFilter = searchParams.get("status") as QuoteFilter | null;
  const activeFilter = filters.some(
    (filter) => filter.value === requestedFilter
  )
    ? requestedFilter!
    : "ALL";

  useEffect(() => {
    const loadQuotes = async () => {
      try {
        setIsLoading(true);
        setLoadError("");
        const response =
          await api.get<BuyerQuote[]>("/buyer/quotes");
        setQuotes(response);
      } catch (error) {
        console.error("바이어 견적 목록 조회 실패", error);
        setLoadError("견적 목록을 불러오지 못했습니다.");
      } finally {
        setIsLoading(false);
      }
    };

    void loadQuotes();
  }, []);

  const [exampleContractQuoteId, setExampleContractQuoteId] = useState<number | null>(null);

  const receiveExampleContract = async (quoteId: number) => {
    setExampleContractQuoteId(quoteId);
    try {
      const contractId = await api.post<number>(`/buyer/quotes/${quoteId}/demo-contract`);
      navigate(`/buyer/contracts/${contractId}/sign`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "예시 계약서를 받지 못했어요. 다시 시도해 주세요.");
      setExampleContractQuoteId(null);
    }
  };

  useEffect(() => {
    if (!revisionComparison) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setRevisionComparison(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [revisionComparison]);

  // expandedGroup 쿼리 파라미터는 초기 펼침 상태를 잡는 용도로만 한 번 쓰고,
  // 이후엔 주소창에 남아있지 않도록 정리한다 (계속 남아있으면 새로고침할 때마다
  // 그 그룹이 강제로 다시 펼쳐짐).
  useEffect(() => {
    if (!searchParams.has("expandedGroup")) return;

    const next = new URLSearchParams(searchParams);
    next.delete("expandedGroup");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleQuotes = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return quotes.filter((quote) => {
      const matchesSearch =
        keyword.length === 0 ||
        quote.quoteNo.toLowerCase().includes(keyword) ||
        quote.productName.toLowerCase().includes(keyword) ||
        String(quote.sourcingRequestId).includes(keyword);

      return matchesSearch && matchesFilter(quote.status, activeFilter);
    });
  }, [activeFilter, quotes, searchQuery]);

  const quoteGroups = useMemo(() => {
    const groups = new Map<number, BuyerQuote[]>();

    visibleQuotes.forEach((quote) => {
      const current = groups.get(quote.sourcingRequestId) ?? [];
      current.push(quote);
      groups.set(quote.sourcingRequestId, current);
    });

    // 채택된 견적이 있으면 그 그룹 안에서 맨 위로 올라오고, 그 다음은
    // 1순위 최저 견적 금액, 2순위 최단 납기일 순으로 정렬한다.
    groups.forEach((groupQuotes) => {
      groupQuotes.sort((a, b) => {
        const aRank = a.status === "APPROVED" ? 0 : 1;
        const bRank = b.status === "APPROVED" ? 0 : 1;
        if (aRank !== bRank) return aRank - bRank;

        if (a.totalAmount !== b.totalAmount) {
          return a.totalAmount - b.totalAmount;
        }

        return a.leadTimeDays - b.leadTimeDays;
      });
    });

    return Array.from(groups.entries());
  }, [visibleQuotes]);

  const supplierAliases = useMemo(() => {
    const aliases = new Map<number, string>();
    const groups = new Map<number, BuyerQuote[]>();

    quotes.forEach((quote) => {
      const group = groups.get(quote.sourcingRequestId) ?? [];
      group.push(quote);
      groups.set(quote.sourcingRequestId, group);
    });

    groups.forEach((group) => {
      group
        .sort((left, right) => left.quoteId - right.quoteId)
        .forEach((quote, index) => {
          aliases.set(quote.quoteId, String.fromCharCode(65 + index));
        });
    });

    return aliases;
  }, [quotes]);

  const counts = {
    sourcing: new Set(quotes.map((quote) => quote.sourcingRequestId)).size,
    all: quotes.length,
    review: quotes.filter((quote) =>
      matchesFilter(quote.status, "REVIEW")
    ).length,
    approved: quotes.filter((quote) => quote.status === "APPROVED").length,
  };

  const handleFilter = (filter: QuoteFilter) => {
    const next = new URLSearchParams(searchParams);
    if (filter === "ALL") next.delete("status");
    else next.set("status", filter);
    setSearchParams(next);
  };

  const handleStatusUpdate = async () => {
    if (!pendingAction) return;

    const { quote, status } = pendingAction;

    try {
      setIsUpdating(true);
      setActionError("");

      if (status === "NEGOTIATING" && negotiationContent.trim().length < 2) {
        setActionError("협의 요청 내용을 2자 이상 입력해 주세요.");
        return;
      }

      if (status === "NEGOTIATING") {
        await api.post("/negotiations", {
          quoteId: quote.quoteId,
          sourcingRequestId: quote.sourcingRequestId,
          content: negotiationContent.trim(),
          negotiationType: "QUOTE"
        });
      } else {
              await api.patch(`/quotes/${quote.quoteId}/status`, {
                  status,
                });
            }

      setQuotes((currentQuotes) =>
        currentQuotes.map((currentQuote) => {
          if (currentQuote.quoteId === quote.quoteId) {
            return { ...currentQuote, status };
          }

          const shouldMarkNotSelected =
            status === "APPROVED" &&
            currentQuote.sourcingRequestId === quote.sourcingRequestId &&
            (
              currentQuote.status === "SUBMITTED" ||
              currentQuote.status === "NEGOTIATING" ||
              currentQuote.status === "SAMPLE_REQUESTED"
            );

          return shouldMarkNotSelected
            ? { ...currentQuote, status: "NOT_SELECTED" }
            : currentQuote;
        })
      );

      setActionMessage(
        status === "APPROVED"
          ? "견적을 확정했습니다. 셀러가 계약서를 작성한 후 전달할 예정입니다."
          : status === "NEGOTIATING"
            ? "협의 요청 내용을 전달했습니다."
            : "견적을 거절했습니다."
      );

      setPendingAction(null);
      setNegotiationContent("");
    } catch (error) {
      console.error("견적 상태 변경 실패", error);
      setActionError(
        error instanceof Error
          ? error.message
          : "견적 상태를 변경하지 못했습니다."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSamplePayment = async (quote: BuyerQuote) => {
    try {
      setIsUpdating(true);
      setActionError("");

      if (quote.status !== "SAMPLE_REQUESTED") {
        await api.patch(`/quotes/${quote.quoteId}/status`, {
          status: "SAMPLE_REQUESTED",
        });

        setQuotes((currentQuotes) =>
          currentQuotes.map((currentQuote) =>
            currentQuote.quoteId === quote.quoteId
              ? { ...currentQuote, status: "SAMPLE_REQUESTED" }
              : currentQuote
          )
        );
      }

      navigate(`/checkout?type=sample&quoteId=${quote.quoteId}`);
    } catch (error) {
      console.error("샘플 결제 요청 실패", error);
      setActionError(
        error instanceof Error
          ? error.message
          : "샘플 결제를 시작하지 못했습니다."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const openRevisionComparison = async (quote: BuyerQuote) => {
    if (quote.parentQuoteId === null || revisionLoadingId !== null) return;

    setRevisionLoadingId(quote.quoteId);
    setActionError("");
    try {
      const [current, previous] = await Promise.all([
        api.get<QuoteRevisionDetail>(`/quotes/${quote.quoteId}`),
        api.get<QuoteRevisionDetail>(`/quotes/${quote.parentQuoteId}`),
      ]);
      setRevisionComparison({ quote, current, previous });
    } catch (error) {
      console.error("견적 변경 내역 조회 실패", error);
      setActionError(
        error instanceof Error
          ? error.message
          : "견적 변경 내역을 불러오지 못했습니다.",
      );
    } finally {
      setRevisionLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50" style={quoteThemeStyle}>
      <main className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-6 lg:px-10">
        <header className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-950">받은 견적</h1>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/buyer/contracts")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition hover:border-blue-500 hover:text-blue-700"
            >
              <FileText size={15} />
              계약 관리
            </button>
            <button
              type="button"
              onClick={() => navigate("/buyer/my-sourcing")}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition hover:border-primary hover:text-primary"
            >
              소싱 요청 목록
            </button>
          </div>
        </header>

        <section className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {[
            {
              label: "소싱 요청",
              value: counts.sourcing,
              icon: <ClipboardList size={22} strokeWidth={1.7} />,
              tone: "bg-slate-100 text-slate-700",
            },
            {
              label: "접수 견적",
              value: counts.all,
              icon: <Inbox size={22} strokeWidth={1.7} />,
              tone: "bg-blue-50 text-blue-700",
            },
            {
              label: "검토 중",
              value: counts.review,
              icon: <FileSearch size={22} strokeWidth={1.7} />,
              tone: "bg-amber-50 text-amber-700",
            },
            {
              label: "채택 완료",
              value: counts.approved,
              icon: <CheckCircle2 size={22} strokeWidth={1.7} />,
              tone: "bg-emerald-50 text-emerald-700",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex min-h-24 items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 sm:gap-4"
            >
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                {item.icon}
              </span>
              <div>
                <p className="text-sm font-bold text-slate-500">{item.label}</p>
                <p className="mt-1 text-2xl font-black leading-tight text-slate-950">
                  {item.value}<span className="ml-1 text-sm font-bold text-slate-400">건</span>
                </p>
              </div>
            </div>
          ))}
        </section>

        <section className="mb-5 border-b border-slate-300">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-3 overflow-x-auto">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => handleFilter(filter.value)}
                  className={`h-11 shrink-0 border-b-2 px-2 text-sm font-bold transition-colors ${
                    activeFilter === filter.value
                      ? "border-blue-600 text-blue-700"
                      : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {filter.label}
                  <span className="ml-1 text-xs text-slate-400">
                    {filter.value === "ALL"
                      ? counts.all
                      : filter.value === "REVIEW"
                        ? counts.review
                        : filter.value === "APPROVED"
                          ? counts.approved
                          : quotes.filter((quote) =>
                              matchesFilter(quote.status, "CLOSED")
                            ).length}
                  </span>
                </button>
              ))}
            </div>

            <label className="relative mb-3 block w-full lg:w-80">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="견적번호, 상품명, 요청번호 검색"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>
        </section>

        {actionMessage && (
          <div className="mb-4 flex items-center justify-between border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            <span>{actionMessage}</span>
            <button
              type="button"
              aria-label="알림 닫기"
              onClick={() => setActionMessage("")}
              className="text-emerald-700"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {actionError && (
          <div className="mb-4 flex items-center justify-between border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            <span>{actionError}</span>
            <button
              type="button"
              aria-label="오류 알림 닫기"
              onClick={() => setActionError("")}
              className="text-red-700"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {isLoading && (
          <div className="border border-slate-200 bg-white px-6 py-20 text-center text-sm font-semibold text-slate-500">
            견적 목록을 불러오는 중입니다.
          </div>
        )}

        {!isLoading && loadError && (
          <div className="border border-red-200 bg-white px-6 py-20 text-center text-sm font-semibold text-red-600">
            {loadError}
          </div>
        )}

        {!isLoading && !loadError && quoteGroups.length === 0 && (
          <div className="flex min-h-72 flex-col items-center justify-center border border-slate-200 bg-white px-6 py-12 text-center">
            <FileText size={38} className="text-slate-300" />
            <p className="mt-3 text-base font-black text-slate-800">
              조건에 맞는 견적이 없습니다.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              검색어 또는 견적 상태를 다시 확인해 주세요.
            </p>
          </div>
        )}

        {!isLoading && !loadError && (
          <div className="space-y-4">
            {quoteGroups.map(([sourcingRequestId, groupQuotes]) => {
              const lowestAmount = Math.min(
                ...groupQuotes.map((quote) => quote.totalAmount)
              );
              const shortestLeadTime = Math.min(
                ...groupQuotes.map((quote) => quote.leadTimeDays)
              );
              const representativeProduct = groupQuotes[0]?.productName ?? "-";
              const groupHasApprovedQuote = quotes.some(
                (quote) =>
                  quote.sourcingRequestId === sourcingRequestId &&
                  quote.status === "APPROVED"
              );

              const groupHasReviewQuote = quotes.some(
                (quote) => quote.sourcingRequestId === sourcingRequestId && matchesFilter(quote.status, "REVIEW"),
              );
              const isExpanded = expandedGroupIds.has(sourcingRequestId);

              return (
                <section
                  key={sourcingRequestId}
                  className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm"
                >
                  <header className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${isExpanded ? "border-b border-slate-200 bg-slate-50" : "bg-white"}`}>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleGroup(sourcingRequestId)}
                      className="flex min-w-0 flex-1 flex-wrap items-center gap-3 text-left"
                    >
                      <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${isExpanded ? "rotate-180" : "-rotate-90"}`} />
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-black tracking-tight text-slate-950">{representativeProduct}</h2>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-bold text-slate-700">받은 견적 {groupQuotes.length}건</span>
                          <span className="text-slate-300">·</span>
                          <span>요청번호 {sourcingRequestId}</span>
                        </p>
                      </div>
                      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-bold ${groupHasApprovedQuote ? "bg-emerald-50 text-emerald-700" : groupHasReviewQuote ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"}`}>
                        <span className="size-1.5 rounded-full bg-current" />
                        {groupHasApprovedQuote ? "공급업체 선정 완료" : groupHasReviewQuote ? "견적 검토 중" : "검토 종료"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/buyer/sourcing-detail/${sourcingRequestId}`)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-blue-700 hover:border-blue-200 hover:bg-blue-50"
                    >
                      요청 내용 보기
                    </button>
                  </header>

                  {isExpanded && (
                    <div className="grid gap-3 p-3 sm:p-4">
                      {groupQuotes.map((quote) => {
                        const remainingDays = getRemainingDays(quote.validUntil);
                        const isLowest = quote.totalAmount === lowestAmount;
                        const isFastest = quote.leadTimeDays === shortestLeadTime;
                        const sampleOrderDisplay = getSampleOrderDisplay(quote.sampleOrderStatus);
                        const quoteResultDisplay = getQuoteResultDisplay(quote.status, quote.contractStatus);
                        const canReviewContract = quote.contractId !== null && quote.contractStatus === "SELLER_SIGNED";
                        const isContractCompleted = quote.contractId !== null && quote.contractStatus === "COMPLETED";
                        const hasActiveOrder = quote.orderId != null && quote.orderStatus !== "CANCELED" && quote.orderStatus !== "REFUNDED";
                        const canCreateSampleOrder = quote.sampleOrderStatus === null || quote.sampleOrderStatus === "CANCELED" || quote.sampleOrderStatus === "REFUNDED";
                        const canRespond = (quote.status === "SUBMITTED" || quote.status === "SAMPLE_REQUESTED") && !groupHasApprovedQuote;
                        const canSamplePay = canCreateSampleOrder && !groupHasApprovedQuote && (
                          (quote.sampleAvailable && quote.status === "SUBMITTED") || quote.status === "SAMPLE_REQUESTED"
                        );
                        const canOpenNegotiation = (
                          quote.status === "SUBMITTED" || quote.status === "NEGOTIATING" || quote.status === "SAMPLE_REQUESTED"
                        ) && !groupHasApprovedQuote;
                        const selectedQuote = quote.status === "APPROVED";
                        const canManage = canRespond || canOpenNegotiation;
                        const goToDetail = () => navigate(`/buyer/quotes/${quote.quoteId}`);
                        const statusDisplay = selectedQuote
                          ? { label: "채택된 견적", className: "bg-emerald-50 text-emerald-700" }
                          : quote.status === "NEGOTIATING"
                            ? { label: "협의 중", className: "bg-indigo-50 text-indigo-700" }
                            : quote.status === "SAMPLE_REQUESTED"
                              ? { label: "샘플 진행", className: "bg-amber-50 text-amber-700" }
                              : quoteResultDisplay ?? { label: "검토 중", className: "bg-blue-50 text-blue-700" };
                        const alias = supplierAliases.get(quote.quoteId);
                        const supplierName = quote.companyName || `공급업체 ${alias}`;

                        return (
                          <article
                            key={quote.quoteId}
                            className={`rounded-xl border bg-white transition-colors ${selectedQuote ? "border-emerald-200" : "border-slate-200 hover:border-blue-200"}`}
                          >
                            <div className={`flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-slate-100 px-4 py-3 ${selectedQuote ? "bg-emerald-50/40" : ""}`}>
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-black text-blue-700">{quote.companyName ? quote.companyName.replace(/^\(주\)|^주식회사\s*/, "").charAt(0) : alias}</span>
                                <div className="min-w-0">
                                  <p className="text-sm font-black text-slate-900">{supplierName}</p>
                                  <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">{quote.quoteNo} · {quote.version ?? 1}차 견적</p>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${quote.viewedAt ? "bg-slate-100 text-slate-600" : "bg-blue-50 text-blue-700"}`}>
                                  {quote.viewedAt ? <Check size={12} /> : <Clock3 size={12} />}
                                  {quote.viewedAt ? "열람" : "미열람"}
                                </span>
                                <span className={`inline-flex rounded-md px-2 py-1 text-[11px] font-bold ${statusDisplay.className}`}>{statusDisplay.label}</span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 px-4 py-4 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:divide-x md:divide-slate-100">
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-slate-500">총 견적 금액</p>
                                <p className="mt-1 break-words text-xl font-black tracking-tight text-slate-950">{formatPrice(quote.totalAmount)}</p>
                                {quote.previousTotalAmount !== null && (
                                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                                    <span className="text-[10px] text-slate-500">{quote.version - 1}차 대비</span>
                                    <PriceDelta before={quote.previousTotalAmount} after={quote.totalAmount} />
                                    <button type="button" disabled={revisionLoadingId !== null} onClick={() => void openRevisionComparison(quote)} className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline disabled:opacity-50">
                                      {revisionLoadingId === quote.quoteId && <LoaderCircle size={12} className="animate-spin" />}변경 비교
                                    </button>
                                  </div>
                                )}
                                {isLowest && groupQuotes.length > 1 && <span className="mt-1 inline-flex rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">최저 견적</span>}
                              </div>
                              <div className="min-w-0 md:pl-4">
                                <p className="text-[11px] font-bold text-slate-500">예상 납기</p>
                                <p className="mt-1 text-base font-black text-slate-900">{quote.leadTimeDays}일</p>
                                {quote.previousLeadTimeDays !== null && <p className="mt-1 text-[10px] text-slate-500">{quote.version - 1}차 대비 <PriceDelta before={quote.previousLeadTimeDays} after={quote.leadTimeDays} unit="일" /></p>}
                                {isFastest && groupQuotes.length > 1 && <p className="mt-1 text-[11px] font-bold text-blue-700">최단 납기</p>}
                              </div>
                              <div className="min-w-0 md:pl-4">
                                <p className="text-[11px] font-bold text-slate-500">샘플</p>
                                <span className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold ${quote.sampleAvailable ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-500"}`}>
                                  {quote.sampleAvailable ? <Check size={12} /> : <X size={12} />}
                                  {quote.sampleAvailable ? "제공 가능" : "제공 불가"}
                                </span>
                              </div>
                              <div className="min-w-0 md:pl-4">
                                <p className="text-[11px] font-bold text-slate-500">유효기간</p>
                                <p className={`mt-1 text-sm font-bold ${remainingDays < 0 ? "text-red-600" : remainingDays <= 3 ? "text-amber-700" : "text-slate-900"}`}>{formatDate(quote.validUntil)}</p>
                                <p className="mt-1 text-xs text-slate-500">{remainingDays < 0 ? "기간 만료" : remainingDays === 0 ? "오늘 만료" : `D-${remainingDays}`}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-xl border-t border-slate-100 bg-slate-50/80 px-4 py-2.5">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                <span>수신일 {formatDate(quote.submittedAt)}</span>
                                {quote.viewedAt && <span>· 열람일 {formatDate(quote.viewedAt)}</span>}
                                {sampleOrderDisplay && <span className={`rounded-md border px-2 py-1 font-bold ${sampleOrderDisplay.className}`}>{sampleOrderDisplay.label}</span>}
                                {selectedQuote && !canReviewContract && !isContractCompleted && quoteResultDisplay && <span className={`rounded-md border px-2 py-1 font-bold ${quoteResultDisplay.className}`}>{quoteResultDisplay.label}</span>}
                              </div>
                              <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                                {isDemoMode && quote.status === "APPROVED" && quote.contractId === null && (
                                  <button type="button" disabled={exampleContractQuoteId !== null} onClick={() => void receiveExampleContract(quote.quoteId)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60">
                                    {exampleContractQuoteId === quote.quoteId ? <LoaderCircle size={14} className="animate-spin" /> : <FileText size={14} />}
                                    {exampleContractQuoteId === quote.quoteId ? "계약서 받는 중…" : "예시 계약서 받기"}
                                  </button>
                                )}
                                {canReviewContract ? (
                                  <button type="button" onClick={() => navigate(`/buyer/contracts/${quote.contractId}/sign`)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800">계약서 확인 및 서명</button>
                                ) : isContractCompleted ? (
                                  <button type="button" onClick={() => navigate(hasActiveOrder ? `/buyer/orders/${quote.orderId}` : `/checkout?contractId=${quote.contractId}`)} className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${hasActiveOrder ? "border border-emerald-200 bg-emerald-50 text-emerald-700" : "bg-blue-700 text-white hover:bg-blue-800"}`}>
                                    {hasActiveOrder ? <CheckCircle2 size={14} /> : <CreditCard size={14} />}
                                    {hasActiveOrder ? "결제 완료 · 주문 보기" : "결제하러 가기"}
                                  </button>
                                ) : (
                                  <button type="button" onClick={goToDetail} className={`h-9 min-w-24 rounded-lg px-4 text-xs font-bold transition-colors ${canManage ? "bg-blue-700 text-white hover:bg-blue-800" : "border border-slate-200 bg-white text-slate-700 hover:border-blue-200"}`}>견적 확인</button>
                                )}

                                {(canManage || canReviewContract || isContractCompleted) && (
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <button type="button" aria-label={`${supplierName} 추가 작업`} className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700">
                                        <MoreHorizontal size={17} />
                                      </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="min-w-36 border-slate-200 bg-white text-slate-700 shadow-lg">
                                      {canOpenNegotiation && (
                                        <DropdownMenuItem onSelect={() => { setNegotiationContent(""); setPendingAction({ quote, status: "NEGOTIATING" }); }} className="cursor-pointer text-xs font-semibold">
                                          <MessageSquareText size={14} />{quote.status === "NEGOTIATING" ? "협의 계속" : "협의 요청"}
                                        </DropdownMenuItem>
                                      )}
                                      {canSamplePay && (
                                        <DropdownMenuItem disabled={isUpdating} onSelect={() => void handleSamplePayment(quote)} className="cursor-pointer text-xs font-semibold">
                                          <FlaskConical size={14} />샘플 결제
                                        </DropdownMenuItem>
                                      )}
                                      {canRespond && (
                                        <DropdownMenuItem variant="destructive" onSelect={() => setPendingAction({ quote, status: "REJECTED" })} className="cursor-pointer text-xs font-semibold">
                                          <X size={14} />거절
                                        </DropdownMenuItem>
                                      )}
                                      {(canReviewContract || isContractCompleted) && (
                                        <DropdownMenuItem onSelect={goToDetail} className="cursor-pointer text-xs font-semibold"><FileText size={14} />견적 확인</DropdownMenuItem>
                                      )}
                                      {isContractCompleted && (
                                        <DropdownMenuItem onSelect={() => navigate(`/buyer/contracts/${quote.contractId}/sign`)} className="cursor-pointer text-xs font-semibold"><FileText size={14} />계약서 보기</DropdownMenuItem>
                                      )}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {pendingAction && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quote-action-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4"
          >
            <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full ${
                  pendingAction.status === "APPROVED"
                    ? "bg-emerald-50 text-emerald-700"
                    : pendingAction.status === "NEGOTIATING"
                      ? "bg-indigo-50 text-indigo-700"
                      : "bg-red-50 text-red-600"
                }`}
              >
                {pendingAction.status === "APPROVED" ? (
                  <CheckCircle2 size={20} />
                ) : pendingAction.status === "NEGOTIATING" ? (
                  <Clock3 size={20} />
                ) : (
                  <XCircle size={20} />
                )}
              </div>

              <h2
                id="quote-action-title"
                className="mt-4 text-lg font-black text-slate-950"
              >
                {pendingAction.status === "APPROVED"
                  ? "이 견적을 확정하시겠습니까?"
                  : pendingAction.status === "NEGOTIATING"
                    ? "이 견적의 협의를 요청하시겠습니까?"
                    : "이 견적을 거절하시겠습니까?"}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {pendingAction.status === "APPROVED"
                  ? "확정하면 나머지 견적은 미채택 처리되며, 셀러가 확인 후 계약서를 작성해 전달합니다."
                  : pendingAction.status === "NEGOTIATING"
                    ? "견적 상태가 협의 중으로 변경되며, 상세 조건은 협의 내역에서 이어갈 수 있습니다."
                    : "거절한 견적은 다시 확정할 수 없습니다."}
              </p>

              <div className="mt-4 border-y border-slate-100 py-3">
                <p className="text-sm font-bold text-slate-900">
                  {pendingAction.quote.productName}
                </p>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  {pendingAction.quote.quoteNo}
                </p>
                <p className="mt-2 text-sm font-black text-primary">
                  {formatPrice(pendingAction.quote.totalAmount)}
                </p>
              </div>

              {pendingAction.status === "NEGOTIATING" && (
                <textarea
                  value={negotiationContent}
                  onChange={(event) => setNegotiationContent(event.target.value)}
                  placeholder={"협의 요청 내용을 입력하세요.\n예) 단가 조정 가능 여부, 납기 단축 가능 여부 등"}
                  className="mt-4 h-32 w-full resize-none rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                />
              )}

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => setPendingAction(null)}
                  className="h-10 flex-1 border border-slate-200 text-sm font-bold text-slate-600 disabled:opacity-50"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={handleStatusUpdate}
                  className={`h-10 flex-1 text-sm font-bold text-white disabled:opacity-50 ${
                    pendingAction.status === "APPROVED"
                      ? "bg-primary"
                      : pendingAction.status === "NEGOTIATING"
                        ? "bg-indigo-600"
                        : "bg-red-600"
                  }`}
                >
                  {isUpdating
                    ? "처리 중..."
                    : pendingAction.status === "APPROVED"
                      ? "견적 확정"
                      : pendingAction.status === "NEGOTIATING"
                        ? "협의 요청"
                        : "견적 거절"}
                </button>
              </div>
            </div>
          </div>
        )}

        {revisionComparison && (
          <QuoteRevisionModal
            comparison={revisionComparison}
            groupHasApprovedQuote={quotes.some(
              (quote) =>
                quote.sourcingRequestId ===
                  revisionComparison.quote.sourcingRequestId &&
                quote.status === "APPROVED",
            )}
            onDismiss={() => setRevisionComparison(null)}
            onChooseAction={(status) => {
              setRevisionComparison(null);
              setNegotiationContent("");
              setActionError("");
              setPendingAction({ quote: revisionComparison.quote, status });
            }}
            onSamplePayment={() => {
              setRevisionComparison(null);
              void handleSamplePayment(revisionComparison.quote);
            }}
            isUpdating={isUpdating}
          />
        )}
      </main>
    </div>
  );
}

function QuoteRevisionModal({
  comparison,
  groupHasApprovedQuote,
  onDismiss,
  onChooseAction,
  onSamplePayment,
  isUpdating,
}: {
  comparison: QuoteRevisionComparison;
  groupHasApprovedQuote: boolean;
  onDismiss: () => void;
  onChooseAction: (status: PendingAction["status"]) => void;
  onSamplePayment: () => void;
  isUpdating: boolean;
}) {
  const { current, previous } = comparison;
  const itemMap = new Map(
    previous.items
      .filter((item) => !item.isSample)
      .map((item) => [item.optionSummary, item]),
  );
  const currentItems = current.items.filter((item) => !item.isSample);
  const itemRows = [
    ...currentItems.map((item) => ({
      option: item.optionSummary,
      before: itemMap.get(item.optionSummary) ?? null,
      after: item,
    })),
    ...previous.items
      .filter(
        (item) =>
          !item.isSample &&
          !currentItems.some(
            (currentItem) => currentItem.optionSummary === item.optionSummary,
          ),
      )
      .map((item) => ({ option: item.optionSummary, before: item, after: null })),
  ];
  const subtotalBefore = current.previousSubtotalAmount ?? previous.subtotalAmount;
  const shippingBefore = current.previousShippingFee ?? previous.shippingFee;
  const totalBefore = current.previousTotalAmount ?? previous.totalAmount;
  const subtotalDiff = current.subtotalAmount - subtotalBefore;
  const shippingDiff = current.shippingFee - shippingBefore;
  const totalDiff = current.totalAmount - totalBefore;
  const canManage = current.canManage && !groupHasApprovedQuote;
  const canRespond =
    canManage &&
    (current.status === "SUBMITTED" || current.status === "SAMPLE_REQUESTED");
  const canNegotiate =
    canManage &&
    (current.status === "SUBMITTED" ||
      current.status === "NEGOTIATING" ||
      current.status === "SAMPLE_REQUESTED");
  const canSamplePay =
    canManage &&
    current.sampleAvailable &&
    (current.status === "SUBMITTED" || current.status === "SAMPLE_REQUESTED") &&
    (comparison.quote.sampleOrderStatus === null ||
      comparison.quote.sampleOrderStatus === "CANCELED" ||
      comparison.quote.sampleOrderStatus === "REFUNDED");

  const deltaText = (value: number, unit: string) => {
    if (value === 0) return "변동 없음";
    return `${value > 0 ? "▲" : "▼"} ${Math.abs(value).toLocaleString("ko-KR")}${unit}`;
  };
  const deltaTone = (value: number) =>
    value > 0 ? "text-red-600" : value < 0 ? "text-blue-700" : "text-slate-400";
  const changeWord = (value: number) =>
    value > 0 ? "올랐고" : value < 0 ? "내렸고" : "변동 없고";
  const finalChangeWord = (value: number) =>
    value > 0 ? "인상됐어요." : value < 0 ? "내렸어요." : "변동 없어요.";
  const renderComparedValue = (
    before: number | null,
    after: number | null,
    unit: string,
  ) => {
    if (before === null && after === null) return <span>—</span>;
    if (before === null) return <span>{after!.toLocaleString("ko-KR")}{unit}</span>;
    if (after === null) return <span>{before.toLocaleString("ko-KR")}{unit} → 미포함</span>;
    const diff = after - before;
    return (
      <div className="flex flex-col items-end text-right">
        <span>
          {before.toLocaleString("ko-KR")}{unit}
          <span className="px-1.5 text-slate-400">→</span>
          <strong className="text-slate-950">{after.toLocaleString("ko-KR")}{unit}</strong>
        </span>
        <small className={`mt-1 text-[10px] font-extrabold ${deltaTone(diff)}`}>
          {deltaText(diff, unit)}
        </small>
      </div>
    );
  };

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-3 sm:p-6"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-revision-title"
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="border-b border-slate-100 px-5 py-5 sm:px-7">
          <p className="text-xs font-bold text-slate-500">
            {current.quoteNo} · {current.version}차 견적
          </p>
          <h2 id="quote-revision-title" className="mt-1 text-xl font-black tracking-tight text-slate-950">
            {current.productName} 견적 변경
          </h2>
        </header>
        <div className="space-y-5 px-5 py-5 sm:px-7">
          <div className="grid gap-3 sm:grid-cols-2">
            {[previous, current].map((quote, index) => (
              <article
                key={quote.quoteId}
                className={`rounded-xl border p-4 ${index === 1 ? "border-blue-200 bg-blue-50/40" : "border-slate-200 bg-white"}`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>{quote.version}차 견적</span>
                  <span>{formatDate(quote.submittedAt)}</span>
                </div>
                <p className="mt-3 text-2xl font-black tracking-tight text-slate-950">
                  {formatPrice(quote.totalAmount)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  상품 {formatPrice(quote.subtotalAmount)} · 배송 {formatPrice(quote.shippingFee)}
                </p>
                {index === 1 && (
                  <p className={`mt-2 text-xs font-extrabold ${deltaTone(totalDiff)}`}>
                    {deltaText(totalDiff, "원")}
                  </p>
                )}
              </article>
            ))}
          </div>

          <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-700">
            상품 금액은 <strong className={deltaTone(subtotalDiff)}>{Math.abs(subtotalDiff).toLocaleString("ko-KR")}원 {changeWord(subtotalDiff)}</strong>, 배송비는 <strong className={deltaTone(shippingDiff)}>{Math.abs(shippingDiff).toLocaleString("ko-KR")}원 {changeWord(shippingDiff)}</strong> 최종 금액은 <strong className={deltaTone(totalDiff)}>{Math.abs(totalDiff).toLocaleString("ko-KR")}원 {finalChangeWord(totalDiff)}</strong>
          </p>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <RevisionMetric label="주문 수량" value={`${currentItems.reduce((sum, item) => sum + item.quantity, 0).toLocaleString("ko-KR")}개`} />
            <RevisionMetric label="상품 금액" value={formatPrice(current.subtotalAmount)} change={subtotalDiff} />
            <RevisionMetric label="예상 납기" value={`${current.leadTimeDays}일`} change={current.leadTimeDays - previous.leadTimeDays} unit="일" />
            <RevisionMetric label="샘플" value={current.sampleAvailable ? "제공 가능" : "제공 불가"} />
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[600px] text-sm">
              <thead className="bg-slate-50 text-left text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-3">옵션</th>
                  <th className="px-4 py-3 text-right">수량</th>
                  <th className="px-4 py-3 text-right">단가 (1차 → 2차)</th>
                  <th className="px-4 py-3 text-right">상품 금액 (1차 → 2차)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itemRows.map(({ option, before, after }) => (
                  <tr key={option}>
                    <td className="px-4 py-3 font-semibold text-slate-800">{option || "옵션"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {renderComparedValue(before?.quantity ?? null, after?.quantity ?? null, "개")}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {renderComparedValue(before?.unitPrice ?? null, after?.unitPrice ?? null, "원")}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {renderComparedValue(before?.totalPrice ?? null, after?.totalPrice ?? null, "원")}
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-slate-300 bg-slate-50 font-extrabold">
                  <td className="px-4 py-3">상품 금액 합계</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {currentItems.reduce((sum, item) => sum + item.quantity, 0).toLocaleString("ko-KR")}개
                  </td>
                  <td className="px-4 py-3 text-right">—</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {renderComparedValue(subtotalBefore, current.subtotalAmount, "원")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 rounded-xl border border-slate-200 p-4 text-sm sm:grid-cols-3">
            <div className="flex items-start justify-between gap-3 font-bold text-slate-700"><span>배송비</span>{renderComparedValue(shippingBefore, current.shippingFee, "원")}</div>
            <div className="flex items-start justify-between gap-3 font-bold text-slate-700"><span>납기</span>{renderComparedValue(previous.leadTimeDays, current.leadTimeDays, "일")}</div>
            <div className="flex items-center justify-between gap-3 font-bold text-slate-700"><span>샘플</span><span>{current.sampleAvailable ? "제공 가능" : "제공 불가"}</span></div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-7">
          {canRespond && (
            <button type="button" onClick={() => onChooseAction("REJECTED")} disabled={isUpdating} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50">
              거절
            </button>
          )}
          {canNegotiate && (
            <button type="button" onClick={() => onChooseAction("NEGOTIATING")} disabled={isUpdating} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50">
              협의 요청
            </button>
          )}
          {canSamplePay && (
            <button type="button" onClick={onSamplePayment} disabled={isUpdating} className="rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-bold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50">
              샘플 결제
            </button>
          )}
          {canRespond && (
            <button type="button" onClick={() => onChooseAction("APPROVED")} disabled={isUpdating} className="rounded-lg bg-[#4f6fad] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#425f9d] disabled:opacity-50">
              최종 확정
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}

function RevisionMetric({
  label,
  value,
  change,
  unit = "원",
}: {
  label: string;
  value: string;
  change?: number;
  unit?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 px-3 py-3">
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className="mt-1 font-bold text-slate-900">{value}</p>
      {change !== undefined && (
        <p className={`mt-1 text-[10px] font-extrabold ${change > 0 ? "text-red-600" : change < 0 ? "text-blue-700" : "text-slate-400"}`}>
          {change > 0 ? "▲" : change < 0 ? "▼" : "—"} {Math.abs(change).toLocaleString("ko-KR")}{unit}
        </p>
      )}
    </div>
  );
}
