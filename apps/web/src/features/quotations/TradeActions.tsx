import type { TradeTarget, HoldView, CancellationView } from '@vcraft/contracts';
import { api, field } from '../../http';
import { ActionForm, Textarea, Status } from '../../ui/forms';
import { useAuth } from '../identity/Auth';

export function TradeActions({
  target,
  holds = [],
  cancellations = [],
  terminal = false,
  canCancel = true,
  onDone,
}: {
  target: TradeTarget;
  holds?: HoldView[];
  cancellations?: CancellationView[];
  terminal?: boolean;
  canCancel?: boolean;
  onDone: () => void;
}) {
  const { actor } = useAuth();
  const send = async (path: string, reason: string) => {
    await api(path, { method: 'POST', body: { target, reason } });
    onDone();
  };
  return (
    <section className="trade-actions">
      {holds.map((h) => (
        <div className="hold-notice" key={h.id}>
          <strong>Đang tạm dừng</strong>
          <p>{h.reason}</p>
          {actor?.role === 'ADMIN' && (
            <ActionForm
              onSave={async (f) => {
                await api(`/api/holds/${h.id}/release`, {
                  method: 'POST',
                  body: { reason: field(f, 'reason') },
                });
                onDone();
              }}
            >
              <Textarea
                label="Lý do cho tiếp tục"
                name="reason"
                minLength={5}
                maxLength={2000}
                required
              />
              <button className="button secondary">Gỡ lệnh dừng này</button>
            </ActionForm>
          )}
        </div>
      ))}
      {cancellations.map((c) => (
        <div className="list-row" key={c.id}>
          <span>Đề nghị hủy: {c.reason}</span>
          <Status value={c.status} />
          {c.reviewReason && <p>Quyết định: {c.reviewReason}</p>}
        </div>
      ))}
      <details>
        <summary>
          {actor?.role === 'ADMIN' ? 'Giám sát & can thiệp' : 'Giải trình hoặc đề nghị hủy'}
        </summary>
        <ActionForm onSave={(f) => send('/api/trade-notes', field(f, 'reason'))} reset>
          <Textarea
            label={
              actor?.role === 'ADMIN'
                ? 'Nội dung yêu cầu giải trình'
                : 'Nội dung giải trình / báo cáo'
            }
            name="reason"
            required
            minLength={5}
            maxLength={2000}
          />
          <button className="button secondary">Ghi vào lịch sử</button>
        </ActionForm>
        {actor?.role === 'ADMIN' && (
          <>
            <ActionForm onSave={(f) => send('/api/trade-flags', field(f, 'reason'))} reset>
              <Textarea
                label="Dấu hiệu bất thường và căn cứ kiểm tra"
                name="reason"
                required
                minLength={5}
                maxLength={2000}
              />
              <button className="button secondary">Đánh dấu cần kiểm tra</button>
            </ActionForm>
            {!terminal && !holds.length && (
              <ActionForm onSave={(f) => send('/api/holds', field(f, 'reason'))}>
                <Textarea
                  label="Lý do tạm dừng phạm vi này"
                  name="reason"
                  required
                  minLength={5}
                  maxLength={2000}
                />
                <button className="button danger">Tạm dừng để kiểm tra</button>
              </ActionForm>
            )}
          </>
        )}
        {actor?.role !== 'ADMIN' &&
          !terminal &&
          canCancel &&
          !cancellations.some((c) => c.status === 'PENDING') && (
            <ActionForm onSave={(f) => send('/api/cancellation-requests', field(f, 'reason'))}>
              <Textarea
                label="Lý do đề nghị BQL xét hủy"
                name="reason"
                required
                minLength={5}
                maxLength={2000}
              />
              <p className="muted">
                Gửi đề nghị chưa tự hủy giao dịch. Phần đã xác nhận nhận hàng được giữ nguyên.
              </p>
              <button className="button danger">Gửi yêu cầu hủy cho BQL</button>
            </ActionForm>
          )}
      </details>
    </section>
  );
}
