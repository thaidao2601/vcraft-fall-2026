import type { WorkshopView, ProfileVersionView } from '@vcraft/contracts';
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
} from '../../ui/forms';
import { Photo } from '../../ui/Photo';
import { useAuth } from '../identity/Auth';

export function WorkshopProfilePage() {
  const { actor } = useAuth();
  const r = useResource<WorkshopView>(actor?.role === 'ARTISAN' ? '/api/workshops/mine' : null);
  const cats = useResource<{ id: string; name: string }[]>('/api/categories');
  if (actor?.role !== 'ARTISAN') return <Empty>Trang này dành cho đại diện xưởng.</Empty>;
  const w = r.data;
  const p = w?.profiles?.[0]?.payload ?? w?.profile;
  return (
    <>
      <PageTitle title="Hồ sơ xưởng">
        <p>Hồ sơ mới hoặc thay đổi cần BQL duyệt. Bản đã duyệt vẫn công khai trong lúc chờ.</p>
      </PageTitle>
      <ErrorBox error={r.error || cats.error} />
      {r.loading ? (
        <Loading />
      ) : (
        w && (
          <>
            <section className="panel">
              <h2>{w.profile ? 'Hồ sơ đang hoạt động' : 'Hoàn thiện hồ sơ để bắt đầu'}</h2>
              <p>
                {w.profile
                  ? w.profile.name
                  : 'Bạn có thể gửi hồ sơ và ảnh. Sản phẩm/chào giá chỉ mở sau khi BQL duyệt.'}
              </p>
              <ActionForm
                key={w.version}
                onSave={async (f) => {
                  await api('/api/workshops/profiles', {
                    method: 'POST',
                    body: {
                      expectedVersion: w.version,
                      name: field(f, 'name'),
                      representative: field(f, 'representative'),
                      story: field(f, 'story'),
                      address: field(f, 'address'),
                      phone: field(f, 'phone'),
                      latitude: Number(field(f, 'latitude')),
                      longitude: Number(field(f, 'longitude')),
                      categoryIds: f.getAll('categoryIds').map(String),
                      photoIds: await collectImages(f, 'photos'),
                      certificateIds: await collectImages(f, 'certificates'),
                    },
                  });
                  r.reload();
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
                  label="Câu chuyện & lịch sử gia đình"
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
                <div className="field">
                  <span>Chuyên môn sản xuất</span>
                  <div className="checks">
                    {cats.data?.map((c) => (
                      <label key={c.id}>
                        <input
                          type="checkbox"
                          name="categoryIds"
                          value={c.id}
                          defaultChecked={p?.categoryIds.includes(c.id)}
                        />
                        {c.name}
                      </label>
                    ))}
                  </div>
                </div>
                <ImageFields label="Ảnh xưởng" existing={p?.photoIds} />
                <ImageFields
                  name="certificates"
                  label="Chứng nhận (nếu có)"
                  existing={p?.certificateIds}
                />
                <button className="button">Gửi BQL xét duyệt</button>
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
        )
      )}
    </>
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
