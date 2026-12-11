import { useState } from "react";
import { useSearchParams, Link } from "react-router";
import { Package, Plane, Ship, Zap, CheckCircle2, Clock, ArrowLeft, Weight, Ruler, MapPin, RefreshCw, XCircle } from "lucide-react";

type Quote = {
  id: string;
  type: "air" | "sea" | "express";
  carrier: string;
  fee: number;
  currency: string;
  estimatedDays: string;
  status: "PENDING" | "ACCEPTED";
  icon: typeof Plane;
};

const initialQuotes: Quote[] = [
  {
    id: "AIR-001",
    type: "air",
    carrier: "DHL",
    fee: 320,
    currency: "USD",
    estimatedDays: "3–5 days",
    status: "PENDING",
    icon: Plane,
  },
  {
    id: "SEA-001",
    type: "sea",
    carrier: "HMM",
    fee: 95,
    currency: "USD",
    estimatedDays: "25–30 days",
    status: "PENDING",
    icon: Ship,
  },
  {
    id: "EXP-001",
    type: "express",
    carrier: "FedEx",
    fee: 450,
    currency: "USD",
    estimatedDays: "1–2 days",
    status: "PENDING",
    icon: Zap,
  },
];

const typeConfig = {
  air: {
    label: "항공 운송",
    iconTone: "bg-blue-50 text-blue-700",
  },
  sea: {
    label: "해상 운송",
    iconTone: "bg-slate-100 text-slate-700",
  },
  express: {
    label: "특급 배송",
    iconTone: "bg-indigo-50 text-indigo-700",
  },
};

const orderData: Record<string, any> = {
  "ORD-2024-KR-0524": {
    id: "ORD-2024-KR-0524",
    seller: "코스메틱랩",
    product: "비타민C 세럼 30mL",
    quantity: "2,000개",
    destination: "미국, 뉴욕",
    warehouseCode: "WH-KR-001",
    actualWeight: "45.5",
    boxDimensions: { width: "60", height: "40", depth: "35" },
    volumeWeight: "16.8",
  },
  "ORD-2024-KR-0518": {
    id: "ORD-2024-KR-0518",
    seller: "뷰티팩토리",
    product: "시트 마스크 세트",
    quantity: "10,000개",
    destination: "캐나다, 토론토",
    warehouseCode: "WH-KR-002",
    actualWeight: "125.0",
    boxDimensions: { width: "80", height: "60", depth: "50" },
    volumeWeight: "48.0",
  },
  "ORD-2024-KR-0501": {
    id: "ORD-2024-KR-0501",
    seller: "메이크업프로",
    product: "쿠션 파운데이션",
    quantity: "2,500개",
    destination: "일본, 도쿄",
    warehouseCode: "WH-KR-003",
    actualWeight: "62.0",
    boxDimensions: { width: "50", height: "40", depth: "30" },
    volumeWeight: "12.0",
  },
};

