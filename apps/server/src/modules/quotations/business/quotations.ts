import type { PrismaClient } from '../../../generated/prisma/client.ts';
import { readOperations } from './access.ts';
import { requestOperations } from './requests.ts';
import { progressOperations } from './progress.ts';
import { supervisionOperations } from './supervision.ts';
export function createQuotations(db: PrismaClient) {
  return {
    ...readOperations(db),
    ...requestOperations(db),
    ...progressOperations(db),
    ...supervisionOperations(db),
  };
}
