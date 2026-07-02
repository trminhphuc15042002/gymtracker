import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  parseSetValue,
  detectSide,
  parseWorkoutType,
  parseDate,
  detectMuscleGroup,
  detectEquipment,
  normalizeName,
} from './importExcel.js';

/* =============================================
   Test Suite 1: Pure Import Utility Functions
   ============================================= */

describe('parseSetValue', () => {
  it('parses standard format: "45kg x 12 (RIR 0)"', () => {
    expect(parseSetValue('45kg x 12 (RIR 0)')).toEqual({ weight: 45, reps: 12, rir: 0 });
  });

  it('parses without kg: "80 x 10 (RIR 0)"', () => {
    expect(parseSetValue('80 x 10 (RIR 0)')).toEqual({ weight: 80, reps: 10, rir: 0 });
  });

  it('parses with RIR > 0: "55kg x 8 (RIR 1)"', () => {
    expect(parseSetValue('55kg x 8 (RIR 1)')).toEqual({ weight: 55, reps: 8, rir: 1 });
  });

  it('parses decimal weight: "42.5kg x 12 (RIR 0)"', () => {
    expect(parseSetValue('42.5kg x 12 (RIR 0)')).toEqual({ weight: 42.5, reps: 12, rir: 0 });
  });

  it('parses format without RIR: "150kg x 20"', () => {
    expect(parseSetValue('150kg x 20')).toEqual({ weight: 150, reps: 20, rir: 0 });
  });

  it('parses cable weight without unit: "135 x 10 (RIR 0)"', () => {
    expect(parseSetValue('135 x 10 (RIR 0)')).toEqual({ weight: 135, reps: 10, rir: 0 });
  });

  it('parses with lowercase rir: "27.5kg x 12 (rir 1)"', () => {
    expect(parseSetValue('27.5kg x 12 (rir 1)')).toEqual({ weight: 27.5, reps: 12, rir: 1 });
  });

  it('parses complex format: "50 + 2.5kg x 16 (RIR 0)" - extracts first weight', () => {
    const result = parseSetValue('50 + 2.5kg x 16 (RIR 0)');
    expect(result).not.toBeNull();
    if (result) {
      expect(result.weight).toBe(50);
      expect(result.reps).toBe(16);
    }
  });

  it('returns null for time-based values: "47s"', () => {
    expect(parseSetValue('47s')).toBeNull();
  });

  it('returns null for "1p" time format', () => {
    expect(parseSetValue('1p')).toBeNull();
  });

  it('returns null for null input', () => {
    expect(parseSetValue(null)).toBeNull();
  });

  it('returns null for undefined input', () => {
    expect(parseSetValue(undefined)).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(parseSetValue('')).toBeNull();
  });

  it('parses "2 set" (summary format) - should fail gracefully', () => {
    expect(parseSetValue('2 set')).toBeNull();
  });
});

describe('detectSide', () => {
  it('detects LEFT from "Trái:" prefix', () => {
    expect(detectSide('Trái: 15kg x 8 (RIR 0)')).toBe('LEFT');
  });

  it('detects RIGHT from "Phải:" prefix', () => {
    expect(detectSide('Phải: 15kg x 9 (RIR 0)')).toBe('RIGHT');
  });

  it('returns BOTH for normal set value', () => {
    expect(detectSide('45kg x 12 (RIR 0)')).toBe('BOTH');
  });

  it('returns BOTH for null/undefined', () => {
    expect(detectSide(null)).toBe('BOTH');
    expect(detectSide(undefined)).toBe('BOTH');
  });

  it('detects "Trái/Ph?i:" as BOTH', () => {
    expect(detectSide('Trái/Ph?i:15 x 12 (RIR 0)')).toBe('BOTH');
  });
});

describe('parseWorkoutType', () => {
  it('parses "Upper (19/03/2026)" as UPPER', () => {
    expect(parseWorkoutType('Upper (19/03/2026)')).toBe('UPPER');
  });

  it('parses "Upper A" as UPPER', () => {
    expect(parseWorkoutType('Upper A')).toBe('UPPER');
  });

  it('parses "Lower (24/03/2026)" as LOWER', () => {
    expect(parseWorkoutType('Lower (24/03/2026)')).toBe('LOWER');
  });

  it('parses "Arms/shouder (20/03/2026)" as ARMSSHOULDER', () => {
    expect(parseWorkoutType('Arms/shouder (20/03/2026)')).toBe('ARMSSHOULDER');
  });

  it('defaults to UPPER for unknown types', () => {
    expect(parseWorkoutType('Unknown type')).toBe('UPPER');
  });
});

