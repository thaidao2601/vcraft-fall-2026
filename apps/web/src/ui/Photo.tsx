import { mediaUrl } from '@vcraft/contracts';
export function Photo({ id, alt, hero = false }: { id?: string; alt: string; hero?: boolean }) {
  return id ? (
    <img
      src={mediaUrl(id, hero ? 'master' : 'thumb')}
      alt={alt}
      loading={hero ? 'eager' : 'lazy'}
      decoding="async"
    />
  ) : (
    <div className="photo-empty">Ảnh đang cập nhật</div>
  );
}
