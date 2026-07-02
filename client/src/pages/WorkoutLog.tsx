import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../context/AppContext';
import type { Exercise, WorkoutType, Side, IntensityTechnique } from '../types';
import { WORKOUT_TYPE_LABELS, MUSCLE_GROUP_LABELS, EQUIPMENT_LABELS } from '../types';
import { ArrowLeft, ArrowRight, Plus, Trash2, ChevronDown } from 'lucide-react';

interface SetInput {
  setNumber: number;
  weight: number;
  reps: number;
  rir: number;
  side: Side;
  intensityTechniqueId?: string;
}

interface ExerciseInput {
  exerciseId: string;
  exercise?: Exercise;
  orderIndex: number;
  replacementForId?: string;
  sets: SetInput[];
}

const WORKOUT_TYPES: WorkoutType[] = ['UPPER', 'LOWER', 'FULLBODY', 'ARMSSHOULDER', 'ANTERIOR', 'POSTERIOR', 'PUSH', 'PULL', 'LEGS'];

export default function WorkoutLog() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { exercises, techniques, loading, refreshExercises, refreshTechniques } = useApp();
  const isEditing = !!id;

  const [step, setStep] = useState(1);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [workoutType, setWorkoutType] = useState<WorkoutType>('UPPER');
  const [workoutExercises, setWorkoutExercises] = useState<ExerciseInput[]>([]);
  const [saving, setSaving] = useState(false);
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [showNewExerciseForm, setShowNewExerciseForm] = useState(false);
  const [searchEx, setSearchEx] = useState('');
  const [newIntensity, setNewIntensity] = useState('');

  useEffect(() => {
    if (isEditing && id) {
      api.workouts.get(id).then(w => {
        setDate(w.date.slice(0, 10));
        setWorkoutType(w.type);
        setWorkoutExercises(w.exercises.map((ex: any) => ({
          exerciseId: ex.exerciseId,
          exercise: ex.exercise,
          orderIndex: ex.orderIndex,
          replacementForId: ex.replacementForId,
          sets: ex.sets.map((s: any) => ({
            setNumber: s.setNumber,
            weight: s.weight,
            reps: s.reps,
            rir: s.rir,
            side: s.side,
            intensityTechniqueId: s.intensityTechniqueId,
          })),
        })));
      });
    }
  }, [id, isEditing]);

  const addExercise = (exercise: Exercise) => {
    if (workoutExercises.find(e => e.exerciseId === exercise.id)) return;
    setWorkoutExercises(prev => [...prev, {
      exerciseId: exercise.id,
      exercise,
      orderIndex: prev.length,
      sets: [{ setNumber: 1, weight: 0, reps: 0, rir: 0, side: 'BOTH' }],
    }]);
    setShowExercisePicker(false);
    setSearchEx('');
  };

  const removeExercise = (index: number) => {
    setWorkoutExercises(prev => prev.filter((_, i) => i !== index));
  };

  const addSet = (exIndex: number) => {
    setWorkoutExercises(prev => {
      const next = [...prev];
      const lastSet = next[exIndex].sets[next[exIndex].sets.length - 1];
      next[exIndex] = {
        ...next[exIndex],
        sets: [...next[exIndex].sets, {
          setNumber: next[exIndex].sets.length + 1,
          weight: lastSet?.weight || 0,
          reps: lastSet?.reps || 0,
          rir: lastSet?.rir || 0,
          side: lastSet?.side || 'BOTH',
        }],
      };
      return next;
    });
  };

  const removeSet = (exIndex: number, setIdx: number) => {
    setWorkoutExercises(prev => {
      const next = [...prev];
      next[exIndex] = {
        ...next[exIndex],
        sets: next[exIndex].sets.filter((_, i) => i !== setIdx).map((s, i) => ({ ...s, setNumber: i + 1 })),
      };
      return next;
    });
  };

  const updateSet = (exIndex: number, setIdx: number, field: string, value: any) => {
    setWorkoutExercises(prev => {
      const next = [...prev];
      next[exIndex] = {
        ...next[exIndex],
        sets: next[exIndex].sets.map((s, i) => i === setIdx ? { ...s, [field]: value } : s),
      };
      return next;
    });
  };

  const handleCreateNewExercise = async (name: string, muscleGroup: string, equipment: string) => {
    const created = await api.exercises.create({ name, muscleGroup, equipment, isUnilateral: false });
    await refreshExercises();
    addExercise(created);
    setShowNewExerciseForm(false);
  };

  const handleAddIntensityTechnique = async () => {
    if (!newIntensity.trim()) return;
    await api.intensity.create({ name: newIntensity.trim() });
    setNewIntensity('');
    await refreshTechniques();
  };

  const handleSubmit = async () => {
    setSaving(true);
    const payload = {
      date: new Date(date).toISOString(),
      type: workoutType,
      name: `${WORKOUT_TYPE_LABELS[workoutType]} ${date}`,
      exercises: workoutExercises.map(ex => ({
        exerciseId: ex.exerciseId,
        orderIndex: ex.orderIndex,
        replacementForId: ex.replacementForId,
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

    try {
      if (isEditing) {
        await api.workouts.update(id!, payload);
      } else {
        await api.workouts.create(payload);
      }
      navigate('/history');
    } catch (err) {
      console.error(err);
      alert('Failed to save workout: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const filteredExercises = exercises.filter(e =>
    !searchEx || e.name.toLowerCase().includes(searchEx.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">{isEditing ? 'Edit' : 'New'} Workout</h1>

      {/* Steps indicator */}
      <div className="flex gap-2 mb-8">
        {[1, 2, 3].map(s => (
          <button key={s} onClick={() => setStep(s)} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
            step === s ? 'bg-gym-600 text-white' : 'bg-gray-800 text-gray-500 hover:bg-gray-750'
          }`}>
            Step {s}: {s === 1 ? 'Details' : s === 2 ? 'Exercises' : 'Sets'}
          </button>
        ))}
      </div>

      {/* Step 1: Date & Type */}
      {step === 1 && (
        <div className="card space-y-4 max-w-md mx-auto">
          <h2 className="text-xl font-semibold">Workout Details</h2>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Date</label>
            <input type="date" className="w-full" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Workout Type</label>
            <div className="grid grid-cols-3 gap-2">
              {WORKOUT_TYPES.map(t => (
                <button key={t} onClick={() => setWorkoutType(t)} className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                  workoutType === t ? 'bg-gym-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-750'
                }`}>
                  {WORKOUT_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>
          <button onClick={() => setStep(2)} className="btn-primary w-full flex items-center justify-center gap-2">
            Next <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Step 2: Select Exercises */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Exercises</h2>
            <button onClick={() => { setShowExercisePicker(true); if (exercises.length === 0) refreshExercises(); }} className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add Exercise
            </button>
          </div>

          {workoutExercises.length === 0 && (
            <div className="card text-center py-12 text-gray-500">
              <p>No exercises yet. Click "Add Exercise" to begin.</p>
            </div>
          )}

          <div className="space-y-2">
            {workoutExercises.map((ex, i) => (
              <div key={i} className="card flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500 w-6">{i + 1}.</span>
                  <div>
                    <div className="font-medium">{ex.exercise?.name || 'Unknown'}</div>
                    <div className="text-sm text-gray-500">
                      {ex.sets.length} set{ex.sets.length > 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
                <button onClick={() => removeExercise(i)} className="btn-ghost p-1 text-red-400"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>

          <div className="flex justify-between">
            <button onClick={() => setStep(1)} className="btn-secondary flex items-center gap-2"><ArrowLeft className="w-4 h-4" /> Back</button>
            <button onClick={() => setStep(3)} disabled={workoutExercises.length === 0} className="btn-primary flex items-center gap-2">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Enter Sets */}
      {step === 3 && (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Enter Sets</h2>

          {workoutExercises.map((ex, exIdx) => (
            <div key={exIdx} className="card">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-medium text-lg">{ex.exercise?.name}</h3>
                {ex.exercise?.isUnilateral && <span className="text-xs text-gray-500">Unilateral</span>}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-gray-500 border-b border-gray-800">
                      <th className="text-left py-2 w-16">Set</th>
                      <th className="text-left py-2 w-24">Side</th>
                      <th className="text-left py-2">Weight</th>
                      <th className="text-left py-2">Reps</th>
                      <th className="text-left py-2">RIR</th>
                      <th className="text-left py-2">Technique</th>
                      <th className="w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {ex.sets.map((set, setIdx) => (
                      <tr key={setIdx} className="border-b border-gray-800/50">
                        <td className="py-2 text-gray-500">{set.setNumber}</td>
                        <td className="py-2">
                          {ex.exercise?.isUnilateral ? (
                            <select value={set.side} onChange={e => updateSet(exIdx, setIdx, 'side', e.target.value)} className="py-1 px-2 text-sm">
                              <option value="LEFT">Left</option>
                              <option value="RIGHT">Right</option>
                              <option value="BOTH">Both</option>
                            </select>
                          ) : <span className="text-gray-500">Both</span>}
                        </td>
                        <td className="py-2">
                          <input type="number" step="0.5" className="w-20 py-1 px-2 text-sm" value={set.weight || ''}
                            onChange={e => updateSet(exIdx, setIdx, 'weight', parseFloat(e.target.value) || 0)}
                            onFocus={e => e.target.select()} />
                        </td>
                        <td className="py-2">
                          <input type="number" className="w-16 py-1 px-2 text-sm" value={set.reps || ''}
                            onChange={e => updateSet(exIdx, setIdx, 'reps', parseInt(e.target.value) || 0)}
                            onFocus={e => e.target.select()} />
                        </td>
                        <td className="py-2">
                          <input type="number" min="0" max="4" className="w-16 py-1 px-2 text-sm" value={set.rir}
                            onChange={e => updateSet(exIdx, setIdx, 'rir', parseInt(e.target.value) || 0)} />
                        </td>
                        <td className="py-2">
                          <select value={set.intensityTechniqueId || ''} onChange={e => updateSet(exIdx, setIdx, 'intensityTechniqueId', e.target.value || undefined)}
                            className="py-1 px-2 text-sm max-w-[140px]">
                            <option value="">None</option>
                            {techniques.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </td>
                        <td className="py-2">
                          {ex.sets.length > 1 && (
                            <button onClick={() => removeSet(exIdx, setIdx)} className="btn-ghost p-1 text-red-400"><Trash2 className="w-3 h-3" /></button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex gap-2 mt-3">
                <button onClick={() => addSet(exIdx)} className="btn-ghost text-sm flex items-center gap-1">
                  <Plus className="w-3 h-3" /> Add Set
                </button>
                <div className="flex gap-2 ml-auto">
                  <input placeholder="New technique..." className="text-sm py-1 px-2 w-36" value={newIntensity}
                    onChange={e => setNewIntensity(e.target.value)} />
                  <button onClick={handleAddIntensityTechnique} className="btn-ghost text-sm">+ Add</button>
                </div>
              </div>
            </div>
          ))}

          <div className="flex justify-between">
            <button onClick={() => setStep(2)} className="btn-secondary flex items-center gap-2"><ArrowLeft className="w-4 h-4" /> Back</button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary flex items-center gap-2">
              {saving ? 'Saving...' : 'Save Workout'}
            </button>
          </div>
        </div>
      )}

      {/* Exercise Picker Modal */}
      {showExercisePicker && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowExercisePicker(false)}>
          <div className="bg-gray-900 rounded-xl p-6 w-full max-w-2xl max-h-[80vh] border border-gray-800 flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Add Exercise</h2>
              <button onClick={() => setShowNewExerciseForm(true)} className="btn-primary text-sm flex items-center gap-1">
                <Plus className="w-3 h-3" /> New Exercise
              </button>
            </div>
            <input placeholder="Search..." className="w-full mb-4" value={searchEx} onChange={e => setSearchEx(e.target.value)} autoFocus />
            <div className="flex-1 overflow-y-auto space-y-1">
              {filteredExercises.map(ex => (
                <button key={ex.id} onClick={() => addExercise(ex)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors flex justify-between items-center">
                  <span className="font-medium">{ex.name}</span>
                  <span className="text-sm text-gray-500">
                    {MUSCLE_GROUP_LABELS[ex.muscleGroup as keyof typeof MUSCLE_GROUP_LABELS]} · {EQUIPMENT_LABELS[ex.equipment as keyof typeof EQUIPMENT_LABELS]}
                  </span>
                </button>
              ))}
              {filteredExercises.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  {loading ? 'Loading exercises...' : 'No exercises found. Create a new one.'}
                </div>
              )}
            </div>
            <button onClick={() => setShowExercisePicker(false)} className="btn-secondary mt-4 w-full">Done</button>
          </div>
        </div>
      )}

      {/* New Exercise Modal */}
      {showNewExerciseForm && (
        <NewExerciseModal
          onClose={() => setShowNewExerciseForm(false)}
          onCreate={handleCreateNewExercise}
        />
      )}
    </div>
  );
}

function NewExerciseModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, muscleGroup: string, equipment: string) => Promise<void> }) {
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('CHEST');
  const [equipment, setEquipment] = useState('BARBELL');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    await onCreate(name, muscleGroup, equipment);
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60]" onClick={onClose}>
      <div className="bg-gray-900 rounded-xl p-6 w-full max-w-md border border-gray-800" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold mb-4">New Exercise</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Name</label>
            <input className="w-full" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Muscle Group</label>
            <select className="w-full" value={muscleGroup} onChange={e => setMuscleGroup(e.target.value)}>
              {['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'FOREARMS', 'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'ABS'].map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Equipment</label>
            <select className="w-full" value={equipment} onChange={e => setEquipment(e.target.value)}>
              {['BARBELL', 'DUMBBELL', 'CABLE', 'MACHINE', 'BODYWEIGHT', 'SMITH_MACHINE', 'OTHER'].map(eq => (
                <option key={eq} value={eq}>{eq}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving || !name.trim()} className="btn-primary">{saving ? 'Adding...' : 'Add'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}