import { newsInput, type newsUpdate, type Actor } from '@vcraft/contracts';
import type { z } from 'zod';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { allowed, ensure } from '../../../errors.ts';
import { recordAudit } from '../../../audit.ts';
import { verifyAssets } from '../../media/public.ts';
import * as data from '../data/queries.ts';

export function createCommunity(db: PrismaClient) {
  return {
    async list(actor: Actor | null, page: number) {
      const items = await data.listNews(db, page, actor?.role === 'ADMIN');
      return { items: items.slice(0, 20), page, hasMore: items.length > 20 };
    },
    async get(actor: Actor | null, id: string) {
      const n = await data.findNews(db, id);
      ensure(
        n && (n.isPublished || actor?.role === 'ADMIN'),
        404,
        'NOT_FOUND',
        'Không tìm thấy tin.',
      );
      return n;
    },
    async save(
      actor: Actor | null,
      input: z.infer<typeof newsInput> | z.infer<typeof newsUpdate>,
      id?: string,
    ) {
      allowed(actor, 'ADMIN');
      return data.withTransaction(db, async (tx) => {
        const body = newsInput.parse(input);
        const old = id ? await data.findNews(tx, id) : null;
        if (id) ensure(old, 404, 'NOT_FOUND', 'Không tìm thấy tin.');
        await verifyAssets(tx, actor.id, body.photoIds, body.isPublished);
        let news;
        if (id) {
          const result = await data.updateNews(
            tx,
            id,
            (input as z.infer<typeof newsUpdate>).expectedVersion,
            body,
          );
          ensure(result.count, 409, 'NEWS_CHANGED', 'Tin đã thay đổi. Hãy tải lại.');
          news = (await data.findNews(tx, id))!;
        } else news = await data.saveNews(tx, { ...body, authorId: actor.id });
        await recordAudit(tx, actor, {
          action: id ? 'NEWS_UPDATED' : 'NEWS_CREATED',
          targetType: 'NEWS',
          targetId: news.id,
          details: { before: old, after: body },
        });
        return news;
      });
    },
  };
}
