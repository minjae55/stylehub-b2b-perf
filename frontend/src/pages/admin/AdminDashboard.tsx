import { Link } from "react-router";
import { Shield, FileText, Truck, DollarSign, Users, ShoppingBag, ArrowRight, Package } from "lucide-react";

export function AdminDashboard() {
  const adminMenus = [
    {
      title: "소싱 요청서 관리",
      description: "바이어가 제출한 제품 소싱 요청서를 조회하고 견적을 발송합니다",
      icon: <FileText size={32} />,
      path: "/admin/sourcing-requests",
      color: "from-blue-600 to-blue-700",
      stats: { label: "신규 요청", value: "3건" },
    },
    {
      title: "결제 및 정산 관리",
      description: "결제대금 정산 및 수수료를 조회하고 처리합니다",
      icon: <Truck size={32} />,
      path: "/admin/settlements",
      color: "from-blue-600 to-blue-700",
      stats: { label: "신규 요청", value: "2건" },
    },
    {
      title: "창고 검수 입력",
      description: "창고에 도착한 제품의 실제 수량과 상태를 검수하고 사진을 업로드합니다",
      icon: <Package size={32} />,
      path: null,
      color: "from-blue-600 to-blue-700",
      stats: { label: "검수 대기", value: "4건" },
    },
    {
      title: "결제 및 거래 현황",
      description: "플랫폼 전체 결제 내역, 바이어/셀러 통계를 확인합니다",
      icon: <DollarSign size={32} />,
      path: "/admin/analytics",
      color: "from-blue-600 to-blue-700",
      stats: { label: "이번 달 결제", value: "$142,500" },
    },
  ];

  return (
    <div className="min-h-full bg-slate-50 px-4 py-7 sm:px-6 lg:py-9">
      <div className="mx-auto max-w-7xl space-y-7">
      <header>
        <p className="text-xs font-bold tracking-[0.16em] text-blue-700">STYLEHUB OPERATIONS</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">관리자 대시보드</h1>
        <p className="mt-2 text-sm text-slate-500">플랫폼 운영 현황과 주요 관리 화면을 확인합니다.</p>
      </header>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="bg-blue-50 p-2.5 rounded">
              <FileText size={20} className="text-blue-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground font-mono">5</div>
              <div className="text-xs text-muted-foreground">소싱 요청 (신규)</div>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5">
              <Truck size={20} className="text-blue-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground font-mono">3</div>
              <div className="text-xs text-muted-foreground">운임 견적 (신규)</div>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="bg-blue-50 p-2.5 rounded">
              <Users size={20} className="text-blue-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground font-mono">284</div>
              <div className="text-xs text-muted-foreground">총 바이어</div>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5">
              <ShoppingBag size={20} className="text-blue-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground font-mono">142</div>
              <div className="text-xs text-muted-foreground">총 셀러</div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {adminMenus.map((menu) => {
          const card = (
            <>
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">{menu.icon}</div>
                {menu.path ? (
                  <ArrowRight size={18} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-700" />
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">화면 준비 중</span>
                )}
              </div>
              <h2 className="mb-2 text-lg font-bold text-slate-950">{menu.title}</h2>
              <p className="text-sm leading-6 text-slate-500">{menu.description}</p>
            </div>
            <div className="flex items-center justify-between bg-slate-50/70 p-4 sm:p-5">
              <span className="text-sm text-muted-foreground">{menu.stats.label}</span>
              <span className="text-lg font-bold text-primary font-mono">{menu.stats.value}</span>
            </div>
            </>
          );

          return menu.path ? (
            <Link key={menu.title} to={menu.path} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-blue-200 hover:shadow-sm">
              {card}
            </Link>
          ) : (
            <div key={menu.title} aria-disabled="true" className="overflow-hidden rounded-2xl border border-slate-200 bg-white opacity-80">
              {card}
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
