import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, ArrowRight, Building2, PackageSearch, Search, ShieldCheck, Store } from "lucide-react";
import api from "@/api/axios";

interface ProductSummary {
  productId: number;
  productName: string;
  brandId: number;
  brandName: string;
  categoryName: string;
  unitPrice: number;
  moq: number;
  sampleAvailable: boolean;
  mainImageUrl: string | null;
}

export function SupplierDirectory() {
  const { brandId } = useParams<{ brandId: string }>();
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    api.get<ProductSummary[]>("/products")
      .then((data) => { if (active) setProducts(data); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const brands = useMemo(() => {
    const map = new Map<number, { id: number; name: string; products: ProductSummary[] }>();
    products.forEach((product) => {
      const brand = map.get(product.brandId) ?? { id: product.brandId, name: product.brandName, products: [] };
      brand.products.push(product);
      map.set(product.brandId, brand);
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  }, [products]);

  const selectedBrand = brands.find((brand) => String(brand.id) === brandId);
  const filteredBrands = brands.filter((brand) => brand.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  if (brandId) {
    return (
      <main className="min-h-[70vh] bg-slate-50 px-4 py-10 text-slate-900 sm:px-8" aria-busy={loading}>
        <div className="mx-auto max-w-6xl">
          <Link to="/suppliers" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700"><ArrowLeft size={16} /> 공급업체 둘러보기</Link>
          {loading ? <LoadingState /> : loadError ? <ErrorState /> : !selectedBrand ? <EmptyState title="브랜드를 찾을 수 없습니다" detail="상품 목록에서 다시 선택해 주세요." /> : (
            <>
              <section className="mb-8 rounded-3xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-7 sm:p-10">
                <div className="flex flex-wrap items-start justify-between gap-5">
                  <div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-800"><ShieldCheck size={14} /> 상품 등록 브랜드</span>
                    <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">{selectedBrand.name}</h1>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">현재 StyleHub에 등록된 상품을 기준으로 브랜드와 도매 상품을 둘러볼 수 있습니다.</p>
                  </div>
                  <div className="rounded-2xl border border-blue-100 bg-white/80 px-5 py-4 text-sm text-slate-600"><PackageSearch className="mb-2 text-blue-700" size={21} /><strong className="block text-xl text-slate-950">{selectedBrand.products.length}</strong>등록 상품</div>
                </div>
              </section>
              <ProductGrid products={selectedBrand.products} />
            </>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-10 text-slate-900 sm:px-8" aria-busy={loading}>
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold tracking-[0.18em] text-blue-700">STYLEHUB PARTNERS</span>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">공급업체 둘러보기</h1>
            <p className="mt-3 text-sm text-slate-600">등록된 브랜드와 도매 상품을 확인하고 원하는 공급처를 찾아보세요.</p>
          </div>
          <label className="flex h-12 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 sm:max-w-sm">
            <Search size={18} className="shrink-0 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="브랜드 검색" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
          </label>
        </header>
        {loading ? <LoadingState /> : loadError ? <ErrorState /> : brands.length === 0 ? <EmptyState title="등록된 공급업체가 없습니다" detail="상품이 등록되면 이곳에서 브랜드를 확인할 수 있습니다." /> : filteredBrands.length === 0 ? <EmptyState title="검색 결과가 없습니다" detail="다른 브랜드 이름으로 검색해 주세요." /> : (
          <>
            <div className="mb-5 flex items-center justify-between text-sm text-slate-500"><span>브랜드 <strong className="text-slate-900">{filteredBrands.length}</strong></span><span>등록 상품 기준</span></div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredBrands.map((brand) => {
                const lead = brand.products[0];
                return <Link key={brand.id} to={`/suppliers/${brand.id}`} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5">
                  <div className="relative aspect-[16/8] bg-slate-100">
                    {lead.mainImageUrl ? <img src={lead.mainImageUrl} alt={lead.productName} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : <div className="grid h-full place-items-center text-slate-300"><Store size={42} /></div>}
                    <span className="absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm">{brand.products.length}개 상품</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-5">
                    <div className="min-w-0"><div className="flex items-center gap-2"><Building2 size={17} className="shrink-0 text-blue-700" /><h2 className="truncate text-lg font-bold">{brand.name}</h2></div><p className="mt-2 truncate text-sm text-slate-500">{[...new Set(brand.products.map((p) => p.categoryName))].slice(0, 3).join(" · ")}</p></div>
                    <ArrowRight size={19} className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-700" />
                  </div>
                </Link>;
              })}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function ProductGrid({ products }: { products: ProductSummary[] }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{products.map((product) => <Link key={product.productId} to={`/products/${product.productId}`} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5">
    <div className="aspect-[4/5] bg-slate-100">{product.mainImageUrl ? <img src={product.mainImageUrl} alt={product.productName} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : <div className="grid h-full place-items-center text-slate-300"><PackageSearch size={36} /></div>}</div>
    <div className="p-4"><p className="text-xs font-medium text-slate-500">{product.categoryName}</p><h3 className="mt-1 truncate text-sm font-bold text-slate-900">{product.productName}</h3><p className="mt-3 text-lg font-black text-slate-950">₩{product.unitPrice.toLocaleString()} <span className="text-xs font-medium text-slate-500">/개</span></p><div className="mt-2 flex items-center justify-between text-xs text-slate-500"><span>최소 {product.moq.toLocaleString()}개</span>{product.sampleAvailable && <span className="rounded-full bg-blue-50 px-2 py-1 font-semibold text-blue-700">샘플 가능</span>}</div></div>
  </Link>)}</div>;
}

function LoadingState() {
  return <div className="grid min-h-64 place-items-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500"><span className="animate-pulse">상품 정보를 불러오는 중입니다…</span></div>;
}

function ErrorState() {
  return <EmptyState title="상품 정보를 불러오지 못했습니다" detail="잠시 후 다시 시도해 주세요." />;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="grid min-h-64 place-items-center rounded-2xl border border-slate-200 bg-white px-6 text-center"><div><PackageSearch size={32} className="mx-auto text-slate-400" /><h2 className="mt-4 text-lg font-bold text-slate-900">{title}</h2><p className="mt-2 text-sm text-slate-500">{detail}</p><Link to="/products" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">상품 둘러보기 <ArrowRight size={16} /></Link></div></div>;
}
