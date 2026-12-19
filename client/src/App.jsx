import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import DashboardPage from './pages/DashboardPage';

const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));

function PageFallback() {
  return (
    <div className="min-h-screen bg-[#080B10] text-slate-300 flex items-center justify-center">
      <div className="flex items-center gap-2.5 text-sm">
        <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
        <span>Loading view...</span>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
