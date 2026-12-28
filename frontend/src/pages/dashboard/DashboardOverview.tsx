import {useEffect, useId, useState} from "react";
import {Link} from "react-router";
import {ArrowRight, ChevronDown, ClipboardList} from "lucide-react";
import {getNotifications, type NotificationResponse} from "@/api/notification/notification.service";
import type {NotificationLink} from "@/utils/notificationLink";
const initialTradeCount = 8;
const recentNewsCount = 5;

export const formatAmount = (value: number | null | undefined) =>
  value != null && Number.isFinite(value) ? `${value.toLocaleString("ko-KR")}원` : undefined;

export const formatDate = (value: string | null | undefined, label: string) => {
  const date = value?.match(/^\d{4}-(\d{2})-(\d{2})(?:T|$)/);
  return date ? `${label} ${date[1]}.${date[2]}` : undefined;
};

export function formatTradePartner(name: string | null | undefined) {
  const match = name?.match(/^(공급사|바이어 회사) ([1-9]\d*)$/);
  if (!match) return name;

  const id = Number(match[2]);
  if (!Number.isSafeInteger(id)) return name;

  let alias = "";
  for (let value = id; value > 0; value = Math.floor((value - 1) / 26)) {
    alias = String.fromCharCode(65 + ((value - 1) % 26)) + alias;
  }
  return `${match[1] === "공급사" ? "공급사" : "바이어"} ${alias}`;
}

type DashboardTrade = {
  key: string;
  group: string;
  groupTone: string;
  title: string;
  detail: string;
  amount?: string;
  date?: string;
  urgent?: boolean;
  mine?: boolean;
  dueAt?: string | null;
  action: string;
  href: string;
};

const dayMs = 24 * 60 * 60 * 1000;

