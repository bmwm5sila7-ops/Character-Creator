import React from 'react';
import {
  Camera,
  Dices,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Redo2,
  RotateCw,
  Undo2,
} from 'lucide-react';
import { CameraViewPreset } from '../types/avatar';

interface ViewportHudProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onRandomize: () => void;
  onExportPng: () => void;
  yawDegrees: number;
  onYawChange: (deg: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onCameraPreset: (preset: CameraViewPreset) => void;
  activeCameraPreset: CameraViewPreset;
  panelOpen: boolean;
  onTogglePanel: () => void;
  isLightBg: boolean;
  gltfActive: boolean;
}

const CAMERA_PRESETS: { id: CameraViewPreset; label: string }[] = [
  { id: 'full', label: 'To‘liq' },
  { id: 'front', label: 'Old' },
  { id: 'side', label: 'Yon' },
  { id: 'back', label: 'Orqa' },
  { id: 'portrait', label: 'Yuz' },
];

export const ViewportHud: React.FC<ViewportHudProps> = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onRandomize,
  onExportPng,
  yawDegrees,
  onYawChange,
  autoRotate,
  onToggleAutoRotate,
  onCameraPreset,
  activeCameraPreset,
  panelOpen,
  onTogglePanel,
  isLightBg,
  gltfActive,
}) => {
  return (
    <>
      {/* Top Bar Overlay */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 sm:p-5">
        <div className="pointer-events-auto">
          <h1
            className={`font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap ${
              isLightBg ? 'text-slate-900' : 'text-white'
            }`}
          >
            Character Creator
          </h1>
          <p
            className={`text-xs whitespace-nowrap ${
              isLightBg ? 'text-slate-600' : 'text-slate-400'
            }`}
          >
            {gltfActive ? '3D GLTF/GLB Model Ko‘rinishi' : '3D Qahramon Muharriri'}
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 bg-[#111622]/95 border border-white/10 rounded-xl p-1.5 shadow-lg">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Bekor qilish (Ctrl+Z)"
            aria-label="Bekor qilish"
            className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Qayta bajarish (Ctrl+Y)"
            aria-label="Qayta bajarish"
            className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-white/10" />
          <button
            type="button"
            onClick={onRandomize}
            title="Tasodifiy qahramon yaratish"
            className="h-9 px-3 flex items-center gap-1.5 rounded-lg bg-[#1b2333] hover:bg-[#242e42] text-slate-100 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            <Dices className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Tasodifiy</span>
          </button>
          <button
            type="button"
            onClick={onExportPng}
            title="Avatar rasmini PNG formatida yuklab olish"
            className="h-9 px-3 flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden sm:inline">PNG yuklash</span>
          </button>
          <button
            type="button"
            onClick={onTogglePanel}
            title={panelOpen ? 'Sozlamalar panelini yopish (H)' : 'Sozlamalar panelini ochish (H)'}
            aria-label={panelOpen ? 'Panelni yopish' : 'Panelni ochish'}
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {panelOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Bottom Camera & 360° Turntable Bar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-5 z-10 flex justify-center px-3">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3 bg-[#111622]/95 border border-white/10 rounded-xl px-3 py-2 shadow-xl max-w-full">
          {/* Camera Angle Presets */}
          <div className="flex items-center gap-1">
            {CAMERA_PRESETS.map((cam) => {
              const active = activeCameraPreset === cam.id;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onCameraPreset(cam.id)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white border border-transparent'
                  }`}
                >
                  {cam.label}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:block w-px h-5 bg-white/10" />

          {/* 360 Rotation Slider + Auto-Rotate */}
          <div className="flex items-center gap-2">
            <RotateCw className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="range"
              min={0}
              max={360}
              step={1}
              value={yawDegrees}
              onChange={(e) => onYawChange(Number(e.target.value))}
              className="studio-slider w-24 sm:w-28"
              aria-label="360 daraja aylantirish"
            />
            <span className="font-mono-num text-xs text-amber-400 w-9 text-right">
              {yawDegrees}°
            </span>
            <button
              type="button"
              onClick={onToggleAutoRotate}
              title={autoRotate ? 'Avto-aylanishni to‘xtatish' : '360° avto-aylanish'}
              aria-label="Avto-aylanish"
              className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                autoRotate
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                  : 'bg-[#171d2b] border-white/8 text-slate-300 hover:text-white'
              }`}
            >
              {autoRotate ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">Aylantirish</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
