import { Router } from 'express';
import { id, profileSubmission, reviewInput, visitInput } from '@vcraft/contracts';
import type { createWorkshops } from '../business/workshops.ts';
export function workshopRoutes(b: ReturnType<typeof createWorkshops>) {
  const r = Router();
  r.get('/', async (req, res) =>
    res.json(await b.list(req.query.categoryId ? id.parse(req.query.categoryId) : undefined)),
  );
  r.get('/mine', async (req, res) => res.json(await b.mine(req.actor)));
  r.get('/reviews', async (req, res) => res.json(await b.reviews(req.actor)));
  r.post('/profiles', async (req, res) =>
    res.status(201).json(await b.submit(req.actor, profileSubmission.parse(req.body))),
  );
  r.post('/profiles/:id/review', async (req, res) =>
    res.json(await b.review(req.actor, id.parse(req.params.id), reviewInput.parse(req.body))),
  );
  r.patch('/visit', async (req, res) =>
    res.json(await b.visit(req.actor, visitInput.parse(req.body))),
  );
  r.get('/:id', async (req, res) => res.json(await b.get(req.actor, id.parse(req.params.id))));
  return r;
}