function dueBadge(dueAt: string | null | undefined) {
  if (!dueAt) return undefined;
  const due = new Date(dueAt);
  if (Number.isNaN(due.getTime())) return undefined;
  const today = new Date();
  const days = Math.round((new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime()
    - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / dayMs);
  if (days < 0) return {label: "기한 지남", tone: "bg-red-50 text-red-700"};
  return {label: days === 0 ? "D-day" : `D-${days}`, tone: days <= 2 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"};
}

// 내 차례인 거래를 먼저, 같은 묶음 안에서는 기한이 가까운 순서로 둔다(기한 없는 거래는 뒤)
function byTurnThenDue(a: DashboardTrade, b: DashboardTrade) {
  const turn = Number(b.mine !== false) - Number(a.mine !== false);
  if (turn) return turn;
  const aDue = a.dueAt ? new Date(a.dueAt).getTime() : Infinity;
  const bDue = b.dueAt ? new Date(b.dueAt).getTime() : Infinity;
  return aDue === bDue ? 0 : aDue < bDue ? -1 : 1;
}

type DashboardMetric = {
  label: string;
  count: number | undefined;
  detail: string;
  href: string;
};

type Props = {
  title: string;
  itemName: string;
  groups: readonly string[];
  trades: DashboardTrade[];
  metrics: DashboardMetric[];
  newsLink?: (item: NotificationResponse) => NotificationLink | undefined;
};

export function DashboardOverview({title, itemName, groups, trades, metrics, newsLink}: Props) {
  const listId = useId();
  const metricsId = useId();
  const [filter, setFilter] = useState("전체");
  const [expanded, setExpanded] = useState(false);
  const [news, setNews] = useState<NotificationResponse[]>([]);
  const [newsStatus, setNewsStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    getNotifications(undefined, recentNewsCount).then(result => {
      if (!active) return;
      setNews((result.items ?? []).slice(0, recentNewsCount));
      setNewsStatus("ready");
    }).catch(() => {
      if (active) setNewsStatus("error");
    });
    return () => { active = false; };
  }, []);

  const splitByTurn = trades.some(t => t.mine === false);
  const filtered = filter === "전체" ? trades : trades.filter(t => t.group === filter);
  const visible = splitByTurn ? [...filtered].sort(byTurnThenDue) : filtered;
  const mineCount = visible.filter(t => t.mine !== false).length;

  const shownTrades = expanded ? visible : visible.slice(0, initialTradeCount);
  const hiddenCount = Math.max(0, visible.length - initialTradeCount);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><ClipboardList size={20} aria-hidden="true"/></span>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-950">{title}</h2>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1" role="group" aria-label={`${itemName} 종류`}>
          {groups.map(group => <button key={group} type="button" aria-pressed={filter === group} onClick={() => { setFilter(group); setExpanded(false); }}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${filter === group ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:bg-white/60"}`}>
            {group} <span className="text-xs">{group === "전체" ? trades.length : trades.filter(t => t.group === group).length}</span>
          </button>)}
        </div>
        <ul id={listId} className="mt-2 divide-y divide-slate-100">
          {shownTrades.map((t, index) => {
            const mine = t.mine !== false;
            const due = dueBadge(t.dueAt);
            const sectionStart = splitByTurn && (index === 0 || (shownTrades[index - 1].mine !== false) !== mine);
            return [
            sectionStart && <li key={`${t.key}-section`} className="flex items-baseline gap-2 pb-1 pt-4 text-xs font-bold text-slate-500">
              {mine ? "내 차례" : "진행 상황"}
              <span className="tabular-nums">{mine ? mineCount : visible.length - mineCount}</span>
              {!mine && <span className="font-medium">상대방 처리를 기다리는 중</span>}
            </li>,
            <li key={t.key}><Link to={t.href} className="group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-4 hover:bg-slate-50 sm:grid-cols-[70px_minmax(0,1fr)_auto]">
            <span className={`w-fit rounded-md px-2 py-1 text-[11px] font-semibold ${t.groupTone}`}>{t.group}</span>
            <div className="min-w-0">
              <h3 className={`truncate text-sm font-bold ${mine ? "text-slate-900" : "text-slate-600"}`}>{t.title}</h3>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-slate-500">
                {t.detail && <span className="break-all">{t.detail}</span>}
                {t.amount && <span className="whitespace-nowrap font-semibold tabular-nums text-slate-800">{t.amount}</span>}
              </p>
            </div>
            <span className="col-start-2 flex flex-col items-end gap-1 sm:col-start-auto">
              <span className={`flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold ${splitByTurn && mine
                ? "rounded-lg bg-blue-600 px-2.5 py-1.5 text-white group-hover:bg-blue-700"
                : "text-slate-700 group-hover:text-blue-700"}`}>
                {t.action}<ArrowRight size={14} aria-hidden="true"/>
              </span>
              <span className="flex items-center gap-1.5">
                {due && <span className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${due.tone}`}>{due.label}</span>}
                {t.date && <span className={`whitespace-nowrap text-[11px] tabular-nums ${t.urgent ? "font-semibold text-amber-800" : "text-slate-500"}`}>{t.date}</span>}
              </span>
            </span>
          </Link></li>,
            ];
          })}
        </ul>
        {hiddenCount > 0 && <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded(value => !value)}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
        >
          {expanded ? `${itemName} 접기` : `${itemName} ${hiddenCount}건 더 보기`}
          <ChevronDown size={15} aria-hidden="true" className={expanded ? "rotate-180" : ""}/>
        </button>}
        {!visible.length && <p className="py-12 text-center text-sm text-slate-500">{title}가 없습니다.</p>}
      </section>
      <div className="grid min-w-0 gap-5 lg:grid-rows-[auto_1fr]">
        <section aria-labelledby={metricsId} className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 id={metricsId} className="text-base font-extrabold text-slate-950">거래 현황</h2>
          <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
            {metrics.map(m => (
              <Link key={m.label} to={m.href} className="min-w-0 bg-slate-50 p-3.5 hover:bg-blue-50">
                <p className="text-xs font-semibold text-slate-600">{m.label}</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-950">
                  {m.count ?? "—"}{m.count != null && <span className="ml-1 text-xs font-medium text-slate-500">건</span>}
                </p>
                <p className="mt-1 text-[11px] leading-4 text-slate-500">{m.detail}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-950">최근 거래 소식</h2>
          {news.length ? <ol className="mt-4 space-y-4 border-l border-slate-200 pl-4">
            {news.map((item, index) => {
              const link = newsLink?.(item);
              const body = <>
                <span className="flex items-center gap-2">
                  {link && <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${link.groupTone}`}>{link.group}</span>}
                  <time dateTime={item.createdAt} className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString("ko-KR", {year: "2-digit", month: "2-digit", day: "2-digit"})}</time>
                </span>
                <p className="mt-1 break-words text-sm leading-6 text-slate-800">{item.message}</p>
              </>;
              return <li key={item.notificationId} className="relative">
                <span aria-hidden="true" className={`absolute -left-[21px] top-1.5 size-2 rounded-full ${index === 0 ? "bg-blue-500" : "bg-slate-300"}`}/>
                {link ? <Link to={link.href} className="-mx-2 block rounded-lg px-2 py-1 hover:bg-slate-50 [&_p]:hover:text-blue-700">{body}</Link> : body}
              </li>;
            })}
          </ol> : <p className="py-8 text-center text-sm text-slate-500">
            {newsStatus === "loading" ? "소식을 불러오는 중입니다." : newsStatus === "error" ? "최근 소식을 불러오지 못했습니다." : "새로운 거래 소식이 없습니다."}
          </p>}
        </section>
      </div>
    </div>
  );
}
