import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router";
import api from "@/api/axios";
import { formatTradePartner } from "@/pages/dashboard/DashboardOverview";
import {
  ArrowLeft, ArrowRight, BadgeCheck, Ban, Check, CheckCircle, ChevronDown,
  FileText, FlaskConical, Loader2, MessageSquare, Sparkles, X, XCircle,
} from "lucide-react";

const SOURCING_LIST_PATH = "/buyer/my-sourcing";
const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";
const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;

// ── 타입 ────────────────────────────────────────────────────────────────────
type RequestStatus = "PENDING" | "QUOTED" | "TRADING" | "NEGOTIATING" | "CANCELLED" | "COMPLETED" | "WITHDRAWN" | "EXPIRED";
type BidStatus = "SUGGESTED" | "RECOMMENDED" | "QUOTED" | "DECLINED" | "EXPIRED";

export interface SourcingOptionDetail {
  sourcingRequestItemId: number;
  optionSummary: string;
  quantity: number;
  sampleQuantity?: number;
}

export interface SourcingFileDetail {
  sourcingRequestFileId: number;
  fileType: "REF_IMAGE" | "WORK_FILE";
  fileName: string;
  fileUrl: string;
}

type QuoteStatus =
    | "SUBMITTED"
    | "NEGOTIATING"
    | "SAMPLE_REQUESTED"
    | "APPROVED"
    | "REJECTED"
    | "NOT_SELECTED"
    | "EXPIRED";

const ACTIONABLE_QUOTE_STATUSES: QuoteStatus[] = ["SUBMITTED", "NEGOTIATING", "SAMPLE_REQUESTED"];

function isActionable(bid: BidDetail): boolean {
  return bid.canManage === true
      && bid.quoteStatus != null
      && ACTIONABLE_QUOTE_STATUSES.includes(bid.quoteStatus);
}

const QUOTE_STATUS_DONE_LABEL: Partial<Record<QuoteStatus, string>> = {
  APPROVED:     "승인 완료",
  REJECTED:     "거절됨",
  NOT_SELECTED: "미채택",
  EXPIRED:      "기간 만료",
};

export interface BidDetail {
  sourcingSupplierId: number;
  sellerCompanyId: number;
  companyName?: string;
  status: BidStatus;
  submittedAt?: string;
  quoteId?: number;
  quoteStatus?: QuoteStatus;
  totalAmount?: number;
  unitPrice?: number;
  leadTimeDays?: number;
  availableDate?: string;
  // 백엔드가 "AVAILABLE" 문자열로 내려줌 (Quote 엔티티의 sampleAvailable 원본 값)
  sampleAvailable?: string;
  sellerMemo?: string;
  validUntil?: string;
  canManage?: boolean;
}

export interface SourcingRequestDetail {
  sourcingRequestId: number;
  sourcingNo: string;
  type: "READY" | "CUSTOM";
  status: RequestStatus;
  productName: string;
  brandName?: string;
  categoryId?: number;
  needSample: "Y" | "N";
  mainMaterial?: string;
  unitPrice?: number;
  refUrl?: string;
  totalBudget?: number;
  detail?: string;
  deliveryDate?: string;
  expiryDate?: string;
  createdAt: string;
  items: SourcingOptionDetail[];
  files: SourcingFileDetail[];
  bids: BidDetail[];
  canWithdraw: boolean;
}

// ── 상태 이름 ──────────────────────────────────────────────────────────────
const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  PENDING:     "대기중",
  QUOTED:      "견적수신",
  TRADING:     "거래중",
  NEGOTIATING: "협의중",
  CANCELLED:   "반려됨",
  COMPLETED:   "완료",
  WITHDRAWN:   "취소함",
  EXPIRED:     "기한만료",
};

