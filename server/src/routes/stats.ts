import { Router, Request, Response } from 'express';
import { prisma } from '../index.js';

const router = Router();

router.get('/dashboard', async (req: Request, res: Response) => {
  const { days = '30' } = req.query;
  const since = new Date();
  since.setDate(since.getDate() - Number(days));

  const [totalWorkouts, totalExercises, recentWorkouts, prs] = await Promise.all([
    prisma.workoutSession.count({ where: { date: { gte: since } } }),
    prisma.workoutExercise.count({
      where: { session: { date: { gte: since } } },
    }),
    prisma.workoutSession.findMany({
      where: { date: { gte: since } },
      include: { exercises: { include: { exercise: true } } },
      orderBy: { date: 'desc' },
      take: 5,
    }),
    prisma.$queryRaw`
      SELECT 
        el.name as exercise,
        MAX(ws.weight) as max_weight,
        MAX(ws.weight * ws.reps) as max_volume,
        ws.date
      FROM "WorkSet" ws
      JOIN "WorkoutExercise" we ON ws."workoutExerciseId" = we.id
      JOIN "ExerciseLibrary" el ON we."exerciseId" = el.id
      JOIN "WorkoutSession" w ON we."sessionId" = w.id
      WHERE w.date >= ${since}
      GROUP BY el.name
      ORDER BY max_weight DESC
      LIMIT 10
    `,
  ]);

  res.json({ totalWorkouts, totalExercises, recentWorkouts, prs });
});

router.get('/exercise/:exerciseId', async (req: Request, res: Response) => {
  const { exerciseId } = req.params;
  const { days = '90' } = req.query;
  const since = new Date();
  since.setDate(since.getDate() - Number(days));

  const history = await prisma.workSet.findMany({
    where: {
      workoutExercise: {
        exerciseId,
        session: { date: { gte: since } },
      },
    },
    include: {
      workoutExercise: {
        include: { session: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  const chartData = history.map(s => ({
    date: s.workoutExercise.session.date,
    weight: s.weight,
    reps: s.reps,
    rir: s.rir,
    volume: s.weight * s.reps,
    side: s.side,
    intensityTechnique: s.intensityTechniqueId,
  }));

  const prs = {
    maxWeight: Math.max(...history.map(h => h.weight), 0),
    maxReps: Math.max(...history.map(h => h.reps), 0),
    maxVolume: Math.max(...history.map(h => h.weight * h.reps), 0),
  };

  res.json({ chartData, prs });
});

router.get('/volume', async (req: Request, res: Response) => {
  const { days = '30', groupBy = 'day' } = req.query;
  const since = new Date();
  since.setDate(since.getDate() - Number(days));

  const volume = await prisma.$queryRaw`
    SELECT 
      DATE(w.date) as date,
      SUM(ws.weight * ws.reps) as volume
    FROM "WorkSet" ws
    JOIN "WorkoutExercise" we ON ws."workoutExerciseId" = we.id
    JOIN "WorkoutSession" w ON we."sessionId" = w.id
    WHERE w.date >= ${since}
    GROUP BY DATE(w.date)
    ORDER BY date ASC
  `;

  res.json(volume);
});

router.get('/frequency', async (req: Request, res: Response) => {
  const { days = '90' } = req.query;
  const since = new Date();
  since.setDate(since.getDate() - Number(days));

  const freq = await prisma.$queryRaw`
    SELECT 
      w.type as workout_type,
      COUNT(*) as count
    FROM "WorkoutSession" w
    WHERE w.date >= ${since}
    GROUP BY w.type
  `;

  res.json(freq);
});

export default router;