import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import api from '@/api/axios';
import { ArrowRight, Check, CheckCircle2, ClipboardCheck, Loader2, Package, Store, Truck } from 'lucide-react';

type OrderCompleteLocationState = {
    orderNumbers?: string[];
};

// GET /buyer/orders 목록 응답 중 요약 표시에 필요한 필드만 사용한다.
type BuyerOrderListItem = {
    orderId: number;
    orderNo: string;
    totalAmount: number;
    representativeProductName: string;
    itemCount: number;
    totalQuantity: number;
};

function formatPrice(value: number) {
    return `${value.toLocaleString()}원`;
}

export default function OrderCompletePage() {
    const navigate = useNavigate();
    const location = useLocation();
    const orderNumbers =
        (location.state as OrderCompleteLocationState | null)?.orderNumbers ??
        [];

    const [orders, setOrders] = useState<BuyerOrderListItem[]>([]);
    const [isLoadingSummary, setIsLoadingSummary] = useState(orderNumbers.length > 0);

    useEffect(() => {
        if (orderNumbers.length === 0) return;

        let cancelled = false;

        api.get<BuyerOrderListItem[]>('/buyer/orders')
            .then((allOrders) => {
                if (cancelled) return;
                const matched = allOrders.filter((order) =>
                    orderNumbers.includes(order.orderNo),
                );
                setOrders(matched);
            })
            .catch((error) => {
                console.error('주문 요약 조회 실패', error);
            })
            .finally(() => {
                if (!cancelled) setIsLoadingSummary(false);
            });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const totalPaid = orders.reduce((sum, order) => sum + order.totalAmount, 0);

    return (
        <div className="min-h-[calc(100vh-72px)] bg-[#f6f8fc] px-4 py-10 sm:px-6 sm:py-14">
            <main className="mx-auto max-w-5xl">
                <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_20px_60px_rgba(28,48,82,0.08)]">
                    <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
                        <div className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12">
                            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#416fc6]/10 text-[#416fc6]">
                                <CheckCircle2 size={30} strokeWidth={1.8} />
                            </div>
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#416fc6]">주문 접수 완료</p>
                            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-[2.5rem]">
                                주문이 접수됐어요
                            </h1>
                            <p className="mt-3 max-w-lg text-sm leading-6 text-slate-600 sm:text-base">
                                결제가 완료되었습니다. 판매자가 주문을 확인하면 상품 준비가 시작돼요.
                            </p>

                            {orderNumbers.length > 0 && (
                                <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 text-left">
                                    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3.5 sm:px-5">
                                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                            <Package size={17} className="text-slate-500" /> 주문 내역
                                        </div>
                                        <span className="text-xs font-semibold text-slate-500">{orderNumbers.length}건</span>
                                    </div>

                                    {isLoadingSummary ? (
                                        <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                                            <Loader2 size={16} className="animate-spin" /> 주문 정보를 불러오고 있어요
                                        </div>
                                    ) : (
                                        <>
                                            <ul className="divide-y divide-slate-100">
                                                {orders.map((order) => (
                                                    <li key={order.orderId} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
                                                            <Package size={18} />
                                                        </span>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-sm font-semibold text-slate-900">
                                                                {order.representativeProductName}
                                                                {order.itemCount > 1 && ` 외 ${order.itemCount - 1}건`}
                                                            </p>
                                                            <p className="mt-1 text-xs text-slate-500">
                                                                주문번호 {order.orderNo} <span className="mx-1 text-slate-300">·</span> 총 {order.totalQuantity.toLocaleString()}개
                                                            </p>
                                                        </div>
                                                        <p className="shrink-0 text-sm font-bold text-slate-900">{formatPrice(order.totalAmount)}</p>
                                                    </li>
                                                ))}
                                            </ul>
                                            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-4 py-4 sm:px-5">
                                                <span className="text-sm font-semibold text-slate-600">총 결제 금액</span>
                                                <span className="text-xl font-bold tracking-tight text-slate-950">{formatPrice(totalPaid)}</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        <aside className="border-t border-slate-200 bg-[#f8faff] px-6 py-8 sm:px-10 sm:py-10 lg:border-l lg:border-t-0">
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">다음 진행 단계</p>
                            <ol className="mt-7 space-y-0">
                                <li className="relative flex gap-4 pb-8">
                                    <span className="absolute bottom-0 left-[15px] top-8 w-px bg-slate-200" />
                                    <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#416fc6] text-white"><Check size={16} /></span>
                                    <div className="pt-0.5">
                                        <p className="text-sm font-semibold text-slate-900">결제 완료</p>
                                        <p className="mt-1 text-xs leading-5 text-slate-500">주문이 StyleHub에 접수됐어요</p>
                                    </div>
                                </li>
                                <li className="relative flex gap-4 pb-8">
                                    <span className="absolute bottom-0 left-[15px] top-8 w-px bg-slate-200" />
                                    <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-slate-300 bg-white text-slate-500"><Store size={15} /></span>
                                    <div className="pt-0.5">
                                        <p className="text-sm font-semibold text-slate-800">판매자 확인</p>
                                        <p className="mt-1 text-xs leading-5 text-slate-500">판매자가 수량과 출고 일정을 확인합니다</p>
                                    </div>
                                </li>
                                <li className="flex gap-4">
                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-slate-300 bg-white text-slate-500"><Truck size={15} /></span>
                                    <div className="pt-0.5">
                                        <p className="text-sm font-semibold text-slate-800">출고 및 배송</p>
                                        <p className="mt-1 text-xs leading-5 text-slate-500">진행 상황은 주문 내역에서 확인할 수 있어요</p>
                                    </div>
                                </li>
                            </ol>
                            <div className="mt-9 rounded-2xl border border-[#416fc6]/20 bg-white p-4">
                                <div className="flex gap-3">
                                    <ClipboardCheck size={18} className="mt-0.5 shrink-0 text-[#416fc6]" />
                                    <p className="text-xs leading-5 text-slate-600">주문별 배송 일정과 판매자 안내는 주문 내역에서 확인할 수 있습니다.</p>
                                </div>
                            </div>
                        </aside>
                    </div>

                    <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-6 py-5 sm:flex-row sm:justify-end sm:px-10">
                        <button onClick={() => navigate('/')} className="rounded-xl px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100">
                            쇼핑 계속하기
                        </button>
                        <button onClick={() => navigate('/buyer/orders')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#416fc6] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#355ba5]">
                            주문 내역 확인 <ArrowRight size={16} />
                        </button>
                    </div>
                </section>
            </main>
        </div>
    );
}
