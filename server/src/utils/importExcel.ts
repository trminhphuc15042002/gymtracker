import ExcelJS from 'exceljs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface ParsedSet {
  weight: number;
  reps: number;
  rir: number;
  side: 'LEFT' | 'RIGHT' | 'BOTH';
  technique?: string;
}

interface ParsedExercise {
  name: string;
  sets: ParsedSet[];
  replacementFor?: string;
  notes?: string;
}

interface ParsedSession {
  date: Date;
  type: string;
  exercises: ParsedExercise[];
}

function parseSetValue(str: string | null | undefined): { weight: number; reps: number; rir: number } | null {
  if (!str) return null;
  const s = str.toString().trim();
  
  // Handle time-based values like "47s", "1p"
  if (s.includes('s') || s.includes('p')) return null;
  
  // Pattern: "45kg x 12 (RIR 0)" or "80 x 12 (RIR 0)" or "135 x 10 (RIR 0)"
  const rirMatch = s.match(/\(RIR\s*(\d+)\)/i);
  const rir = rirMatch ? parseInt(rirMatch[1]) : 0;
  
  // Clean and parse weight x reps
  const clean = s.replace(/\(RIR\s*\d+\)/i, '').replace(/kg/g, '').trim();
  const parts = clean.split('x').map(p => p.trim());
  
  if (parts.length < 2) {
    // Try single value format like "150kg x 20"
    const simple = clean.match(/([\d.]+)\s*x\s*(\d+)/);
    if (simple) {
      return { weight: parseFloat(simple[1]), reps: parseInt(simple[2]), rir };
    }
    return null;
  }
  
  const weight = parseFloat(parts[0]);
  const reps = parseInt(parts[1]);
  
  if (isNaN(weight) || isNaN(reps)) return null;
  
  return { weight, reps, rir };
}

function detectSide(str: string): 'LEFT' | 'RIGHT' | 'BOTH' {
  if (!str) return 'BOTH';
  const s = str.toLowerCase();
  if (s.startsWith('trái/phải') || s.startsWith('left/right') || s.includes('/')) {
    return 'BOTH';
  }
  if (s.startsWith('trái') || s.startsWith('left') || s.startsWith('trai')) return 'LEFT';
  if (s.startsWith('phải') || s.startsWith('right') || s.startsWith('phai')) return 'RIGHT';
  return 'BOTH';
}

function parseWorkoutType(header: string): string {
  const h = header.toLowerCase();
  // Lower (19/03/2026) -> LOWER
  // Upper (24/03/2026) -> UPPER
  // Upper A -> UPPER
  // Arms/shouder (20/03/2026) -> ARMSSHOULDER
  // Lower (12/052026) -> LOWER
  
  if (h.includes('upper')) return 'UPPER';
  if (h.includes('lower')) return 'LOWER';
  if (h.includes('arm') && (h.includes('sho') || h.includes('should'))) return 'ARMSSHOULDER';
  if (h.includes('fullbody') || h.includes('full body')) return 'FULLBODY';
  if (h.includes('push')) return 'PUSH';
  if (h.includes('pull')) return 'PULL';
  if (h.includes('leg')) return 'LEGS';
  if (h.includes('anterior')) return 'ANTERIOR';
  if (h.includes('posterior')) return 'POSTERIOR';
  
  return 'UPPER';
}

function parseDate(header: string): Date | null {
  const dateMatch = header.match(/\((\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})\)/);
  if (dateMatch) {
    const [, d, m, y] = dateMatch;
    const year = y.length === 2 ? 2000 + parseInt(y) : parseInt(y);
    return new Date(year, parseInt(m) - 1, parseInt(d));
  }
  return null;
}

function detectMuscleGroup(exerciseName: string): string {
  const name = exerciseName.toLowerCase();

  // More specific checks first
  if (name.includes('leg curl') || name.includes('rdl') || name.includes('hamstring')) return 'HAMSTRINGS';
  if (name.includes('calf raise') || name.includes('calf')) return 'CALVES';
  if (name.includes('tricep') || name.includes('press down') || name.includes('skull') || name.includes('jv') || name.includes('jm press')) return 'TRICEPS';
  if (name.includes('reverse curl') || name.includes('wrist')) return 'FOREARMS';
  if (name.includes('hip thrust') || name.includes('glute')) return 'GLUTES';
  if (name.includes('crunch') || name.includes('ab wheel')) return 'ABS';
  if (name.includes('deadhang') || name.includes('cardio')) return 'CARDIO';

  // General checks
  if ((name.includes('press') && !name.includes('shoulder') && !name.includes('leg')) || name.includes('bench') || name.includes('pec') || name.includes('chest') || (name.includes('fly') && !name.includes('rear fly'))) return 'CHEST';
  if (name.includes('shoulder') || name.includes('lateral raise') || name.includes('rear fly') || name.includes('raise') && !name.includes('leg')) return 'SHOULDERS';
  if (name.includes('lat') || name.includes('pulldown') || name.includes('row') || name.includes('shrug') || name.includes('kelso')) return 'BACK';
  if (name.includes('curl')) return 'BICEPS';  // remaining curl = biceps
  if (name.includes('squat') || name.includes('leg extension') || name.includes('leg press') || name.includes('lunge') || name.includes('abductor') || name.includes('adductor')) return 'QUADS';

  return 'CHEST'; // Default
}

