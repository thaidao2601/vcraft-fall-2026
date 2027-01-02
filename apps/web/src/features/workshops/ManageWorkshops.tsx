import { profileInput, type WorkshopView, type ProfileVersionView } from '@vcraft/contracts';
import { useResource } from '../../ui/hooks';
import { api, collectImages, field } from '../../http';
import {
  ActionForm,
  Input,
  Textarea,
  ImageFields,
  Select,
  ErrorBox,
  Loading,
  PageTitle,
  Status,
  History,
  Empty,
  invalidFields,
  useField,
} from '../../ui/forms';
import { Photo } from '../../ui/Photo';
import { useAuth } from '../identity/Auth';

const profileDetails = profileInput.omit({ photoIds: true, certificateIds: true });
const profileMessages = {
  name: 'Nhập tên xưởng từ 2 đến 160 ký tự.',
  representative: 'Nhập họ tên người đại diện từ 2 đến 160 ký tự.',
  story: 'Kể về xưởng và gia đình bạn trong 20 đến 6.000 ký tự.',
  address: 'Nhập địa chỉ xưởng từ 2 đến 160 ký tự.',
  phone: 'Nhập số liên hệ từ 8 đến 30 ký tự.',
  latitude: 'Nhập vĩ độ từ −90 đến 90.',
  longitude: 'Nhập kinh độ từ −180 đến 180.',
  categoryIds: 'Chọn từ 1 đến 12 chuyên môn sản xuất.',
  photos: 'Chọn hoặc giữ ít nhất một ảnh xưởng.',
};

async function submitProfile(form: FormData, expectedVersion: number) {
  const details = profileDetails.safeParse({
    name: field(form, 'name'),
    representative: field(form, 'representative'),
    story: field(form, 'story'),
    address: field(form, 'address'),
    phone: field(form, 'phone'),
    latitude: Number(field(form, 'latitude') || NaN),
    longitude: Number(field(form, 'longitude') || NaN),
    categoryIds: form.getAll('categoryIds'),
  });
  const hasPhoto =
    form.has('photosKeep') || form.getAll('photos').some((f) => f instanceof File && f.name);
  if (!details.success || !hasPhoto) {
    const errors = details.error?.issues.map((issue) => String(issue.path[0])) ?? [];
    if (!hasPhoto) errors.push('photos');
    throw invalidFields(errors, profileMessages);
  }
  await api('/api/workshops/profiles', {
    method: 'POST',
    body: {
      expectedVersion,
      ...details.data,
      photoIds: await collectImages(form, 'photos'),
      certificateIds: await collectImages(form, 'certificates'),
    },
  });
}

function Specialties({
  items,
  selected,
}: {
  items: { id: string; name: string }[];
  selected?: string[];
}) {
  const { attributes, message } = useField('categoryIds');
  return (
    <fieldset className="field">
      <legend>Chuyên môn sản xuất (chọn ít nhất một)</legend>
      <div className="checks">
        {items.map((c) => (
          <label key={c.id}>
            <input
              {...attributes}
              type="checkbox"
              name="categoryIds"
              value={c.id}
              defaultChecked={selected?.includes(c.id)}
            />
            {c.name}
          </label>
        ))}
      </div>
      {message}
    </fieldset>
  );
}

