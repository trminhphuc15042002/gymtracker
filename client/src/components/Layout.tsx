import { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Dumbbell, LayoutDashboard, BookPlus, ClipboardList, BarChart3, History } from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/workout/new', icon: BookPlus, label: 'New Workout' },
  { to: '/exercises', icon: Dumbbell, label: 'Exercises' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/progress', icon: BarChart3, label: 'Progress' },
];

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen">
      <aside className="w-64 bg-gray-900 border-r border-gray-800 p-4 flex flex-col gap-2">
        <div className="flex items-center gap-3 px-3 py-4 mb-4">
          <Dumbbell className="w-8 h-8 text-gym-500" />
          <span className="text-xl font-bold text-white">GymTracker</span>
        </div>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                isActive ? 'bg-gym-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span className="font-medium">{label}</span>
          </NavLink>
        ))}
      </aside>
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}