// 취소는 PENDING/QUOTED 단계에서만 가능 - 협의(NEGOTIATING) 시작 이후엔
// 셀러 쪽도 이미 대응을 진행 중일 수 있어 일방적인 취소를 막음.
// canWithdraw가 false인데 아직 종료 상태가 아닌 경우에만 사유를 안내.
function getWithdrawUnavailableReason(status: RequestStatus): string | null {
  if (status === "NEGOTIATING") {
    return "협의가 시작된 이후에는 요청을 취소할 수 없습니다.";
  }
  if (status === "TRADING") {
    return "거래가 진행중인 요청은 취소할 수 없습니다.";
  }
  return null;
}

// ── API ──────────────────────────────────────────────────────────────────────
async function fetchSourcingDetail(requestId: string): Promise<SourcingRequestDetail> {
  return api.get<SourcingRequestDetail>(`/sourcing/requests/${requestId}`);
}

async function withdrawSourcingRequest(sourcingRequestId: number): Promise<void> {
  await api.patch(`/sourcing/buyer/requests/${sourcingRequestId}/withdraw`);
}

type QuoteActionStatus = "APPROVED" | "REJECTED" | "NEGOTIATING" | "SAMPLE_REQUESTED";

async function updateQuoteStatus(quoteId: number, status: QuoteActionStatus): Promise<void> {
  await api.patch(`/quotes/${quoteId}/status`, { status });
}

// ── 취소 확인 모달 ────────────────────────────────────────────────────────────
function WithdrawConfirmModal({ onClose, onConfirm, isLoading }: {
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}) {
  return (
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-[380px] overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Ban size={16} className="text-red-500" />
              <h3 className="font-bold text-foreground">소싱 요청 취소</h3>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">
              <X size={18} />
            </button>
          </div>
          <div className="px-6 py-5 space-y-4">
            <p className="text-sm text-foreground">
              소싱 요청을 취소하면 배정된 공급사들의 견적이 모두 거절 처리됩니다.
            </p>
            <p className="text-xs text-muted-foreground">취소 후에는 되돌릴 수 없습니다.</p>
            <div className="flex gap-2 pt-1">
              <button onClick={onClose}
                      className="flex-1 py-2.5 border border-border rounded text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors font-medium">
                닫기
              </button>
              <button onClick={onConfirm} disabled={isLoading}
                      className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded font-bold text-sm transition-colors flex items-center justify-center gap-1.5">
                <Ban size={14} /> {isLoading ? "처리 중..." : "취소하기"}
              </button>
            </div>
          </div>
        </div>
      </div>
  );
}

// ── 견적 액션(승인/거절/샘플결제) 확인 모달 ─────────────────────────────────
interface PendingQuoteAction {
  quoteId: number;
  status: QuoteActionStatus;
  companyName: string;
}

const QUOTE_ACTION_META: Record<
    QuoteActionStatus,
    { title: string; icon: React.ReactNode; tone: string; confirmLabel: string; description: (companyName: string) => string }
> = {
  APPROVED: {
    title: "견적 승인",
    icon: <CheckCircle size={16} className="text-green-600" />,
    tone: "bg-green-500 hover:bg-green-600",
    confirmLabel: "승인하기",
    description: (companyName) =>
        `${companyName}의 견적을 승인하면 같은 소싱 요청에 접수된 다른 견적은 모두 자동으로 거절 처리됩니다. 이 작업은 되돌릴 수 없습니다.`,
  },
  REJECTED: {
    title: "견적 거절",
    icon: <XCircle size={16} className="text-red-500" />,
    tone: "bg-red-500 hover:bg-red-600",
    confirmLabel: "거절하기",
    description: (companyName) =>
        `${companyName}의 견적을 거절합니다. 거절 후에는 되돌릴 수 없습니다.`,
  },
  SAMPLE_REQUESTED: {
    title: "샘플 결제",
    icon: <FlaskConical size={16} className="text-amber-600" />,
    tone: "bg-amber-500 hover:bg-amber-600",
    confirmLabel: "결제 페이지로 이동",
    description: (companyName) =>
        `${companyName}의 견적으로 샘플 결제를 진행합니다. 결제 페이지로 이동합니다.`,
  },
  NEGOTIATING: {
    title: "협의 요청",
    icon: <MessageSquare size={16} className="text-purple-600" />,
    tone: "bg-purple-500 hover:bg-purple-600",
    confirmLabel: "계속하기",
    description: (companyName) => `${companyName}와 협의를 진행합니다.`,
  },
};

