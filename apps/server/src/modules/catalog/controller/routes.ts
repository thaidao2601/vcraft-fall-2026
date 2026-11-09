import { Router } from 'express';
import { id, listQuery, productInput, productUpdate, inspectionInput } from '@vcraft/contracts';
import type { createCatalog } from '../business/catalog.ts';
export function catalogRoutes(b: ReturnType<typeof createCatalog>) {
  const r = Router();
  r.get('/categories', async (_req, res) => res.json(await b.categories()));
  r.get('/products', async (req, res) =>
    res.json(await b.list(req.actor, listQuery.parse(req.query))),
  );
  r.get('/products/mine', async (req, res) =>
    res.json(await b.list(req.actor, listQuery.parse(req.query), true)),
  );
  r.get('/products/:id', async (req, res) =>
    res.json(await b.get(req.actor, id.parse(req.params.id))),
  );
  r.post('/products', async (req, res) =>
    res.status(201).json(await b.save(req.actor, productInput.parse(req.body))),
  );
  r.put('/products/:id', async (req, res) =>
    res.json(await b.save(req.actor, productUpdate.parse(req.body), id.parse(req.params.id))),
  );
  r.post('/products/:id/inspect', async (req, res) =>
    res.json(await b.inspect(req.actor, id.parse(req.params.id), inspectionInput.parse(req.body))),
  );
  return r;
}
