import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type {
  Page,
  RequestView,
  ProductView,
  OrderView,
  RequestInput,
  BidInput,
  AcceptanceInput,
} from '@vcraft/contracts';
import { api, collectImages, field, money, date } from '../../http';
import { useResource } from '../../ui/hooks';
import {
  ActionForm,
  Input,
  Select,
  Textarea,
  ImageFields,
  PageTitle,
  ErrorBox,
  Loading,
  Empty,
  Status,
  Pager,
  History,
} from '../../ui/forms';
import { Photo } from '../../ui/Photo';
import { useAuth } from '../identity/Auth';
import { TradeActions } from './TradeActions';

export function RequestList() {
  const { actor } = useAuth();
  const [page, setPage] = useState(1);
  const r = useResource<Page<RequestView>>(`/api/quote-requests?page=${page}`);
  return (
    <>
      <PageTitle
        title={
          actor?.role === 'ARTISAN'
            ? 'Yêu cầu gửi đến xưởng'
            : actor?.role === 'ADMIN'
              ? 'Giám sát yêu cầu báo giá'
              : 'Yêu cầu của tôi'
        }
      >
        {actor?.role === 'BUYER' && (
          <Link className="button" to="/yeu-cau/moi">
            Tạo yêu cầu mới ↗
          </Link>
        )}
      </PageTitle>
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : (
        r.data && (
          <>
            <div className="panel">
              {r.data.items.map((q) => (
                <Link className="request-row" key={q.id} to={`/yeu-cau/${q.id}`}>
                  <div>
                    <h3>{q.title}</h3>
                    <p>
                      {q.quantity.toLocaleString('vi-VN')} {q.unit} · Giao trước{' '}
                      {date(q.deliveryDeadline)}
                    </p>
                  </div>
                  <Status value={q.status} />
                  <span>↗</span>
                </Link>
              ))}
              {!r.data.items.length && (
                <Empty>
                  {actor?.role === 'ARTISAN'
                    ? 'Chưa có yêu cầu phù hợp gửi đến xưởng.'
                    : 'Chưa có yêu cầu.'}
                </Empty>
              )}
            </div>
            <Pager page={page} hasMore={r.data.hasMore} onChange={setPage} />
          </>
        )
      )}
    </>
  );
}
export function RequestComposer() {
  const { actor } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const existing = useResource<RequestView>(id ? `/api/quote-requests/${id}` : null);
  const product = useResource<ProductView>(
    !id && params.get('productId') ? `/api/products/${params.get('productId')}` : null,
  );
  const cats = useResource<{ id: string; name: string }[]>('/api/categories');
  const q = existing.data;
  if (actor?.role !== 'BUYER')
    return (
      <div className="container narrow">
        <Empty>
          Chỉ tài khoản khách hàng tạo yêu cầu. Đại diện xưởng sử dụng hộp yêu cầu để chào giá.
        </Empty>
      </div>
    );
  if (cats.loading || (id && existing.loading) || (params.get('productId') && product.loading))
    return <Loading />;
  if (existing.error || product.error || cats.error)
    return (
      <div className="container">
        <ErrorBox error={existing.error || product.error || cats.error} />
      </div>
    );
  if (id && q && q.status !== 'DRAFT')
    return (
      <div className="container">
        <Empty>
          Yêu cầu đã gửi nên không sửa nội dung. <Link to={`/yeu-cau/${id}`}>Xem yêu cầu</Link>
        </Empty>
      </div>
    );
  return (
    <div className="container narrow">
      <PageTitle
        eyebrow="CÙNG NHIỀU XƯỞNG LÀM NÊN"
        title={id ? 'Sửa bản nháp' : 'Bạn muốn đặt làm gì?'}
      >
        <p>
          Mỗi yêu cầu một mặt hàng cùng quy cách. Các xưởng phù hợp sẽ chào giá để bạn lựa chọn và
          chia số lượng.
        </p>
      </PageTitle>
      <ErrorBox error={existing.error || product.error || cats.error} />
      <section className="panel">
        <ActionForm
          key={q?.version ?? product.data?.id ?? 'new'}
          onSave={async (f) => {
            const body = {
              title: field(f, 'title'),
              specification: field(f, 'specification'),
              categoryId: field(f, 'categoryId'),
              quantity: Number(field(f, 'quantity')),
              unit: field(f, 'unit'),
              deliveryDeadline: field(f, 'deliveryDeadline'),
              photoIds: await collectImages(f, 'photos'),
              ...(q ? { expectedVersion: q.version } : {}),
            } satisfies RequestInput;
            const result = await api<{ id: string }>(
              id ? `/api/quote-requests/${id}` : '/api/quote-requests',
              { method: id ? 'PUT' : 'POST', body },
            );
            navigate(`/yeu-cau/${result.id}`);
          }}
        >
          <Input
            label="Mặt hàng / tên yêu cầu"
            name="title"
            defaultValue={q?.title ?? product.data?.name}
            required
          />
          <Select
            name="categoryId"
            label="Phân loại"
            defaultValue={q?.categoryId ?? product.data?.categoryId ?? ''}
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
          <Textarea
            label="Quy cách: kích thước, màu men, logo, chất lượng…"
            name="specification"
            defaultValue={q?.specification ?? product.data?.description}
            minLength={10}
            maxLength={6000}
            required
          />
          <div className="form-grid">
            <Input
              label="Số lượng"
              name="quantity"
              type="number"
              min={1}
              max={1000000}
              step={1}
              defaultValue={q?.quantity ?? 5000}
              required
            />
            <Input
              label="Đơn vị"
              name="unit"
              defaultValue={q?.unit ?? 'chiếc'}
              maxLength={30}
              required
            />
            <Input
              label="Hạn giao"
              name="deliveryDeadline"
              type="date"
              defaultValue={q?.deliveryDeadline}
              required
            />
          </div>
          <ImageFields
            label="Ảnh mẫu / quy cách (chỉ các bên được phép xem)"
            existing={q?.photoIds}
          />
          <p className="muted">
            Lưu nháp trước, kiểm tra rồi gửi đến xưởng. Sau khi gửi, nội dung được giữ cố định.
          </p>
          <button className="button">Lưu bản nháp →</button>
        </ActionForm>
      </section>
    </div>
  );
}
export function RequestDetail() {
  const { id } = useParams();
  const { actor } = useAuth();
  const r = useResource<RequestView>(`/api/quote-requests/${id}`);
  const navigate = useNavigate();
  const q = r.data;
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const signature = q?.bids.map((b) => b.currentRevision?.id).join(',');
  useEffect(() => setAmounts({}), [signature]);
  if (r.loading) return <Loading />;
  const open = q && ['SENT', 'BIDDING'].includes(q.status);
  const ownBid = q?.bids.find((b) => b.workshopId === actor?.workshopId);
  const totalQty = q?.bids.reduce((sum, b) => sum + (amounts[b.id] ?? 0), 0) ?? 0;
  const totalMoney =
    q?.bids.reduce(
      (sum, b) => sum + BigInt(b.currentRevision?.unitPriceVnd ?? '0') * BigInt(amounts[b.id] ?? 0),
      0n,
    ) ?? 0n;
  return (
    <div className="container">
      <ErrorBox error={r.error} />
      {q && (
        <>
          <PageTitle eyebrow="YÊU CẦU BÁO GIÁ" title={q.title}>
            <div className="button-row">
              <Status value={q.status} />
              <span>
                {q.quantity.toLocaleString('vi-VN')} {q.unit} · Giao trước{' '}
                {date(q.deliveryDeadline)}
              </span>
              <button className="button secondary small" onClick={r.reload}>
                Tải báo giá mới
              </button>
            </div>
          </PageTitle>
          <section className="panel">
            <p className="prose">{q.specification}</p>
            <div className="image-strip">
              {q.photoIds.map((id) => (
                <Photo key={id} id={id} alt="Ảnh quy cách do khách gửi" />
              ))}
            </div>
            {q.orderId && (
              <Link className="button" to={`/don-hang/${q.orderId}`}>
                Xem đơn đã chốt ↗
              </Link>
            )}
            {actor?.role === 'BUYER' && q.status === 'DRAFT' && (
              <div className="button-row">
                <Link className="button secondary" to={`/yeu-cau/${q.id}/sua`}>
                  Sửa bản nháp
                </Link>
                <ActionForm
                  onSave={async () => {
                    await api(`/api/quote-requests/${q.id}/send`, { method: 'POST' });
                    r.reload();
                  }}
                >
                  <button className="button">Gửi đến xưởng phù hợp</button>
                </ActionForm>
                <ActionForm
                  onSave={async () => {
                    await api(`/api/quote-requests/${q.id}/discard`, { method: 'POST' });
                    r.reload();
                  }}
                >
                  <button className="button secondary">Bỏ bản nháp</button>
                </ActionForm>
              </div>
            )}
          </section>
          {actor?.role !== 'ARTISAN' && (
            <section className="panel">
              <h2>Báo giá từ các xưởng</h2>
              {q.bids.length ? (
                <>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Xưởng</th>
                          <th>Đơn giá</th>
                          <th>Tối đa</th>
                          <th>Ngày giao</th>
                          <th>Phần bạn chọn</th>
                        </tr>
                      </thead>
                      <tbody>
                        {q.bids.map((b) => (
                          <tr key={b.id}>
                            <td>
                              <strong>{b.workshop.profile?.name}</strong>
                              <p>{b.currentRevision?.note}</p>
                              <Status value={b.status} />
                              <details>
                                <summary>Các lần chào</summary>
                                {b.revisions.map((v) => (
                                  <p key={v.id}>
                                    Lần {v.revision}: {money(v.unitPriceVnd)} · tối đa{' '}
                                    {v.offeredQuantity} · {date(v.promisedDate)}
                                  </p>
                                ))}
                              </details>
                            </td>
                            <td>{money(b.currentRevision?.unitPriceVnd)}</td>
                            <td>{b.currentRevision?.offeredQuantity.toLocaleString('vi-VN')}</td>
                            <td>{b.currentRevision && date(b.currentRevision.promisedDate)}</td>
                            <td>
                              {actor?.role === 'BUYER' &&
                              open &&
                              b.status === 'ACTIVE' &&
                              b.currentRevision ? (
                                <Input
                                  label={`Số lượng cho ${b.workshop.profile?.name}`}
                                  type="number"
                                  min={0}
                                  max={b.currentRevision.offeredQuantity}
                                  step={1}
                                  value={amounts[b.id] || ''}
                                  onChange={(e) => {
                                    const n = Number(e.target.value);
                                    setAmounts((s) => ({
                                      ...s,
                                      [b.id]: Number.isSafeInteger(n) && n >= 0 ? n : 0,
                                    }));
                                  }}
                                />
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {actor?.role === 'BUYER' && open && (
                    <div className="allocation-total">
                      <strong>
                        Đã chia {totalQty.toLocaleString('vi-VN')} /{' '}
                        {q.quantity.toLocaleString('vi-VN')} {q.unit}
                      </strong>
                      <span>Tổng {money(totalMoney)}</span>
                      <ActionForm
                        onSave={async () => {
                          const order = await api<OrderView>(`/api/quote-requests/${q.id}/accept`, {
                            method: 'POST',
                            body: {
                              selections: q.bids
                                .filter((b) => (amounts[b.id] ?? 0) > 0)
                                .map((b) => ({
                                  bidId: b.id,
                                  bidRevisionId: b.currentRevision!.id,
                                  quantity: amounts[b.id],
                                })),
                            } satisfies AcceptanceInput,
                          });
                          navigate(`/don-hang/${order.id}`);
                        }}
                      >
                        <button
                          className="button"
                          disabled={totalQty !== q.quantity || !!q.holds.length}
                        >
                          Chấp nhận & chốt phân bổ
                        </button>
                      </ActionForm>
                      <p className="muted">
                        Nếu báo giá đã đổi, cần tải lại và kiểm tra lựa chọn; hệ thống không tự đổi
                        cam kết thay bạn.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <Empty>Chưa có xưởng chào giá.</Empty>
              )}
            </section>
          )}
          {actor?.role === 'ARTISAN' && (
            <section className="panel">
              <h2>Báo giá của xưởng</h2>
              {ownBid?.currentRevision && (
                <p>
                  <Status value={ownBid.status} /> {money(ownBid.currentRevision.unitPriceVnd)} ·
                  tối đa {ownBid.currentRevision.offeredQuantity} ·{' '}
                  {date(ownBid.currentRevision.promisedDate)}
                </p>
              )}
              {open && !q.holds.length && (
                <ActionForm
                  key={ownBid?.currentRevision?.id ?? 'new'}
                  onSave={async (f) => {
                    await api(`/api/quote-requests/${q.id}/bid`, {
                      method: 'PUT',
                      body: {
                        unitPriceVnd: field(f, 'unitPriceVnd'),
                        offeredQuantity: Number(field(f, 'offeredQuantity')),
                        promisedDate: field(f, 'promisedDate'),
                        note: field(f, 'note'),
                        expectedRevisionId: ownBid?.currentRevision?.id ?? null,
                      } satisfies BidInput,
                    });
                    r.reload();
                  }}
                >
                  <div className="form-grid">
                    <Input
                      label="Đơn giá (VND)"
                      name="unitPriceVnd"
                      defaultValue={ownBid?.currentRevision?.unitPriceVnd}
                      pattern="[1-9][0-9]{0,11}"
                      inputMode="numeric"
                      required
                    />
                    <Input
                      label="Số lượng tối đa nhận"
                      name="offeredQuantity"
                      type="number"
                      min={1}
                      max={1000000}
                      step={1}
                      defaultValue={ownBid?.currentRevision?.offeredQuantity ?? q.quantity}
                      required
                    />
                    <Input
                      label="Ngày giao cam kết"
                      name="promisedDate"
                      type="date"
                      max={q.deliveryDeadline}
                      defaultValue={ownBid?.currentRevision?.promisedDate ?? q.deliveryDeadline}
                      required
                    />
                  </div>
                  <Textarea
                    label="Ghi chú / thay đổi so với lần trước"
                    name="note"
                    defaultValue={ownBid?.currentRevision?.note ?? ''}
                    maxLength={2000}
                  />
                  <button className="button">{ownBid ? 'Gửi bản báo giá mới' : 'Chào giá'}</button>
                </ActionForm>
              )}
              {open && ownBid?.status === 'ACTIVE' && (
                <ActionForm
                  onSave={async () => {
                    await api(`/api/quote-requests/${q.id}/bid`, { method: 'DELETE' });
                    r.reload();
                  }}
                >
                  <button className="button secondary">Rút báo giá chưa chốt</button>
                </ActionForm>
              )}
              {ownBid && (
                <details>
                  <summary>Lịch sử báo giá của xưởng</summary>
                  {ownBid.revisions.map((v) => (
                    <p key={v.id}>
                      Lần {v.revision} · {money(v.unitPriceVnd)} · {v.offeredQuantity} ·{' '}
                      {date(v.promisedDate)}
                    </p>
                  ))}
                </details>
              )}
            </section>
          )}
          {actor && (
            <TradeActions
              target={{ kind: 'request', id: q.id }}
              holds={q.holds}
              cancellations={q.cancellations}
              terminal={['ACCEPTED', 'CANCELLED'].includes(q.status)}
              canCancel={actor.role === 'BUYER'}
              onDone={r.reload}
            />
          )}
          <History items={q.history} />
        </>
      )}
    </div>
  );
}
