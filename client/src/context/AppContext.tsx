import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from '../api';
import type { Exercise, IntensityTechnique } from '../types';

interface AppState {
  exercises: Exercise[];
  techniques: IntensityTechnique[];
  loading: boolean;
  refreshExercises: () => Promise<void>;
  refreshTechniques: () => Promise<void>;
}

const AppContext = createContext<AppState>(null!);

export function AppProvider({ children }: { children: ReactNode }) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [techniques, setTechniques] = useState<IntensityTechnique[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshExercises = async () => {
    try {
      const data = await api.exercises.list();
      setExercises(data);
    } catch (e) {
      console.error('Failed to load exercises:', e);
    }
  };

  const refreshTechniques = async () => {
    try {
      const data = await api.intensity.list();
      setTechniques(data);
    } catch (e) {
      console.error('Failed to load techniques:', e);
    }
  };

  useEffect(() => {
    Promise.allSettled([refreshExercises(), refreshTechniques()]).finally(() => setLoading(false));
  }, []);

  return (
    <AppContext.Provider value={{ exercises, techniques, loading, refreshExercises, refreshTechniques }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}