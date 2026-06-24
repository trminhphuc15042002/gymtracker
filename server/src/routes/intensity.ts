import { Router, Request, Response } from 'express';
import { prisma } from '../index.js';
import { z } from 'zod';

const router = Router();

const techniqueSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

router.get('/', async (req: Request, res: Response) => {
  const techniques = await prisma.intensityTechnique.findMany({
    orderBy: { name: 'asc' },
  });
  res.json(techniques);
});

router.post('/', async (req: Request, res: Response) => {
  const parse = techniqueSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const technique = await prisma.intensityTechnique.create({
    data: { ...parse.data, isDefault: false },
  });
  res.status(201).json(technique);
});

router.put('/:id', async (req: Request, res: Response) => {
  const parse = techniqueSchema.partial().safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const technique = await prisma.intensityTechnique.update({
    where: { id: req.params.id },
    data: parse.data,
  });
  res.json(technique);
});

router.delete('/:id', async (req: Request, res: Response) => {
  await prisma.intensityTechnique.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;