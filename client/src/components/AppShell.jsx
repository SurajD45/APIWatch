import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import Sidebar, { MobileHeader } from './Sidebar';

function AppShell({ title, isBackendError = false, headerActions, children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#090D14] text-slate-200 flex flex-col lg:flex-row">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <MobileHeader onOpenSidebar={() => setIsSidebarOpen(true)} />

        <header className="min-h-16 border-b border-white/[0.08] bg-[#0B0F17] px-5 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm min-w-0">
            <span className="text-slate-400 hidden sm:inline">APIWatch</span>
            <ChevronRight className="h-4 w-4 text-slate-600 hidden sm:inline" />
            <span className="font-medium text-white truncate">{title}</span>

            <span
              className={`ml-2 hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                isBackendError
                  ? 'bg-rose-500/10 text-rose-300 border-rose-500/25'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isBackendError ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
              />
              {isBackendError ? 'Backend Offline' : 'Connected'}
            </span>
          </div>

          {headerActions && <div className="flex items-center gap-3">{headerActions}</div>}
        </header>

        <main className="flex-1 px-5 py-7 lg:px-8 lg:py-8 max-w-[1440px] w-full mx-auto space-y-7">
          {children}
        </main>
      </div>
    </div>
  );
}

export default AppShell;
