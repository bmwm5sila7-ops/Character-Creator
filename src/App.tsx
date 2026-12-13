import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { EditorPanel } from './components/EditorPanel';
import { ViewportHud } from './components/ViewportHud';
import { CharacterSceneEngine } from './scene/SceneEngine';
import {
  AvatarConfig,
  BACKGROUND_OPTIONS,
  CHARACTER_TEMPLATES,
  CameraViewPreset,
  OUTFIT_SETS,
  SavedProject,
  generateRandomAvatarConfig,
  sanitizeAvatarConfig,
} from './types/avatar';
import {
  exportProjectJson,
  loadActiveConfig,
  loadSavedProjects,
  parseImportedProjectJson,
  persistActiveConfig,
  persistSavedProjects,
} from './utils/storage';

interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

const MAX_HISTORY = 40;

export default function App() {
  const [initialConfig] = useState<AvatarConfig>(() => loadActiveConfig());
  const [history, setHistory] = useState<AvatarConfig[]>([initialConfig]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  const config = history[historyIndex];

  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [webglError, setWebglError] = useState<string>('');

  const [yawDegrees, setYawDegrees] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [idleAnimation, setIdleAnimation] = useState<boolean>(true);
  const [activeCameraPreset, setActiveCameraPreset] =
    useState<CameraViewPreset>('full');
  const [panelOpen, setPanelOpen] = useState<boolean>(true);
  const [mobileExpanded, setMobileExpanded] = useState<boolean>(false);
  const [gltfModelName, setGltfModelName] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<CharacterSceneEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4200);
  }, []);

  // Load saved projects from localStorage on mount with error handling
  useEffect(() => {
    const res = loadSavedProjects();
    if (res.data) {
      setSavedProjects(res.data);
    }
    if (!res.ok && res.error) {
      showToast('error', res.error);
    }
  }, [showToast]);

  // Mount Three.js Scene Engine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new CharacterSceneEngine(mountEl, {
      onYawChange: (deg) => setYawDegrees(deg),
      onWebglError: (msg) => setWebglError(msg),
    });
    engineRef.current = engine;
    engine.applyConfig(initialConfig);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync config changes immediately to Three.js scene and localStorage
  useEffect(() => {
    engineRef.current?.applyConfig(config);
    persistActiveConfig(config);
  }, [config]);

  const commitConfig = useCallback(
    (nextRaw: AvatarConfig) => {
      const next = sanitizeAvatarConfig(nextRaw);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const appended = [...sliced, next];
        if (appended.length > MAX_HISTORY) {
          const trimmed = appended.slice(appended.length - MAX_HISTORY);
          setHistoryIndex(trimmed.length - 1);
          return trimmed;
        }
        setHistoryIndex(appended.length - 1);
        return appended;
      });
    },
    [historyIndex],
  );

  const handleUpdate = useCallback(
    (patch: Partial<AvatarConfig>) => {
      commitConfig({ ...config, ...patch });
    },
    [config, commitConfig],
  );

  const handleUndo = useCallback(() => {
    setHistoryIndex((idx) => Math.max(0, idx - 1));
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryIndex((idx) => Math.min(history.length - 1, idx + 1));
  }, [history.length]);

  // Keyboard shortcuts: Ctrl/Cmd+Z, Ctrl/Cmd+Y, H to toggle sidebar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (!isInput && e.key.toLowerCase() === 'h') {
        setPanelOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleApplyTemplate = useCallback(
    (templateId: string) => {
      const tpl = CHARACTER_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      commitConfig(structuredClone(tpl.config));
      showToast('success', `«${tpl.name}» shabloni qo‘llandi.`);
    },
    [commitConfig, showToast],
  );

  const handleApplyOutfitSet = useCallback(
    (setId: string) => {
      const set = OUTFIT_SETS.find((s) => s.id === setId);
      if (!set) return;
      commitConfig({
        ...config,
        ...set.patch,
        templateId: 'custom',
      });
      showToast('success', `«${set.name}» kiyim to‘plami kiyintirildi.`);
    },
    [config, commitConfig, showToast],
  );

  const handleRandomize = useCallback(() => {
    const next = generateRandomAvatarConfig(config);
    commitConfig(next);
  }, [config, commitConfig]);

  const handleYawChange = useCallback((deg: number) => {
    setAutoRotate(false);
    engineRef.current?.setAutoRotate(false);
    engineRef.current?.setYawDegrees(deg);
    setYawDegrees(deg);
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => {
      const next = !prev;
      engineRef.current?.setAutoRotate(next);
      return next;
    });
  }, []);

  const handleToggleIdleAnimation = useCallback(() => {
    setIdleAnimation((prev) => {
      const next = !prev;
      engineRef.current?.setIdleAnimation(next);
      return next;
    });
  }, []);

  const handleCameraPreset = useCallback((preset: CameraViewPreset) => {
    setActiveCameraPreset(preset);
    engineRef.current?.setCameraView(preset);
  }, []);

  const handleExportPng = useCallback(() => {
    const dataUrl = engineRef.current?.capturePng();
    if (!dataUrl) {
      showToast('error', 'Rasmni eksport qilib bo‘lmadi.');
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `character-avatar-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('success', 'Avatar rasmi PNG formatida yuklab olindi.');
  }, [showToast]);

  const handleSaveNewProject = useCallback(
    (name: string) => {
      const newProj: SavedProject = {
        id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        updatedAt: new Date().toISOString(),
        config: structuredClone(config),
      };
      const nextList = [newProj, ...savedProjects];
      const res = persistSavedProjects(nextList);
      if (!res.ok) {
        showToast('error', res.error || 'Saqlashda xatolik yuz berdi.');
        return;
      }
      setSavedProjects(nextList);
      setActiveProjectId(newProj.id);
      showToast('success', `«${name}» loyihasi saqlandi.`);
    },
    [config, savedProjects, showToast],
  );

  const handleUpdateExistingProject = useCallback(
    (id: string) => {
      const target = savedProjects.find((p) => p.id === id);
      if (!target) return;
      const nextList = savedProjects.map((p) =>
        p.id === id
          ? {
              ...p,
              updatedAt: new Date().toISOString(),
              config: structuredClone(config),
            }
          : p,
      );
      const res = persistSavedProjects(nextList);
      if (!res.ok) {
        showToast('error', res.error || 'Yangilashda xatolik yuz berdi.');
        return;
      }
      setSavedProjects(nextList);
      showToast('success', `«${target.name}» loyihasi yangilandi.`);
    },
    [config, savedProjects, showToast],
  );

  const handleLoadProject = useCallback(
    (proj: SavedProject) => {
      commitConfig(structuredClone(proj.config));
      setActiveProjectId(proj.id);
      showToast('success', `«${proj.name}» loyihasi yuklandi.`);
    },
    [commitConfig, showToast],
  );

  const handleDeleteProject = useCallback(
    (id: string) => {
      const nextList = savedProjects.filter((p) => p.id !== id);
      const res = persistSavedProjects(nextList);
      if (!res.ok) {
        showToast('error', res.error || 'O‘chirishda xatolik yuz berdi.');
        return;
      }
      setSavedProjects(nextList);
      if (activeProjectId === id) {
        setActiveProjectId(null);
      }
      showToast('success', 'Loyiha o‘chirildi.');
    },
    [savedProjects, activeProjectId, showToast],
  );

  const handleExportJson = useCallback(() => {
    const activeName =
      savedProjects.find((p) => p.id === activeProjectId)?.name ||
      'character-loyiha';
    exportProjectJson(config, activeName);
    showToast('success', 'Loyiha JSON fayl sifatida eksport qilindi.');
  }, [config, savedProjects, activeProjectId, showToast]);

  const handleImportJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const res = parseImportedProjectJson(text);
        if (!res.ok || !res.data) {
          showToast('error', res.error || 'JSON faylni import qilib bo‘lmadi.');
          return;
        }
        commitConfig(res.data.config);
        showToast('success', `«${res.data.name}» muvaffaqiyatli import qilindi.`);
      } catch {
        showToast('error', 'Faylni o‘qishda xatolik yuz berdi.');
      }
    },
    [commitConfig, showToast],
  );

  const handleUploadGltf = useCallback(
    async (file: File) => {
      if (!engineRef.current) return;
      const res = await engineRef.current.loadGltfFile(file);
      if (!res.ok) {
        showToast('error', res.error || '3D model yuklanmadi.');
        return;
      }
      setGltfModelName(file.name);
      showToast('success', `«${file.name}» 3D modeli yuklandi.`);
    },
    [showToast],
  );

  const handleClearGltf = useCallback(() => {
    engineRef.current?.clearGltfModel();
    setGltfModelName(null);
    showToast('success', 'O‘rnatilgan 3D avatar qayta tiklandi.');
  }, [showToast]);

  const isLightBg =
    BACKGROUND_OPTIONS.find((b) => b.id === config.backgroundPreset)?.isLight ||
    false;

  return (
    <div className="h-screen w-screen flex flex-col lg:flex-row bg-[#0b0e14] text-slate-100 overflow-hidden">
      {/* Center 3D Viewport */}
      <main className="relative flex-1 min-h-0 min-w-0">
        {/* Isolated Three.js WebGL Mount Container */}
        <div ref={canvasMountRef} className="w-full h-full" />

        {/* WebGL Fallback Card if WebGL fails */}
        {webglError && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0b0e14] p-6">
            <div className="max-w-md p-6 rounded-2xl bg-[#131824] border border-white/10 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
              <h2 className="font-display text-lg font-semibold text-white">
                3D Sahnani Yuklab Bo‘lmadi
              </h2>
              <p className="text-sm text-slate-300">{webglError}</p>
            </div>
          </div>
        )}

        {/* Non-occluding Viewport HUD */}
        <ViewportHud
          canUndo={historyIndex > 0}
          canRedo={historyIndex < history.length - 1}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onRandomize={handleRandomize}
          onExportPng={handleExportPng}
          yawDegrees={yawDegrees}
          onYawChange={handleYawChange}
          autoRotate={autoRotate}
          onToggleAutoRotate={handleToggleAutoRotate}
          onCameraPreset={handleCameraPreset}
          activeCameraPreset={activeCameraPreset}
          panelOpen={panelOpen}
          onTogglePanel={() => setPanelOpen((p) => !p)}
          isLightBg={isLightBg}
          gltfActive={Boolean(gltfModelName)}
        />

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className={`absolute left-4 bottom-20 sm:bottom-20 z-30 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-xl text-xs font-medium max-w-xs sm:max-w-sm ${
              toast.type === 'error'
                ? 'bg-[#281219] border-rose-400/50 text-rose-200'
                : 'bg-[#11221d] border-emerald-400/50 text-emerald-200'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="flex-1">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Xabarni yopish"
              className="text-slate-400 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </main>

      {/* Side Settings Panel on Desktop / Collapsible Bottom Drawer on Mobile */}
      {panelOpen && (
        <EditorPanel
          config={config}
          onUpdate={handleUpdate}
          onApplyTemplate={handleApplyTemplate}
          onApplyOutfitSet={handleApplyOutfitSet}
          savedProjects={savedProjects}
          activeProjectId={activeProjectId}
          onSaveNewProject={handleSaveNewProject}
          onUpdateExistingProject={handleUpdateExistingProject}
          onLoadProject={handleLoadProject}
          onDeleteProject={handleDeleteProject}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onUploadGltf={handleUploadGltf}
          onClearGltf={handleClearGltf}
          gltfModelName={gltfModelName}
          idleAnimation={idleAnimation}
          onToggleIdleAnimation={handleToggleIdleAnimation}
          mobileExpanded={mobileExpanded}
          onToggleMobileExpanded={() => setMobileExpanded((p) => !p)}
        />
      )}
    </div>
  );
}
