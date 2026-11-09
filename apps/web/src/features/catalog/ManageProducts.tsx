import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Page, ProductView } from '@vcraft/contracts';
import { useAuth } from '../identity/Auth';
import { useResource } from '../../ui/hooks';
import { api, collectImages, field, money } from '../../http';
import {
  ActionForm,
  Input,
  Textarea,
  Select,
  ImageFields,
  PageTitle,
  ErrorBox,
  Loading,
  Empty,
  History,
  Pager,
} from '../../ui/forms';
import { Photo } from '../../ui/Photo';
import { InspectionForm } from '../../ui/InspectionForm';

export function ProductManager() {
  const { actor } = useAuth();
  const [page, setPage] = useState(1);
  const [selected, select] = useState<string | null>(null);
  const r = useResource<Page<ProductView>>(`/api/products/mine?page=${page}`);
  const detail = useResource<ProductView>(selected ? `/api/products/${selected}` : null);
  const cats = useResource<{ id: string; name: string }[]>('/api/categories');
  const p = detail.data;
  return (
    <>
      <PageTitle title={actor?.role === 'ADMIN' ? 'Kiểm tra sản phẩm' : 'Sản phẩm của xưởng'} />
      <ErrorBox error={r.error || detail.error} />
      {actor?.role === 'ARTISAN' && (
        <section className="panel">
          <h2>{p ? `Sửa: ${p.name}` : 'Đăng sản phẩm'}</h2>
          <ActionForm
            key={p ? `${p.id}-${p.version}` : 'new'}
            onSave={async (f) => {
              const body = {
                name: field(f, 'name'),
                description: field(f, 'description'),
                categoryId: field(f, 'categoryId'),
                unitPriceVnd: field(f, 'unitPriceVnd'),
                photoIds: await collectImages(f, 'photos'),
                isListed: f.get('isListed') === 'on',
                ...(p ? { expectedVersion: p.version } : {}),
              };
              await api(p ? `/api/products/${p.id}` : '/api/products', {
                method: p ? 'PUT' : 'POST',
                body,
              });
              select(null);
              r.reload();
            }}
            reset={!p}
          >
            <div className="form-grid">
              <Input label="Tên sản phẩm" name="name" defaultValue={p?.name} required />
              <Select
                label="Phân loại"
                name="categoryId"
                defaultValue={p?.categoryId ?? ''}
                required
              >
                <option value="" disabled>
                  Chọn phân loại
                </option>
                {cats.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Input
                label="Giá niêm yết (VND)"
                name="unitPriceVnd"
                inputMode="numeric"
                pattern="[1-9][0-9]{0,11}"
                defaultValue={p?.unitPriceVnd}
                required
              />
            </div>
            <Textarea
              label="Câu chuyện & mô tả sản phẩm"
              name="description"
              defaultValue={p?.description}
              required
            />
            <ImageFields existing={p?.photoIds} />
            <label className="check">
              <input type="checkbox" name="isListed" defaultChecked={p?.isListed ?? true} />
              Đang trưng bày
            </label>
            <div className="button-row">
              <button className="button">{p ? 'Lưu thay đổi' : 'Đăng sản phẩm'}</button>
              {p && (
                <button className="button secondary" type="button" onClick={() => select(null)}>
                  Đăng món mới
                </button>
              )}
            </div>
          </ActionForm>
        </section>
      )}
      {actor?.role === 'ADMIN' && p && (
        <section className="panel">
          <h2>
            {p.name} · {p.workshop.profile?.name}
          </h2>
          <p>{p.description}</p>
          <InspectionForm path={`/api/products/${p.id}/inspect`} onDone={detail.reload} />
          <History items={p.history} />
        </section>
      )}
      {actor?.role === 'ARTISAN' && p && <History items={p.history} />}
      {r.loading ? (
        <Loading />
      ) : (
        r.data && (
          <>
            <div className="managed-grid">
              {r.data.items.map((p) => (
                <article className="managed-card" key={p.id}>
                  <Photo id={p.photoIds[0]} alt={p.name} />
                  <div>
                    <h3>{p.name}</h3>
                    <p>
                      {money(p.unitPriceVnd)} ·{' '}
                      {p.isListed ? 'Đang trưng bày' : 'Đã ngừng trưng bày'}
                    </p>
                    <div className="button-row">
                      <button className="button secondary small" onClick={() => select(p.id)}>
                        {actor?.role === 'ADMIN' ? 'Kiểm tra & lịch sử' : 'Sửa & lịch sử'}
                      </button>
                      <Link className="text-link" to={`/san-pham/${p.id}`}>
                        Xem →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {!r.data.items.length && (
              <Empty>
                Chưa có sản phẩm. Nếu là xưởng mới, hãy hoàn thiện hồ sơ và chờ duyệt trước.
              </Empty>
            )}
            <Pager page={page} hasMore={r.data.hasMore} onChange={setPage} />
          </>
        )
      )}
    </>
  );
}