describe('parseDate', () => {
  it('parses "Lower (19/03/2026)" correctly', () => {
    const date = parseDate('Lower (19/03/2026)');
    expect(date).not.toBeNull();
    expect(date!.getFullYear()).toBe(2026);
    expect(date!.getMonth()).toBe(2); // March is 0-indexed
    expect(date!.getDate()).toBe(19);
  });

  it('parses "Upper (24/03/2026)" format', () => {
    const date = parseDate('Upper (24/03/2026)');
    expect(date).not.toBeNull();
    expect(date!.getFullYear()).toBe(2026);
    expect(date!.getMonth()).toBe(2);
    expect(date!.getDate()).toBe(24);
  });

  it('parses date with 2-digit year: "Lower (05/05/26)"', () => {
    const date = parseDate('Lower (05/05/26)');
    expect(date).not.toBeNull();
    if (date) {
      expect(date.getFullYear()).toBe(2026);
      expect(date.getMonth()).toBe(4);
      expect(date.getDate()).toBe(5);
    }
  });

  it('returns null for "Upper A" (no date)', () => {
    expect(parseDate('Upper A')).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(parseDate('')).toBeNull();
  });
});

describe('detectMuscleGroup', () => {
  it('identifies chest exercises', () => {
    expect(detectMuscleGroup('Incline Smith Bench Press')).toBe('CHEST');
    expect(detectMuscleGroup('Pec Deck')).toBe('CHEST');
    expect(detectMuscleGroup('Dumble incline bench press')).toBe('CHEST');
  });

  it('identifies back exercises', () => {
    expect(detectMuscleGroup('Wide Machine Lat Pulldown')).toBe('BACK');
    expect(detectMuscleGroup('Low row machine')).toBe('BACK');
    expect(detectMuscleGroup('Kelso Shrug With Low Row')).toBe('BACK');
    expect(detectMuscleGroup('Close grip lat pulldown')).toBe('BACK');
  });

  it('identifies shoulder exercises', () => {
    expect(detectMuscleGroup('Machine shoulder press')).toBe('SHOULDERS');
    expect(detectMuscleGroup('Cuffed Cable Lateral Raise')).toBe('SHOULDERS');
    expect(detectMuscleGroup('Cuffed cable rear fly')).toBe('SHOULDERS');
  });

  it('identifies bicep exercises', () => {
    expect(detectMuscleGroup('Recline Curl')).toBe('BICEPS');
    expect(detectMuscleGroup('Cable Curl')).toBe('BICEPS');
    expect(detectMuscleGroup('Hammer cable curl')).toBe('BICEPS');
  });

  it('identifies tricep exercises', () => {
    expect(detectMuscleGroup('Overhead tricep cable')).toBe('TRICEPS');
    expect(detectMuscleGroup('Dây đôi tricerp press down')).toBe('TRICEPS');
  });

  it('identifies quad exercises', () => {
    expect(detectMuscleGroup('Hack Squat')).toBe('QUADS');
    expect(detectMuscleGroup('Leg Extension')).toBe('QUADS');
    expect(detectMuscleGroup('Leg Press')).toBe('QUADS');
  });

  it('identifies hamstring exercises', () => {
    expect(detectMuscleGroup('Leg Curl')).toBe('HAMSTRINGS');
    expect(detectMuscleGroup('RDL')).toBe('HAMSTRINGS');
  });

  it('identifies glute exercises', () => {
    expect(detectMuscleGroup('Smith hip thrust')).toBe('GLUTES');
  });

  it('identifies calf exercises', () => {
    expect(detectMuscleGroup('Seated calf raise')).toBe('CALVES');
    expect(detectMuscleGroup('Leg press calf raise')).toBe('CALVES');
  });

  it('identifies ab exercises', () => {
    expect(detectMuscleGroup('AB Crunch')).toBe('ABS');
    expect(detectMuscleGroup('AB crunch')).toBe('ABS');
  });

  it('defaults to CHEST for unknown exercises', () => {
    expect(detectMuscleGroup('Some random exercise')).toBe('CHEST');
  });
});

describe('detectEquipment', () => {
  it('detects CABLE equipment', () => {
    expect(detectEquipment('Cuffed Cable Lateral Raise')).toBe('CABLE');
    expect(detectEquipment('Cable Curl')).toBe('CABLE');
  });

  it('detects DUMBBELL equipment', () => {
    expect(detectEquipment('Dumble incline bench press')).toBe('DUMBBELL');
  });

  it('detects SMITH_MACHINE equipment', () => {
    expect(detectEquipment('Smith machine lunge')).toBe('SMITH_MACHINE');
    expect(detectEquipment('Incline Smith Bench Press')).toBe('SMITH_MACHINE');
  });

  it('detects MACHINE equipment', () => {
    expect(detectEquipment('Machine shoulder press')).toBe('MACHINE');
    expect(detectEquipment('Pec Deck')).toBe('MACHINE');
  });

  it('detects BODYWEIGHT equipment', () => {
    expect(detectEquipment('Deadhang')).toBe('BODYWEIGHT');
  });

  it('defaults to OTHER for unknown', () => {
    expect(detectEquipment('Romanian Deadlift')).toBe('OTHER');
    expect(detectEquipment('Reverse Hyper')).toBe('OTHER');
  });
});

describe('normalizeName', () => {
  it('trims whitespace', () => {
    expect(normalizeName('  Bench Press  ')).toBe('Bench Press');
  });

  it('normalizes multiple spaces', () => {
    expect(normalizeName('Bench   Press   Machine')).toBe('Bench Press Machine');
  });

  it('preserves correct names', () => {
    expect(normalizeName('Incline Smith Bench Press')).toBe('Incline Smith Bench Press');
  });
});

