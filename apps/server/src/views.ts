import { profileInput } from '@vcraft/contracts';
import type {
  ProfileVersion,
  Workshop,
  ProductionBatch,
  ProductionMilestone,
} from './generated/prisma/client.ts';

export const profile = (value: unknown) => profileInput.parse(value);
export const workshopView = (w: Workshop & { currentProfile: ProfileVersion | null }) => ({
  id: w.id,
  ownerId: w.ownerId,
  version: w.version,
  visitStatus: w.visitStatus,
  openingHours: w.openingHours,
  profile: w.currentProfile ? profile(w.currentProfile.payload) : null,
});
export const today = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
export const batchView = (
  b: ProductionBatch & {
    originProfile: ProfileVersion;
    product: { id: string; name: string };
    milestones: ProductionMilestone[];
  },
  privateView = false,
) => ({
  id: b.id,
  publicCode: b.publicCode,
  name: b.name,
  quantity: b.quantity,
  workshopId: b.workshopId,
  productId: b.productId,
  ...(privateView ? { allocationId: b.allocationId } : {}),
  originProfile: profile(b.originProfile.payload),
  product: b.product,
  milestones: b.milestones.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description,
    occurredAt: m.occurredAt,
    photoIds: m.photoIds,
    version: m.version,
  })),
});