function detectEquipment(exerciseName: string): string {
  const name = exerciseName.toLowerCase();
  if (name.includes('cable') || name.includes('cuff')) return 'CABLE';
  if (name.includes('dumbbell') || name.includes('dumble') || name.includes('dumle')) return 'DUMBBELL';
  if (name.includes('smith') || name.includes('smith')) return 'SMITH_MACHINE';
  if (name.includes('machine') || name.includes('pec deck')) return 'MACHINE';
  if (name.includes('deadhang') || name.includes('bodyweight') || name.includes('pull up') || name.includes('push up')) return 'BODYWEIGHT';
  if (name.includes('barbell') || name.includes('bar')) return 'BARBELL';
  return 'OTHER';
}

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

async function findOrCreateExercise(name: string): Promise<string> {
  const normalized = normalizeName(name);

  const existing = await prisma.exerciseLibrary.findFirst({
    where: { name: { equals: normalized } },
  });
  
  if (existing) return existing.id;

  const existingCI = await prisma.exerciseLibrary.findFirst({
    where: { name: { equals: normalized, mode: 'insensitive' } },
  });
  
  if (existingCI) {
    await prisma.exerciseLibrary.update({
      where: { id: existingCI.id },
      data: { name: normalized },
    });
    return existingCI.id;
  }
  
  const created = await prisma.exerciseLibrary.create({
    data: {
      name: normalized,
      muscleGroup: detectMuscleGroup(normalized) as any,
      equipment: detectEquipment(normalized) as any,
      isUnilateral: normalized.toLowerCase().includes('trái') || normalized.toLowerCase().includes('phải'),
    },
  });
  
  return created.id;
}

async function findOrCreateTechnique(name: string): Promise<string | undefined> {
  if (!name || name === 'None' || name === 'none') return undefined;
  
  const existing = await prisma.intensityTechnique.findUnique({
    where: { name: name.trim() },
  });
  
  if (existing) return existing.id;
  
  const created = await prisma.intensityTechnique.create({
    data: { name: name.trim(), isDefault: false },
  });
  
  return created.id;
}

