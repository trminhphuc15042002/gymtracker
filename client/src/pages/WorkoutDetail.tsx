import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { format } from 'date-fns';
import { WORKOUT_TYPE_LABELS } from '../types';
import { ArrowLeft, Edit2, Trash2 } from 'lucide-react';

export default function WorkoutDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) api.workouts.get(id).then(setWorkout).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-center py-20 text-gray-500">Loading...</div>;
  if (!workout) return <div className="text-center py-20 text-gray-500">Workout not found</div>;

  const handleDelete = async () => {
    if (!confirm('Delete this workout?')) return;
    await api.workouts.delete(workout.id);
    navigate('/history');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link to="/history" className="btn-ghost p-2"><ArrowLeft className="w-5 h-5" /></Link>
          <div>
            <h1 className="text-3xl font-bold">{workout.name || WORKOUT_TYPE_LABELS[workout.type]}</h1>
            <div className="text-gray-500 mt-1">{format(new Date(workout.date), 'EEEE, dd/MM/yyyy')}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to={`/workout/${workout.id}/edit`} className="btn-secondary flex items-center gap-2"><Edit2 className="w-4 h-4" /> Edit</Link>
          <button onClick={handleDelete} className="btn-danger flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete</button>
        </div>
      </div>

      <div className="space-y-4">
        {workout.exercises?.map((ex: any) => (
          <div key={ex.id} className="card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-lg">{ex.exercise?.name}</h3>
              {ex.replacementFor && (
                <span className="text-xs text-gray-500">Replaces: {ex.replacementFor.name}</span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 border-b border-gray-800">
                    <th className="text-left py-2">Set</th>
                    <th className="text-left py-2">Side</th>
                    <th className="text-left py-2">Weight</th>
                    <th className="text-left py-2">Reps</th>
                    <th className="text-left py-2">RIR</th>
                    <th className="text-left py-2">Technique</th>
                  </tr>
                </thead>
                <tbody>
                  {ex.sets?.map((s: any) => (
                    <tr key={s.id} className="border-b border-gray-800/50">
                      <td className="py-2">{s.setNumber}</td>
                      <td className="py-2">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          s.side === 'LEFT' ? 'bg-blue-600/20 text-blue-400' :
                          s.side === 'RIGHT' ? 'bg-red-600/20 text-red-400' :
                          'bg-gray-700 text-gray-400'
                        }`}>
                          {s.side === 'BOTH' ? 'Both' : s.side === 'LEFT' ? 'Left' : 'Right'}
                        </span>
                      </td>
                      <td className="py-2 font-medium">{s.weight}kg</td>
                      <td className="py-2">{s.reps}</td>
                      <td className="py-2 text-gray-500">{s.rir > 0 ? s.rir : '-'}</td>
                      <td className="py-2">
                        {s.intensityTechnique && (
                          <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-amber-600/20 text-amber-400">
                            {s.intensityTechnique.name}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}