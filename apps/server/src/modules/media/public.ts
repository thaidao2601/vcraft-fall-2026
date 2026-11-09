import type { PrismaClient } from '../../generated/prisma/client.ts';
import { createMedia } from './business/media.ts';
import { mediaRoutes } from './controller/routes.ts';
export { verifyAssets } from './business/media.ts';
export function mediaModule(db: PrismaClient, root: string) {
  const business = createMedia(db, root);
  return { business, router: mediaRoutes(business) };
}
