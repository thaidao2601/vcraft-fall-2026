import type { PrismaClient } from '../../generated/prisma/client.ts';
import { createIdentity } from './business/identity.ts';
import { identityRoutes } from './controller/routes.ts';
export function identityModule(db: PrismaClient) {
  const business = createIdentity(db);
  return { business, router: identityRoutes(business) };
}
