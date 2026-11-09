import type { PrismaClient } from '../../generated/prisma/client.ts';
import { createTraceability } from './business/traceability.ts';
import { traceabilityRoutes } from './controller/routes.ts';
export function traceabilityModule(db: PrismaClient, url: string) {
  const business = createTraceability(db, url);
  return { business, router: traceabilityRoutes(business) };
}