export function WorkshopProfilePage() {
  const { actor } = useAuth();
  const r = useResource<WorkshopView>(actor?.role === 'ARTISAN' ? '/api/workshops/mine' : null);
  const cats = useResource<{ id: string; name: string }[]>('/api/categories');
  if (actor?.role !== 'ARTISAN') return <Empty>Trang này dành cho đại diện xưởng.</Empty>;
  const w = r.data;
  const latest = w?.profiles?.[0];
  const p = latest?.payload ?? w?.profile;
  const pending = latest?.status === 'PENDING';
  return (
    <div className="workshop-profile">
      <PageTitle title="Hồ sơ xưởng">
        <p>
          Ban quản lý xét duyệt hồ sơ trước khi công bố. Bản đã duyệt vẫn hiển thị trong lúc chờ.
        </p>
      </PageTitle>
      {r.loading || cats.loading ? (
        <Loading>Đang tải hồ sơ và chuyên môn…</Loading>
      ) : r.error || cats.error || !w || !cats.data?.length ? (
        <>
          <ErrorBox
            error={r.error || cats.error || 'Chưa có dữ liệu xưởng hoặc chuyên môn để lập hồ sơ.'}
          />
          <button
            className="button secondary"
            onClick={() => {
              r.reload();
              cats.reload();
            }}
          >
            Thử lại
          </button>
        </>
      ) : (
        <>
          <section className="panel">
            <div className="section-heading">
              <h2>{p?.name ?? 'Thông tin xưởng'}</h2>
              {latest && <Status value={latest.status} />}
            </div>
            {pending && (
              <p className="pending-notice" role="status">
                Ban quản lý đã nhận hồ sơ lần {latest.revision}. Gửi lại sẽ thay thế bản đang chờ
                duyệt.
              </p>
            )}
            {latest?.status === 'REJECTED' && <p className="error-box">{latest.reviewReason}</p>}
            {!p && (
              <p className="muted">
                Điền thông tin và chọn ít nhất một ảnh xưởng. Bạn có thể bổ sung chứng nhận sau.
              </p>
            )}
            <ActionForm
              key={w.version}
              busyLabel="Đang tải ảnh và gửi hồ sơ…"
              fieldMessages={profileMessages}
              onSave={async (f) => {
                await submitProfile(f, w.version);
                r.reload();
                window.scrollTo(0, 0);
              }}
            >
              <div className="form-grid">
                <Input label="Tên xưởng" name="name" defaultValue={p?.name} required />
                <Input
                  label="Người đại diện"
                  name="representative"
                  defaultValue={p?.representative ?? actor.name}
                  required
                />
              </div>
              <Textarea
                label="Câu chuyện và lịch sử gia đình (ít nhất 20 ký tự)"
                name="story"
                defaultValue={p?.story}
                minLength={20}
                maxLength={6000}
                required
              />
              <Input label="Địa chỉ xưởng" name="address" defaultValue={p?.address} required />
              <div className="form-grid">
                <Input
                  label="Vĩ độ"
                  name="latitude"
                  type="number"
                  step="any"
                  min={-90}
                  max={90}
                  defaultValue={p?.latitude}
                  required
                />
                <Input
                  label="Kinh độ"
                  name="longitude"
                  type="number"
                  step="any"
                  min={-180}
                  max={180}
                  defaultValue={p?.longitude}
                  required
                />
                <Input
                  label="Số liên hệ"
                  name="phone"
                  type="tel"
                  defaultValue={p?.phone}
                  required
                />
              </div>
              <Specialties items={cats.data} selected={p?.categoryIds} />
              <ImageFields label="Ảnh xưởng" existing={p?.photoIds} />
              <ImageFields
                name="certificates"
                label="Chứng nhận (nếu có)"
                existing={p?.certificateIds}
              />
              <button className="button">{pending ? 'Gửi lại hồ sơ' : 'Gửi BQL xét duyệt'}</button>
            </ActionForm>
          </section>
          <section className="panel">
            <h2>Đón khách tham quan</h2>
            <p className="muted">Được tự cập nhật, không cần duyệt lại hồ sơ.</p>
            <ActionForm
              key={`visit-${w.version}`}
              onSave={async (f) => {
                await api('/api/workshops/visit', {
                  method: 'PATCH',
                  body: {
                    visitStatus: f.get('visitStatus') === 'on',
                    openingHours: field(f, 'openingHours'),
                  },
                });
                r.reload();
              }}
            >
              <label className="check">
                <input type="checkbox" name="visitStatus" defaultChecked={w.visitStatus} />
                Đang mở cửa đón khách
              </label>
              <Input
                label="Giờ mở cửa / ghi chú tham quan"
                name="openingHours"
                defaultValue={w.openingHours}
                maxLength={120}
              />
              <button className="button secondary">Lưu trạng thái đón khách</button>
            </ActionForm>
          </section>
          <section className="panel">
            <h2>Các lần gửi hồ sơ</h2>
            {w.profiles?.length ? (
              w.profiles.map((p) => (
                <div className="list-row" key={p.id}>
                  <span>
                    Lần {p.revision} · {p.payload.name}
                  </span>
                  <Status value={p.status} />
                  {p.reviewReason && <p>{p.reviewReason}</p>}
                </div>
              ))
            ) : (
              <p className="muted">Chưa gửi hồ sơ.</p>
            )}
          </section>
          <History items={w.history} />
        </>
      )}
    </div>
  );
}
export function ReviewProfilesPage() {
  const r = useResource<ProfileVersionView[]>('/api/workshops/reviews');
  const cats = useResource<{ id: string; name: string }[]>('/api/categories');
  return (
    <>
      <PageTitle title="Hồ sơ chờ duyệt">
        <p>
          Xưởng tự đăng ký. BQL xét hồ sơ ban đầu hoặc bản thay đổi, không duyệt từng sản phẩm/nhật
          ký.
        </p>
      </PageTitle>
      <ErrorBox error={r.error} />
      <button className="button secondary" onClick={r.reload}>
        Tải lại hồ sơ
      </button>
      {r.loading ? (
        <Loading />
      ) : !r.data?.length ? (
        <Empty>Không có hồ sơ chờ duyệt.</Empty>
      ) : (
        r.data.map((p) => (
          <section className="panel" key={p.id}>
            <div className="section-heading">
              <h2>{p.payload.name}</h2>
              <Status value={p.status} />
            </div>
            <p>
              Đại diện: {p.payload.representative} · {p.payload.phone}
            </p>
            <p>
              {p.payload.address} · {p.payload.latitude}, {p.payload.longitude}
            </p>
            <p>
              Chuyên môn:{' '}
              {p.payload.categoryIds
                .map((id) => cats.data?.find((c) => c.id === id)?.name ?? 'Đang tải')
                .join(', ')}
            </p>
            <p className="prose">{p.payload.story}</p>
            <div className="image-strip">
              {[...p.payload.photoIds, ...p.payload.certificateIds].map((id) => (
                <Photo key={id} id={id} alt="Ảnh hồ sơ gửi BQL" hero />
              ))}
            </div>
            <ActionForm
              onSave={async (f) => {
                await api(`/api/workshops/profiles/${p.id}/review`, {
                  method: 'POST',
                  body: { approved: field(f, 'approved') === 'true', reason: field(f, 'reason') },
                });
                r.reload();
              }}
            >
              <Select name="approved" label="Kết quả xét duyệt" required defaultValue="">
                <option value="" disabled>
                  Chọn kết quả
                </option>
                <option value="true">Duyệt hồ sơ</option>
                <option value="false">Từ chối, yêu cầu chỉnh sửa</option>
              </Select>
              <Textarea
                label="Lý do / nội dung đã kiểm tra"
                name="reason"
                minLength={5}
                maxLength={2000}
                required
              />
              <button className="button">Ghi nhận quyết định</button>
            </ActionForm>
          </section>
        ))
      )}
    </>
  );
}
