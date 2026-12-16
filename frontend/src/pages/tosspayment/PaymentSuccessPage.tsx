import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router';
import api from '@/api/axios';
import { Check, CheckCircle2, CircleAlert, Clock3, Landmark, Loader2, PackageCheck } from 'lucide-react';


interface VirtualAccountResponse {
    bankCode: string;
    accountNumber: string;
    customerName: string;
    dueDate: string;
}
interface PaymentConfirmResponse {
    paymentKey: string;
    orderId: string;
    status: string; // "DONE" | "WAITING_FOR_DEPOSIT"
    virtualAccount: VirtualAccountResponse | null;
}

const BANK_NAMES: Record<string, string> = {
    "039": "경남은행", "034": "광주은행", "004": "국민은행", "088": "신한은행",
    "020": "우리은행", "081": "하나은행", "003": "기업은행", "011": "농협은행",
    "045": "새마을금고", "048": "신협", "071": "우체국",
};

const formatDepositDeadline = (isoString: string): string => {
    const date = new Date(isoString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${year}년 ${month}월 ${day}일 ${hours}:${minutes}까지`;
}

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // 무한 루프 방지를 위한 상태 관리 플래그
  const [isProcessing, setIsProcessing] = useState(false);
  const [virtualAccount, setVirtualAccount] = useState<VirtualAccountResponse | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const orderId = searchParams.get('orderId');
  const paymentKey = searchParams.get('paymentKey');
  const amount = searchParams.get('amount');

    useEffect(() => {
        if (!orderId || !paymentKey || !amount || isProcessing) return;

        setIsProcessing(true);
        const storedIds = sessionStorage.getItem("pending_order_ids");
        const orderIds = storedIds ? JSON.parse(storedIds) : null;

        api.post<PaymentConfirmResponse>('/v1/payments/confirm', {
            orderId,
            paymentKey,
            amount: Number(amount),
            orderIds
        })
            .then((result) => {
                if (result.status === 'WAITING_FOR_DEPOSIT' && result.virtualAccount) {
                    // 가상계좌 발급 완료 — 입금 안내 화면으로 전환 (페이지 이동 없음)
                    console.log('가상계좌 발급 완료:', result.virtualAccount);
                    sessionStorage.removeItem("pending_order_ids");
                    setVirtualAccount(result.virtualAccount);
                    return;
                }

                // 카드결제 등 즉시 완료된 경우 기존 흐름 그대로
                console.log('결제 성공, 이동 시도:', result);
                sessionStorage.removeItem("pending_order_ids");
                // 완료 페이지에서 간단한 주문 요약을 보여줄 수 있도록 방금 결제된
                // 주문번호(orderNo) 목록을 그대로 넘겨준다 (다건결제 시 여러 건일 수 있음).
                navigate('/payment/ordersuccess', {
                    replace: true,
                    state: { orderNumbers: orderIds },
                });
            })
            .catch((error) => {
                console.error('결제 승인 실패:', error);
                sessionStorage.removeItem("pending_order_ids");
                setConfirmError(error.message ?? '결제 승인에 실패했습니다.');
            });
    }, [orderId, paymentKey, amount, isProcessing, navigate]);

    // 가상계좌 발급 완료 — 입금 안내 화면
    if (virtualAccount) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center bg-[#f7f8fc] px-4 py-10">
              <div className="w-full max-w-md rounded-[24px] border border-slate-200/80 bg-white p-6 text-center shadow-[0_18px_48px_rgba(24,45,84,0.10)] sm:p-8">
                <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#416fc6]/10 text-[#416fc6]"><Landmark size={25} /></div>
                <p className="mb-2 text-[11px] font-extrabold tracking-[0.16em] text-[#416fc6]">PAYMENT INFORMATION</p>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-950">입금 계좌가 발급됐어요</h2>
                <p className="mb-6 mt-2 text-sm text-slate-500">아래 계좌로 입금 기한까지 보내 주세요.</p>

                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 text-left">
                    <div className="flex justify-between gap-4">
                        <span className="text-sm text-slate-500">은행</span>
                        <span className="text-right text-sm font-bold text-slate-900">
                            {BANK_NAMES[virtualAccount.bankCode] ?? virtualAccount.bankCode}
                        </span>
                    </div>
                    <div className="flex justify-between gap-4">
                        <span className="text-sm text-slate-500">계좌번호</span>
                        <span className="text-right font-mono text-sm font-bold text-slate-900">{virtualAccount.accountNumber}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                        <span className="text-sm text-slate-500">예금주</span>
                        <span className="text-right text-sm font-bold text-slate-900">{virtualAccount.customerName}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                        <span className="text-sm text-slate-500">입금기한</span>
                        <span className="text-right text-sm font-bold text-[#416fc6]">{formatDepositDeadline(virtualAccount.dueDate)}</span>
                    </div>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                    입금 확인은 자동으로 처리되며, 완료 시 주문 상태가 갱신됩니다.
                </p>

                <button
                    onClick={() => navigate('/buyer/orders', { replace: true })}
                    className="mt-6 w-full rounded-xl bg-[#416fc6] py-3 text-sm font-bold text-white transition hover:bg-[#355ba5]"
                >
                    주문 내역으로 이동
                </button>
              </div>
            </div>
        );
    }

    if (confirmError) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center bg-[#f7f8fc] px-4 py-10">
              <div className="w-full max-w-md rounded-[24px] border border-slate-200/80 bg-white p-8 text-center shadow-[0_18px_48px_rgba(24,45,84,0.10)]">
                <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-rose-600"><CircleAlert size={25} /></div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-950">결제를 확인하지 못했어요</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">{confirmError}</p>
                <button onClick={() => navigate('/buyer/orders', { replace: true })} className="mt-6 w-full rounded-xl bg-[#416fc6] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#355ba5]">주문 내역 확인</button>
              </div>
            </div>
        );
    }
    return (
      <div className="flex min-h-[calc(100vh-72px)] items-center justify-center bg-[#f6f8fc] px-4 py-10 sm:px-6">
        <section className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_20px_60px_rgba(28,48,82,0.08)]">
          <div className="px-6 py-9 text-center sm:px-12 sm:py-12">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#416fc6]/10 text-[#416fc6]">
              <Loader2 size={30} className="animate-spin" strokeWidth={1.8} />
            </div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#416fc6]">결제 상태 확인</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">결제 결과를 확인하고 있어요</h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
              결제사에서 승인 결과를 확인 중입니다. 확인이 끝나면 주문 완료 화면으로 자동 이동해요.
            </p>
          </div>

          <div className="border-t border-slate-200 bg-[#f8faff] px-6 py-7 sm:px-12">
            <ol className="mx-auto grid max-w-lg grid-cols-3">
              <li className="relative flex flex-col items-center text-center">
                <span className="absolute left-1/2 top-4 h-px w-full bg-[#416fc6]" />
                <span className="relative z-10 grid h-8 w-8 place-items-center rounded-full bg-[#416fc6] text-white"><Check size={16} /></span>
                <span className="mt-3 text-xs font-semibold text-slate-800">결제 요청</span>
                <span className="mt-1 text-[11px] text-slate-500">전달 완료</span>
              </li>
              <li className="relative flex flex-col items-center text-center">
                <span className="absolute left-0 right-1/2 top-4 h-px bg-[#416fc6]" />
                <span className="absolute left-1/2 right-0 top-4 h-px bg-slate-200" />
                <span className="relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 border-[#416fc6] bg-white text-[#416fc6]"><Clock3 size={15} /></span>
                <span className="mt-3 text-xs font-semibold text-slate-900">승인 확인</span>
                <span className="mt-1 text-[11px] text-[#416fc6]">진행 중</span>
              </li>
              <li className="relative flex flex-col items-center text-center">
                <span className="absolute left-0 right-1/2 top-4 h-px bg-slate-200" />
                <span className="relative z-10 grid h-8 w-8 place-items-center rounded-full border border-slate-300 bg-white text-slate-400"><PackageCheck size={15} /></span>
                <span className="mt-3 text-xs font-semibold text-slate-500">주문 완료</span>
                <span className="mt-1 text-[11px] text-slate-400">확인 후 이동</span>
              </li>
            </ol>
            <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#416fc6]/20 bg-white px-4 py-3">
              <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#416fc6]" />
              <p className="text-xs leading-5 text-slate-600">결제사 응답을 확인하고 있어요. 승인이 끝나면 주문 요약과 다음 진행 단계를 안내해 드릴게요.</p>
            </div>
          </div>
        </section>
      </div>
    );
}
