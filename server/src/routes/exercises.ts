import { Router, Request, Response } from 'express';
import { prisma } from '../index.js';
import { z } from 'zod';

const router = Router();

const exerciseSchema = z.object({
  name: z.string().min(1),
  muscleGroup: z.enum(['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'FOREARMS', 'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'ABS', 'CARDIO']),
  equipment: z.enum(['BARBELL', 'DUMBBELL', 'CABLE', 'MACHINE', 'BODYWEIGHT', 'SMITH_MACHINE', 'OTHER']),
  isUnilateral: z.boolean().default(false),
  description: z.string().optional(),
});

router.get('/', async (req: Request, res: Response) => {
  const { muscleGroup, equipment, search } = req.query;
  const where: any = {};
  
  if (muscleGroup) where.muscleGroup = muscleGroup;
  if (equipment) where.equipment = equipment;
  if (search) {
    where.name = { contains: search as string, mode: 'insensitive' };
  }

  const exercises = await prisma.exerciseLibrary.findMany({
    where,
    orderBy: { name: 'asc' },
  });
  res.json(exercises);
});

router.get('/groups/list', (_, res: Response) => {
  res.json([
    'CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'FOREARMS',
    'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'ABS', 'CARDIO'
  ]);
});

router.get('/equipment/list', (_, res: Response) => {
  res.json([
    'BARBELL', 'DUMBBELL', 'CABLE', 'MACHINE', 'BODYWEIGHT', 'SMITH_MACHINE', 'OTHER'
  ]);
});

router.get('/:id', async (req: Request, res: Response) => {
  const exercise = await prisma.exerciseLibrary.findUnique({
    where: { id: req.params.id },
  });
  if (!exercise) return res.status(404).json({ error: 'Not found' });
  res.json(exercise);
});

router.post('/', async (req: Request, res: Response) => {
  const parse = exerciseSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const exercise = await prisma.exerciseLibrary.create({
    data: parse.data,
  });
  res.status(201).json(exercise);
});

router.put('/:id', async (req: Request, res: Response) => {
  const parse = exerciseSchema.partial().safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const exercise = await prisma.exerciseLibrary.update({
    where: { id: req.params.id },
    data: parse.data,
  });
  res.json(exercise);
});

router.delete('/:id', async (req: Request, res: Response) => {
  await prisma.exerciseLibrary.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;