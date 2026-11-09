import { Router } from 'express';
import { id, listQuery, newsInput, newsUpdate } from '@vcraft/contracts';
import type { createCommunity } from '../business/community.ts';
export function communityRoutes(b: ReturnType<typeof createCommunity>) {
  const r = Router();
  r.get('/', async (req, res) =>
    res.json(await b.list(req.actor, listQuery.parse(req.query).page)),
  );
  r.get('/:id', async (req, res) => res.json(await b.get(req.actor, id.parse(req.params.id))));
  r.post('/', async (req, res) =>
    res.status(201).json(await b.save(req.actor, newsInput.parse(req.body))),
  );
  r.put('/:id', async (req, res) =>
    res.json(await b.save(req.actor, newsUpdate.parse(req.body), id.parse(req.params.id))),
  );
  return r;
}
