import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock3,
  PackageCheck,
  Search,
} from "lucide-react";

type OrderStatus = "PENDING" | "CONFIRMED" | "PREPARING" | "SHIPPED" | "DELIVERED" | "COMPLETED" | "DISPUTE" | "CANCELED" | "REFUNDED";
type FilterKey = "ALL" | "ACTIVE" | "SHIPPING" | "DONE" | "ISSUE";
type VariantKey = "A" | "B" | "C";

type PreviewOrder = {
  orderNo: string;
  date: string;
  seller: string;
  name: string;
  option: string;
  quantity: number;
  unitPrice: number;
  shippingFee: number;
  paymentMethod: string;
  receiver: string;
  address: string;
  status: OrderStatus;
  image: string;
};

const orders: PreviewOrder[] = [
  { orderNo: "ORD-DEMO-0005", date: "2026.12.14", seller: "ATELIER ROWEN", name: "라운드넥 캐시미어 니트", option: "아이보리 · M 외 2옵션", quantity: 60, unitPrice: 32_000, shippingFee: 0, paymentMethod: "법인카드", receiver: "김예시", address: "서울특별시 강남구 예시로 123", status: "PREPARING", image: "/demo/products/knit-1.jpg" },
  { orderNo: "ORD-DEMO-0004", date: "2026.12.12", seller: "HARU KNIT", name: "스퀘어넥 반팔 니트", option: "아이보리 · FREE", quantity: 40, unitPrice: 19_800, shippingFee: 0, paymentMethod: "법인카드", receiver: "박예시", address: "서울특별시 성동구 패션로 45", status: "SHIPPED", image: "/demo/products/knit-5.jpg" },
  { orderNo: "ORD-DEMO-0003", date: "2026.12.10", seller: "NORD LAB", name: "케이블 니트 스웨터", option: "네이비 · M", quantity: 20, unitPrice: 29_000, shippingFee: 3_000, paymentMethod: "법인카드", receiver: "이예시", address: "경기도 성남시 분당구 샘플로 18", status: "DELIVERED", image: "/demo/products/knit-2.jpg" },
  { orderNo: "ORD-DEMO-0002", date: "2026.12.08", seller: "MONO DAILY", name: "브이넥 니트 가디건", option: "베이지 · S/M/L", quantity: 36, unitPrice: 27_000, shippingFee: 0, paymentMethod: "법인카드", receiver: "최예시", address: "서울특별시 마포구 쇼룸길 72", status: "COMPLETED", image: "/demo/products/knit-3.jpg" },
  { orderNo: "ORD-DEMO-0001", date: "2026.12.06", seller: "SOFT ARCHIVE", name: "터틀넥 울 니트", option: "차콜 · FREE", quantity: 20, unitPrice: 34_000, shippingFee: 0, paymentMethod: "법인카드", receiver: "정예시", address: "서울특별시 중구 샘플로 9", status: "PENDING", image: "/demo/products/knit-4.jpg" },
];

const statusMeta: Record<OrderStatus, { label: string; tone: string }> = {
  PENDING: { label: "결제 대기", tone: "bg-amber-50 text-amber-700 ring-amber-200" },
  CONFIRMED: { label: "주문 확정", tone: "bg-blue-50 text-blue-700 ring-blue-200" },
  PREPARING: { label: "출고 준비", tone: "bg-blue-50 text-blue-700 ring-blue-200" },
  SHIPPED: { label: "배송 중", tone: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  DELIVERED: { label: "배송 완료", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  COMPLETED: { label: "거래 완료", tone: "bg-slate-100 text-slate-600 ring-slate-200" },
  DISPUTE: { label: "이의 제기", tone: "bg-rose-50 text-rose-700 ring-rose-200" },
  CANCELED: { label: "취소", tone: "bg-slate-100 text-slate-500 ring-slate-200" },
  REFUNDED: { label: "환불 완료", tone: "bg-slate-100 text-slate-600 ring-slate-200" },
};

const progressSteps: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "결제 대기" },
  { status: "CONFIRMED", label: "주문 확정" },
  { status: "PREPARING", label: "출고 준비" },
  { status: "SHIPPED", label: "배송 중" },
  { status: "DELIVERED", label: "배송 완료" },
  { status: "COMPLETED", label: "거래 완료" },
];

