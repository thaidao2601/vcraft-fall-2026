import type { PrismaClient } from '../../generated/prisma/client.ts';
import { createWorkshops } from './business/workshops.ts';
import { workshopRoutes } from './controller/routes.ts';
export function workshopsModule(db: PrismaClient) {
  const business = createWorkshops(db);
  return { business, router: workshopRoutes(business) };
}
