import {Link} from "react-router";
import {ArrowRight, CheckCircle} from "lucide-react";

export function RegisterSuccess() {
    return (
        <div className="mx-auto max-w-xl rounded-3xl border border-border bg-white px-6 py-10 text-center shadow-sm sm:px-10 sm:py-14">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50">
                <CheckCircle size={32} className="text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-2">가입 신청이 완료되었습니다</h2>
            <p className="text-muted-foreground mb-2 max-w-md mx-auto">
                가입 상태가 <strong>검토 중(PENDING)</strong>으로 처리되었습니다.<br />
                담당자 확인 후 승인 완료 이메일을 발송해 드립니다.
            </p>
            <p className="text-xs text-muted-foreground mb-8">
                승인 완료 후 모든 서비스를 이용하실 수 있습니다. (영업일 기준 1~2일 소요)
            </p>
            <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-sm text-white transition-colors hover:bg-blue-700"
            >
                홈으로 돌아가기 <ArrowRight size={16} />
            </Link>
        </div>
    );
}