export function BuyerShippingQuotes() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId") || "ORD-2024-KR-0524";
  const order = orderData[orderId] || orderData["ORD-2024-KR-0524"];
  const [quotes, setQuotes] = useState<Quote[]>(initialQuotes);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [trackingNo, setTrackingNo] = useState("");
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setTrackingNo("");
  };

  const handleConfirm = () => {
    if (!selectedId || !trackingNo) {
      alert("운송장 번호를 입력해주세요");
      return;
    }

    setQuotes((prev) =>
      prev.map((q) =>
        q.id === selectedId ? { ...q, status: "ACCEPTED" as const } : q
      )
    );
    alert("배송이 확정되었습니다!");
  };

  const handleReRequest = () => {
    alert("셀러에게 재견적 요청이 발송되었습니다.");
  };

  const handleReject = () => {
    alert("견적서가 거절되었습니다.");
    setShowRejectConfirm(false);
  };

  const selectedQuote = quotes.find((q) => q.id === selectedId);
  const hasAcceptedQuote = quotes.some((q) => q.status === "ACCEPTED");

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        {/* Back Button */}
        <Link
          to="/mypage"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-blue-700"
        >
          <ArrowLeft size={20} />
          <span className="font-medium">마이페이지로 돌아가기</span>
        </Link>

        {/* Header */}
        <div className="mb-7 flex flex-col items-start border-b border-slate-200 pb-6">
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Package size={22} />
          </div>
          <p className="mb-1 text-xs font-bold tracking-[0.14em] text-blue-700">DELIVERY OPTIONS</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">배송 견적 비교</h1>
          <p className="mt-2 text-sm text-slate-500">주문번호 <span className="font-semibold text-slate-700">{order.id}</span></p>
        </div>

        {/* Order Info Card */}
        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <Package size={17} className="text-blue-700" />
            주문 정보
          </h3>
          <div className="grid grid-cols-2 gap-x-5 gap-y-4 text-sm md:grid-cols-4">
            <div>
              <span className="text-xs text-slate-500">공급사</span>
              <div className="mt-1 font-semibold text-slate-900">{order.seller}</div>
            </div>
            <div>
              <span className="text-xs text-slate-500">상품</span>
              <div className="mt-1 font-semibold text-slate-900">{order.product}</div>
            </div>
            <div>
              <span className="text-xs text-slate-500">수량</span>
              <div className="mt-1 font-semibold text-slate-900">{order.quantity}</div>
            </div>
            <div>
              <span className="text-xs text-slate-500">배송지</span>
              <div className="mt-1 font-semibold text-slate-900">{order.destination}</div>
            </div>
          </div>
        </div>

        {/* 화물 정보 (중량, 박스 크기) */}
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="mb-5 flex items-center gap-2 text-sm font-bold text-slate-900">
            <Package size={17} className="text-blue-700" />
            화물 정보 (셀러 제공)
          </h3>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-blue-50 p-2.5">
                <Weight size={19} className="text-blue-700" />
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-0.5">실제 중량</div>
                <div className="font-bold text-gray-800 text-lg">{order.actualWeight} kg</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-blue-50 p-2.5">
                <Ruler size={19} className="text-blue-700" />
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-0.5">부피 중량</div>
                <div className="font-bold text-gray-800 text-lg">{order.volumeWeight} kg</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-blue-50 p-2.5">
                <Ruler size={19} className="text-blue-700" />
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-0.5">박스 크기 (cm)</div>
                <div className="font-mono text-sm text-gray-800">
                  {order.boxDimensions.width} × {order.boxDimensions.height} × {order.boxDimensions.depth}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-blue-50 p-2.5">
                <MapPin size={19} className="text-blue-700" />
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-0.5">출고 창고</div>
                <div className="font-mono text-sm text-gray-800">{order.warehouseCode}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quote Cards */}
        <div className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          {quotes.map((quote) => {
            const config = typeConfig[quote.type];
            const Icon = quote.icon;
            const isSelected = selectedId === quote.id;

            return (
              <div
                key={quote.id}
                className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
                  isSelected ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Card Header */}
                <div className="border-b border-slate-100 px-5 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`rounded-xl p-2.5 ${config.iconTone}`}>
                        <Icon size={21} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{config.label}</h3>
                        <p className="mt-0.5 text-sm text-slate-500">{quote.carrier}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5">
                  {/* Price */}
                  <div className="mb-5">
                    <div className="mb-1 text-3xl font-bold tracking-tight text-slate-950">
                      ${quote.fee}
                      <span className="ml-1 text-base font-semibold text-slate-500">{quote.currency}</span>
                    </div>
                    <p className="text-xs text-slate-500">배송비</p>
                  </div>

                  {/* Delivery Time */}
                  <div className="mb-4 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
                    <Clock size={16} className="text-slate-500" />
                    <span className="text-sm font-semibold text-slate-700">예상 배송 {quote.estimatedDays}</span>
                  </div>

                  {/* Status */}
                  <div className="mb-6 text-center">
                    <span
                      className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        quote.status === "ACCEPTED"
                          ? "border-blue-100 bg-blue-50 text-blue-700"
                          : "border-slate-200 bg-white text-slate-500"
                      }`}
                    >
                      {quote.status === "ACCEPTED" ? "확정됨" : "대기중"}
                    </span>
                  </div>

                  {/* Select Button */}
                  {quote.status === "PENDING" && (
                    <button
                      onClick={() => handleSelect(quote.id)}
                      className={`w-full rounded-lg py-2.5 text-sm font-semibold transition-colors ${
                        isSelected
                          ? "bg-blue-700 text-white hover:bg-blue-800"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isSelected ? "선택됨" : "선택하기"}
                    </button>
                  )}

                  {quote.status === "ACCEPTED" && (
                    <div className="flex items-center justify-center gap-2 text-sm font-semibold text-blue-700">
                      <CheckCircle2 size={20} />
                      배송 확정 완료
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* 재요청 및 거절 버튼 (배송 확정 전에만) */}
        {!hasAcceptedQuote && (
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={handleReRequest}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <RefreshCw size={18} />
              셀러에게 재견적 요청
            </button>
            {showRejectConfirm ? (
              <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
                <button
                  onClick={handleReject}
                  className="flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
                >
                  거절 확정
                </button>
                <button
                  onClick={() => setShowRejectConfirm(false)}
                  className="flex-1 rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowRejectConfirm(true)}
                className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <XCircle size={18} />
                제안 거절
              </button>
            )}
          </div>
        )}

        {/* Tracking Number Input (appears after selection) */}
        {selectedId && selectedQuote && selectedQuote.status === "PENDING" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <h2 className="mb-5 flex items-center gap-3 text-lg font-bold text-slate-900">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                <Package size={20} />
              </div>
              운송장 정보 입력
            </h2>

            <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-1 text-xs text-slate-500">선택한 운송사</p>
                <p className="text-base font-bold text-slate-900">{selectedQuote.carrier}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-1 text-xs text-slate-500">배송비</p>
                <p className="text-base font-bold text-slate-950">
                  ${selectedQuote.fee} {selectedQuote.currency}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-1 text-xs text-slate-500">배송 기간</p>
                <p className="text-base font-bold text-slate-900">{selectedQuote.estimatedDays}</p>
              </div>
            </div>

            <div className="mb-6">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                운송장 번호 (Tracking Number)
              </label>
              <input
                type="text"
                placeholder="운송장 번호를 입력하세요"
                value={trackingNo}
                onChange={(e) => setTrackingNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <button
              onClick={handleConfirm}
              disabled={!trackingNo}
              className={`flex w-full items-center justify-center gap-2 rounded-lg py-3.5 text-sm font-bold transition-colors ${
                trackingNo
                  ? "bg-blue-700 text-white hover:bg-blue-800"
                  : "cursor-not-allowed bg-slate-200 text-slate-400"
              }`}
            >
              <CheckCircle2 size={24} />
              배송 확정하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
