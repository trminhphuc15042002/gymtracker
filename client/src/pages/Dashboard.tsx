import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { format } from 'date-fns';
import { Dumbbell, Flame, Target, Trophy } from 'lucide-react';

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [volumeData, setVolumeData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.stats.dashboard(30),
      api.stats.volume(30),
    ]).then(([dash, vol]) => {
      setData(dash);
      setVolumeData(Array.isArray(vol) ? vol : []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-20 text-gray-500">Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>

      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="card flex items-center gap-4">
          <div className="p-3 bg-gym-600/20 rounded-lg"><Dumbbell className="w-6 h-6 text-gym-500" /></div>
          <div><div className="text-2xl font-bold">{data?.totalWorkouts || 0}</div><div className="text-sm text-gray-500">Workouts</div></div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="p-3 bg-blue-600/20 rounded-lg"><Flame className="w-6 h-6 text-blue-500" /></div>
          <div><div className="text-2xl font-bold">{data?.totalExercises || 0}</div><div className="text-sm text-gray-500">Exercises</div></div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="p-3 bg-purple-600/20 rounded-lg"><Target className="w-6 h-6 text-purple-500" /></div>
          <div><div className="text-2xl font-bold">{data?.prs?.length || 0}</div><div className="text-sm text-gray-500">PRs</div></div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="p-3 bg-amber-600/20 rounded-lg"><Trophy className="w-6 h-6 text-amber-500" /></div>
          <div><div className="text-2xl font-bold">{volumeData.reduce((a: number, b: any) => a + Number(b.volume || 0), 0).toLocaleString()}</div><div className="text-sm text-gray-500">Total Volume</div></div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-8">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Volume Over Time</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={volumeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" tick={{ fill: '#9CA3AF' }} tickFormatter={(v: string) => format(new Date(v), 'dd/MM')} />
              <YAxis tick={{ fill: '#9CA3AF' }} />
              <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }} />
              <Bar dataKey="volume" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Personal Records</h2>
          <div className="space-y-2">
            {data?.prs?.slice(0, 8).map((pr: any, i: number) => (
              <div key={i} className="flex justify-between items-center py-1.5 border-b border-gray-800 last:border-0">
                <span className="text-sm">{pr.exercise}</span>
                <span className="text-sm font-medium text-gym-500">{pr.max_weight}kg</span>
              </div>
            ))}
            {(!data?.prs || data.prs.length === 0) && <div className="text-gray-500 text-sm">No PRs yet</div>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Recent Workouts</h2>
          <Link to="/history" className="text-sm text-gym-500 hover:text-gym-400">View all</Link>
        </div>
        <div className="space-y-3">
          {data?.recentWorkouts?.map((w: any) => (
            <Link key={w.id} to={`/workout/${w.id}`} className="flex justify-between items-center p-3 rounded-lg bg-gray-800 hover:bg-gray-750 transition-colors">
              <div>
                <div className="font-medium">{w.name || w.type}</div>
                <div className="text-sm text-gray-500">{w.exercises?.length || 0} exercises</div>
              </div>
              <div className="text-sm text-gray-400">{format(new Date(w.date), 'dd/MM/yyyy')}</div>
            </Link>
          ))}
          {(!data?.recentWorkouts || data.recentWorkouts.length === 0) && (
            <div className="text-center py-8 text-gray-500">
              <p>No workouts yet. <Link to="/workout/new" className="text-gym-500 hover:underline">Create one</Link></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}