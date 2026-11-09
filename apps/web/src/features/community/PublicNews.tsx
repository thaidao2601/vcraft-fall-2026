import { Link, useParams } from 'react-router-dom';
import type { NewsView, Page } from '@vcraft/contracts';
import { useState } from 'react';
import { useResource } from '../../ui/hooks';
import { date } from '../../http';
import { Photo } from '../../ui/Photo';
import { PageTitle, ErrorBox, Loading, Pager, Empty } from '../../ui/forms';
export function NewsPage() {
  const [page, setPage] = useState(1);
  const r = useResource<Page<NewsView>>(`/api/news?page=${page}`);
  return (
    <div className="container">
      <PageTitle eyebrow="NHỊP SỐNG LÀNG NGHỀ" title="Chuyện trong làng">
        <p>Thông báo, kiến thức và những điều cần biết từ Ban quản lý.</p>
      </PageTitle>
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : (
        r.data && (
          <>
            <div className="news-grid">
              {r.data.items.map((n) => (
                <article key={n.id} className="news-card">
                  <Link to={`/tin-tuc/${n.id}`}>
                    <Photo id={n.photoIds[0]} alt={n.title} />
                  </Link>
                  <span className="eyebrow">{date(n.createdAt)}</span>
                  <h2>
                    <Link to={`/tin-tuc/${n.id}`}>{n.title}</Link>
                  </h2>
                  <p className="clamp-3 muted">{n.content}</p>
                </article>
              ))}
            </div>
            {!r.data.items.length && <Empty>Chưa có tin được công bố.</Empty>}
            <Pager page={page} hasMore={r.data.hasMore} onChange={setPage} />
          </>
        )
      )}
    </div>
  );
}
export function NewsDetailPage() {
  const { id } = useParams();
  const r = useResource<NewsView>(`/api/news/${id}`);
  return (
    <article className="container narrow">
      <Link className="back-link" to="/tin-tuc">
        ← Chuyện trong làng
      </Link>
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : (
        r.data && (
          <>
            <PageTitle eyebrow={`BAN QUẢN LÝ · ${date(r.data.createdAt)}`} title={r.data.title} />
            <div className="gallery">
              {r.data.photoIds.map((id) => (
                <Photo key={id} id={id} alt={r.data!.title} hero />
              ))}
            </div>
            <p className="prose article-content">{r.data.content}</p>
          </>
        )
      )}
    </article>
  );
}
