import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { CircleAlert } from 'lucide-react';

// 토스 결제창에서 실패하거나 사용자가 닫으면 failUrl(/payment/fail?code=&message=&orderId=)로 돌아온다
export default function PaymentFailPage() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const code = searchParams.get('code');
    const canceledByUser = code === 'PAY_PROCESS_CANCELED';
    const message = canceledByUser
        ? '결제를 취소했어요.'
        : searchParams.get('message') ?? '결제를 완료하지 못했어요.';

    useEffect(() => {
        sessionStorage.removeItem('pending_order_ids');
    }, []);

    return (
        <div className="flex min-h-[70vh] items-center justify-center bg-[#f7f8fc] px-4 py-10">
            <div className="w-full max-w-md rounded-[24px] border border-slate-200/80 bg-white p-8 text-center shadow-[0_18px_48px_rgba(24,45,84,0.10)]">
                <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-rose-600"><CircleAlert size={25} /></div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                    {canceledByUser ? '결제가 취소됐어요' : '결제에 실패했어요'}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">{message}</p>
                <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">
                    만들어진 주문은 결제 대기로 남아 있어요. 30분 안에 결제하지 않으면 자동으로 취소되고 재고가 돌아가요.
                </p>
                {code && !canceledByUser && <p className="mt-3 text-[11px] text-slate-400">오류 코드 {code}</p>}
                <div className="mt-6 grid grid-cols-2 gap-2">
                    <button onClick={() => navigate('/', { replace: true })} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">쇼핑 계속하기</button>
                    <button onClick={() => navigate('/buyer/orders', { replace: true })} className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700">주문 내역 확인</button>
                </div>
            </div>
        </div>
    );
}
