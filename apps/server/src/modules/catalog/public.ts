import type { PrismaClient } from '../../generated/prisma/client.ts';
import { createCatalog } from './business/catalog.ts';
import { catalogRoutes } from './controller/routes.ts';
export function catalogModule(db: PrismaClient) {
  const business = createCatalog(db);
  return { business, router: catalogRoutes(business) };
}
