import type { PrismaClient } from '../../generated/prisma/client.ts';
import { createQuotations } from './business/quotations.ts';
import { quotationRoutes } from './controller/routes.ts';
export function quotationsModule(db: PrismaClient) {
  const business = createQuotations(db);
  return { business, router: quotationRoutes(business) };
}
