import { useState, useEffect } from 'react';
import { api } from '../api';
import { useApp } from '../context/AppContext';
import type { Exercise, MuscleGroup, EquipmentType } from '../types';
import { MUSCLE_GROUP_LABELS, EQUIPMENT_LABELS } from '../types';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';

export default function ExerciseLibrary() {
  const { exercises, loading, refreshExercises } = useApp();
  const [search, setSearch] = useState('');
  const [filterGroup, setFilterGroup] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [groups, setGroups] = useState<string[]>([]);
  const [equipments, setEquipments] = useState<string[]>([]);

  useEffect(() => {
    api.exercises.groups().then(setGroups);
    api.exercises.equipment().then(setEquipments);
  }, []);

  const filtered = exercises.filter(e => {
    const matchSearch = !search || e.name.toLowerCase().includes(search.toLowerCase());
    const matchGroup = !filterGroup || e.muscleGroup === filterGroup;
    return matchSearch && matchGroup;
  });

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Exercise Library</h1>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Exercise
        </button>
      </div>

      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
          <input
            placeholder="Search exercises..."
            className="w-full pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select value={filterGroup} onChange={e => setFilterGroup(e.target.value)} className="w-48">
          <option value="">All Groups</option>
          {groups.map(g => <option key={g} value={g}>{MUSCLE_GROUP_LABELS[g as MuscleGroup] || g}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {filtered.map(ex => (
          <div key={ex.id} className="card flex justify-between items-start group">
            <div>
              <div className="font-medium">{ex.name}</div>
              <div className="text-sm text-gray-500 mt-1">
                {MUSCLE_GROUP_LABELS[ex.muscleGroup as MuscleGroup]} · {EQUIPMENT_LABELS[ex.equipment as EquipmentType]}
              </div>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => { setEditing(ex); setShowForm(true); }} className="btn-ghost p-1"><Edit2 className="w-4 h-4" /></button>
              <button onClick={() => { api.exercises.delete(ex.id).then(refreshExercises); }} className="btn-ghost p-1 text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="col-span-3 text-center py-12 text-gray-500">No exercises found</div>}
      </div>

      {showForm && (
        <ExerciseForm
          exercise={editing}
          groups={groups}
          equipments={equipments}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); refreshExercises(); }}
        />
      )}
    </div>
  );
}

function ExerciseForm({ exercise, groups, equipments, onClose, onSaved }: {
  exercise: Exercise | null;
  groups: string[];
  equipments: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(exercise?.name || '');
  const [muscleGroup, setMuscleGroup] = useState(exercise?.muscleGroup || 'CHEST');
  const [equipment, setEquipment] = useState(exercise?.equipment || 'BARBELL');
  const [isUnilateral, setIsUnilateral] = useState(exercise?.isUnilateral || false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (exercise) {
      await api.exercises.update(exercise.id, { name, muscleGroup, equipment, isUnilateral });
    } else {
      await api.exercises.create({ name, muscleGroup, equipment, isUnilateral });
    }
    onSaved();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-gray-900 rounded-xl p-6 w-full max-w-md border border-gray-800" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold mb-4">{exercise ? 'Edit' : 'Add'} Exercise</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Name</label>
            <input className="w-full" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Muscle Group</label>
            <select className="w-full" value={muscleGroup} onChange={e => setMuscleGroup(e.target.value)}>
              {groups.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Equipment</label>
            <select className="w-full" value={equipment} onChange={e => setEquipment(e.target.value)}>
              {equipments.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isUnilateral} onChange={e => setIsUnilateral(e.target.checked)} />
            Unilateral exercise (left/right)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{exercise ? 'Save' : 'Add'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}