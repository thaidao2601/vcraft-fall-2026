import { Router } from 'express';
import {
  id,
  listQuery,
  requestInput,
  requestUpdate,
  bidInput,
  acceptanceInput,
  allocationAction,
  targetReasonInput,
  reasonInput,
  reviewInput,
} from '@vcraft/contracts';
import type { createQuotations } from '../business/quotations.ts';
export function quotationRoutes(b: ReturnType<typeof createQuotations>) {
  const r = Router();
  r.get('/quote-requests', async (req, res) =>
    res.json(await b.requests(req.actor, listQuery.parse(req.query).page)),
  );
  r.post('/quote-requests', async (req, res) =>
    res.status(201).json(await b.save(req.actor, requestInput.parse(req.body))),
  );
  r.get('/quote-requests/:id', async (req, res) =>
    res.json(await b.request(req.actor, id.parse(req.params.id))),
  );
  r.put('/quote-requests/:id', async (req, res) =>
    res.json(await b.save(req.actor, requestUpdate.parse(req.body), id.parse(req.params.id))),
  );
  r.post('/quote-requests/:id/send', async (req, res) =>
    res.json(await b.send(req.actor, id.parse(req.params.id))),
  );
  r.post('/quote-requests/:id/discard', async (req, res) =>
    res.json(await b.discard(req.actor, id.parse(req.params.id))),
  );
  r.put('/quote-requests/:id/bid', async (req, res) =>
    res.json(await b.bid(req.actor, id.parse(req.params.id), bidInput.parse(req.body))),
  );
  r.delete('/quote-requests/:id/bid', async (req, res) =>
    res.json(await b.withdraw(req.actor, id.parse(req.params.id))),
  );
  r.post('/quote-requests/:id/accept', async (req, res) =>
    res.json(await b.accept(req.actor, id.parse(req.params.id), acceptanceInput.parse(req.body))),
  );
  r.get('/orders', async (req, res) =>
    res.json(await b.orders(req.actor, listQuery.parse(req.query).page)),
  );
  r.get('/orders/:id', async (req, res) =>
    res.json(await b.order(req.actor, id.parse(req.params.id))),
  );
  r.post('/allocations/:id/:action', async (req, res) =>
    res.json(
      await b.advance(
        req.actor,
        id.parse(req.params.id),
        allocationAction.parse(req.params.action),
      ),
    ),
  );
  r.post('/holds', async (req, res) =>
    res.status(201).json(await b.hold(req.actor, targetReasonInput.parse(req.body))),
  );
  r.post('/holds/:id/release', async (req, res) =>
    res.json(
      await b.release(req.actor, id.parse(req.params.id), reasonInput.parse(req.body).reason),
    ),
  );
  r.post('/trade-notes', async (req, res) =>
    res.status(201).json(await b.note(req.actor, targetReasonInput.parse(req.body))),
  );
  r.post('/trade-flags', async (req, res) =>
    res.status(201).json(await b.note(req.actor, targetReasonInput.parse(req.body), true)),
  );
  r.post('/cancellation-requests', async (req, res) =>
    res.status(201).json(await b.requestCancellation(req.actor, targetReasonInput.parse(req.body))),
  );
  r.post('/cancellation-requests/:id/resolve', async (req, res) =>
    res.json(
      await b.decideCancellation(req.actor, id.parse(req.params.id), reviewInput.parse(req.body)),
    ),
  );
  r.get('/admin/cancellations', async (req, res) => res.json(await b.cancellations(req.actor)));
  r.get('/admin/audit', async (req, res) => res.json(await b.audit(req.actor)));
  return r;
}
