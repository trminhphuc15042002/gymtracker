import express from 'express';
import cors from 'cors';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import workoutRoutes from './routes/workouts.js';
import exerciseRoutes from './routes/exercises.js';
import intensityRoutes from './routes/intensity.js';
import statsRoutes from './routes/stats.js';

const app = express();
export const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

app.use('/api/workouts', workoutRoutes);
app.use('/api/exercises', exerciseRoutes);
app.use('/api/intensity', intensityRoutes);
app.use('/api/stats', statsRoutes);

app.get('/api/health', (_, res) => res.json({ ok: true }));

const clientPath = path.resolve(process.cwd(), 'client/dist');
app.use(express.static(clientPath));
app.get('*', (_, res) => {
  res.sendFile(path.join(clientPath, 'index.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

process.on('beforeExit', async () => {
  await prisma.$disconnect();
});