const filters: { key: FilterKey; label: string }[] = [
  { key: "ALL", label: "전체" },
  { key: "ACTIVE", label: "진행 중" },
  { key: "SHIPPING", label: "배송 중" },
  { key: "DONE", label: "완료" },
  { key: "ISSUE", label: "취소·이슈" },
];

const variants: { key: VariantKey; title: string; subtitle: string }[] = [
  { key: "A", title: "행 펼침형", subtitle: "주문 목록에서 행을 열어 상세 확인" },
  { key: "B", title: "진행 카드형", subtitle: "상태 흐름을 카드마다 한눈에" },
  { key: "C", title: "분할 작업형", subtitle: "목록과 선택한 주문 상세를 나란히" },
];

const formatPrice = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;

function matchesFilter(order: PreviewOrder, filter: FilterKey) {
  if (filter === "ACTIVE") return ["PENDING", "CONFIRMED", "PREPARING"].includes(order.status);
  if (filter === "SHIPPING") return order.status === "SHIPPED";
  if (filter === "DONE") return ["DELIVERED", "COMPLETED"].includes(order.status);
  if (filter === "ISSUE") return ["DISPUTE", "CANCELED", "REFUNDED"].includes(order.status);
  return true;
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${statusMeta[status].tone}`}>{statusMeta[status].label}</span>;
}

function OrderProgress({ status }: { status: OrderStatus }) {
  const current = progressSteps.findIndex((step) => step.status === status);
  if (current < 0) return <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">{statusMeta[status].label}</div>;
  return (
    <div className="grid grid-cols-6 gap-1.5" aria-label={`주문 진행 상태: ${statusMeta[status].label}`}>
      {progressSteps.map((step, index) => (
        <div key={step.status} className="min-w-0">
          <div className={`h-1.5 rounded-full ${index <= current ? "bg-blue-600" : "bg-slate-200"}`} />
          <p className={`mt-2 truncate text-[10px] font-semibold ${index === current ? "text-blue-700" : index < current ? "text-slate-600" : "text-slate-400"}`}>{step.label}</p>
        </div>
      ))}
    </div>
  );
}

function OrderDetailPanel({ order, compact = false }: { order: PreviewOrder; compact?: boolean }) {
  const current = progressSteps.findIndex((step) => step.status === order.status);
  const amount = order.quantity * order.unitPrice;
  return (
    <div className={`rounded-xl border border-slate-200 bg-white ${compact ? "p-4" : "p-5 sm:p-6"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-semibold text-slate-500">{order.orderNo} <span className="mx-1 text-slate-300">·</span> {order.date}</p>
          <h3 className="mt-1.5 text-lg font-bold tracking-tight text-slate-950">{order.seller}</h3>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="mt-5 rounded-xl bg-slate-50 p-4">
        <OrderProgress status={order.status} />
        {current >= 0 && <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-blue-700"><CircleCheck size={15} />{statusMeta[order.status].label} 단계입니다</p>}
      </div>

      <div className="mt-5 flex gap-3 border-b border-slate-100 pb-5">
        <img src={order.image} alt="" className="h-[76px] w-[62px] shrink-0 rounded-lg bg-slate-100 object-cover" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-950">{order.name}</p>
          <p className="mt-1 text-xs text-slate-500">{order.option}</p>
          <p className="mt-2 text-xs font-medium text-slate-600">{order.quantity}개 <span className="px-1 text-slate-300">·</span> {formatPrice(order.unitPrice)} / 개</p>
        </div>
        <p className="shrink-0 self-end text-sm font-bold text-slate-950">{formatPrice(amount)}</p>
      </div>

      <div className="mt-4 space-y-2.5">
        <div className="flex justify-between text-sm"><span className="text-slate-500">상품 금액</span><span className="font-semibold text-slate-800">{formatPrice(amount)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-slate-500">배송비</span><span className="font-semibold text-slate-800">무료</span></div>
        <div className="flex justify-between border-t border-slate-100 pt-3"><span className="text-sm font-bold text-slate-800">결제 금액</span><span className="text-lg font-extrabold text-slate-950">{formatPrice(amount)}</span></div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white">주문 상세 확인 <ChevronRight size={14} /></button>
        {order.status === "PENDING" && <button type="button" className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-600">결제 진행</button>}
        {order.status === "SHIPPED" && <button type="button" className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-600">배송 조회</button>}
        {order.status === "DELIVERED" && <button type="button" className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-blue-700">거래 확정</button>}
      </div>
    </div>
  );
}

export function OrderHistoryDesignPreview() {
  const [variant, setVariant] = useState<VariantKey>("A");
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [selectedNo, setSelectedNo] = useState(orders[0].orderNo);
  const [query, setQuery] = useState("");

  const filteredOrders = useMemo(() => orders.filter((order) => {
    const matchesQuery = `${order.orderNo} ${order.seller} ${order.name}`.toLowerCase().includes(query.toLowerCase());
    return matchesFilter(order, filter) && matchesQuery;
  }), [filter, query]);
  const selectedOrder = orders.find((order) => order.orderNo === selectedNo) ?? orders[0];

  const selectOrder = (order: PreviewOrder) => setSelectedNo(order.orderNo);

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-7 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1320px]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"><span className="size-1.5 rounded-full bg-blue-600" />시안 미리보기 · 예시 주문 데이터</span>
          <span className="text-xs font-medium text-slate-400">주문 API와 결제 동작은 연결되지 않음</span>
        </div>

        <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-blue-600">BUYER WORKSPACE</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">주문 내역</h1>
            <p className="mt-2 text-sm text-slate-500">주문부터 배송 완료까지 한곳에서 확인하세요.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"><PackageCheck size={16} className="text-blue-600" />주문 상태를 눌러 상세 흐름 확인</div>
            <Link to="/preview/orders-existing?demo=orders" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:text-blue-700">기존 화면 비교</Link>
          </div>
        </header>

        <nav className="mb-5 grid gap-2 rounded-2xl border border-slate-200 bg-white p-2 sm:grid-cols-3" aria-label="주문 내역 시안">
          {variants.map((item) => (
            <button key={item.key} type="button" onClick={() => setVariant(item.key)} className={`rounded-xl px-4 py-3 text-left transition ${variant === item.key ? "bg-slate-950 text-white shadow-sm" : "text-slate-700 hover:bg-slate-50"}`}>
              <span className="flex items-center justify-between gap-3"><span className="font-bold">{item.key} · {item.title}</span>{variant === item.key && <Check size={16} />}</span>
              <span className={`mt-1 block text-xs ${variant === item.key ? "text-slate-300" : "text-slate-500"}`}>{item.subtitle}</span>
            </button>
          ))}
        </nav>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_48px_rgba(15,23,42,0.045)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold text-slate-950">{variant}안 · {variants.find((item) => item.key === variant)?.title}</h2><span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500">최근 주문</span></div>
              <p className="mt-1 text-xs text-slate-500">주문 번호와 상품명으로 찾아보세요.</p>
            </div>
            <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-slate-200 px-3 text-slate-400 md:max-w-[300px]">
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="주문 번호, 공급업체, 상품명" className="min-w-0 flex-1 border-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400" />
            </label>
          </div>

          <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-4 sm:px-6">
            {filters.map((item) => (
              <button key={item.key} type="button" onClick={() => setFilter(item.key)} className={`shrink-0 border-b-2 px-3 py-3 text-sm font-semibold transition ${filter === item.key ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-900"}`}>{item.label}</button>
            ))}
          </div>

          {variant === "A" && <InlineRows orders={filteredOrders} selectedNo={selectedNo} onSelect={selectOrder} />}
          {variant === "B" && <OrderCards orders={filteredOrders} selectedNo={selectedNo} onSelect={selectOrder} />}
          {variant === "C" && <SplitWorkspace orders={filteredOrders} selectedOrder={selectedOrder} onSelect={selectOrder} />}
        </section>
        <p className="mt-4 text-center text-xs text-slate-400">상태 단계는 현재 주문 상태값을 기준으로 구성했습니다: 결제 대기 → 주문 확정 → 출고 준비 → 배송 중 → 배송 완료 → 거래 완료</p>
      </div>
    </main>
  );
}

function InlineRows({ orders: visibleOrders, selectedNo, onSelect }: { orders: PreviewOrder[]; selectedNo: string; onSelect: (order: PreviewOrder) => void }) {
  return <div className="divide-y divide-slate-100">
    <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(120px,0.8fr)_130px_120px] gap-3 bg-slate-50 px-6 py-2.5 text-[11px] font-bold text-slate-500 lg:grid"><span>주문 상품</span><span>주문일 · 번호</span><span>상태</span><span className="text-right">금액</span></div>
    {visibleOrders.map((order) => <div key={order.orderNo}>
      <button type="button" onClick={() => onSelect(order)} className="grid w-full grid-cols-1 gap-3 px-4 py-4 text-left transition hover:bg-slate-50 sm:px-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(120px,0.8fr)_130px_120px] lg:items-center">
        <div className="flex min-w-0 items-center gap-3"><img src={order.image} alt="" className="h-14 w-12 shrink-0 rounded-lg bg-slate-100 object-cover" /><span className="min-w-0"><span className="block truncate text-sm font-bold text-slate-900">{order.name}</span><span className="mt-1 block text-xs text-slate-500">{order.seller} <span className="px-1 text-slate-300">·</span> {order.quantity}개</span></span></div>
        <span className="flex items-center gap-1 text-xs text-slate-500 lg:block">{order.date}<span className="mx-1 text-slate-300 lg:hidden">·</span><span className="font-mono lg:mt-1 lg:block">{order.orderNo}</span></span>
        <span><StatusBadge status={order.status} /></span>
        <span className="flex items-center justify-between text-sm font-bold text-slate-950 lg:justify-end">{formatPrice(order.quantity * order.unitPrice)}<ChevronDown size={16} className={`text-slate-400 transition lg:hidden ${selectedNo === order.orderNo ? "rotate-180" : ""}`} /><ChevronRight size={16} className={`hidden text-slate-300 transition lg:block ${selectedNo === order.orderNo ? "rotate-90 text-blue-600" : ""}`} /></span>
      </button>
      {selectedNo === order.orderNo && <div className="bg-slate-50/70 px-4 pb-4 sm:px-6 sm:pb-5"><OrderDetailPanel order={order} compact /></div>}
    </div>)}
    {visibleOrders.length === 0 && <EmptyOrders />}
  </div>;
}

function OrderCards({ orders: visibleOrders, selectedNo, onSelect }: { orders: PreviewOrder[]; selectedNo: string; onSelect: (order: PreviewOrder) => void }) {
  return <div className="space-y-3 bg-slate-50/60 p-4 sm:p-5">
    {visibleOrders.map((order) => <article key={order.orderNo} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button type="button" onClick={() => onSelect(order)} className="w-full p-4 text-left sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="font-mono text-xs font-semibold text-slate-500">{order.date} <span className="px-1 text-slate-300">·</span> {order.orderNo}</span><StatusBadge status={order.status} /></div>
        <div className="mt-4 flex gap-4"><img src={order.image} alt="" className="h-[92px] w-[74px] shrink-0 rounded-lg bg-slate-100 object-cover" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-slate-500">{order.seller}</p><h3 className="mt-1 truncate font-bold text-slate-950">{order.name}</h3><p className="mt-1 text-xs text-slate-500">{order.option}</p><div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"><span className="font-semibold text-slate-700">{order.quantity}개</span><span className="text-slate-300">×</span><span className="text-slate-500">{formatPrice(order.unitPrice)}</span><strong className="ml-auto text-sm text-slate-950">{formatPrice(order.quantity * order.unitPrice)}</strong></div></div></div>
        <div className="mt-5"><OrderProgress status={order.status} /></div>
        <div className="mt-4 flex justify-end"><span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700">{selectedNo === order.orderNo ? "상세 접기" : "상세 보기"}<ChevronDown size={14} className={`transition ${selectedNo === order.orderNo ? "rotate-180" : ""}`} /></span></div>
      </button>
      {selectedNo === order.orderNo && <OrderCardExpanded order={order} />}
    </article>)}
    {visibleOrders.length === 0 && <EmptyOrders />}
  </div>;
}

function OrderCardExpanded({ order }: { order: PreviewOrder }) {
  const subtotal = order.quantity * order.unitPrice;
  const total = subtotal + order.shippingFee;

  return <div className="border-t border-slate-200 bg-[#f8faff] p-4 sm:p-5">
    <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h4 className="text-sm font-bold text-slate-900">주문 요약</h4>
          <span className="text-xs text-slate-500">{order.quantity}개 · 1종</span>
        </div>
        <dl className="mt-3 space-y-2.5 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-slate-500">상품 금액</dt><dd className="font-semibold text-slate-800">{formatPrice(subtotal)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-slate-500">배송비</dt><dd className="font-semibold text-slate-800">{order.shippingFee ? formatPrice(order.shippingFee) : "무료"}</dd></div>
          <div className="flex justify-between gap-4 border-t border-slate-100 pt-3"><dt className="font-bold text-slate-800">최종 금액</dt><dd className="text-lg font-extrabold text-slate-950">{formatPrice(total)}</dd></div>
          <div className="flex justify-between gap-4 pt-1"><dt className="text-slate-500">결제 방식</dt><dd className="font-medium text-slate-700">{order.paymentMethod}</dd></div>
        </dl>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <h4 className="text-sm font-bold text-slate-900">배송 정보</h4>
        <dl className="mt-3 space-y-3 border-t border-slate-100 pt-3 text-sm">
          <div className="flex justify-between gap-4"><dt className="shrink-0 text-slate-500">수령인</dt><dd className="text-right font-semibold text-slate-800">{order.receiver}</dd></div>
          <div><dt className="text-slate-500">배송지</dt><dd className="mt-1.5 leading-6 font-medium text-slate-800">{order.address}</dd></div>
        </dl>
      </section>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-slate-500">주문 상품과 배송 정보를 확인하세요.</p>
      <button type="button" className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white">주문 상세 확인 <ChevronRight size={14} /></button>
    </div>
  </div>;
}

function SplitWorkspace({ orders: visibleOrders, selectedOrder, onSelect }: { orders: PreviewOrder[]; selectedOrder: PreviewOrder; onSelect: (order: PreviewOrder) => void }) {
  const ordersToShow = visibleOrders.length > 0 ? visibleOrders : [];
  const activeSelection = ordersToShow.some((order) => order.orderNo === selectedOrder.orderNo) ? selectedOrder : ordersToShow[0];
  return <div className="grid min-h-[580px] lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.4fr)]">
    <div className="border-b border-slate-100 lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between px-5 py-4"><p className="text-sm font-bold text-slate-700">주문 목록</p><span className="text-xs font-medium text-slate-400">{ordersToShow.length}건</span></div>
      <div className="divide-y divide-slate-100">
        {ordersToShow.map((order) => <button key={order.orderNo} type="button" onClick={() => onSelect(order)} className={`w-full px-5 py-4 text-left transition ${activeSelection?.orderNo === order.orderNo ? "bg-blue-50/70" : "hover:bg-slate-50"}`}>
          <div className="flex items-center justify-between gap-2"><span className="font-mono text-[11px] text-slate-500">{order.orderNo}</span><StatusBadge status={order.status} /></div>
          <p className="mt-2 truncate text-sm font-bold text-slate-950">{order.name}</p>
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-500"><span className="truncate">{order.seller} · {order.date}</span><span className="shrink-0 font-semibold text-slate-700">{formatPrice(order.quantity * order.unitPrice)}</span></div>
        </button>)}
        {ordersToShow.length === 0 && <EmptyOrders />}
      </div>
    </div>
    <div className="bg-slate-50/60 p-4 sm:p-5">{activeSelection ? <OrderDetailPanel order={activeSelection} /> : <div className="grid h-full min-h-64 place-items-center text-sm text-slate-400">상세 내용을 표시할 주문이 없습니다.</div>}</div>
  </div>;
}

function EmptyOrders() {
  return <div className="grid min-h-48 place-items-center px-5 text-center"><div><Clock3 size={22} className="mx-auto text-slate-300" /><p className="mt-3 text-sm font-semibold text-slate-600">조건에 맞는 주문이 없습니다.</p><p className="mt-1 text-xs text-slate-400">다른 상태나 검색어를 선택해 보세요.</p></div></div>;
}
