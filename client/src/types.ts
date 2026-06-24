export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: EquipmentType;
  isUnilateral: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export type MuscleGroup = 'CHEST' | 'BACK' | 'SHOULDERS' | 'BICEPS' | 'TRICEPS' | 'FOREARMS' | 'QUADS' | 'HAMSTRINGS' | 'GLUTES' | 'CALVES' | 'ABS' | 'CARDIO';
export type EquipmentType = 'BARBELL' | 'DUMBBELL' | 'CABLE' | 'MACHINE' | 'BODYWEIGHT' | 'SMITH_MACHINE' | 'OTHER';
export type WorkoutType = 'UPPER' | 'LOWER' | 'FULLBODY' | 'ARMSSHOULDER' | 'ANTERIOR' | 'POSTERIOR' | 'PUSH' | 'PULL' | 'LEGS';
export type Side = 'LEFT' | 'RIGHT' | 'BOTH';

export interface IntensityTechnique {
  id: string;
  name: string;
  description?: string;
  isDefault: boolean;
}

export interface WorkSet {
  id: string;
  workoutExerciseId: string;
  setNumber: number;
  weight: number;
  reps: number;
  rir: number;
  side: Side;
  intensityTechniqueId?: string;
  intensityTechnique?: IntensityTechnique;
  notes?: string;
}

export interface WorkoutExercise {
  id: string;
  sessionId: string;
  exerciseId: string;
  exercise: Exercise;
  replacementForId?: string;
  replacementFor?: Exercise;
  orderIndex: number;
  notes?: string;
  sets: WorkSet[];
}

export interface WorkoutSession {
  id: string;
  name?: string;
  date: string;
  type: WorkoutType;
  notes?: string;
  exercises: WorkoutExercise[];
  createdAt: string;
  updatedAt: string;
}

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  CHEST: 'Chest', BACK: 'Back', SHOULDERS: 'Shoulders', BICEPS: 'Biceps',
  TRICEPS: 'Triceps', FOREARMS: 'Forearms', QUADS: 'Quads', HAMSTRINGS: 'Hamstrings',
  GLUTES: 'Glutes', CALVES: 'Calves', ABS: 'Abs', CARDIO: 'Cardio',
};

export const WORKOUT_TYPE_LABELS: Record<WorkoutType, string> = {
  UPPER: 'Upper', LOWER: 'Lower', FULLBODY: 'Full Body', ARMSSHOULDER: 'Arms/Shoulder',
  ANTERIOR: 'Anterior', POSTERIOR: 'Posterior', PUSH: 'Push', PULL: 'Pull', LEGS: 'Legs',
};

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  BARBELL: 'Barbell', DUMBBELL: 'Dumbbell', CABLE: 'Cable', MACHINE: 'Machine',
  BODYWEIGHT: 'Bodyweight', SMITH_MACHINE: 'Smith Machine', OTHER: 'Other',
};