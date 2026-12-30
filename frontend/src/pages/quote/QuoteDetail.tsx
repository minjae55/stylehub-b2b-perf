import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  Download,
  Eye,
  FileSignature,
  FileText,
  FlaskConical,
  LoaderCircle,
  MessageSquareText,
  Package,
  ShieldCheck,
  Truck,
  XCircle,
} from "lucide-react";
import api from "@/api/axios";
import { quoteThemeStyle } from "./quoteTheme";

type QuoteStatus =
  | "SUBMITTED"
  | "REVIEWING"
  | "APPROVED"
  | "REJECTED"
  | "NOT_SELECTED"
  | "NEGOTIATING"
  | "SAMPLE_REQUESTED"
  | "EXPIRED"
  | "SUPERSEDED";

type QuoteItemData = {
  quoteItemId: number;
  optionSummary: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  isSample: boolean;
};

type QuoteData = {
  quoteId: number;
  quoteNo: string;
  sourcingRequestId: number;
  brandName: string;
  productName: string;
  categoryName: string;
  material: string;
  leadTimeDays: number;
  deliveryCompany: string;
  shippingFee: number;
  validUntil: string;
  sampleAvailable: boolean;
  sellerMemo: string;
  subtotalAmount: number;
  totalAmount: number;
  status: QuoteStatus;
  buyerName: string;
  sellerName: string;
  companyName: string;
  submittedAt: string;
  version: number;
  parentQuoteId: number | null;
  previousTotalAmount: number | null;
  previousSubtotalAmount: number | null;
  previousLeadTimeDays: number | null;
  previousShippingFee: number | null;
  canManage: boolean;
  items: QuoteItemData[];
};

const statusConfig: Record<
  QuoteStatus,
  { label: string; className: string; icon: React.ReactNode }
