import { useState, type ReactNode, type FormEvent } from 'react';
import { mediaUrl, labels, type AuditView } from '@vcraft/contracts';
import { ApiError, FieldErrors, date, dateTime, money } from '../http';
import { ErrorsContext } from './fields';
export { Input, Select, Textarea, ImageFields, useField } from './fields';

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <div role="alert" className="error-box">
      {error instanceof Error ? error.message : String(error)}
      {error instanceof ApiError && error.fields && (
        <ul>
          {Object.entries(error.fields).map(([name, message]) => (
            <li key={name}>
              {name}: {message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
export function Loading({ children = 'Đang tải…' }: { children?: ReactNode }) {
  return (
    <p className="loading" role="status">
      {children}
    </p>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

// Dùng cùng nhãn tiếng Việt cho lỗi từ schema phía web và lỗi 422 từ API.
export function invalidFields(names: string[], messages: Record<string, string>) {
  return new FieldErrors(
    Object.fromEntries(
      names.map((name) => [name, messages[name] ?? 'Kiểm tra lại thông tin này.']),
    ),
  );
}

export function ActionForm({
  onSave,
  children,
  reset = false,
  className = '',
  busyLabel = 'Đang gửi…',
  fieldMessages,
}: {
  onSave: (f: FormData) => Promise<unknown>;
  children: ReactNode;
  reset?: boolean;
  className?: string;
  busyLabel?: string;
  fieldMessages?: Record<string, string>;
}) {
  const [error, setError] = useState<unknown>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const invalidImage = form.querySelector<HTMLInputElement>('input[type="file"]:invalid');
    if (invalidImage) {
      invalidImage.reportValidity();
      return;
    }
    const data = new FormData(form);
    setError(null);
    setFields({});
    setDone(false);
    setBusy(true);
    try {
      await onSave(data);
      setDone(true);
      if (reset) form.reset();
    } catch (e) {
      let problem = e;
      if (e instanceof ApiError && e.fields && fieldMessages) {
        const names = Object.keys(e.fields).map((key) => key.split('.')[0]);
        problem =
          names.length && names.every((name) => Object.hasOwn(fieldMessages, name))
            ? invalidFields(names, fieldMessages)
            : new Error(e.message);
      }
      if (problem instanceof FieldErrors) {
        setFields(problem.fields);
        requestAnimationFrame(() => {
          form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
        });
      } else {
        setError(problem);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className={`action-form ${className}`}
      onSubmit={submit}
      aria-busy={busy}
      noValidate={!!fieldMessages}
      onChange={(event) => {
        setError(null);
        setDone(false);
        const name = event.target.name?.replace(/Keep$/, '');
        if (fields[name]) setFields({ ...fields, [name]: '' });
      }}
    >
      <ErrorsContext.Provider value={fields}>
        <fieldset disabled={busy}>{children}</fieldset>
      </ErrorsContext.Provider>
      {busy && (
        <p role="status" className="muted">
          {busyLabel}
        </p>
      )}
      <ErrorBox error={error} />
      {done && (
        <p role="status" className="success">
          Đã cập nhật.
        </p>
      )}
    </form>
  );
}
export function Status({ value }: { value: string }) {
  return <span className={`status status-${value.toLowerCase()}`}>{labels[value] ?? value}</span>;
}
const events: Record<string, string> = {
  PROFILE_SUBMITTED: 'Xưởng gửi hồ sơ',
  PROFILE_APPROVED: 'Hồ sơ được duyệt',
  PROFILE_REJECTED: 'Hồ sơ bị từ chối',
  VISIT_UPDATED: 'Cập nhật đón khách',
  PRODUCT_CREATED: 'Đăng sản phẩm',
  PRODUCT_UPDATED: 'Sửa sản phẩm',
  REQUEST_CREATED: 'Tạo yêu cầu',
  DRAFT_UPDATED: 'Sửa bản nháp',
  DRAFT_DISCARDED: 'Bỏ bản nháp',
  REQUEST_SENT: 'Gửi đến các xưởng',
  REQUEST_ACCEPTED: 'Chốt yêu cầu',
  BID_SUBMITTED: 'Xưởng chào giá',
  BID_REVISED: 'Xưởng sửa báo giá',
  BID_WITHDRAWN: 'Xưởng rút báo giá',
  ORDER_ACCEPTED: 'Chốt đơn và phân bổ',
  ALLOCATION_IN_PRODUCTION: 'Bắt đầu sản xuất',
  ALLOCATION_HANDED_OVER: 'Xưởng báo bàn giao',
  ALLOCATION_DELIVERED: 'Khách xác nhận nhận đủ',
  HOLD_PLACED: 'BQL tạm dừng',
  HOLD_RELEASED: 'BQL cho tiếp tục',
  CANCELLATION_REQUESTED: 'Đề nghị hủy',
  CANCELLATION_APPROVED: 'BQL duyệt hủy',
  CANCELLATION_REJECTED: 'BQL từ chối hủy',
  TRADE_FLAGGED: 'BQL đánh dấu bất thường',
  EXPLANATION_REQUESTED: 'BQL yêu cầu giải trình',
  EXPLANATION_ADDED: 'Bổ sung giải trình',
  INSPECTION_RECORDED: 'BQL ghi nhận kiểm tra',
  BATCH_CREATED: 'Tạo lô sản xuất',
  MILESTONE_ADDED: 'Thêm mốc sản xuất',
  MILESTONE_UPDATED: 'Sửa mốc sản xuất',
  NEWS_CREATED: 'Đăng tin',
  NEWS_UPDATED: 'Sửa tin',
};
const auditFields: Record<string, string> = {
  before: 'Trước thay đổi',
  after: 'Sau thay đổi',
  profile: 'Hồ sơ',
  payload: 'Thông tin hồ sơ',
  name: 'Tên',
  representative: 'Người đại diện',
  story: 'Câu chuyện',
  address: 'Địa chỉ',
  latitude: 'Vĩ độ',
  longitude: 'Kinh độ',
  phone: 'Liên hệ',
  title: 'Tiêu đề',
  description: 'Mô tả',
  specification: 'Quy cách',
  quantity: 'Số lượng',
  unit: 'Đơn vị',
  offeredQuantity: 'Số lượng tối đa',
  unitPriceVnd: 'Đơn giá',
  totalPriceVnd: 'Tổng giá trị',
  promisedDate: 'Ngày giao cam kết',
  deliveryDeadline: 'Hạn giao',
  occurredAt: 'Thực hiện lúc',
  createdAt: 'Ghi nhận lúc',
  updatedAt: 'Cập nhật lúc',
  revision: 'Lần báo giá',
  version: 'Lần cập nhật',
  status: 'Trạng thái',
  result: 'Kết quả kiểm tra',
  from: 'Trước',
  to: 'Sau',
  orderStatus: 'Trạng thái toàn đơn',
  note: 'Ghi chú',
  reason: 'Lý do',
  photoIds: 'Hình ảnh',
  certificateIds: 'Chứng nhận',
  categoryIds: 'Phân loại đã chọn',
  allocations: 'Các phần việc',
  workshop: 'Xưởng',
  category: 'Phân loại',
  isListed: 'Đang trưng bày',
  isPublished: 'Đã công bố',
  openingHours: 'Giờ mở cửa',
  visitStatus: 'Đón khách',
  content: 'Nội dung',
  target: 'Phạm vi',
  kind: 'Loại',
  revisionId: 'Bản báo giá',
  previousRevision: 'Bản báo giá trước',
  profileId: 'Hồ sơ tham chiếu',
  originProfileId: 'Hồ sơ nguồn',
};
function AuditDetails({ value, field = '' }: { value: unknown; field?: string }): ReactNode {
  if (value === null || value === undefined || value === '')
    return <span className="muted">Chưa có</span>;
  if (field === 'photoIds' || field === 'certificateIds')
    return (
      <div className="image-strip">
        {(value as string[]).map((id) => (
          <img
            key={id}
            src={mediaUrl(id, 'thumb')}
            alt={
              field === 'photoIds' ? 'Ảnh được lưu tại lần thay đổi' : 'Chứng nhận tại lần thay đổi'
            }
            loading="lazy"
          />
        ))}
      </div>
    );
  if (Array.isArray(value))
    return value.length ? (
      <ul>
        {value.map((v, i) => (
          <li key={i}>
            <AuditDetails value={v} field={field} />
          </li>
        ))}
      </ul>
    ) : (
      <span className="muted">Không có</span>
    );
  if (typeof value === 'object')
    return (
      <dl className="audit-details">
        {Object.entries(value).map(([key, v]) => (
          <div key={key}>
            <dt>{auditFields[key] ?? 'Mã tham chiếu'}</dt>
            <dd>
              <AuditDetails value={v} field={key} />
            </dd>
          </div>
        ))}
      </dl>
    );
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (field === 'unitPriceVnd' || field === 'totalPriceVnd') return money(String(value));
  if (/At$/.test(field) && typeof value === 'string') return dateTime(value);
  if (/Date$|Deadline$/.test(field) && typeof value === 'string') return date(value);
  if (field === 'kind')
    return (
      (
        { request: 'Yêu cầu báo giá', order: 'Toàn đơn', allocation: 'Một phần việc' } as Record<
          string,
          string
        >
      )[String(value)] ?? String(value)
    );
  return labels[String(value)] ?? String(value);
}
export function History({ items = [] }: { items?: AuditView[] }) {
  return (
    <section className="history">
      <h3>Lịch sử & giải trình</h3>
      {!items.length ? (
        <p className="muted">Chưa có thay đổi được ghi nhận.</p>
      ) : (
        <ol>
          {items.map((e) => (
            <li key={e.id}>
              <div>
                <strong>{events[e.action] ?? 'Cập nhật thông tin'}</strong>
                <span className="muted">
                  {e.actor.name} · {dateTime(e.createdAt)}
                </span>
              </div>
              {e.reason && <p>{e.reason}</p>}
              {e.details !== undefined && (
                <details>
                  <summary>Chi tiết thay đổi</summary>
                  <AuditDetails value={e.details} />
                </details>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
export function PageTitle({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-title">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {children}
    </header>
  );
}
export function Pager({
  page,
  hasMore,
  onChange,
}: {
  page: number;
  hasMore: boolean;
  onChange: (p: number) => void;
}) {
  return (
    <nav className="pager" aria-label="Phân trang">
      <button className="button secondary" disabled={page === 1} onClick={() => onChange(page - 1)}>
        ← Trước
      </button>
      <span>Trang {page}</span>
      <button className="button secondary" disabled={!hasMore} onClick={() => onChange(page + 1)}>
        Tiếp →
      </button>
    </nav>
  );
}
