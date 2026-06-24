import { useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../context/AppContext';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format } from 'date-fns';
import { MUSCLE_GROUP_LABELS } from '../types';
import { TrendingUp, Trophy } from 'lucide-react';

export default function Progress() {
  const { exercises } = useApp();
  const [selectedExercise, setSelectedExercise] = useState('');
  const [chartData, setChartData] = useState<any[]>([]);
  const [prs, setPrs] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const uniqueExercises = [...new Map(exercises.map(e => [e.id, e])).values()];

  useEffect(() => {
    if (!selectedExercise) {
      if (uniqueExercises.length > 0) setSelectedExercise(uniqueExercises[0].id);
      return;
    }
    setLoading(true);
    api.stats.exercise(selectedExercise, 365).then(data => {
      setChartData(data.chartData || []);
      setPrs(data.prs);
    }).finally(() => setLoading(false));
  }, [selectedExercise]);

  const exercise = uniqueExercises.find(e => e.id === selectedExercise);

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 flex items-center gap-3">
        <TrendingUp className="w-8 h-8 text-gym-500" />
        Progress Tracking
      </h1>

      <div className="grid grid-cols-4 gap-4 mb-8">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Exercise</label>
          <select className="w-full" value={selectedExercise} onChange={e => setSelectedExercise(e.target.value)}>
            {uniqueExercises.map(e => (
              <option key={e.id} value={e.id}>{e.name} - {MUSCLE_GROUP_LABELS[e.muscleGroup as keyof typeof MUSCLE_GROUP_LABELS]}</option>
            ))}
          </select>
        </div>
      </div>

      {prs && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="card text-center">
            <Trophy className="w-5 h-5 text-amber-500 mx-auto mb-1" />
            <div className="text-2xl font-bold text-amber-500">{prs.maxWeight}kg</div>
            <div className="text-sm text-gray-500">Max Weight</div>
          </div>
          <div className="card text-center">
            <Trophy className="w-5 h-5 text-blue-500 mx-auto mb-1" />
            <div className="text-2xl font-bold text-blue-500">{prs.maxReps}</div>
            <div className="text-sm text-gray-500">Max Reps</div>
          </div>
          <div className="card text-center">
            <Trophy className="w-5 h-5 text-purple-500 mx-auto mb-1" />
            <div className="text-2xl font-bold text-purple-500">{prs.maxVolume}</div>
            <div className="text-sm text-gray-500">Max Volume</div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-gray-500">Loading...</div>
      ) : (
        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Weight Progression</h2>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" tick={{ fill: '#9CA3AF' }} tickFormatter={(v: string) => format(new Date(v), 'dd/MM')} />
                <YAxis tick={{ fill: '#9CA3AF' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                  labelFormatter={(v: string) => format(new Date(v), 'dd/MM/yyyy')} />
                <Legend />
                <Line type="monotone" dataKey="weight" stroke="#22c55e" strokeWidth={2} dot={{ fill: '#22c55e', r: 4 }}
                  name="Weight (kg)" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold mb-4">Volume (Weight x Reps)</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" tick={{ fill: '#9CA3AF' }} tickFormatter={(v: string) => format(new Date(v), 'dd/MM')} />
                <YAxis tick={{ fill: '#9CA3AF' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                  labelFormatter={(v: string) => format(new Date(v), 'dd/MM/yyyy')} />
                <Legend />
                <Line type="monotone" dataKey="volume" stroke="#a78bfa" strokeWidth={2} dot={{ fill: '#a78bfa', r: 4 }}
                  name="Volume" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {!loading && chartData.length === 0 && selectedExercise && (
        <div className="card text-center py-16 text-gray-500">
          No data for this exercise yet.
        </div>
      )}
    </div>
  );
}