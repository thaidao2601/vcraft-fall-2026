import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Page, ProductView, WorkshopView, BatchView } from '@vcraft/contracts';
import { useResource } from '../../ui/hooks';
import { ErrorBox, Loading, Empty, PageTitle, Select, Input, Pager, History } from '../../ui/forms';
import { Photo } from '../../ui/Photo';
import { money } from '../../http';
import { useAuth } from '../identity/Auth';

export function ProductCard({ product: p }: { product: ProductView }) {
  return (
    <article className="product-card">
      <Link className="product-photo" to={`/san-pham/${p.id}`}>
        <Photo id={p.photoIds[0]} alt={p.name} />
      </Link>
      <div className="product-info">
        <span className="eyebrow">{p.category.name}</span>
        <h3>
          <Link to={`/san-pham/${p.id}`}>{p.name}</Link>
        </h3>
        <p className="muted">{p.workshop.profile?.name}</p>
        <span className="product-price">{money(p.unitPriceVnd)}</span>
      </div>
    </article>
  );
}
export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const result = useResource<Page<ProductView>>(`/api/products?${params}`);
  const categories = useResource<{ id: string; name: string }[]>('/api/categories');
  const workshops = useResource<WorkshopView[]>('/api/workshops');
  const change = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    value ? next.set(name, value) : next.delete(name);
    if (name !== 'page') next.delete('page');
    setParams(next);
  };
  return (
    <div className="container">
      <PageTitle eyebrow="TỪ ĐÔI BÀN TAY NGHỆ NHÂN" title="Những dáng hình của đất">
        <p>Mỗi món gốm mang một nét riêng. Tìm sản phẩm và người làm nên nó.</p>
      </PageTitle>
      <div className="filters">
        <Input
          label="Tìm sản phẩm"
          placeholder="Cốc, bình, men…"
          value={params.get('q') ?? ''}
          onChange={(e) => change('q', e.target.value)}
        />
        <Select
          label="Phân loại"
          value={params.get('categoryId') ?? ''}
          onChange={(e) => change('categoryId', e.target.value)}
        >
          <option value="">Tất cả phân loại</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label="Xưởng"
          value={params.get('workshopId') ?? ''}
          onChange={(e) => change('workshopId', e.target.value)}
        >
          <option value="">Tất cả xưởng</option>
          {workshops.data?.map((w) => (
            <option key={w.id} value={w.id}>
              {w.profile?.name}
            </option>
          ))}
        </Select>
      </div>
      <ErrorBox error={result.error || categories.error || workshops.error} />
      {result.loading ? (
        <Loading />
      ) : (
        result.data && (
          <>
            {result.data.items.length ? (
              <div className="product-grid">
                {result.data.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <Empty>Chưa có sản phẩm phù hợp bộ lọc.</Empty>
            )}
            <Pager
              page={result.data.page}
              hasMore={result.data.hasMore}
              onChange={(p) => change('page', String(p))}
            />
          </>
        )
      )}
    </div>
  );
}
export function ProductPage() {
  const { id } = useParams();
  const result = useResource<ProductView>(`/api/products/${id}`);
  const { actor } = useAuth();
  const p = result.data;
  if (result.loading) return <Loading />;
  return (
    <div className="container">
      <ErrorBox error={result.error} />
      {p && (
        <>
          <Link className="back-link" to="/san-pham">
            ← Các sản phẩm
          </Link>
          <div className="product-detail">
            <div className="gallery">
              {p.photoIds.map((id, i) => (
                <Photo key={id} id={id} alt={`${p.name}, ảnh ${i + 1}`} hero={i === 0} />
              ))}
            </div>
            <div className="product-description">
              <span className="eyebrow">{p.category.name}</span>
              <h1>{p.name}</h1>
              <Link className="artisan-link" to={`/xuong/${p.workshopId}`}>
                {p.workshop.profile?.name} ↗
              </Link>
              <p className="large-price">{money(p.unitPriceVnd)}</p>
              <p className="prose">{p.description}</p>
              <Link className="button" to={`/yeu-cau/moi?productId=${p.id}`}>
                Yêu cầu báo giá theo mẫu ↗
              </Link>
              <p className="muted">
                Giá niêm yết để tham khảo. Xưởng chào giá riêng theo số lượng và quy cách bạn đặt.
              </p>
            </div>
          </div>
          <ProductBatches productId={p.id} />
          {actor && (actor.role === 'ADMIN' || actor.workshopId === p.workshopId) && (
            <History items={p.history} />
          )}
        </>
      )}
    </div>
  );
}

function ProductBatches({ productId }: { productId: string }) {
  const [page, setPage] = useState(1);
  const r = useResource<Page<BatchView>>(`/api/products/${productId}/batches?page=${page}`);
  return (
    <section className="section">
      <h2>Nhật ký các lô sản xuất</h2>
      <p>Mỗi lô có hành trình và mã QR riêng. Chọn một lô để xem các mốc cùng ảnh minh chứng.</p>
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : (
        r.data && (
          <>
            <div className="panel">
              {r.data.items.map((b) => (
                <Link className="request-row" to={`/truy-xuat/${b.publicCode}`} key={b.id}>
                  <div>
                    <h3>{b.name}</h3>
                    <p>
                      {b.quantity.toLocaleString('vi-VN')} sản phẩm · {b.milestones.length} mốc sản
                      xuất
                    </p>
                  </div>
                  <span>↗</span>
                </Link>
              ))}
              {!r.data.items.length && <Empty>Xưởng chưa công bố lô của sản phẩm này.</Empty>}
            </div>
            <Pager page={page} hasMore={r.data.hasMore} onChange={setPage} />
          </>
        )
      )}
    </section>
  );
}
