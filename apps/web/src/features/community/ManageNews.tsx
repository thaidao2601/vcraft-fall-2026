import { useState } from 'react';
import type { Page, NewsView } from '@vcraft/contracts';
import { useResource } from '../../ui/hooks';
import { api, collectImages, field } from '../../http';
import {
  ActionForm,
  Input,
  Textarea,
  ImageFields,
  PageTitle,
  ErrorBox,
  Loading,
  Pager,
} from '../../ui/forms';
export function NewsManager() {
  const [page, setPage] = useState(1);
  const r = useResource<Page<NewsView>>(`/api/news?page=${page}`);
  const [editing, setEditing] = useState<NewsView | null>(null);
  return (
    <>
      <PageTitle title="Tin cộng đồng" />
      <section className="panel">
        <h2>{editing ? 'Chỉnh sửa tin' : 'Tin mới'}</h2>
        <ActionForm
          key={editing ? `${editing.id}-${editing.version}` : 'new'}
          reset={!editing}
          onSave={async (f) => {
            const body = {
              title: field(f, 'title'),
              content: field(f, 'content'),
              photoIds: await collectImages(f, 'photos'),
              isPublished: f.get('isPublished') === 'on',
              ...(editing ? { expectedVersion: editing.version } : {}),
            };
            await api(editing ? `/api/news/${editing.id}` : '/api/news', {
              method: editing ? 'PUT' : 'POST',
              body,
            });
            setEditing(null);
            r.reload();
          }}
        >
          <Input label="Tiêu đề" name="title" defaultValue={editing?.title} required />
          <Textarea label="Nội dung" name="content" defaultValue={editing?.content} required />
          <ImageFields existing={editing?.photoIds} />
          <label className="check">
            <input
              type="checkbox"
              name="isPublished"
              defaultChecked={editing?.isPublished ?? false}
            />
            Công bố cho cộng đồng
          </label>
          <div className="button-row">
            <button className="button">Lưu tin</button>
            {editing && (
              <button type="button" className="button secondary" onClick={() => setEditing(null)}>
                Tin mới
              </button>
            )}
          </div>
        </ActionForm>
      </section>
      <ErrorBox error={r.error} />
      {r.loading ? (
        <Loading />
      ) : (
        r.data && (
          <>
            <div className="panel">
              {r.data.items.map((n) => (
                <div className="list-row" key={n.id}>
                  <strong>{n.title}</strong>
                  <span>{n.isPublished ? 'Đã công bố' : 'Chưa công bố'}</span>
                  <button className="button secondary small" onClick={() => setEditing(n)}>
                    Chỉnh sửa
                  </button>
                </div>
              ))}
            </div>
            <Pager page={page} hasMore={r.data.hasMore} onChange={setPage} />
          </>
        )
      )}
    </>
  );
}
