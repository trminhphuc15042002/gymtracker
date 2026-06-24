import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ExerciseLibrary from './pages/ExerciseLibrary';
import WorkoutLog from './pages/WorkoutLog';
import WorkoutDetail from './pages/WorkoutDetail';
import History from './pages/History';
import Progress from './pages/Progress';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/exercises" element={<ExerciseLibrary />} />
            <Route path="/workout/new" element={<WorkoutLog />} />
            <Route path="/workout/:id" element={<WorkoutDetail />} />
            <Route path="/workout/:id/edit" element={<WorkoutLog />} />
            <Route path="/history" element={<History />} />
            <Route path="/progress" element={<Progress />} />
          </Routes>
        </Layout>
      </AppProvider>
    </BrowserRouter>
  );
}