import {useEffect} from "react";
import {Outlet, useLocation, useNavigationType, useRouteError} from "react-router";
import {RefreshCw} from "lucide-react";

const recoveryKey = "stylehub:chunk-recovery";

function isModuleLoadError(error: unknown): boolean {
    const message = error instanceof Error
        ? error.message
        : typeof error === "string" ? error : "";
    return /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|failed to load module script/i.test(message);
}

export function RouteRecoveryLayout() {
    const location = useLocation();
    const navigationType = useNavigationType();

    // 다른 페이지로 가면 맨 위에서 시작한다. 탭처럼 검색값만 바뀌거나 뒤로 가기(POP)면 위치를 그대로 둔다.
    useEffect(() => {
        if (navigationType !== "POP") window.scrollTo(0, 0);
    }, [location.pathname]);

    useEffect(() => {
        // 정상 화면이 렌더링되면 다음 배포 오류에 다시 복구할 수 있게 합니다.
        try {
            sessionStorage.removeItem(recoveryKey);
        } catch {
            // 저장소를 사용할 수 없는 환경에서도 화면은 계속 표시합니다.
        }
    }, [location.key]);

    return <Outlet/>;
}

export function RouteErrorBoundary() {
    const error = useRouteError();

    useEffect(() => {
        if (!isModuleLoadError(error)) return;

        try {
            const target = window.location.pathname + window.location.search;
            if (sessionStorage.getItem(recoveryKey) === target) return;
            sessionStorage.setItem(recoveryKey, target);
            window.location.reload();
        } catch {
            // 재시도 여부를 저장할 수 없으면 자동 새로고침을 하지 않습니다.
        }
    }, [error]);

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
            <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto grid size-12 place-items-center rounded-xl bg-blue-50 text-blue-600">
                    <RefreshCw size={22} aria-hidden="true"/>
                </div>
                <h1 className="mt-5 text-xl font-bold text-slate-950">화면을 불러오지 못했어요</h1>
                <p className="mt-2 text-sm leading-6 text-slate-600">잠시 후 새로고침해 다시 시도해 주세요.</p>
                <button type="button" onClick={() => window.location.reload()}
                    className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                    새로고침
                </button>
            </section>
        </main>
    );
}
