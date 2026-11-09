import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Page, OrderView, CancellationView, AuditView } from '@vcraft/contracts';
import { api, field, money, date } from '../../http';
import { useResource } from '../../ui/hooks';
import { useAuth } from '../identity/Auth';
import {
  ActionForm,
  Textarea,
  Select,
  PageTitle,
  ErrorBox,
  Loading,
  Empty,
  Status,
  Pager,
  History,
} from '../../ui/forms';
import { TradeActions } from './TradeActions';

export function OrderList() {
  const [page, setPage] = useState(1);
  const r = useResource<Page<OrderView>>(`/api/orders?page=${page}`);
  return (
    <>
      <PageTitle title="Đơn hàng & phần việc" />
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : (
        r.data && (
          <>
            <div className="panel">
              {r.data.items.map((o) => (
                <Link className="request-row" key={o.id} to={`/don-hang/${o.id}`}>
                  <div>
                    <h3>{o.request.title}</h3>
                    <p>
                      {o.allocations
                        .reduce((sum, a) => sum + a.quantity, 0)
                        .toLocaleString('vi-VN')}{' '}
                      {o.request.unit} · {date(o.request.deliveryDeadline)}
                    </p>
                  </div>
                  <Status value={o.status} />
                  <span>↗</span>
                </Link>
              ))}
              {!r.data.items.length && <Empty>Chưa có đơn được chốt.</Empty>}
            </div>
            <Pager page={page} hasMore={r.data.hasMore} onChange={setPage} />
          </>
        )
      )}
    </>
  );
}
export function OrderDetail() {
  const { id } = useParams();
  const r = useResource<OrderView>(`/api/orders/${id}`);
  const { actor } = useAuth();
  const o = r.data;
  return (
    <div className="container">
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : (
        o && (
          <>
            <PageTitle eyebrow="CAM KẾT ĐÃ CHỐT" title={o.request.title}>
              <div className="button-row">
                <Status value={o.status} />
                <span>Hạn {date(o.request.deliveryDeadline)}</span>
                {o.totalPriceVnd && <strong>{money(o.totalPriceVnd)}</strong>}
              </div>
            </PageTitle>
            <section className="panel">
              <p className="prose">{o.request.specification}</p>
              <p>
                Đã nhận:{' '}
                {o.allocations
                  .filter((a) => a.status === 'DELIVERED')
                  .reduce((s, a) => s + a.quantity, 0)
                  .toLocaleString('vi-VN')}{' '}
                · Đã hủy:{' '}
                {o.allocations
                  .filter((a) => a.status === 'CANCELLED')
                  .reduce((s, a) => s + a.quantity, 0)
                  .toLocaleString('vi-VN')}{' '}
                {o.request.unit}
              </p>
              <Link className="text-link" to={`/yeu-cau/${o.request.id}`}>
                Xem yêu cầu và báo giá gốc →
              </Link>
              <TradeActions
                target={{ kind: 'order', id: o.id }}
                holds={o.holds}
                cancellations={o.cancellations}
                terminal={['DELIVERED', 'CANCELLED', 'CLOSED_INCOMPLETE'].includes(o.status)}
                canCancel={actor?.role === 'BUYER'}
                onDone={r.reload}
              />
            </section>
            <section className="section">
              <h2>Phần việc từng xưởng</h2>
              {o.allocations.map((a) => (
                <article className="panel allocation-card" key={a.id}>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">
                        {a.quantity.toLocaleString('vi-VN')} {o.request.unit} ·{' '}
                        {money(a.bidRevision.unitPriceVnd)} / {o.request.unit}
                      </span>
                      <h3>{a.workshop.profile?.name}</h3>
                    </div>
                    <Status value={a.status} />
                  </div>
                  <p>
                    Giao cam kết: {date(a.bidRevision.promisedDate)} · Giá/phần việc được giữ theo
                    báo giá đã chọn.
                  </p>
                  {o.holds.length > 0 && (
                    <p className="error-box">
                      Toàn đơn đang bị BQL tạm dừng; cần gỡ lệnh toàn đơn trước khi chuyển bước.
                    </p>
                  )}
                  <div className="button-row">
                    {actor?.role === 'ARTISAN' &&
                      ['ACCEPTED', 'IN_PRODUCTION'].includes(a.status) && (
                        <ActionForm
                          onSave={async () => {
                            await api(
                              `/api/allocations/${a.id}/${a.status === 'ACCEPTED' ? 'start' : 'handover'}`,
                              { method: 'POST' },
                            );
                            r.reload();
                          }}
                        >
                          <button
                            className="button"
                            disabled={!!o.holds.length || !!a.holds.length}
                          >
                            {a.status === 'ACCEPTED' ? 'Bắt đầu sản xuất' : 'Báo đã bàn giao đủ'}
                          </button>
                        </ActionForm>
                      )}
                    {actor?.role === 'BUYER' && a.status === 'HANDED_OVER' && (
                      <ActionForm
                        onSave={async () => {
                          await api(`/api/allocations/${a.id}/receive`, { method: 'POST' });
                          r.reload();
                        }}
                      >
                        <button className="button" disabled={!!o.holds.length || !!a.holds.length}>
                          Xác nhận đã nhận đủ {a.quantity.toLocaleString('vi-VN')} {o.request.unit}
                        </button>
                      </ActionForm>
                    )}
                    {actor?.role === 'ARTISAN' && (
                      <Link className="button secondary" to="/khong-gian/lo">
                        Quản lý lô & nhật ký
                      </Link>
                    )}
                  </div>
                  <h4>Các lô thực hiện</h4>
                  {a.batches.length ? (
                    <ul>
                      {a.batches.map((b) => (
                        <li key={b.id}>
                          <Link className="text-link" to={`/truy-xuat/${b.publicCode}`}>
                            {b.name} · {b.quantity.toLocaleString('vi-VN')} · Xem nguồn gốc ↗
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">
                      Xưởng chưa gắn lô. Trước bàn giao cần đủ số lượng và nhật ký có ảnh.
                    </p>
                  )}
                  {actor && (
                    <TradeActions
                      target={{ kind: 'allocation', id: a.id }}
                      holds={a.holds}
                      cancellations={a.cancellations}
                      terminal={['DELIVERED', 'CANCELLED'].includes(a.status)}
                      onDone={r.reload}
                    />
                  )}
                </article>
              ))}
            </section>
            <History items={o.history} />
          </>
        )
      )}
    </div>
  );
}
export function CancellationQueue() {
  const r = useResource<CancellationView[]>('/api/admin/cancellations');
  return (
    <>
      <PageTitle title="Yêu cầu hủy chờ xét">
        <p>Không viết lại phần đã nhận. Xem giao dịch và giải trình trước khi quyết định.</p>
      </PageTitle>
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : !r.data?.length ? (
        <Empty>Không có yêu cầu hủy đang chờ.</Empty>
      ) : (
        r.data.map((c) => (
          <section className="panel" key={c.id}>
            <Status value={c.status} />
            <h2>{c.title}</h2>
            <p>Người đề nghị: {c.requester?.name}</p>
            <p className="prose">{c.reason}</p>
            {c.requestId && (
              <Link className="text-link" to={`/yeu-cau/${c.requestId}`}>
                Xem yêu cầu ↗
              </Link>
            )}
            {c.contextOrderId && (
              <Link className="text-link" to={`/don-hang/${c.contextOrderId}`}>
                Xem đơn ↗
              </Link>
            )}
            {c.allocationId && (
              <p className="muted">
                Đề nghị hủy một phần phân bổ; kiểm tra phần việc trong danh sách đơn.
              </p>
            )}
            <ActionForm
              onSave={async (f) => {
                await api(`/api/cancellation-requests/${c.id}/resolve`, {
                  method: 'POST',
                  body: { approved: field(f, 'approved') === 'true', reason: field(f, 'reason') },
                });
                r.reload();
              }}
            >
              <Select name="approved" label="Quyết định" defaultValue="" required>
                <option value="" disabled>
                  Chọn sau khi kiểm tra
                </option>
                <option value="true">Đồng ý hủy phần chưa nhận</option>
                <option value="false">Từ chối yêu cầu hủy</option>
              </Select>
              <Textarea
                name="reason"
                label="Căn cứ / lý do quyết định"
                required
                minLength={5}
                maxLength={2000}
              />
              <button className="button">Ghi nhận quyết định</button>
            </ActionForm>
          </section>
        ))
      )}
    </>
  );
}
export function AdminHistory() {
  const r = useResource<AuditView[]>('/api/admin/audit');
  return (
    <>
      <PageTitle title="Lịch sử giám sát">
        <p>Các thay đổi, cờ bất thường và lần kiểm tra gần nhất. Nội dung này chỉ dành cho BQL.</p>
        <button className="button secondary" onClick={r.reload}>
          Tải lịch sử mới
        </button>
      </PageTitle>
      <ErrorBox error={r.error} />
      {r.loading ? <Loading /> : <History items={r.data ?? []} />}
    </>
  );
}