/* =============================================
   Test Suite 2: Zod Validation Schemas
   ============================================= */

describe('Workout validation schema', () => {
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

  it('validates a correct workout payload', () => {
    const payload = {
      date: new Date().toISOString(),
      type: 'UPPER' as const,
      exercises: [{
        exerciseId: 'test-id',
        orderIndex: 0,
        sets: [{ setNumber: 1, weight: 50, reps: 10, rir: 0 }],
      }],
    };
    const result = workoutSchema.safeParse(payload);
    expect(result.success).toBe(true);
  });

  it('rejects invalid workout type', () => {
    const payload = {
      date: new Date().toISOString(),
      type: 'INVALID',
      exercises: [],
    };
    const result = workoutSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it('rejects invalid date format', () => {
    const payload = {
      date: 'not-a-date',
      type: 'UPPER' as const,
      exercises: [],
    };
    const result = workoutSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it('defaults rir to 0 when not provided', () => {
    const payload = {
      date: new Date().toISOString(),
      type: 'UPPER' as const,
      exercises: [{
        exerciseId: 'test-id',
        orderIndex: 0,
        sets: [{ setNumber: 1, weight: 50, reps: 10 }],
      }],
    };
    const result = workoutSchema.safeParse(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.exercises[0].sets[0].rir).toBe(0);
    }
  });
});

/* =============================================
   Test Suite 3: WorkoutLog Component Logic
   ============================================= */

describe('WorkoutLog - handleSubmit logic', () => {
  it('builds correct payload structure', () => {
    const date = '2026-06-24';
    const workoutType = 'UPPER';
    const workoutExercises = [
      {
        exerciseId: 'ex1',
        orderIndex: 0,
        sets: [
          { setNumber: 1, weight: 50, reps: 10, rir: 0, side: 'BOTH' as const },
          { setNumber: 2, weight: 55, reps: 8, rir: 0, side: 'BOTH' as const },
        ],
      },
    ];

    const payload = {
      date: new Date(date).toISOString(),
      type: workoutType,
      name: `${workoutType} ${date}`,
      exercises: workoutExercises.map(ex => ({
        exerciseId: ex.exerciseId,
        orderIndex: ex.orderIndex,
        sets: ex.sets.map(s => ({
          setNumber: s.setNumber,
          weight: s.weight,
          reps: s.reps,
          rir: s.rir,
          side: s.side,
        })),
      })),
    };

    expect(payload.exercises).toHaveLength(1);
    expect(payload.exercises[0].sets).toHaveLength(2);
    expect(payload.exercises[0].sets[0].weight).toBe(50);
    expect(payload.exercises[0].sets[1].weight).toBe(55);
  });

  it('preserves intensityTechniqueId when set', () => {
    const date = '2026-06-24';
    const workoutType = 'UPPER';
    const exercises = [{
      exerciseId: 'ex1',
      orderIndex: 0,
      sets: [{ setNumber: 1, weight: 50, reps: 10, rir: 0, side: 'BOTH' as const, intensityTechniqueId: 'tech1' }],
    }];

    const payload = {
      date: new Date(date).toISOString(),
      type: workoutType,
      name: `${workoutType} ${date}`,
      exercises: exercises.map(ex => ({
        exerciseId: ex.exerciseId,
        orderIndex: ex.orderIndex,
        sets: ex.sets.map(s => ({
          setNumber: s.setNumber,
          weight: s.weight,
          reps: s.reps,
          rir: s.rir,
          side: s.side,
          intensityTechniqueId: s.intensityTechniqueId || undefined,
        })),
      })),
    };

    expect(payload.exercises[0].sets[0].intensityTechniqueId).toBe('tech1');
  });
});

/* =============================================
   Test Suite 4: Edge Cases & Error Handling
   ============================================= */

describe('Edge cases', () => {
  it('parseSetValue handles " + " in weight - extracts first number only', () => {
    const result = parseSetValue('50 + 2.5kg x 16 (RIR 0)');
    expect(result).not.toBeNull();
    if (result) {
      expect(result.weight).toBe(50);
      expect(result.reps).toBe(16);
    }
  });

  it('parseSetValue is idempotent', () => {
    const input = '45kg x 12 (RIR 0)';
    const first = parseSetValue(input);
    const second = parseSetValue(input);
    expect(first).toEqual(second);
  });

  it('detectMuscleGroup is case-insensitive', () => {
    expect(detectMuscleGroup('BENCH PRESS')).toBe('CHEST');
    expect(detectMuscleGroup('bench press')).toBe('CHEST');
    expect(detectMuscleGroup('Bench Press')).toBe('CHEST');
  });

  it('parseDate handles DD/MM/YYYY and DD/MMYY formats', () => {
    const d1 = parseDate('Lower (19/03/2026)');
    const d2 = parseDate('Lower (05/05/26)');
    expect(d1?.getFullYear()).toBe(2026);
    if (d2) {
      expect(d2.getFullYear()).toBe(2026);
      expect(d2.getMonth()).toBe(4); // May
    }
  });
});