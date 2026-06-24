import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { format } from 'date-fns';
import { WORKOUT_TYPE_LABELS } from '../types';
import { Calendar, ChevronRight } from 'lucide-react';

export default function History() {
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const limit = 20;

  useEffect(() => {
    setLoading(true);
    api.workouts.list({ page: String(page), limit: String(limit) }).then(data => {
      setWorkouts(data.workouts);
      setTotal(data.total);
    }).finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.ceil(total / limit);

  const groupedByMonth: Record<string, any[]> = {};
  workouts.forEach(w => {
    const key = format(new Date(w.date), 'MMMM yyyy');
    if (!groupedByMonth[key]) groupedByMonth[key] = [];
    groupedByMonth[key].push(w);
  });

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Workout History</h1>

      {loading ? (
        <div className="text-center py-20 text-gray-500">Loading...</div>
      ) : workouts.length === 0 ? (
        <div className="card text-center py-16">
          <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-600" />
          <p className="text-gray-500 mb-4">No workouts yet</p>
          <Link to="/workout/new" className="btn-primary">Start your first workout</Link>
        </div>
      ) : (
        <>
          {Object.entries(groupedByMonth).map(([month, monthWorkouts]) => (
            <div key={month} className="mb-8">
              <h2 className="text-lg font-semibold text-gray-400 mb-3">{month}</h2>
              <div className="space-y-2">
                {monthWorkouts.map(w => (
                  <Link key={w.id} to={`/workout/${w.id}`} className="card flex items-center justify-between hover:bg-gray-850 transition-colors group">
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="text-lg font-bold">{format(new Date(w.date), 'dd')}</div>
                        <div className="text-xs text-gray-500">{format(new Date(w.date), 'EEE')}</div>
                      </div>
                      <div>
                        <div className="font-medium">{WORKOUT_TYPE_LABELS[w.type]}</div>
                        <div className="text-sm text-gray-500">{w.exercises?.length || 0} exercises</div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-600 group-hover:text-gray-400 transition-colors" />
                  </Link>
                ))}
              </div>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-secondary">Previous</button>
              <span className="flex items-center px-4 text-sm text-gray-500">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}