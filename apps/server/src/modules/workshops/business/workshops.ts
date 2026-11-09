import type { Actor } from '@vcraft/contracts';
import {
  profileInput,
  type profileSubmission,
  type reviewInput,
  type visitInput,
} from '@vcraft/contracts';
import type { z } from 'zod';
import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { allowed, ensure } from '../../../errors.ts';
import { workshopView } from '../../../views.ts';
import { history, recordAudit } from '../../../audit.ts';
import { verifyAssets } from '../../media/public.ts';
import * as data from '../data/queries.ts';

export function createWorkshops(db: PrismaClient) {
  return {
    async list(categoryId?: string) {
      return (await data.listPublic(db))
        .map(workshopView)
        .filter((w) => !categoryId || w.profile?.categoryIds.includes(categoryId));
    },
    async get(actor: Actor | null, id: string) {
      const w = await data.findWorkshop(db, id);
      ensure(
        w && (w.currentProfileId || (actor && (actor.role === 'ADMIN' || w.ownerId === actor.id))),
        404,
        'NOT_FOUND',
        'Không tìm thấy xưởng.',
      );
      const privateView = actor && (actor.role === 'ADMIN' || w.ownerId === actor.id);
      return {
        ...workshopView(w),
        ...(privateView
          ? {
              profiles: w.profiles.map((p) => ({ ...p, payload: profileInput.parse(p.payload) })),
              history: await history(db, 'WORKSHOP', id, actor!),
            }
          : {}),
      };
    },
    async mine(actor: Actor | null) {
      allowed(actor, 'ARTISAN');
      const w = await data.findMine(db, actor.id);
      ensure(w, 404, 'NOT_FOUND', 'Không tìm thấy xưởng.');
      return this.get(actor, w.id);
    },
    async submit(actor: Actor | null, input: z.infer<typeof profileSubmission>) {
      allowed(actor, 'ARTISAN');
      ensure(actor.workshopId, 403, 'NO_WORKSHOP', 'Tài khoản chưa có xưởng.');
      return data.withTransaction(db, async (tx) => {
        const touched = await data.touchWorkshop(tx, actor.workshopId!, input.expectedVersion);
        ensure(touched.count === 1, 409, 'PROFILE_CHANGED', 'Hồ sơ đã thay đổi. Hãy tải lại.');
        const payload = profileInput.parse(input);
        ensure(
          (await data.categoryCount(tx, payload.categoryIds)) === payload.categoryIds.length,
          422,
          'CATEGORY_INVALID',
          'Phân loại không hợp lệ hoặc bị trùng.',
        );
        await verifyAssets(tx, actor.id, [...payload.photoIds, ...payload.certificateIds]);
        const p = await data.submitProfile(tx, actor.workshopId!, payload);
        await recordAudit(tx, actor, {
          action: 'PROFILE_SUBMITTED',
          targetType: 'WORKSHOP',
          targetId: actor.workshopId!,
          workshopId: actor.workshopId!,
          details: { profileId: p.id, revision: p.revision, profile: payload },
        });
        return p;
      });
    },
    async reviews(actor: Actor | null) {
      allowed(actor, 'ADMIN');
      return data.pendingProfiles(db);
    },
    async review(actor: Actor | null, id: string, input: z.infer<typeof reviewInput>) {
      allowed(actor, 'ADMIN');
      return data.withTransaction(db, async (tx) => {
        const initial = await data.findProfile(tx, id);
        ensure(initial, 404, 'NOT_FOUND', 'Không tìm thấy hồ sơ.');
        await data.touchWorkshop(tx, initial.workshopId);
        const p = await data.findProfile(tx, id);
        ensure(
          p?.status === 'PENDING',
          409,
          'PROFILE_CHANGED',
          'Hồ sơ đã được xét hoặc thay thế. Hãy tải lại.',
        );
        const payload = profileInput.parse(p.payload);
        if (input.approved) {
          ensure(
            (await data.categoryCount(tx, payload.categoryIds)) === payload.categoryIds.length,
            422,
            'CATEGORY_INVALID',
            'Phân loại không còn hợp lệ.',
          );
          await verifyAssets(
            tx,
            p.workshop.ownerId,
            [...payload.photoIds, ...payload.certificateIds],
            true,
          );
          await data.activateProfile(tx, p.workshopId, p.id);
        }
        const reviewed = await data.decideProfile(tx, id, input.approved, actor.id, input.reason);
        await recordAudit(tx, actor, {
          action: input.approved ? 'PROFILE_APPROVED' : 'PROFILE_REJECTED',
          targetType: 'WORKSHOP',
          targetId: p.workshopId,
          workshopId: p.workshopId,
          reason: input.reason,
          details: { profileId: id, profile: payload },
        });
        return reviewed;
      });
    },
    async visit(actor: Actor | null, input: z.infer<typeof visitInput>) {
      allowed(actor, 'ARTISAN');
      ensure(actor.workshopId, 403, 'NO_WORKSHOP', 'Không có xưởng.');
      return data.withTransaction(db, async (tx) => {
        const w = await data.setVisit(tx, actor.workshopId!, input.visitStatus, input.openingHours);
        await recordAudit(tx, actor, {
          action: 'VISIT_UPDATED',
          targetType: 'WORKSHOP',
          targetId: w.id,
          workshopId: w.id,
          details: input,
        });
        return { ok: true };
      });
    },
  };
}
