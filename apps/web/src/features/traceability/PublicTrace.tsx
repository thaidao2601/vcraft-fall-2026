import { Link, useParams } from 'react-router-dom';
import type { BatchView } from '@vcraft/contracts';
import { useResource } from '../../ui/hooks';
import { date } from '../../http';
import { Photo } from '../../ui/Photo';
import { PageTitle, Loading, ErrorBox, History, Empty } from '../../ui/forms';
import { useAuth } from '../identity/Auth';
export function TracePage() {
  const { code } = useParams();
  const r = useResource<BatchView & { publicUrl: string }>(`/api/trace/${code}`);
  const { actor } = useAuth();
  const b = r.data;
  return (
    <div className="container narrow">
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : (
        b && (
          <>
            <PageTitle eyebrow="HÀNH TRÌNH TỪ ĐẤT ĐẾN TAY BẠN" title={b.name}>
              <p>
                Lô {b.quantity.toLocaleString('vi-VN')} sản phẩm · {b.product.name}
              </p>
            </PageTitle>
            <div className="trace-origin">
              <div>
                <span className="eyebrow">NGUỒN GỐC TẠI LÚC TẠO LÔ</span>
                <h2>{b.originProfile.name}</h2>
                <p>{b.originProfile.address}</p>
                <p className="prose">{b.originProfile.story}</p>
                <Link className="text-link" to={`/xuong/${b.workshopId}`}>
                  Hồ sơ xưởng hiện hành ↗
                </Link>
              </div>
              <a
                href={`/api/trace/${b.publicCode}/qr`}
                download={`vcraft-${b.publicCode}.png`}
                className="qr"
              >
                <img src={`/api/trace/${b.publicCode}/qr`} alt="Mã QR truy xuất lô này" />
                <span>Tải mã QR của lô ↓</span>
              </a>
            </div>
            <section className="section">
              <h2>Nhật ký làm nghề</h2>
              <p className="muted">
                Nhật ký do xưởng công bố; các thay đổi được lưu để Ban quản lý kiểm tra.
              </p>
              {!b.milestones.length ? (
                <Empty>Xưởng đang cập nhật những mốc đầu tiên.</Empty>
              ) : (
                <ol className="production-timeline">
                  {b.milestones.map((m, i) => (
                    <li key={m.id}>
                      <span className="step-number">{String(i + 1).padStart(2, '0')}</span>
                      <div>
                        <span className="eyebrow">{date(m.occurredAt)}</span>
                        <h3>{m.title}</h3>
                        <p className="prose">{m.description}</p>
                        <div className="image-strip">
                          {m.photoIds.map((id) => (
                            <Photo key={id} id={id} alt={`Minh chứng: ${m.title}`} hero />
                          ))}
                        </div>
                        {m.version > 0 && (
                          <small className="muted">
                            Mốc đã được cập nhật; lịch sử lưu cho xưởng và BQL.
                          </small>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
            {actor && (actor.role === 'ADMIN' || actor.workshopId === b.workshopId) && (
              <History items={b.history} />
            )}
          </>
        )
      )}
    </div>
  );
}
