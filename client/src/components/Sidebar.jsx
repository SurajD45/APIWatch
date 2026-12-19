import { Activity, Radio, BarChart3, Menu, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';

function Sidebar({ isOpen, onClose }) {
  const navItems = [
    { to: '/', label: 'Endpoint Monitoring', icon: Radio },
    { to: '/analytics', label: 'Traffic Analytics', icon: BarChart3 },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/75 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-[#0B0F17] border-r border-white/[0.08] flex flex-col transition-transform duration-150 lg:static lg:translate-x-0 shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center">
              <Activity className="h-4 w-4 text-cyan-400" />
            </div>
            <span className="text-base font-semibold tracking-tight text-white">
              APIWatch
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-3 mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
            Observability
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60 ${
                    isActive
                      ? 'bg-cyan-500/10 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-cyan-400"
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-cyan-400' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="px-5 py-3.5 border-t border-white/[0.08] text-xs text-slate-400">
          APIWatch Platform
        </div>
      </aside>
    </>
  );
}

export function MobileHeader({ onOpenSidebar }) {
  return (
    <header className="lg:hidden h-14 px-4 border-b border-white/[0.08] bg-[#0B0F17] flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="h-7 w-7 rounded-md bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center">
          <Activity className="h-4 w-4 text-cyan-400" />
        </div>
        <span className="text-sm font-semibold tracking-tight text-white">APIWatch</span>
      </div>
      <button
        type="button"
        onClick={onOpenSidebar}
        className="p-2 rounded-md text-slate-300 hover:text-white hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60"
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5" />
      </button>
    </header>
  );
}

export default Sidebar;
