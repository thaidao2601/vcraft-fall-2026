import { Link, useParams, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerUrl from 'leaflet/dist/images/marker-icon.png';
import markerRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';
import type { WorkshopView, Page, ProductView } from '@vcraft/contracts';
import { useResource } from '../../ui/hooks';
import { Photo } from '../../ui/Photo';
import { PageTitle, ErrorBox, Loading, Empty } from '../../ui/forms';
import { ProductCard } from '../catalog/PublicCatalog';

const pin = L.icon({
  iconUrl: markerUrl,
  iconRetinaUrl: markerRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
export function WorkshopCard({ workshop: w }: { workshop: WorkshopView }) {
  return (
    <article className="workshop-card">
      <Link className="workshop-photo" to={`/xuong/${w.id}`}>
        <Photo id={w.profile?.photoIds[0]} alt={w.profile?.name ?? 'Xưởng'} />
      </Link>
      <div>
        <span className={`visit-dot ${w.visitStatus ? 'open' : ''}`}>
          {w.visitStatus ? 'Đang đón khách' : 'Chưa đón khách'}
        </span>
        <h2>
          <Link to={`/xuong/${w.id}`}>{w.profile?.name}</Link>
        </h2>
        <p className="muted">{w.profile?.address}</p>
        <p className="clamp-3">{w.profile?.story}</p>
        <Link className="text-link" to={`/xuong/${w.id}`}>
          Nghe chuyện xưởng ↗
        </Link>
      </div>
    </article>
  );
}
export function WorkshopsPage() {
  const r = useResource<WorkshopView[]>('/api/workshops');
  return (
    <div className="container">
      <PageTitle eyebrow="NHỮNG NGƯỜI GIỮ LỬA" title="Một làng nghề. Nhiều câu chuyện.">
        <p>Gặp những xưởng gốm và tìm hiểu hồ sơ đã được Ban quản lý duyệt.</p>
      </PageTitle>
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : r.data?.length ? (
        <div className="workshop-list">
          {r.data.map((w) => (
            <WorkshopCard key={w.id} workshop={w} />
          ))}
        </div>
      ) : (
        <Empty>Chưa có xưởng được duyệt.</Empty>
      )}
    </div>
  );
}
export function WorkshopPage() {
  const { id } = useParams();
  const r = useResource<WorkshopView>(`/api/workshops/${id}`);
  const products = useResource<Page<ProductView>>(`/api/products?workshopId=${id}`);
  const p = r.data?.profile;
  return (
    <div className="container">
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : r.data && p ? (
        <>
          <div className="workshop-hero">
            <Photo id={p.photoIds[0]} alt={p.name} hero />
            <div>
              <span className="eyebrow">HỒ SƠ XƯỞNG ĐÃ DUYỆT</span>
              <h1>{p.name}</h1>
              <p>{p.address}</p>
              <span className={`visit-dot ${r.data.visitStatus ? 'open' : ''}`}>
                {r.data.visitStatus ? 'Đang đón khách' : 'Chưa đón khách'}
              </span>
              <p>{r.data.openingHours}</p>
            </div>
          </div>
          <section className="story-section">
            <span className="eyebrow">CÂU CHUYỆN NGƯỜI LÀM NGHỀ</span>
            <h2>Người đại diện · {p.representative}</h2>
            <p className="prose">{p.story}</p>
            <p>
              Liên hệ: <a href={`tel:${p.phone.replace(/[^\d+]/g, '')}`}>{p.phone}</a>
            </p>
          </section>
          <div className="image-strip">
            {p.photoIds.slice(1).map((id) => (
              <Photo key={id} id={id} alt={`Bên trong ${p.name}`} hero />
            ))}
          </div>
          {!!p.certificateIds.length && (
            <section>
              <h2>Chứng nhận trong hồ sơ</h2>
              <div className="image-strip">
                {p.certificateIds.map((id) => (
                  <Photo key={id} id={id} alt="Chứng nhận do xưởng cung cấp" hero />
                ))}
              </div>
            </section>
          )}
          <section className="section">
            <h2>Sản phẩm của xưởng</h2>
            <ErrorBox error={products.error} />
            <div className="product-grid">
              {products.data?.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <Link className="text-link" to={`/san-pham?workshopId=${id}`}>
              Xem tất cả sản phẩm ↗
            </Link>
          </section>
        </>
      ) : (
        !r.error && <Empty>Hồ sơ đang chờ duyệt. Xem tiến độ trong không gian của bạn.</Empty>
      )}
    </div>
  );
}
export function MapPage() {
  const [tileError, setTileError] = useState(false);
  const r = useResource<WorkshopView[]>('/api/workshops');
  const holder = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (!holder.current || !r.data) return;
    const first = r.data[0]?.profile;
    const map = L.map(holder.current).setView(
      first ? [first.latitude, first.longitude] : [21, 105.9],
      14,
    );
    setTileError(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    })
      .on('tileerror', () => setTileError(true))
      .addTo(map);
    for (const w of r.data)
      if (w.profile) {
        const element = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = w.profile.name;
        const state = document.createElement('p');
        state.textContent = w.visitStatus ? 'Đang đón khách' : 'Chưa đón khách';
        const button = document.createElement('button');
        button.textContent = 'Xem câu chuyện xưởng';
        button.addEventListener('click', () => navigate(`/xuong/${w.id}`));
        element.append(title, state, button);
        L.marker([w.profile.latitude, w.profile.longitude], { icon: pin, title: w.profile.name })
          .addTo(map)
          .bindPopup(element);
      }
    return () => {
      map.remove();
    };
  }, [r.data, navigate]);
  return (
    <div className="container">
      <PageTitle eyebrow="DẠO MỘT VÒNG LÀNG GỐM" title="Những điểm dừng ở Bát Tràng">
        <p>
          Bấm ghim để xem xưởng và trạng thái đón khách. Vị trí xưởng demo chỉ mang tính minh họa.
        </p>
      </PageTitle>
      <ErrorBox error={r.error} />
      {r.loading && <Loading />}
      {tileError && (
        <p role="status" className="error-box">
          Không tải được nền bản đồ. Bạn vẫn có thể bấm ghim và xem danh sách xưởng bên dưới.
        </p>
      )}
      <div className="village-map" ref={holder} role="region" aria-label="Bản đồ các xưởng gốm" />
      <section className="section">
        <h2>Danh sách xưởng</h2>
        <p className="muted">Bạn vẫn xem danh sách và hồ sơ khi nền bản đồ không tải được.</p>
        <div className="workshop-list">
          {r.data?.map((w) => (
            <WorkshopCard key={w.id} workshop={w} />
          ))}
        </div>
      </section>
    </div>
  );
}
