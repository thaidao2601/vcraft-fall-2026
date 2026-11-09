import { Link } from 'react-router-dom';
import type { Page, ProductView, WorkshopView } from '@vcraft/contracts';
import { useResource } from '../../ui/hooks';
import { ProductCard } from './PublicCatalog';
import { Photo } from '../../ui/Photo';
import { ErrorBox, Loading } from '../../ui/forms';
export function Home() {
  const products = useResource<Page<ProductView>>('/api/products');
  const workshops = useResource<WorkshopView[]>('/api/workshops');
  const hero = products.data?.items[0];
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="tiny-star">✳</span> TRIỂN LÃM SỐ LÀNG GỐM BÁT TRÀNG
          </span>
          <h1>
            Từ đất,
            <br />
            <em>thành chuyện.</em>
          </h1>
          <p>
            Gặp những bàn tay giữ lửa nghề. Khám phá những món gốm, câu chuyện xưởng và hành trình
            làm nên từng lô sản phẩm.
          </p>
          <div className="button-row">
            <Link className="button" to="/san-pham">
              Khám phá sản phẩm ↗
            </Link>
            <Link className="text-link" to="/ban-do">
              Dạo một vòng làng gốm →
            </Link>
          </div>
          <div className="hero-footnote">
            <span className="seal" aria-hidden="true">
              vC
            </span>
            <span>
              Mỗi dáng gốm một nét riêng.
              <br />
              <strong>Mỗi lô một hành trình có thể theo dấu.</strong>
            </span>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-orbit" aria-hidden="true" />
          <div className="hero-image">
            <Photo id={hero?.photoIds[0]} alt={hero?.name ?? 'Gốm Bát Tràng'} hero />
          </div>
          <span className="hero-caption">ĐẤT · BÀN TAY · LỬA</span>
          <div className="hero-tag">
            <span className="eyebrow">NGƯỜI LÀM NÊN</span>
            <strong>{hero?.workshop.profile?.name ?? 'Những xưởng gốm trong làng'}</strong>
            <Link to="/xuong">Nghe câu chuyện ↗</Link>
          </div>
        </div>
      </section>
      <div className="craft-strip">
        <span>Đất mang dáng hình</span>
        <span aria-hidden="true">✳</span>
        <span>Men giữ dấu tay</span>
        <span aria-hidden="true">✳</span>
        <span>Câu chuyện được nối dài</span>
      </div>
      <section className="container section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ĐƯỢC LÀM BẰNG SỰ TỈ MỈ</span>
            <h2>Gốm cho những điều thường ngày</h2>
          </div>
          <Link className="text-link" to="/san-pham">
            Xem bộ sưu tập →
          </Link>
        </div>
        <ErrorBox error={products.error} />
        {products.loading ? (
          <Loading />
        ) : (
          <div className="product-grid">
            {products.data?.items.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
      <section className="story-band">
        <div className="container story-grid">
          <div>
            <span className="eyebrow">MỘT CHIẾC CỐC, NHIỀU BÀN TAY</span>
            <h2>
              Đơn hàng lớn.
              <br />
              Cùng nhau làm nên.
            </h2>
          </div>
          <div>
            <p>
              Bạn đưa ra quy cách và số lượng. Các xưởng phù hợp chào giá, bạn chọn và chia phần
              việc theo khả năng đáp ứng — rõ giá, rõ tiến độ, rõ nguồn gốc.
            </p>
            <Link className="button light" to="/yeu-cau/moi">
              Tạo yêu cầu báo giá ↗
            </Link>
          </div>
        </div>
      </section>
      <section className="container section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">GIỮ LỬA NGHỀ</span>
            <h2>Đằng sau những dáng gốm</h2>
          </div>
          <Link className="text-link" to="/xuong">
            Gặp các xưởng →
          </Link>
        </div>
        <ErrorBox error={workshops.error} />
        <div className="home-workshops">
          {workshops.data?.slice(0, 2).map((w) => (
            <Link className="home-workshop" key={w.id} to={`/xuong/${w.id}`}>
              <Photo id={w.profile?.photoIds[0]} alt={w.profile?.name ?? 'Xưởng'} />
              <div>
                <span className="eyebrow">HỒ SƠ XƯỞNG ĐÃ DUYỆT</span>
                <h3>{w.profile?.name}</h3>
                <p className="clamp-3">{w.profile?.story}</p>
                <span className="text-link">Khám phá xưởng ↗</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
