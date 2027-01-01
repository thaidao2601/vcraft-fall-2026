import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type {
  Page,
  BatchView,
  TraceView,
  ProductView,
  OrderView,
  MilestoneView,
} from '@vcraft/contracts';
import { useAuth } from '../identity/Auth';
import { useResource } from '../../ui/hooks';
import { api, collectImages, field, date } from '../../http';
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
  Pager,
  History,
} from '../../ui/forms';
import { InspectionForm } from '../../ui/InspectionForm';

function localTime(value?: string) {
  const d = value ? new Date(value) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function BatchManager() {
  const { actor } = useAuth();
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [productQuery, setProductQuery] = useState('');
  const r = useResource<Page<BatchView>>(`/api/batches?page=${page}`);
  const selected = useResource<TraceView>(
    params.get('ma') ? `/api/trace/${params.get('ma')}` : null,
  );
  const products = useResource<Page<ProductView>>(
    actor?.role === 'ARTISAN' ? `/api/products/mine?q=${encodeURIComponent(productQuery)}` : null,
  );
  const orders = useResource<Page<OrderView>>(actor?.role === 'ARTISAN' ? '/api/orders' : null);
  const [editing, setEditing] = useState<MilestoneView | null>(null);
  const b = selected.data;
  const owned = actor?.role === 'ARTISAN' && b?.workshopId === actor.workshopId;
  return (
    <>
      <PageTitle
        title={actor?.role === 'ADMIN' ? 'Kiểm tra lô & nhật ký' : 'Lô & nhật ký sản xuất'}
      >
        <p>Mỗi lô một nguồn gốc và một QR. Nhật ký được công bố ngay, mọi chỉnh sửa có lưu vết.</p>
      </PageTitle>
      <ErrorBox error={r.error || selected.error || products.error || orders.error} />
      {actor?.role === 'ARTISAN' && (
        <section className="panel">
          <h2>Tạo lô mới</h2>
          <Input
            label="Tìm sản phẩm của xưởng"
            value={productQuery}
            onChange={(e) => setProductQuery(e.target.value)}
          />
          <ActionForm
            reset
            onSave={async (f) => {
              const created = await api<BatchView>('/api/batches', {
                method: 'POST',
                body: {
                  name: field(f, 'name'),
                  productId: field(f, 'productId'),
                  quantity: Number(field(f, 'quantity')),
                  allocationId: field(f, 'allocationId') || null,
                },
              });
              setParams({ ma: created.publicCode });
              setEditing(null);
              r.reload();
            }}
          >
            <Input label="Tên lô" name="name" required />
            <Select label="Sản phẩm" name="productId" required defaultValue="">
              <option value="" disabled>
                Chọn sản phẩm
              </option>
              {products.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Input
              label="Số lượng trong lô"
              name="quantity"
              type="number"
              min={1}
              max={1000000}
              step={1}
              required
            />
            <Select label="Phần việc liên kết (nếu có)" name="allocationId" defaultValue="">
              <option value="">Lô triển lãm, chưa gắn đơn</option>
              {orders.data?.items.flatMap((o) =>
                o.allocations
                  .filter((a) => ['ACCEPTED', 'IN_PRODUCTION'].includes(a.status))
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {o.request.title} · phần {a.quantity} {o.request.unit}
                    </option>
                  )),
              )}
            </Select>
            <p className="muted">
              Một lô gắn tối đa một phần việc. Tổng các lô không được vượt số lượng phần đó.
            </p>
            <button className="button">Tạo lô & mã QR</button>
          </ActionForm>
        </section>
      )}
      {b && (
        <section className="panel">
          <div className="section-heading">
            <h2>{b.name}</h2>
            <Link className="text-link" to={`/truy-xuat/${b.publicCode}`}>
              Trang QR công khai ↗
            </Link>
          </div>
          <p>
            {b.quantity.toLocaleString('vi-VN')} · {b.originProfile.name}
          </p>
          <a className="text-link" href={`/api/trace/${b.publicCode}/qr`} download>
            Tải QR ↓
          </a>
          {actor?.role === 'ADMIN' && (
            <InspectionForm path={`/api/batches/${b.id}/inspect`} onDone={selected.reload} />
          )}
          {owned && (
            <>
              <h3>{editing ? 'Sửa mốc sản xuất' : 'Thêm mốc sản xuất'}</h3>
              <ActionForm
                key={editing ? `${editing.id}-${editing.version}` : `new-${b.milestones.length}`}
                reset={!editing}
                onSave={async (f) => {
                  const body = {
                    title: field(f, 'title'),
                    description: field(f, 'description'),
                    occurredAt: new Date(field(f, 'occurredAt')).toISOString(),
                    photoIds: await collectImages(f, 'photos'),
                    ...(editing
                      ? { expectedVersion: editing.version, reason: field(f, 'reason') }
                      : {}),
                  };
                  await api(
                    editing
                      ? `/api/batches/${b.id}/milestones/${editing.id}`
                      : `/api/batches/${b.id}/milestones`,
                    { method: editing ? 'PUT' : 'POST', body },
                  );
                  setEditing(null);
                  selected.reload();
                }}
              >
                <Input
                  label="Công đoạn / tên mốc"
                  name="title"
                  defaultValue={editing?.title}
                  placeholder="Nhào đất, tạo hình, nung…"
                  required
                />
                <Input
                  label="Thời điểm thực hiện (giờ thiết bị của bạn)"
                  name="occurredAt"
                  type="datetime-local"
                  defaultValue={localTime(editing?.occurredAt)}
                  required
                />
                <Textarea
                  label="Câu chuyện công đoạn"
                  name="description"
                  defaultValue={editing?.description}
                  required
                />
                <ImageFields label="Ảnh minh chứng" existing={editing?.photoIds} />
                {editing && (
                  <Textarea
                    label="Lý do sửa (lưu cho BQL kiểm tra)"
                    name="reason"
                    required
                    minLength={5}
                    maxLength={2000}
                  />
                )}
                <div className="button-row">
                  <button className="button">
                    {editing ? 'Lưu bản cập nhật' : 'Công bố mốc mới'}
                  </button>
                  {editing && (
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => setEditing(null)}
                    >
                      Thêm mốc khác
                    </button>
                  )}
                </div>
              </ActionForm>
            </>
          )}
          <h3>Các mốc hiện có</h3>
          {b.milestones.map((m) => (
            <div className="list-row" key={m.id}>
              <span>
                {date(m.occurredAt)} · {m.title}
              </span>
              {owned && (
                <button className="button small secondary" onClick={() => setEditing(m)}>
                  Sửa mốc
                </button>
              )}
            </div>
          ))}
          <History items={b.history} />
        </section>
      )}
      {r.loading ? (
        <Loading />
      ) : (
        r.data && (
          <>
            <div className="panel">
              {r.data.items.map((batch) => (
                <div className="list-row" key={batch.id}>
                  <div>
                    <strong>{batch.name}</strong>
                    <p className="muted">
                      {batch.originProfile.name} · {batch.quantity.toLocaleString('vi-VN')} ·{' '}
                      {batch.milestones.length} mốc
                    </p>
                  </div>
                  <button
                    className="button secondary small"
                    onClick={() => {
                      setParams({ ma: batch.publicCode });
                      setEditing(null);
                    }}
                  >
                    Nhật ký & kiểm tra
                  </button>
                  <Link className="text-link" to={`/truy-xuat/${batch.publicCode}`}>
                    QR ↗
                  </Link>
                </div>
              ))}
              {!r.data.items.length && <Empty>Chưa có lô sản xuất.</Empty>}
            </div>
            <Pager page={page} hasMore={r.data.hasMore} onChange={setPage} />
          </>
        )
      )}
    </>
  );
}
