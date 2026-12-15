import {Link} from "react-router";
import {SearchX} from "lucide-react";

export function NotFound() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
            <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto grid size-12 place-items-center rounded-xl bg-blue-50 text-blue-600">
                    <SearchX size={22} aria-hidden="true"/>
                </div>
                <h1 className="mt-5 text-xl font-bold text-slate-950">페이지를 찾을 수 없어요</h1>
                <p className="mt-2 text-sm leading-6 text-slate-600">주소가 바뀌었거나 없는 페이지예요.</p>
                <Link to="/"
                    className="mt-6 inline-block rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                    홈으로 가기
                </Link>
            </section>
        </main>
    );
}
