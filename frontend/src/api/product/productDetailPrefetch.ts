import api from "@/api/axios";

// 상세 조회는 조회수를 올리므로 마우스를 올릴 때가 아니라 누를 때만 미리 부른다
const PREFETCH_TTL_MS = 5000;
const PRODUCT_LINK = /^\/products\/(\d+)$/;

const pending = new Map<string, {promise: Promise<unknown>; at: number}>();

export function loadProductDetailPage() {
    return import("@/pages/product/ProductDetail");
}

export function prefetchProductDetail(id: string) {
    const cached = pending.get(id);
    if (cached && Date.now() - cached.at < PREFETCH_TTL_MS) return;
    const promise = api.get(`/products/${id}`);
    promise.catch(() => pending.delete(id));
    pending.set(id, {promise, at: Date.now()});
}

// 미리 받아 둔 요청이 있으면 한 번만 넘겨주고, 없으면 새로 부른다
export function takeProductDetail(id: string): Promise<any> {
    const cached = pending.get(id);
    pending.delete(id);
    if (cached && Date.now() - cached.at < PREFETCH_TTL_MS) return cached.promise;
    return api.get(`/products/${id}`);
}

// 화면 어디서든 상품 상세 링크를 누르면 링크 이동보다 먼저 조회를 시작한다
export function installProductLinkPrefetch() {
    const onPointerDown = (event: PointerEvent) => {
        if (event.button !== 0) return;
        const link = (event.target as Element | null)?.closest?.("a[href]");
        const href = link?.getAttribute("href");
        const match = href ? PRODUCT_LINK.exec(href) : null;
        if (match) prefetchProductDetail(match[1]);
    };
    document.addEventListener("pointerdown", onPointerDown, {capture: true});

    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(() => { void loadProductDetailPage(); });

    return () => document.removeEventListener("pointerdown", onPointerDown, {capture: true});
}