async function importExcel(filePath: string) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  
  const sheet = workbook.getWorksheet('Sheet2');
  if (!sheet) throw new Error('Sheet1 not found');
  
  let currentSession: ParsedSession | null = null;
  let sessions: ParsedSession[] = [];
  let lastExerciseName: string | null = null;
  let lastReplacement: string | null = null;
  let setIndex = 0;

  sheet.eachRow((row, rowNumber) => {
    const values = row.values as any[];
    const colA = values[1]?.toString()?.trim() || '';
    const colB = values[2]?.toString()?.trim() || '';
    const colC = values[3]?.toString()?.trim() || '';
    const colD = values[4]?.toString()?.trim() || '';
    const colE = values[5]?.toString()?.trim() || '';

    // Skip empty rows
    if (!colA && !colB && !colC && !colD) return;

    // Check if this is a day header
    if (colA && (colA.toLowerCase().includes('upper') || colA.toLowerCase().includes('lower') || 
        colA.toLowerCase().includes('arm') || colA.toLowerCase().includes('fullbody'))) {
      if (currentSession) {
        sessions.push(currentSession);
      }
      
      const date = parseDate(colA) || parseDate(colB) || new Date();
      const type = parseWorkoutType(colA);
      
      currentSession = {
        date,
        type,
        exercises: [],
      };
      lastExerciseName = null;
      lastReplacement = null;
      return;
    }

    // Check for replacement info in colA
    if (colA && colA.toLowerCase().includes('thay thế') && colB) {
      lastReplacement = colB;
      if (!currentSession) return;
      
      // Also check if colC has set data
      const set1 = parseSetValue(colC);
      const set2 = parseSetValue(colD);
      const technique = colE || undefined;
      
      if (lastExerciseName) {
        const currentExercise = currentSession.exercises[currentSession.exercises.length - 1];
        if (currentExercise) {
          currentExercise.replacementFor = lastReplacement ?? undefined;
        }
      }
      return;
    }

    // Skip header row
    if (colB === 'Tên Bài' || colB === 'TÃªn BÃ i') return;

    // This is an exercise row
    if (colB && currentSession) {
      lastExerciseName = colB;
      lastReplacement = null;
      
      const sets: ParsedSet[] = [];
      const mainSide = detectSide(colC);
      
      // Check if left/right split across rows
      if (colC && colC.toLowerCase().includes('trái')) {
        setIndex = 0;
        // This row has LEFT data
        const set1 = parseSetValue(colC);
        const set2 = parseSetValue(colD);
        if (set1) sets.push({ ...set1, side: 'LEFT', technique: colE || undefined });
        if (set2) sets.push({ ...set2, side: 'LEFT', technique: colE || undefined });
        
        // Next row might have RIGHT data - handle by looking ahead
        setIndex = 1;
      } else if (colC && colC.toLowerCase().includes('cả hai') || (mainSide === 'BOTH' && colC)) {
        const set1 = parseSetValue(colC);
        const set2 = parseSetValue(colD);
        if (set1) sets.push({ ...set1, side: 'BOTH' });
        if (set2) sets.push({ ...set2, side: 'BOTH' });
        setIndex = 0;
      } else {
        const set1 = parseSetValue(colC);
        const set2 = parseSetValue(colD);
        if (set1) sets.push({ ...set1, side: mainSide });
        if (set2) sets.push({ ...set2, side: mainSide });
        setIndex = 0;
      }

      const exercise: ParsedExercise = {
        name: colB,
        sets,
        replacementFor: lastReplacement || undefined,
      };
      
      currentSession.exercises.push(exercise);
    } else if (colC && currentSession && lastExerciseName) {
      // Continuation row (e.g., RIGHT side data)
      const side = colB ? detectSide(colB) : 'RIGHT';
      const set1 = parseSetValue(colC);
      const set2 = parseSetValue(colD);
      
      if (set1 || set2) {
        const lastEx = currentSession.exercises[currentSession.exercises.length - 1];
        if (lastEx) {
          if (set1) lastEx.sets.push({ ...set1, side });
          if (set2) lastEx.sets.push({ ...set2, side });
        }
      }
    }
  });

  // Push last session
  if (currentSession) {
    sessions.push(currentSession);
  }

  console.log(`Found ${sessions.length} workout sessions`);
  
  // Import into database
  let totalExercises = 0;
  let totalSets = 0;

  for (const session of sessions) {
    // Skip sessions with no exercises
    if (session.exercises.length === 0) continue;

    const existingSession = await prisma.workoutSession.findFirst({
      where: {
        date: session.date,
        type: session.type as any,
      },
    });

    if (existingSession) continue;

    const created = await prisma.workoutSession.create({
      data: {
        date: session.date,
        type: session.type as any,
        name: `${session.type} ${session.date.toLocaleDateString()}`,
      },
    });

    for (let i = 0; i < session.exercises.length; i++) {
      const ex = session.exercises[i];
      const exerciseId = await findOrCreateExercise(ex.name);
      let replacementForId: string | undefined;

      if (ex.replacementFor) {
        replacementForId = await findOrCreateExercise(ex.replacementFor);
      }

      const workoutExercise = await prisma.workoutExercise.create({
        data: {
          sessionId: created.id,
          exerciseId,
          orderIndex: i,
          replacementForId,
          notes: ex.notes,
        },
      });

      for (let j = 0; j < ex.sets.length; j++) {
        const set = ex.sets[j];
        const techId = set.technique ? await findOrCreateTechnique(set.technique) : undefined;

        await prisma.workSet.create({
          data: {
            workoutExerciseId: workoutExercise.id,
            setNumber: j + 1,
            weight: set.weight,
            reps: set.reps,
            rir: set.rir,
            side: set.side,
            intensityTechniqueId: techId || null,
          },
        });
        totalSets++;
      }
      totalExercises++;
    }
  }

  console.log(`Imported: ${totalExercises} exercises, ${totalSets} sets`);
  
  // Seed default techniques if none exist
  const techCount = await prisma.intensityTechnique.count();
  if (techCount === 0) {
    await prisma.intensityTechnique.createMany({
      data: [
        { name: 'Two Drop Set', isDefault: true },
        { name: 'Two Rest-pause', isDefault: true },
        { name: 'LLps (Extend set)', isDefault: true },
        { name: 'Failure', isDefault: true },
        { name: 'Myorep', isDefault: false },
        { name: 'Cluster Set', isDefault: false },
        { name: 'Eccentric', isDefault: false },
        { name: 'BFR', isDefault: false },
      ],
    });
  }

  console.log('Import complete!');
}

const filePath = process.argv[2] || '../../Gymer.xlsx';
importExcel(filePath)
  .then(() => prisma.$disconnect())
  .catch(e => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });

export {
  importExcel,
  parseSetValue,
  detectSide,
  parseWorkoutType,
  parseDate,
  detectMuscleGroup,
  detectEquipment,
  normalizeName,
};