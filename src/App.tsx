import { useCallback, useEffect, useState } from 'react';
import { useQMapStore } from './stores/useQMapStore';
import { fetchQuyNhonWeather } from './providers/externalProviders';
import { Sidebar } from './components/sidebar/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { CategoryFilterBar } from './components/layout/CategoryFilterBar';
import { AlgorithmToolbar } from './components/layout/AlgorithmToolbar';
import { QMapViewport } from './components/map/QMapViewport';
import { BottomInspector } from './components/inspector/BottomInspector';
import { PlaceDetailDrawer } from './components/drawer/PlaceDetailDrawer';
import { MobileBottomSheet } from './components/layout/MobileBottomSheet';

export default function App() {
  const isPlaying = useQMapStore((s) => s.isPlaying);
  const speed = useQMapStore((s) => s.speed);
  const stepIndex = useQMapStore((s) => s.stepIndex);
  const result = useQMapStore((s) => s.result);
  const pause = useQMapStore((s) => s.pause);
  const seekStep = useQMapStore((s) => s.seekStep);
  const togglePlay = useQMapStore((s) => s.togglePlay);
  const nextStep = useQMapStore((s) => s.nextStep);
  const prevStep = useQMapStore((s) => s.prevStep);
  const resetTrace = useQMapStore((s) => s.resetTrace);
  const togglePresentationMode = useQMapStore((s) => s.togglePresentationMode);
  const presentationMode = useQMapStore((s) => s.presentationMode);
  const setPresentationMode = useQMapStore((s) => s.setPresentationMode);
  const runComparison = useQMapStore((s) => s.runComparison);
  const setAlgorithm = useQMapStore((s) => s.setAlgorithm);
  const selectedPoiId = useQMapStore((s) => s.selectedPoiId);
  const closePoiDrawer = useQMapStore((s) => s.closePoiDrawer);
  const setUserLocation = useQMapStore((s) => s.setUserLocation);
  const setWeather = useQMapStore((s) => s.setWeather);
  const triggerFitBounds = useQMapStore((s) => s.triggerFitBounds);

  const [isLocating, setIsLocating] = useState(false);

  // Single authoritative playback timer (prevents overlapping timers)
  useEffect(() => {
    if (!isPlaying) return;
    const maxIdx = Math.max(0, result.snapshots.length - 1);
    if (stepIndex >= maxIdx) {
      pause();
      return;
    }
    const intervalMs = Math.max(180, Math.round(950 / speed));
    const timer = window.setTimeout(() => {
      const curr = useQMapStore.getState();
      if (!curr.isPlaying) return;
      const next = curr.stepIndex + 1;
      if (next >= curr.result.snapshots.length - 1) {
        curr.seekStep(curr.result.snapshots.length - 1);
        curr.pause();
      } else {
        useQMapStore.setState({ stepIndex: next });
      }
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, speed, result.snapshots.length, pause, seekStep]);

  // Fetch optional live weather quietly on mount (non-blocking, silent fallback)
  useEffect(() => {
    let active = true;
    void fetchQuyNhonWeather().then((w) => {
      if (active && w) setWeather(w);
    });
    return () => {
      active = false;
    };
  }, [setWeather]);

  // Keyboard shortcuts (safely ignored inside form controls)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (selectedPoiId) closePoiDrawer();
        else if (presentationMode) setPresentationMode(false);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextStep();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevStep();
      } else if (e.key === 'r' || e.key === 'R') {
        resetTrace();
      } else if (e.key === 'f' || e.key === 'F') {
        togglePresentationMode();
      } else if (e.key === 'c' || e.key === 'C') {
        runComparison();
      } else if (e.key === '1') {
        setAlgorithm('bfs');
      } else if (e.key === '2') {
        setAlgorithm('dfs');
      } else if (e.key === '3') {
        setAlgorithm('dijkstra');
      } else if (e.key === '4') {
        setAlgorithm('astar');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedPoiId,
    closePoiDrawer,
    presentationMode,
    setPresentationMode,
    togglePlay,
    nextStep,
    prevStep,
    resetTrace,
    togglePresentationMode,
    runComparison,
    setAlgorithm,
  ]);

  // Geolocation (triggered only by explicit user button click)
  const handleLocateMe = useCallback(() => {
    setIsLocating(true);
    if (!navigator.geolocation) {
      setUserLocation({ lat: 13.7689, lng: 109.2228, isDemo: true });
      setIsLocating(false);
      triggerFitBounds();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          isDemo: false,
        });
        setIsLocating(false);
      },
      () => {
        // Honest demo fallback at Quảng trường Nguyễn Tất Thành
        setUserLocation({ lat: 13.7689, lng: 109.2228, isDemo: true });
        setIsLocating(false);
      },
      { timeout: 6000, maximumAge: 60000 }
    );
  }, [setUserLocation, triggerFitBounds]);

  return (
    <div
      className="flex h-[100dvh] w-full overflow-hidden bg-[#F6F8FA] text-[#0F172A]"
      data-presentation={presentationMode ? 'true' : 'false'}
    >
      {/* Left Sidebar (Desktop) */}
      <Sidebar />

      {/* Main Column */}
      <main className="relative flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        <TopBar onLocateMe={handleLocateMe} isLocating={isLocating} />
        <CategoryFilterBar />
        <AlgorithmToolbar />

        {/* Map Canvas */}
        <QMapViewport onLocateMe={handleLocateMe} isLocating={isLocating} />

        {/* Bottom Inspector (Desktop) */}
        <BottomInspector />

        {/* Right Detail Drawer (overlaid without resetting algorithm state) */}
        <PlaceDetailDrawer />

        {/* Mobile Bottom Sheet */}
        <MobileBottomSheet />
      </main>
    </div>
  );
}
