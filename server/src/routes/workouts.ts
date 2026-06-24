import { Router, Request, Response } from 'express';
import { prisma } from '../index.js';
import { z } from 'zod';

const router = Router();

const workoutSchema = z.object({
  name: z.string().optional(),
  date: z.string().datetime(),
  type: z.enum(['UPPER', 'LOWER', 'FULLBODY', 'ARMSSHOULDER', 'ANTERIOR', 'POSTERIOR', 'PUSH', 'PULL', 'LEGS']),
  notes: z.string().optional(),
  exercises: z.array(z.object({
    exerciseId: z.string(),
    orderIndex: z.number(),
    replacementForId: z.string().optional(),
    notes: z.string().optional(),
    sets: z.array(z.object({
      setNumber: z.number(),
      weight: z.number(),
      reps: z.number(),
      rir: z.number().default(0),
      side: z.enum(['LEFT', 'RIGHT', 'BOTH']).default('BOTH'),
      intensityTechniqueId: z.string().optional(),
      notes: z.string().optional(),
    })),
  })),
});

router.get('/', async (req: Request, res: Response) => {
  const { startDate, endDate, type, page = '1', limit = '20' } = req.query;
  const where: any = {};
  
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate as string);
    if (endDate) where.date.lte = new Date(endDate as string);
  }
  if (type) where.type = type;

  const [workouts, total] = await Promise.all([
    prisma.workoutSession.findMany({
      where,
      include: {
        exercises: {
          include: {
            exercise: true,
            replacementFor: true,
            sets: { include: { intensityTechnique: true } },
          },
          orderBy: { orderIndex: 'asc' },
        },
      },
      orderBy: { date: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
    }),
    prisma.workoutSession.count({ where }),
  ]);

  res.json({ workouts, total, page: Number(page), limit: Number(limit) });
});

router.get('/:id', async (req: Request, res: Response) => {
  const workout = await prisma.workoutSession.findUnique({
    where: { id: req.params.id },
    include: {
      exercises: {
        include: {
          exercise: true,
          replacementFor: true,
          sets: { include: { intensityTechnique: true } },
        },
        orderBy: { orderIndex: 'asc' },
      },
    },
  });
  if (!workout) return res.status(404).json({ error: 'Not found' });
  res.json(workout);
});

router.post('/', async (req: Request, res: Response) => {
  const parse = workoutSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const { exercises, ...data } = parse.data;
  const workout = await prisma.workoutSession.create({
    data: {
      ...data,
      date: new Date(data.date),
      exercises: {
        create: exercises.map((ex, i) => ({
          ...ex,
          orderIndex: i,
          sets: { create: ex.sets },
        })),
      },
    },
    include: {
      exercises: {
        include: {
          exercise: true,
          replacementFor: true,
          sets: { include: { intensityTechnique: true } },
        },
      },
    },
  });
  res.status(201).json(workout);
});

router.put('/:id', async (req: Request, res: Response) => {
  const parse = workoutSchema.partial().safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const { exercises, ...data } = parse.data;
  
  await prisma.workoutSession.update({
    where: { id: req.params.id },
    data: {
      ...data,
      date: data.date ? new Date(data.date) : undefined,
    },
  });

  if (exercises) {
    await prisma.workoutExercise.deleteMany({ where: { sessionId: req.params.id } });
    await prisma.workoutExercise.createMany({
      data: exercises.map((ex, i) => ({
        sessionId: req.params.id,
        exerciseId: ex.exerciseId,
        orderIndex: i,
        replacementForId: ex.replacementForId,
        notes: ex.notes,
      })),
    });
    
    for (const ex of exercises) {
      const created = await prisma.workoutExercise.findFirst({
        where: { sessionId: req.params.id, exerciseId: ex.exerciseId },
      });
      if (created) {
        await prisma.workSet.createMany({
          data: ex.sets.map(s => ({ ...s, workoutExerciseId: created.id })),
        });
      }
    }
  }

  const updated = await prisma.workoutSession.findUnique({
    where: { id: req.params.id },
    include: {
      exercises: {
        include: {
          exercise: true,
          replacementFor: true,
          sets: { include: { intensityTechnique: true } },
        },
        orderBy: { orderIndex: 'asc' },
      },
    },
  });
  res.json(updated);
});

router.delete('/:id', async (req: Request, res: Response) => {
  await prisma.workoutSession.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

router.get('/types/list', (_, res: Response) => {
  res.json([
    'UPPER', 'LOWER', 'FULLBODY', 'ARMSSHOULDER',
    'ANTERIOR', 'POSTERIOR', 'PUSH', 'PULL', 'LEGS'
  ]);
});

export default router;