function QuoteActionConfirmModal({ action, onClose, onConfirm, isLoading }: {
  action: PendingQuoteAction;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}) {
  const meta = QUOTE_ACTION_META[action.status];

  return (
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-[400px] overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              {meta.icon}
              <h3 className="font-bold text-foreground">{meta.title}</h3>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">
              <X size={18} />
            </button>
          </div>
          <div className="px-6 py-5 space-y-4">
            <p className="text-sm text-foreground leading-relaxed">
              {meta.description(action.companyName)}
            </p>
            <p className="text-xs text-muted-foreground">정말 진행하시겠습니까?</p>
            <div className="flex gap-2 pt-1">
              <button onClick={onClose}
                      className="flex-1 py-2.5 border border-border rounded text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors font-medium">
                취소
              </button>
              <button onClick={onConfirm} disabled={isLoading}
                      className={`flex-1 py-2.5 disabled:opacity-50 text-white rounded font-bold text-sm transition-colors flex items-center justify-center gap-1.5 ${meta.tone}`}>
                {isLoading ? "처리 중..." : meta.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
  );
}

// ── 요청 진행 단계 ────────────────────────────────────────────────────────────
const REQUEST_STAGES: { status: RequestStatus; label: string }[] = [
  { status: "PENDING", label: "요청 접수" },
  { status: "QUOTED", label: "견적 수신" },
  { status: "NEGOTIATING", label: "조건 협의" },
  { status: "TRADING", label: "거래 진행" },
  { status: "COMPLETED", label: "완료" },
];

const TERMINATED_MESSAGE: Partial<Record<RequestStatus, string>> = {
  CANCELLED: "모든 공급사가 거절하여 요청이 자동으로 반려되었습니다.",
  WITHDRAWN: "직접 취소한 소싱 요청입니다.",
  EXPIRED: "견적 마감 기한이 지나 요청이 자동으로 만료되었습니다.",
};

function RequestProgress({ status }: { status: RequestStatus }) {
  const terminatedMessage = TERMINATED_MESSAGE[status];
  if (terminatedMessage) {
    return (
        <p className="mt-6 flex items-center gap-2 border-t border-white/15 pt-4 text-sm font-semibold text-slate-200">
          <Ban size={15} className="shrink-0" aria-hidden="true" /> {terminatedMessage}
        </p>
    );
  }

  const currentStage = REQUEST_STAGES.findIndex((stage) => stage.status === status);
  return (
      <ol aria-label="요청 진행 단계" className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-3 border-t border-white/15 pt-4 text-xs font-semibold sm:gap-x-4">
        {REQUEST_STAGES.map(({ label }, index) => (
            <li key={label} aria-current={currentStage === index ? "step" : undefined} className="flex items-center gap-2 sm:gap-3">
              {index > 0 && <span className="h-px w-2 bg-white/30 sm:w-4" aria-hidden="true" />}
              <span className={`flex items-center gap-1.5 ${index === currentStage ? "text-white" : index < currentStage ? "text-blue-100" : "text-slate-300"}`}>
                {index < currentStage
                    ? <Check size={13} className="text-blue-200" aria-hidden="true" />
                    : <span className={`grid size-5 place-items-center rounded-full text-[10px] ${index === currentStage ? "bg-blue-100 text-blue-900" : "border border-white/25"}`}>{index + 1}</span>}
                {label}
              </span>
            </li>
        ))}
      </ol>
  );
}

// ── 견적 행 ───────────────────────────────────────────────────────────────────
const NO_QUOTE_LABEL: Record<BidStatus, string> = {
  SUGGESTED: "견적 준비 중",
  RECOMMENDED: "견적 준비 중",
  QUOTED: "견적 준비 중",
  DECLINED: "공급사가 요청을 거절했습니다",
  EXPIRED: "응답 기간이 만료되었습니다",
};

const secondaryActionClass = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition-colors hover:border-blue-200 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-50";

function QuoteRow({ bid, supplierName, request, isLowest, isFastest, actionLoading, onNegotiate, onRequestAction }: {
  bid: BidDetail;
  supplierName: string;
  request: SourcingRequestDetail;
  isLowest: boolean;
  isFastest: boolean;
  actionLoading: boolean;
  onNegotiate: () => void;
  onRequestAction: (quoteId: number, status: QuoteActionStatus, companyName: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { quoteId } = bid;

  if (quoteId == null) {
    return (
        <li className="flex flex-wrap items-center justify-between gap-2 border border-transparent border-b-slate-100 px-2.5 py-4 last:border-b-transparent sm:px-3">
          <span className="text-sm font-semibold text-slate-600">{supplierName}</span>
          <span className="text-xs text-slate-600">{NO_QUOTE_LABEL[bid.status]}</span>
        </li>
    );
  }

  const doneLabel = bid.quoteStatus && QUOTE_STATUS_DONE_LABEL[bid.quoteStatus];
  const budgetDiff = request.totalBudget && bid.totalAmount != null ? request.totalBudget - bid.totalAmount : null;
  const conditions = [
    ["상품 단가", bid.unitPrice != null ? won(bid.unitPrice) : "—"],
    ["출고 가능일", bid.availableDate?.slice(0, 10) ?? "—"],
    ["샘플", bid.sampleAvailable === "AVAILABLE" ? "제공 가능" : "제공 불가"],
    ["견적 유효기간", bid.validUntil?.slice(0, 10) ?? "—"],
    ...(budgetDiff != null ? [["예산 대비", budgetDiff === 0 ? "예산과 같음" : `${won(Math.abs(budgetDiff))} ${budgetDiff > 0 ? "절감" : "초과"}`]] : []),
  ];
  const primaryStatus: QuoteActionStatus = request.needSample === "Y" ? "SAMPLE_REQUESTED" : "APPROVED";

  return (
      <li className={`px-2.5 sm:px-3 ${expanded ? "rounded-xl border border-blue-200 bg-blue-50/45" : "border border-transparent border-b-slate-100 last:border-b-transparent"}`}>
        <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
            className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 py-4 text-left"
        >
          <span className="min-w-0">
            <strong className="block truncate text-sm font-bold text-slate-950">{supplierName}</strong>
            <span className="mt-1 flex flex-wrap gap-1 empty:hidden">
              {isLowest && <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800 ring-1 ring-inset ring-blue-200">최저 금액</span>}
              {isFastest && <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">가장 빠른 납기</span>}
              {doneLabel && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">{doneLabel}</span>}
            </span>
          </span>
          <span className="text-right">
            <strong className="block font-extrabold tabular-nums text-slate-950">{bid.totalAmount != null ? won(bid.totalAmount) : "—"}</strong>
            <span className="text-xs text-slate-600">{bid.leadTimeDays != null ? `납기 ${bid.leadTimeDays}일` : "납기 미정"}</span>
          </span>
          <ChevronDown size={16} aria-hidden="true" className={`transition ${expanded ? "rotate-180 text-blue-700" : "text-slate-500"}`} />
        </button>

        {expanded && (
            <div className="mb-3 rounded-lg border border-blue-100 bg-white p-4">
              <h3 className="mb-3 text-sm font-bold text-blue-800">견적 조건</h3>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {conditions.map(([label, value]) => (
                    <div key={label}><dt className="text-xs text-slate-600">{label}</dt><dd className="mt-1 font-bold">{value}</dd></div>
                ))}
              </dl>
              {bid.sellerMemo && <p className="mt-3 whitespace-pre-line border-t border-slate-200 pt-3 text-sm leading-relaxed text-slate-700">{bid.sellerMemo}</p>}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-blue-100 pt-3">
                <Link to={`/buyer/quotes/${quoteId}`} className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-blue-800 hover:underline">
                  견적서 보기 <ArrowRight size={13} aria-hidden="true" />
                </Link>
                {isActionable(bid) && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={actionLoading} onClick={() => onRequestAction(quoteId, "REJECTED", supplierName)} className={secondaryActionClass}>거절</button>
                      <button type="button" onClick={onNegotiate} className={secondaryActionClass}>협의하기</button>
                      <button type="button" disabled={actionLoading} onClick={() => onRequestAction(quoteId, primaryStatus, supplierName)} className="min-h-9 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-800 transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50">
                        {primaryStatus === "SAMPLE_REQUESTED" ? "샘플 결제" : "견적 승인"}
                      </button>
                    </div>
                )}
              </div>
            </div>
        )}
      </li>
  );
}

// ── 메인 페이지 ───────────────────────────────────────────────────────────────
export function BuyerSourcingDetail() {
  const navigate = useNavigate();
  const { requestId } = useParams<{ requestId: string }>();

  const [request, setRequest] = useState<SourcingRequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingQuoteAction | null>(null);
  const [actionQuoteId, setActionQuoteId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showWithdrawnBids, setShowWithdrawnBids] = useState(false);
  const [demoQuoteAction, setDemoQuoteAction] = useState<{
    requestId: number;
    loading: boolean;
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (!requestId) return;
    setLoading(true);
    fetchSourcingDetail(requestId)
        .then(setRequest)
        .catch((e) => setError(e instanceof Error ? e.message : "소싱 요청 조회에 실패했습니다."))
        .finally(() => setLoading(false));
  }, [requestId]);

  const loadExampleQuotes = async () => {
    if (!request) return;
    const id = request.sourcingRequestId;
    setDemoQuoteAction({requestId: id, loading: true});

    try {
      const detail = await api.post<SourcingRequestDetail>(`/sourcing/requests/${id}/demo-quotes`);
      setRequest(current => current?.sourcingRequestId === id ? detail : current);
      setDemoQuoteAction(current => current?.requestId === id ? null : current);
    } catch (e) {
      const error = e instanceof Error ? e.message : "예시 견적을 받지 못했어요. 다시 시도해 주세요.";
      setDemoQuoteAction(current => current?.requestId === id ? {requestId: id, loading: false, error} : current);
    }
  };

  const handleWithdraw = async () => {
    if (!request) return;
    setWithdrawing(true);
    try {
      await withdrawSourcingRequest(request.sourcingRequestId);
      setRequest((prev) => prev ? { ...prev, status: "WITHDRAWN", canWithdraw: false } : prev);
      setShowWithdraw(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "취소 처리 중 오류가 발생했습니다.");
    } finally {
      setWithdrawing(false);
    }
  };

  // 실제 승인/거절/샘플결제 API 실행 (확인 모달에서 최종 확정 시 호출)
  const executeQuoteAction = async (quoteId: number, status: QuoteActionStatus) => {
    if (!requestId) return;
    setActionQuoteId(quoteId);
    setActionError(null);
    try {
      await updateQuoteStatus(quoteId, status);
      setPendingAction(null);
      if (status === "SAMPLE_REQUESTED") {
        navigate(`/checkout?type=sample&quoteId=${quoteId}`);
        return;
      }
      if (status === "APPROVED") {
        // 승인 완료 → 승인된 견적 목록 페이지로 이동
        navigate("/buyer/quotes?status=APPROVED");
        return;
      }
      const refreshed = await fetchSourcingDetail(requestId);
      setRequest(refreshed);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "처리 중 오류가 발생했습니다.");
    } finally {
      setActionQuoteId(null);
    }
  };

  // 버튼 클릭 시 바로 실행하지 않고 확인 모달을 먼저 띄움 (오클릭 방지)
  const requestQuoteAction = (quoteId: number, status: QuoteActionStatus, companyName: string) => {
    setPendingAction({ quoteId, status, companyName });
  };

  if (loading) {
    return (
        <div className="max-w-[860px] mx-auto px-4 py-20 flex items-center justify-center">
          <Loader2 size={24} className="animate-spin text-primary mr-2" />
          <span className="text-muted-foreground text-sm">불러오는 중...</span>
        </div>
    );
  }

  if (error || !request) {
    return (
        <div className="max-w-[860px] mx-auto px-4 py-20 text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <div className="font-bold text-foreground mb-1">소싱 요청을 불러올 수 없습니다</div>
          <div className="text-sm text-muted-foreground mb-6">{error ?? "알 수 없는 오류"}</div>
          <button
              onClick={() => navigate(SOURCING_LIST_PATH)}
              className="px-4 py-2 border border-border rounded text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          >
            소싱 요청 목록으로
          </button>
        </div>
    );
  }

  const totalQty = (request.items ?? []).reduce((sum, o) => sum + o.quantity, 0);
  const allBids = request.bids ?? [];
  const quotedBids = allBids.filter((b) => b.quoteId != null);
  const pendingBidsCount = allBids.length - quotedBids.length;
  const exampleAction = demoQuoteAction?.requestId === request.sourcingRequestId ? demoQuoteAction : null;
  const canRequestExampleQuotes = isDemoMode && request.status === "PENDING" && quotedBids.length === 0;
  const isWithdrawn = request.status === "WITHDRAWN";
  const visibleBids = isWithdrawn ? (showWithdrawnBids ? quotedBids : []) : allBids;
  const withdrawUnavailableReason = getWithdrawUnavailableReason(request.status);

  const canCompare = quotedBids.length > 1;
  const lowestAmount = Math.min(...quotedBids.map((bid) => bid.totalAmount ?? Infinity));
  const shortestLeadTime = Math.min(...quotedBids.map((bid) => bid.leadTimeDays ?? Infinity));
  const bidRank = (bid: (typeof allBids)[number]) =>
      !canCompare ? 2 : bid.totalAmount === lowestAmount ? 0 : bid.leadTimeDays === shortestLeadTime ? 1 : 2;
  const sortedBids = [...visibleBids].sort((a, b) => bidRank(a) - bidRank(b));

  const requestConditions = [
    ["요청 수량", totalQty > 0 ? `${totalQty.toLocaleString("ko-KR")}개` : "수량 미등록"],
    request.type === "CUSTOM"
        ? ["전체 예산", request.totalBudget ? won(request.totalBudget) : "—"]
        : ["희망 단가", request.unitPrice ? won(request.unitPrice) : "—"],
    ["샘플", request.needSample === "Y" ? "요청" : "요청 없음"],
    ["희망 납기", request.deliveryDate ?? "—"],
    ["등록일", request.createdAt.slice(0, 10)],
  ];

  return (
      <div className="min-h-screen bg-[#f3f5f8] px-4 py-6 text-[#14233e] sm:px-7 sm:py-9">
        <main className="mx-auto max-w-[1200px]">
          <Link to={SOURCING_LIST_PATH} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700">
            <ArrowLeft size={16} aria-hidden="true" /> 소싱 요청 목록
          </Link>

          <header className="rounded-2xl bg-[radial-gradient(ellipse_at_top_right,#334d76,#14233e_65%)] px-5 py-6 text-white sm:px-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-100">
                  <span className="tabular-nums">{request.sourcingNo}</span><span aria-hidden="true">·</span><span>{request.type === "CUSTOM" ? "주문 제작" : "기성품"}</span>
                </p>
                <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">{request.productName}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 text-sm font-bold text-blue-50">
                  <span className="size-1.5 rounded-full bg-blue-300" aria-hidden="true" />
                  {REQUEST_STATUS_LABEL[request.status]}
                </span>
                {request.canWithdraw && (
                    <button type="button" onClick={() => setShowWithdraw(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/20 px-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white">
                      <Ban size={14} aria-hidden="true" /> 요청 취소
                    </button>
                )}
              </div>
            </div>
            <RequestProgress status={request.status} />
            {!request.canWithdraw && withdrawUnavailableReason && <p className="mt-3 text-xs text-slate-300">{withdrawUnavailableReason}</p>}
          </header>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.85fr)_minmax(275px,1fr)]">
            <section aria-labelledby="received-quotes" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:px-6">
                <div>
                  <h2 id="received-quotes" className="flex items-center gap-2 text-lg font-extrabold text-slate-950" aria-live="polite">
                    접수된 견적 <span className="text-sm font-semibold tabular-nums text-slate-500">{quotedBids.length}건</span>
                  </h2>
                  {pendingBidsCount > 0 && !isWithdrawn && (
                      <p className="mt-1 text-xs text-slate-600">배정된 {allBids.length}개사 중 {pendingBidsCount}개사의 견적이 아직 없어요.</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canRequestExampleQuotes && (
                      <button type="button" onClick={loadExampleQuotes} disabled={exampleAction?.loading} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-blue-50 px-3 text-sm font-bold text-blue-800 transition-colors hover:bg-blue-100 disabled:opacity-60">
                        {exampleAction?.loading
                            ? <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                            : <Sparkles size={15} aria-hidden="true" />}
                        {exampleAction?.loading ? "예시 견적 받는 중…" : "예시 견적 받기"}
                      </button>
                  )}
                  {quotedBids.length > 0 && (
                      <Link to={request.status === "TRADING" ? "/buyer/quotes?status=APPROVED" : "/buyer/quotes"} className={secondaryActionClass}>
                        견적 관리 <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                  )}
                </div>
              </div>

              {exampleAction?.error && <p role="alert" className="mx-5 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{exampleAction.error}</p>}
              {actionError && <p role="alert" className="mx-5 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{actionError}</p>}
              {request.status === "TRADING" && (
                  <p className="mx-5 mt-4 flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-sm text-blue-800">
                    <BadgeCheck size={16} className="shrink-0" aria-hidden="true" /> 거래가 진행 중입니다. 자세한 내용은 견적 관리에서 확인해 주세요.
                  </p>
              )}
              {isWithdrawn && quotedBids.length > 0 && (
                  <button type="button" aria-expanded={showWithdrawnBids} onClick={() => setShowWithdrawnBids((prev) => !prev)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm text-slate-700 hover:bg-slate-50 sm:px-6">
                    취소 시점에 접수된 견적 {quotedBids.length}건 (모두 미채택 처리됨)
                    <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-slate-500 transition ${showWithdrawnBids ? "rotate-180" : ""}`} />
                  </button>
              )}

              {visibleBids.length > 0 && (
                  <ul className="space-y-1 px-3 py-2 sm:px-4">
                    {sortedBids.map((bid) => (
                        <QuoteRow
                            key={bid.sourcingSupplierId}
                            bid={bid}
                            supplierName={bid.companyName ?? formatTradePartner(`공급사 ${bid.sellerCompanyId}`) ?? "공급사"}
                            request={request}
                            isLowest={canCompare && bid.totalAmount === lowestAmount}
                            isFastest={canCompare && bid.leadTimeDays === shortestLeadTime}
                            actionLoading={actionQuoteId === bid.quoteId}
                            onNegotiate={() => bid.quoteId != null && navigate("/negotiations", {
                              state: { quoteId: bid.quoteId, requestId: request.sourcingRequestId },
                            })}
                            onRequestAction={requestQuoteAction}
                        />
                    ))}
                  </ul>
              )}
              {(isWithdrawn ? quotedBids : allBids).length === 0 && (
                  <div className="grid min-h-56 place-content-center justify-items-center gap-3 px-5 py-10 text-center">
                    <span className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-600"><FileText size={22} aria-hidden="true" /></span>
                    <p className="text-sm font-semibold text-slate-700">{isWithdrawn ? "접수된 견적이 없어요." : "아직 배정된 공급사가 없어요."}</p>
                    {request.status === "PENDING" && <p className="text-xs text-slate-600">공급사가 배정되면 이곳에 표시됩니다.</p>}
                  </div>
              )}
            </section>

            <aside aria-labelledby="conditions" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="conditions" className="text-lg font-extrabold text-slate-950">요청 조건</h2>
              <dl className="mt-3 divide-y divide-slate-100 text-sm">
                {requestConditions.map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3 py-2.5">
                      <dt className="text-slate-600">{label}</dt><dd className="text-right font-bold tabular-nums text-slate-950">{value}</dd>
                    </div>
                ))}
              </dl>

              <details open className="mt-3 rounded-xl border border-blue-200 bg-blue-50/50 px-3 py-2.5">
                <summary className="cursor-pointer rounded-md py-1 text-sm font-bold text-blue-800">상품 정보</summary>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="shrink-0 text-slate-600">주소재</dt><dd className="text-right font-semibold">{request.mainMaterial || "—"}</dd></div>
                  {request.type === "READY" && <div className="flex justify-between gap-3"><dt className="shrink-0 text-slate-600">브랜드</dt><dd className="text-right font-semibold">{request.brandName || "—"}</dd></div>}
                </dl>
                {(request.items ?? []).length > 0 && (
                    <div className="mt-3 border-t border-blue-100 pt-3">
                      <h3 className="text-xs font-bold text-slate-700">옵션별 수량</h3>
                      <ul className="mt-2 space-y-2 text-sm">
                        {request.items.map((option) => (
                            <li key={option.sourcingRequestItemId} className="flex justify-between gap-3">
                              <span className="min-w-0 break-words text-slate-700">{option.optionSummary || "—"}</span>
                              <span className="shrink-0 text-right font-semibold tabular-nums">
                                {option.quantity.toLocaleString("ko-KR")}개
                                {option.sampleQuantity != null && <span className="block text-xs text-blue-800">샘플 {option.sampleQuantity.toLocaleString("ko-KR")}개</span>}
                              </span>
                            </li>
                        ))}
                      </ul>
                    </div>
                )}
              </details>

              {request.detail && (
                  <div className="mt-5">
                    <h3 className="text-sm font-bold text-slate-950">요청 상세</h3>
                    <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{request.detail}</p>
                  </div>
              )}
              {request.refUrl && (
                  <div className="mt-5">
                    <h3 className="text-sm font-bold text-slate-950">레퍼런스 URL</h3>
                    <a href={request.refUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all text-sm text-blue-700 underline underline-offset-2">{request.refUrl}</a>
                  </div>
              )}
              {(request.files ?? []).length > 0 && (
                  <div className="mt-5">
                    <h3 className="text-sm font-bold text-slate-950">첨부 파일 {request.files.length}건</h3>
                    <ul className="mt-2 space-y-1.5">
                      {request.files.map((file) => (
                          <li key={file.sourcingRequestFileId}>
                            <a href={file.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs hover:border-blue-200 hover:text-blue-800">
                              <FileText size={14} className="shrink-0 text-blue-700" aria-hidden="true" />
                              <span className="min-w-0 flex-1 truncate">{file.fileName}</span>
                              <span className="shrink-0 text-slate-600">{file.fileType === "WORK_FILE" ? "작업지시서" : "참고 이미지"}</span>
                            </a>
                          </li>
                      ))}
                    </ul>
                  </div>
              )}
            </aside>
          </div>

          {showWithdraw && (
              <WithdrawConfirmModal
                  onClose={() => setShowWithdraw(false)}
                  onConfirm={handleWithdraw}
                  isLoading={withdrawing}
              />
          )}

          {pendingAction && (
              <QuoteActionConfirmModal
                  action={pendingAction}
                  onClose={() => setPendingAction(null)}
                  onConfirm={() => executeQuoteAction(pendingAction.quoteId, pendingAction.status)}
                  isLoading={actionQuoteId === pendingAction.quoteId}
              />
          )}
        </main>
      </div>
  );
}
