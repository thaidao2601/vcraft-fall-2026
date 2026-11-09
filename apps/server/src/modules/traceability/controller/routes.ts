import { Router } from 'express';
import {
  id,
  listQuery,
  batchInput,
  milestoneInput,
  milestoneUpdate,
  inspectionInput,
} from '@vcraft/contracts';
import type { createTraceability } from '../business/traceability.ts';
export function traceabilityRoutes(b: ReturnType<typeof createTraceability>) {
  const r = Router();
  r.get('/products/:id/batches', async (req, res) =>
    res.json(await b.forProduct(id.parse(req.params.id), listQuery.parse(req.query).page)),
  );
  r.get('/batches', async (req, res) =>
    res.json(await b.list(req.actor, listQuery.parse(req.query).page)),
  );
  r.post('/batches', async (req, res) =>
    res.status(201).json(await b.create(req.actor, batchInput.parse(req.body))),
  );
  r.post('/batches/:id/milestones', async (req, res) =>
    res
      .status(201)
      .json(await b.milestone(req.actor, id.parse(req.params.id), milestoneInput.parse(req.body))),
  );
  r.put('/batches/:id/milestones/:milestoneId', async (req, res) =>
    res.json(
      await b.milestone(
        req.actor,
        id.parse(req.params.id),
        milestoneUpdate.parse(req.body),
        id.parse(req.params.milestoneId),
      ),
    ),
  );
  r.post('/batches/:id/inspect', async (req, res) =>
    res.json(await b.inspect(req.actor, id.parse(req.params.id), inspectionInput.parse(req.body))),
  );
  r.get('/trace/:code', async (req, res) =>
    res.json(await b.trace(req.actor, id.parse(req.params.code))),
  );
  r.get('/trace/:code/qr', async (req, res) => {
    const png = await b.qr(id.parse(req.params.code));
    res.type('png').set('Cache-Control', 'public, max-age=3600').send(png);
  });
  return r;
}
