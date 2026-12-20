import { Bot, Compass, GitFork, PanelLeftClose } from 'lucide-react';
import { useQMapStore, type SidebarTab } from '../../stores/useQMapStore';
import { cn } from '../../lib/format';
import { QMapLogo } from '../ui/QMapLogo';
import { AlgorithmTab } from './AlgorithmTab';
import { ChatbotTab } from './ChatbotTab';
import { ExploreTab } from './ExploreTab';

const TABS: { id: SidebarTab; label: string; icon: typeof GitFork }[] = [
  { id: 'algorithm', label: 'Thuật toán', icon: GitFork },
  { id: 'chatbot', label: 'Chatbot AI', icon: Bot },
  { id: 'explore', label: 'Khám phá', icon: Compass },
];

export function Sidebar() {
  const sidebarOpen = useQMapStore((s) => s.sidebarOpen);
  const setSidebarOpen = useQMapStore((s) => s.setSidebarOpen);
  const sidebarTab = useQMapStore((s) => s.sidebarTab);
  const setSidebarTab = useQMapStore((s) => s.setSidebarTab);
  const presentationMode = useQMapStore((s) => s.presentationMode);

  if (!sidebarOpen) return null;

  return (
    <aside
      aria-label="Bảng điều khiển QMap"
      className="hidden md:flex flex-col w-[320px] xl:w-[340px] h-full bg-white border-r border-slate-200 shrink-0 z-30"
    >
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-[60px] border-b border-slate-200 shrink-0">
        <QMapLogo />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Thu gọn thanh bên"
          title="Thu gọn thanh bên"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* 3 Main Tabs (hide AI/Explore in presentation mode for distraction-free projector view) */}
      {!presentationMode && (
        <div
          role="tablist"
          aria-label="Chọn chức năng bảng điều khiển"
          className="grid grid-cols-3 border-b border-slate-200 shrink-0 px-2 pt-1.5 gap-1"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = sidebarTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSidebarTab(id)}
                className={cn(
                  'flex items-center justify-center gap-1.5 py-2 text-[12px] font-semibold border-b-2 transition-colors whitespace-nowrap',
                  active
                    ? 'border-[#0E9AA7] text-[#0B4F6C]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Content area (independent scroll) */}
      <div
        className={cn(
          'flex-1 min-h-0 px-4 py-3.5',
          sidebarTab === 'chatbot' && !presentationMode
            ? 'flex flex-col overflow-hidden'
            : 'overflow-y-auto panel-scroll'
        )}
      >
        {presentationMode || sidebarTab === 'algorithm' ? (
          <AlgorithmTab />
        ) : sidebarTab === 'chatbot' ? (
          <ChatbotTab />
        ) : (
          <ExploreTab />
        )}
      </div>

      {/* Exact required footer signature */}
      <footer className="border-t border-slate-200 py-2.5 text-center shrink-0">
        <a
          href="https://minhtayson.id"
          target="_blank"
          rel="noreferrer"
          className="text-[13px] font-medium text-[#64748B] hover:text-[#0E9AA7] transition-colors"
        >
          @it.48t
        </a>
      </footer>
    </aside>
  );
}
