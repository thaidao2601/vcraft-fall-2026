export const mediaUrl = (id: string, variant: 'master' | 'thumb' = 'master') =>
  `/api/media/${encodeURIComponent(id)}/${variant}`;
