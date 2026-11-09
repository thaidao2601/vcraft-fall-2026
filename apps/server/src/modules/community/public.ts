import type { PrismaClient } from '../../generated/prisma/client.ts';
import { createCommunity } from './business/community.ts';
import { communityRoutes } from './controller/routes.ts';
export function communityModule(db: PrismaClient) {
  const business = createCommunity(db);
  return { business, router: communityRoutes(business) };
}