> = {
  SUBMITTED: {
    label: "바이어 검토 대기",
    className: "border-amber-200 bg-amber-50 text-amber-700",
    icon: <Clock3 size={13} />,
  },
  REVIEWING: {
    label: "검토 중",
    className: "border-blue-200 bg-blue-50 text-blue-700",
    icon: <Eye size={13} />,
  },
  APPROVED: {
    label: "채택 완료",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: <CheckCircle2 size={13} />,
  },
  REJECTED: {
    label: "거절됨",
    className: "border-red-200 bg-red-50 text-red-700",
    icon: <XCircle size={13} />,
  },
  NOT_SELECTED: {
    label: "미채택",
    className: "border-slate-200 bg-slate-100 text-slate-600",
    icon: <XCircle size={13} />,
  },
  NEGOTIATING: {
    label: "협의 중",
    className: "border-indigo-200 bg-indigo-50 text-indigo-700",
    icon: <MessageSquareText size={13} />,
  },
  SAMPLE_REQUESTED: {
    label: "샘플 진행",
    className: "border-amber-200 bg-amber-50 text-amber-700",
    icon: <FlaskConical size={13} />,
  },
  EXPIRED: {
    label: "기간 만료",
    className: "border-slate-200 bg-slate-100 text-slate-500",
    icon: <Clock3 size={13} />,
  },
  SUPERSEDED: {
    label: "재견적으로 대체됨",
    className: "border-slate-200 bg-slate-100 text-slate-500",
    icon: <Clock3 size={13} />,
  },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function formatPrice(value: number) {
  return `${value.toLocaleString("ko-KR")}원`;
}

function Change({ before, after, unit }: { before: number | null; after: number; unit: string }) {
  if (before == null) return <span className="text-slate-400">—</span>;
  const diff = after - before;
  if (!diff) return <span className="text-slate-500">변동 없음</span>;
  return <span className={diff < 0 ? "font-bold text-blue-600" : "font-bold text-red-600"}>
    {diff < 0 ? "▼" : "▲"} {Math.abs(diff).toLocaleString("ko-KR")}{unit}
  </span>;
}

function itemQuantity(items: QuoteItemData[]) {
  return items.filter(item => !item.isSample).reduce((sum, item) => sum + item.quantity, 0);
}

function itemAverage(items: QuoteItemData[]) {
  const quantity = itemQuantity(items);
  return quantity ? Math.round(items.filter(item => !item.isSample).reduce((sum, item) => sum + item.totalPrice, 0) / quantity) : 0;
}

// 같은 옵션이 각 견적에서 한 번씩만 등장할 때만 이전 단가를 비교한다.
function previousItemFor(item: QuoteItemData, current: QuoteItemData[], previous: QuoteItemData[]) {
  const same = (candidate: QuoteItemData) => candidate.optionSummary === item.optionSummary && candidate.isSample === item.isSample;
  const matches = previous.filter(same);
  return current.filter(same).length === 1 && matches.length === 1 ? matches[0] : null;
}

async function fetchQuote(quoteId: string) {
  return api.get<QuoteData>(`/quotes/${quoteId}`);
}

export function QuoteDetail({
  role = "buyer",
}: {
  role?: "buyer" | "seller";
}) {
  const { quoteId } = useParams<{ quoteId: string }>();
  const navigate = useNavigate();
  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [previousQuote, setPreviousQuote] = useState<QuoteData | null>(null);
  const [previousLoading, setPreviousLoading] = useState(false);
  const [previousError, setPreviousError] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");

  // 바이어의 견적 채택/거절 (셀러는 이 액션을 사용하지 않는다)
  const [pendingAction, setPendingAction] = useState<
    "APPROVED" | "REJECTED" | null
  >(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusActionError, setStatusActionError] = useState("");
  const [samplePaymentEligibility, setSamplePaymentEligibility] = useState<number | null>(null);
  const [isStartingSamplePayment, setIsStartingSamplePayment] = useState(false);
  const [samplePaymentError, setSamplePaymentError] = useState("");

  // 목록 응답은 재견적 체인에 이미 생성된 샘플 주문까지 조회한다.
  // 상세 응답만으로는 기존 샘플 주문 여부를 알 수 없어 목록과 동일한 조건으로 확인한다.
  useEffect(() => {
    let cancelled = false;
    setSamplePaymentEligibility(null);
    setSamplePaymentError("");
    if (role !== "buyer" || !quote?.canManage || !quote.sampleAvailable ||
        !["SUBMITTED", "SAMPLE_REQUESTED"].includes(quote.status)) return;

    api.get<Array<{
      quoteId: number;
      sourcingRequestId: number;
      status: QuoteStatus;
      sampleOrderStatus: string | null;
    }>>("/buyer/quotes").then((rows) => {
      const current = rows.find(item => item.quoteId === quote.quoteId);
      const groupHasApproved = rows.some(item =>
        item.sourcingRequestId === quote.sourcingRequestId && item.status === "APPROVED"
      );
      const canCreate = current && (
        current.sampleOrderStatus === null ||
        current.sampleOrderStatus === "CANCELED" ||
        current.sampleOrderStatus === "REFUNDED"
      );
      if (!cancelled && canCreate && !groupHasApproved) setSamplePaymentEligibility(quote.quoteId);
    }).catch(() => {
      if (!cancelled) setSamplePaymentError("샘플 결제 가능 여부를 확인하지 못했습니다. 다시 시도해 주세요.");
    });
    return () => { cancelled = true; };
  }, [role, quote?.quoteId, quote?.status, quote?.canManage, quote?.sampleAvailable, quote?.sourcingRequestId]);

  const handleSamplePayment = async () => {
    if (!quote || samplePaymentEligibility !== quote.quoteId || isStartingSamplePayment) return;
    setIsStartingSamplePayment(true);
    setSamplePaymentError("");
    try {
      if (quote.status !== "SAMPLE_REQUESTED") {
        await api.patch(`/quotes/${quote.quoteId}/status`, { status: "SAMPLE_REQUESTED" });
      }
      navigate(`/checkout?type=sample&quoteId=${quote.quoteId}`);
    } catch (error) {
      setSamplePaymentError(error instanceof Error ? error.message : "샘플 결제를 시작하지 못했습니다.");
    } finally {
      setIsStartingSamplePayment(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setQuote(null);
    setPageLoading(true);
    setLoadError("");
    if (!quoteId) {
      setLoadError("유효하지 않은 견적서입니다.");
      setPageLoading(false);
      return;
    }
    fetchQuote(quoteId)
      .then(data => { if (!cancelled) setQuote(data); })
      .catch(error => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "견적 조회에 실패했습니다.");
      })
      .finally(() => { if (!cancelled) setPageLoading(false); });
    return () => { cancelled = true; };
  }, [quoteId]);

  useEffect(() => {
    let cancelled = false;
    setPreviousQuote(null);
    setPreviousError(false);
    setPreviousLoading(false);
    if (quote?.parentQuoteId == null) return;
    setPreviousLoading(true);
    fetchQuote(String(quote.parentQuoteId))
      .then(data => { if (!cancelled) setPreviousQuote(data); })
      .catch(() => { if (!cancelled) setPreviousError(true); })
      .finally(() => { if (!cancelled) setPreviousLoading(false); });
    return () => { cancelled = true; };
  }, [quote?.quoteId, quote?.parentQuoteId]);

  const handlePdf = async (download: boolean) => {
    if (!quote || isPdfLoading) return;

    const previewWindow = download
      ? null
      : window.open("about:blank", "_blank");

    if (!download && !previewWindow) {
      setPdfError("팝업이 차단되어 PDF 미리보기를 열 수 없습니다.");
      return;
    }

    if (previewWindow) previewWindow.opener = null;

    try {
      setIsPdfLoading(true);
      setPdfError("");
      const response = await fetch(`/api/quotes/${quote.quoteId}/pdf`, {
        credentials: "include",
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        throw new Error(
          errorBody?.message || "견적서 PDF를 생성하지 못했습니다.",
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      if (download) {
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `${quote.quoteNo}.pdf`;
        anchor.click();
      } else if (previewWindow) {
        previewWindow.location.href = url;
      }

      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      previewWindow?.close();
      setPdfError(
        error instanceof Error
          ? error.message
          : "견적서 PDF를 생성하지 못했습니다.",
      );
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!pendingAction || !quote || isUpdatingStatus) return;

    try {
      setIsUpdatingStatus(true);
      setStatusActionError("");
      await api.patch(`/quotes/${quote.quoteId}/status`, {
        status: pendingAction,
      });
      setQuote({ ...quote, status: pendingAction });
      setPendingAction(null);
    } catch (error) {
      console.error("견적 상태 변경 실패", error);
      setStatusActionError(
        error instanceof Error
          ? error.message
          : "견적 상태를 변경하지 못했습니다.",
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const backPath = role === "buyer" ? "/buyer/quotes" : "/seller/quotes";

  if (pageLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle size={26} className="animate-spin text-blue-600" />
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Package size={44} className="mx-auto text-slate-300" />
        <h1 className="mt-4 text-xl font-black text-slate-950">
          견적서를 불러올 수 없습니다
        </h1>
        <p className="mt-2 text-sm text-slate-500">{loadError}</p>
        <Link
          to={backPath}
          className="mt-6 inline-flex rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-bold text-white"
        >
          목록으로
        </Link>
      </div>
    );
  }

  const regularItems = quote.items.filter((item) => !item.isSample);
  const sampleItems = quote.items.filter((item) => item.isSample);
  const totalQuantity = itemQuantity(regularItems);
  const averageUnitPrice = itemAverage(regularItems);
  const status = statusConfig[quote.status] ?? statusConfig.SUBMITTED;
  const revision = quote.parentQuoteId != null;
  const previous = previousQuote?.quoteId === quote.parentQuoteId ? previousQuote : null;
  const previousVersion = previous?.version ?? Math.max(1, quote.version - 1);
  const previousTotal = previous?.totalAmount ?? quote.previousTotalAmount ?? null;
  const previousLead = previous?.leadTimeDays ?? quote.previousLeadTimeDays ?? null;
  const comparisonRows = [
    { label: "총 견적 금액", before: previousTotal, after: quote.totalAmount, unit: "원" },
    { label: "상품 금액", before: previous?.subtotalAmount ?? quote.previousSubtotalAmount ?? null, after: quote.subtotalAmount, unit: "원" },
    { label: "배송비", before: previous?.shippingFee ?? quote.previousShippingFee ?? null, after: quote.shippingFee, unit: "원" },
    { label: "평균 단가", before: previous ? itemAverage(previous.items) : null, after: averageUnitPrice, unit: "원" },
    { label: "예상 납기", before: previousLead, after: quote.leadTimeDays, unit: "일" },
    { label: "주문 수량", before: previous ? itemQuantity(previous.items) : null, after: totalQuantity, unit: "벌" },
  ];

  const canRespond =
    role === "buyer"
    && quote.canManage
    && (
      quote.status === "SUBMITTED"
      || quote.status === "SAMPLE_REQUESTED"
      || quote.status === "NEGOTIATING"
    );
  const canOpenNegotiation =
    role === "buyer"
    && quote.canManage
    && (quote.status === "SUBMITTED" || quote.status === "NEGOTIATING");

  // 바이어 견적 목록에서 소싱 요청별로 접혀있던 견적 그룹을 펼친 채 이 견적서로 들어왔을 텐데,
  // "견적 목록"으로 돌아갔을 때 그 그룹이 다시 접혀서 안 보이지 않도록 어느 소싱 요청 그룹이었는지
  // 쿼리 파라미터로 같이 넘겨준다.
  const backPathWithGroup =
    role === "buyer"
      ? `/buyer/quotes?expandedGroup=${quote.sourcingRequestId}`
      : backPath;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6" style={quoteThemeStyle}>
      <main className="mx-auto w-full max-w-[1280px]">
        <Link
          to={backPathWithGroup}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-950"
        >
          <ChevronLeft size={16} />
          견적 목록
        </Link>

        <header className="mb-5 rounded-2xl p-5 text-white sm:p-7" style={{ background: "linear-gradient(115deg, #12305f, #1b468d)" }}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-bold">{status.icon}{status.label}</span>
                <span className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-bold">{quote.version}차 견적</span>
              </div>
              <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{quote.productName}</h1>
              <p className="mt-2 text-xs text-blue-100 sm:text-sm">견적번호 {quote.quoteNo} · {role === "buyer" ? quote.companyName || "공급사" : "바이어 담당자"} · 제출일 {formatDate(quote.submittedAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void handlePdf(false)} disabled={isPdfLoading} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-3 text-sm font-bold text-white hover:bg-white/20 disabled:opacity-50">
                {isPdfLoading ? <LoaderCircle size={15} className="animate-spin" /> : <Eye size={15} />} PDF 미리보기
              </button>
              <button type="button" onClick={() => void handlePdf(true)} disabled={isPdfLoading} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-3 text-sm font-bold text-white hover:bg-white/20 disabled:opacity-50"><Download size={15} /> PDF 저장</button>
            </div>
          </div>
          {revision && <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-white/20 bg-white/10 p-4">
              <p className="text-xs font-bold text-blue-100">{previousVersion}차 견적 총액</p>
              <p className="mt-1 break-words text-2xl font-black tabular-nums sm:text-3xl">{previousTotal == null ? "—" : formatPrice(previousTotal)}</p>
              <p className="mt-1 text-xs text-blue-100">납기 {previousLead == null ? "—" : `${previousLead}일`}</p>
            </div>
            <div className="min-w-0 rounded-lg bg-white p-4 text-[#173b78]">
              <p className="text-xs font-bold text-slate-500">{quote.version}차 견적 총액</p>
              <p className="mt-1 break-words text-2xl font-black tabular-nums sm:text-3xl">{formatPrice(quote.totalAmount)}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold"><Change before={previousTotal} after={quote.totalAmount} unit="원" /><span className="text-slate-500">· 납기 {quote.leadTimeDays}일</span><Change before={previousLead} after={quote.leadTimeDays} unit="일" /></div>
            </div>
          </div>}
        </header>

        {pdfError && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            <AlertCircle size={16} />
            {pdfError}
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {revision && (
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
                  <SectionHeading icon={<FileText size={17} />} title="견적 조건 비교" compact />
                  <Link to={`${backPath}/${quote.parentQuoteId}`} className="text-xs font-bold text-blue-700 hover:underline">{previousVersion}차 견적 보기</Link>
                </div>
                {previousLoading && <p role="status" className="px-5 py-2 text-xs text-slate-500">이전 품목을 불러오는 중...</p>}
                {previousError && <p role="alert" className="px-5 py-2 text-xs text-amber-700">이전 견적 상세를 불러오지 못했습니다. 확인 가능한 조건만 비교합니다.</p>}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[500px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold text-slate-500"><tr><th className="px-5 py-3">비교 항목</th><th className="px-4 py-3">{previousVersion}차 견적</th><th className="bg-blue-50 px-4 py-3 text-blue-700">{quote.version}차 견적</th><th className="px-4 py-3">변경</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {comparisonRows.map(row => <tr key={row.label}>
                        <th scope="row" className="px-5 py-3 font-semibold text-slate-600">{row.label}</th>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">{row.before == null ? "—" : `${row.before.toLocaleString("ko-KR")}${row.unit}`}</td>
                        <td className="whitespace-nowrap bg-blue-50/50 px-4 py-3 font-bold text-blue-700">{row.after.toLocaleString("ko-KR")}{row.unit}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs"><Change before={row.before} after={row.after} unit={row.unit} /></td>
                      </tr>)}
                      <tr><th scope="row" className="px-5 py-3 font-semibold text-slate-600">샘플</th><td className="px-4 py-3 text-slate-600">{previous ? (previous.sampleAvailable ? "제공 가능" : "제공 불가") : "—"}</td><td className="bg-blue-50/50 px-4 py-3 font-bold text-blue-700">{quote.sampleAvailable ? "제공 가능" : "제공 불가"}</td><td className="px-4 py-3 text-xs text-slate-500">{previous ? (previous.sampleAvailable === quote.sampleAvailable ? "변동 없음" : "변경됨") : "—"}</td></tr>
                    </tbody>
                  </table>
                </div>
              </section>
            )}
            {!revision && (
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading icon={<FileText size={17} />} title="견적 개요" />
              <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <Info label="상품명" value={quote.productName} />
                <Info label="브랜드" value={quote.brandName} />
                <Info label="카테고리" value={quote.categoryName} />
                <Info label="소재" value={quote.material} />
                <Info
                  label="예상 출고"
                  value={`${quote.leadTimeDays}일`}
                />
                <Info
                  label="견적 유효일"
                  value={formatDate(quote.validUntil)}
                  emphasized
                />
              </div>
            </section>

            )}
            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
                <SectionHeading
                  icon={<Package size={17} />}
                  title="품목별 견적"
                  compact
                />
                <span className="text-xs font-bold text-slate-500">
                  {regularItems.length}개 옵션 · {totalQuantity.toLocaleString()}벌
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                  <thead className="border-b border-slate-200 text-xs font-bold text-slate-500">
                    <tr>
                      <th className="px-5 py-3">옵션</th>
                      <th className="px-4 py-3 text-right">수량</th>
                      {revision && <th className="px-4 py-3 text-right">{previousVersion}차 단가</th>}
                      <th className="px-4 py-3 text-right">{revision ? `${quote.version}차 단가` : "단가"}</th>
                      <th className="px-5 py-3 text-right">금액</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {regularItems.map((item) => {
                      const prior = previous ? previousItemFor(item, regularItems, previous.items) : null;
                      return <tr key={item.quoteItemId} className="hover:bg-blue-50/60">
                        <td className="px-5 py-4">
                          <p className="text-sm font-black text-slate-900">
                            {item.optionSummary || "옵션 지정 없음"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {quote.productName}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-right text-sm font-bold">
                          {item.quantity.toLocaleString()}벌
                        </td>
                        {revision && <td className="whitespace-nowrap px-4 py-4 text-right text-sm text-slate-500">{prior ? formatPrice(prior.unitPrice) : "—"}</td>}
                        <td className="whitespace-nowrap px-4 py-4 text-right text-sm">
                          <span className={revision ? "font-bold text-blue-700" : ""}>{formatPrice(item.unitPrice)}</span>
                          {revision && prior && <div className="mt-1 text-xs"><Change before={prior.unitPrice} after={item.unitPrice} unit="원" /></div>}
                        </td>
                        <td className="px-5 py-4 text-right text-sm font-black text-blue-700">
                          {formatPrice(item.totalPrice)}
                        </td>
                      </tr>;
                    })}
                    <tr className="bg-slate-50 font-bold text-slate-800"><td className="px-5 py-4 text-sm">상품 금액 합계</td><td className="px-4 py-4 text-right text-sm">{totalQuantity.toLocaleString()}벌</td><td colSpan={revision ? 2 : 1} className="px-4 py-4 text-right text-slate-400">—</td><td className="whitespace-nowrap px-5 py-4 text-right text-sm text-blue-700">{formatPrice(quote.subtotalAmount)}</td></tr>
                  </tbody>
                </table>
              </div>
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <SectionHeading icon={<Truck size={17} />} title="배송 조건" />
                <dl className="mt-5 space-y-4">
                  <DetailRow
                    label="배송사"
                    value={quote.deliveryCompany || "협의 배송"}
                  />
                  <DetailRow
                    label="배송비"
                    value={
                      quote.shippingFee === 0
                        ? "무료"
                        : formatPrice(quote.shippingFee)
                    }
                  />
                  <DetailRow
                    label="예상 출고"
                    value={`${quote.leadTimeDays}일`}
                  />
                </dl>
              </section>

              <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <SectionHeading
                  icon={<FlaskConical size={17} />}
                  title="샘플 제공"
                />
                <div className="mt-5 flex items-center justify-between">
                  <span className="text-sm text-slate-500">제공 상태</span>
                  <span
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                      quote.sampleAvailable
                        ? "border-blue-100 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-slate-100 text-slate-500"
                    }`}
                  >
                    {quote.sampleAvailable ? "제공 가능" : "제공 불가"}
                  </span>
                </div>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  {sampleItems.length > 0 ? (
                    <div className="space-y-3">
                      {sampleItems.map((item) => (
                        <div
                          key={item.quoteItemId}
                          className="flex items-start justify-between gap-3 text-sm"
                        >
                          <div>
                            <p className="font-bold text-slate-800">
                              {item.optionSummary || "샘플"}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {item.quantity}벌
                            </p>
                          </div>
                          <p className="font-black">
                            {formatPrice(item.totalPrice)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      별도 샘플 품목이 없습니다.
                    </p>
                  )}
                </div>
              </section>
            </div>

            {revision && (
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading icon={<FileText size={17} />} title="견적 개요" />
              <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <Info label="상품명" value={quote.productName} />
                <Info label="브랜드" value={quote.brandName} />
                <Info label="카테고리" value={quote.categoryName} />
                <Info label="소재" value={quote.material} />
                <Info
                  label="예상 출고"
                  value={`${quote.leadTimeDays}일`}
                />
                <Info
                  label="견적 유효일"
                  value={formatDate(quote.validUntil)}
                  emphasized
                />
              </div>
            </section>

            )}
            {quote.sellerMemo && (
              <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <SectionHeading
                  icon={<MessageSquareText size={17} />}
                  title="공급업체 메모"
                />
                <p className="mt-4 whitespace-pre-wrap border-l-4 border-blue-600 bg-blue-50 px-4 py-3 text-sm leading-6 text-slate-700">
                  {quote.sellerMemo}
                </p>
              </section>
            )}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-6 lg:col-span-4">
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm">
              <p className="text-sm font-bold text-slate-500">총 견적 금액</p>
              <p className="mt-1 text-3xl font-black text-slate-950">
                {formatPrice(quote.totalAmount)}
              </p>

              {revision && <p className="mt-2 text-xs"><span className="mr-1 text-slate-500">{previousVersion}차 대비</span><Change before={previousTotal} after={quote.totalAmount} unit="원" /></p>}
              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <Metric
                  label="총 수량"
                  value={`${totalQuantity.toLocaleString()}벌`}
                />
                <Metric
                  label="평균 단가"
                  value={formatPrice(averageUnitPrice)}
                />
              </div>

              <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <DarkRow
                  label="상품 금액"
                  value={formatPrice(quote.subtotalAmount)}
                />
                <DarkRow
                  label="배송비"
                  value={formatPrice(quote.shippingFee)}
                />
                <DarkRow label="예상 납기" value={`${quote.leadTimeDays}일`} />
              </dl>
              {(canRespond || (role === "seller" && quote.status === "APPROVED")) && <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                {role === "seller" && quote.status === "APPROVED" && (
                  <Link to={`/seller/contracts/new/${quote.quoteId}`} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 text-sm font-bold text-white hover:bg-blue-800"><FileSignature size={16} /> 계약서 작성</Link>
                )}
            {canRespond && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setPendingAction("APPROVED")}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 text-sm font-black text-white hover:bg-blue-800"
                >
                  <CheckCircle2 size={16} />이 견적 채택하기
                </button>
                {samplePaymentEligibility === quote.quoteId && (
                  <button
                    type="button"
                    disabled={isStartingSamplePayment}
                    onClick={() => void handleSamplePayment()}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white text-xs font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                  >
                    <FlaskConical size={14} /> {isStartingSamplePayment ? "처리 중..." : "샘플 결제"}
                  </button>
                )}
                {samplePaymentError && <p role="alert" className="text-xs text-red-600">{samplePaymentError}</p>}
                <div className="flex gap-2">
                  {canOpenNegotiation && (
                    <Link
                      to="/negotiations"
                      state={{ quoteId: quote.quoteId }}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <MessageSquareText size={14} />
                      협의 요청
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setPendingAction("REJECTED")}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                  >
                    <XCircle size={14} />
                    거절
                  </button>
                </div>
                <p className="text-center text-[11px] leading-5 text-slate-400">
                  채택하면 같은 소싱 요청의 다른 견적은 자동으로 미채택
                  처리됩니다.
                </p>
              </div>
            )}
              </div>}
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                icon={<Building2 size={17} />}
                title={role === "seller" ? "바이어 정보" : "공급 정보"}
              />
              <div className="mt-5 flex items-center gap-3">
                <span className="flex size-13 items-center justify-center rounded-full bg-blue-50 text-sm font-black text-blue-700">
                  {role === "seller" ? "Buyer" : "Seller"}
                </span>
                <div>
                  <p className="text-sm font-black text-slate-900">
                    {role === "seller"
                      ?  "바이어 담당자"
                      : quote.companyName || "공급사"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {role === "seller"
                      ? `소싱 요청 #${quote.sourcingRequestId}`
                      : `담당자 ${quote.sellerName || "-"}`}
                  </p>
                </div>
              </div>
            </section>

            <div className="flex gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
              <ShieldCheck size={20} className="shrink-0 text-blue-700" />
              <div>
                <p className="text-sm font-black text-slate-900">
                  거래 보호 안내
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  계약과 결제 과정은 플랫폼 거래 기록으로 안전하게
                  관리됩니다.
                </p>
              </div>
            </div>

          </aside>
        </div>
      </main>

      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-status-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-full ${
                pendingAction === "APPROVED"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-600"
              }`}
            >
              {pendingAction === "APPROVED" ? (
                <CheckCircle2 size={20} />
              ) : (
                <XCircle size={20} />
              )}
            </div>

            <h2
              id="quote-status-modal-title"
              className="mt-4 text-lg font-black text-slate-950"
            >
              {pendingAction === "APPROVED"
                ? "이 견적을 채택하시겠습니까?"
                : "이 견적을 거절하시겠습니까?"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {pendingAction === "APPROVED"
                ? "채택하면 같은 소싱 요청의 다른 견적은 자동으로 미채택 처리되며, 셀러가 확인 후 계약서를 작성해 전달합니다."
                : "거절한 견적은 다시 채택할 수 없습니다."}
            </p>

            {statusActionError && (
              <p className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                {statusActionError}
              </p>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => {
                  setPendingAction(null);
                  setStatusActionError("");
                }}
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => void handleStatusUpdate()}
                className={`h-10 flex-1 rounded-lg text-sm font-bold text-white disabled:opacity-50 ${
                  pendingAction === "APPROVED" ? "bg-primary" : "bg-red-600"
                }`}
              >
                {isUpdatingStatus
                  ? "처리 중..."
                  : pendingAction === "APPROVED"
                    ? "견적 채택"
                    : "견적 거절"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionHeading({
  icon,
  title,
  compact = false,
}: {
  icon: React.ReactNode;
  title: string;
  compact?: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 ${compact ? "" : "border-b border-slate-100 pb-3"}`}>
      <span className="text-blue-700">{icon}</span>
      <h2 className="text-sm font-black text-slate-950">{title}</h2>
    </div>
  );
}

function Info({
  label,
  value,
  emphasized = false,
}: {
  label: string;
  value?: string | null;
  emphasized?: boolean;
}) {
  return (
    <div>
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p
        className={`mt-1 text-sm font-bold ${
          emphasized ? "text-red-600" : "text-slate-900"
        }`}
      >
        {value || "-"}
      </p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-sm font-black text-slate-900">{value}</dd>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-black text-slate-900">{value}</p>
    </div>
  );
}

function DarkRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-bold text-slate-900">{value}</dd>
    </div>
  );
}
