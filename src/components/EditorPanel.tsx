import React, { useRef, useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Download,
  FolderOpen,
  Palette,
  Plus,
  Ruler,
  Shirt,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  AvatarConfig,
  BACKGEAR_OPTIONS,
  BACKGROUND_OPTIONS,
  BOTTOM_OPTIONS,
  CHARACTER_TEMPLATES,
  CLOTHING_COLORS,
  EYE_COLORS,
  EYEBROW_OPTIONS,
  EYEWEAR_OPTIONS,
  HAIR_COLORS,
  HAIR_OPTIONS,
  HEADWEAR_OPTIONS,
  LIGHTING_OPTIONS,
  MOUTH_OPTIONS,
  OUTFIT_SETS,
  SAFE_RANGES,
  SHOE_OPTIONS,
  SKIN_COLORS,
  SavedProject,
  TOP_OPTIONS,
} from '../types/avatar';
import {
  ColorSwatchPicker,
  OptionGrid,
  SliderControl,
} from './ControlPrimitives';

export type EditorTab =
  | 'templates'
  | 'face'
  | 'outfit'
  | 'body'
  | 'scene'
  | 'projects';

interface EditorPanelProps {
  config: AvatarConfig;
  onUpdate: (patch: Partial<AvatarConfig>) => void;
  onApplyTemplate: (templateId: string) => void;
  onApplyOutfitSet: (setId: string) => void;
  savedProjects: SavedProject[];
  activeProjectId: string | null;
  onSaveNewProject: (name: string) => void;
  onUpdateExistingProject: (id: string) => void;
  onLoadProject: (project: SavedProject) => void;
  onDeleteProject: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onUploadGltf: (file: File) => void;
  onClearGltf: () => void;
  gltfModelName: string | null;
  idleAnimation: boolean;
  onToggleIdleAnimation: () => void;
  mobileExpanded: boolean;
  onToggleMobileExpanded: () => void;
}

const TABS: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
  { id: 'templates', label: 'Shablon', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'face', label: 'Yuz/Soch', icon: <User className="w-4 h-4" /> },
  { id: 'outfit', label: 'Kiyim', icon: <Shirt className="w-4 h-4" /> },
  { id: 'body', label: 'Shakl', icon: <Ruler className="w-4 h-4" /> },
  { id: 'scene', label: 'Sahna', icon: <Sun className="w-4 h-4" /> },
  { id: 'projects', label: 'Loyiha', icon: <FolderOpen className="w-4 h-4" /> },
];

export const EditorPanel: React.FC<EditorPanelProps> = ({
  config,
  onUpdate,
  onApplyTemplate,
  onApplyOutfitSet,
  savedProjects,
  activeProjectId,
  onSaveNewProject,
  onUpdateExistingProject,
  onLoadProject,
  onDeleteProject,
  onExportJson,
  onImportJson,
  onUploadGltf,
  onClearGltf,
  gltfModelName,
  idleAnimation,
  onToggleIdleAnimation,
  mobileExpanded,
  onToggleMobileExpanded,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('templates');
  const [newProjectName, setNewProjectName] = useState('');
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const gltfInputRef = useRef<HTMLInputElement>(null);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProjectName.trim();
    if (!trimmed) return;
    onSaveNewProject(trimmed);
    setNewProjectName('');
  };

  const renderTabContent = () => {
    if (activeTab === 'templates') {
      return (
        <div className="space-y-6">
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-400">
              Tayyor Qahramon Shablonlari
            </h3>
            <div className="space-y-2">
              {CHARACTER_TEMPLATES.map((tpl) => {
                const active = config.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onApplyTemplate(tpl.id)}
                    className={`w-full p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-amber-500/12 border-amber-400'
                        : 'bg-[#161c28] border-white/8 hover:bg-[#1c2434]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {tpl.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {tpl.subtitle}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className="w-4 h-4 rounded-full border border-white/20"
                        style={{ backgroundColor: tpl.config.topColor }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-white/20"
                        style={{ backgroundColor: tpl.config.topAccentColor }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="h-px bg-white/8" />

          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-400">
              Tayyor Kiyim To‘plamlari
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {OUTFIT_SETS.map((set) => (
                <button
                  key={set.id}
                  type="button"
                  onClick={() => onApplyOutfitSet(set.id)}
                  className="w-full p-3 rounded-xl border border-white/8 bg-[#161c28] hover:bg-[#1c2434] hover:border-cyan-400/50 text-left transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-100 truncate">
                      {set.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {set.subtitle}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/20"
                      style={{ backgroundColor: set.patch.topColor }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/20"
                      style={{ backgroundColor: set.patch.bottomColor }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/20"
                      style={{ backgroundColor: set.patch.accessoryColor }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      );
    }

    if (activeTab === 'face') {
      return (
        <div className="space-y-6">
          <ColorSwatchPicker
            label="Teri rangi"
            value={config.skinColor}
            swatches={SKIN_COLORS}
            onChange={(skinColor) => onUpdate({ skinColor, templateId: 'custom' })}
          />

          <div className="h-px bg-white/8" />

          <OptionGrid
            label="Soch turmagi"
            value={config.hairStyle}
            options={HAIR_OPTIONS}
            onChange={(hairStyle) => onUpdate({ hairStyle, templateId: 'custom' })}
          />

          {config.hairStyle !== 'bald' && (
            <ColorSwatchPicker
              label="Soch va qosh rangi"
              value={config.hairColor}
              swatches={HAIR_COLORS}
              onChange={(hairColor) => onUpdate({ hairColor, templateId: 'custom' })}
            />
          )}

          <div className="h-px bg-white/8" />

          <ColorSwatchPicker
            label="Ko‘z rangi"
            value={config.eyeColor}
            swatches={EYE_COLORS}
            onChange={(eyeColor) => onUpdate({ eyeColor, templateId: 'custom' })}
          />

          <SliderControl
            label="Ko‘z o‘lchami"
            value={config.eyeScale}
            min={SAFE_RANGES.eyeScale.min}
            max={SAFE_RANGES.eyeScale.max}
            step={SAFE_RANGES.eyeScale.step}
            displayValue={`${Math.round(config.eyeScale * 100)}%`}
            onChange={(eyeScale) => onUpdate({ eyeScale, templateId: 'custom' })}
          />

          <OptionGrid
            label="Qosh ifodasi"
            value={config.eyebrowStyle}
            options={EYEBROW_OPTIONS}
            onChange={(eyebrowStyle) =>
              onUpdate({ eyebrowStyle, templateId: 'custom' })
            }
          />

          <OptionGrid
            label="Og‘iz ifodasi"
            value={config.mouthStyle}
            options={MOUTH_OPTIONS}
            onChange={(mouthStyle) => onUpdate({ mouthStyle, templateId: 'custom' })}
          />

          <SliderControl
            label="Burun o‘lchami"
            value={config.noseScale}
            min={SAFE_RANGES.noseScale.min}
            max={SAFE_RANGES.noseScale.max}
            step={SAFE_RANGES.noseScale.step}
            displayValue={`${Math.round(config.noseScale * 100)}%`}
            onChange={(noseScale) => onUpdate({ noseScale, templateId: 'custom' })}
          />

          <SliderControl
            label="Jag‘ va yuz kengligi"
            value={config.jawWidth}
            min={SAFE_RANGES.jawWidth.min}
            max={SAFE_RANGES.jawWidth.max}
            step={SAFE_RANGES.jawWidth.step}
            displayValue={`${Math.round(config.jawWidth * 100)}%`}
            onChange={(jawWidth) => onUpdate({ jawWidth, templateId: 'custom' })}
          />
        </div>
      );
    }

    if (activeTab === 'outfit') {
      return (
        <div className="space-y-6">
          <OptionGrid
            label="Ustki kiyim"
            value={config.topStyle}
            options={TOP_OPTIONS}
            onChange={(topStyle) => onUpdate({ topStyle, templateId: 'custom' })}
          />

          <ColorSwatchPicker
            label="Ustki kiyim asosiy rangi"
            value={config.topColor}
            swatches={CLOTHING_COLORS}
            onChange={(topColor) => onUpdate({ topColor, templateId: 'custom' })}
          />

          <ColorSwatchPicker
            label="Ustki kiyim bezak rangi"
            value={config.topAccentColor}
            swatches={CLOTHING_COLORS}
            onChange={(topAccentColor) =>
              onUpdate({ topAccentColor, templateId: 'custom' })
            }
          />

          <div className="h-px bg-white/8" />

          <OptionGrid
            label="Pastki kiyim"
            value={config.bottomStyle}
            options={BOTTOM_OPTIONS}
            onChange={(bottomStyle) =>
              onUpdate({ bottomStyle, templateId: 'custom' })
            }
          />

          <ColorSwatchPicker
            label="Pastki kiyim rangi"
            value={config.bottomColor}
            swatches={CLOTHING_COLORS}
            onChange={(bottomColor) =>
              onUpdate({ bottomColor, templateId: 'custom' })
            }
          />

          <div className="h-px bg-white/8" />

          <OptionGrid
            label="Poyabzal"
            value={config.shoeStyle}
            options={SHOE_OPTIONS}
            onChange={(shoeStyle) => onUpdate({ shoeStyle, templateId: 'custom' })}
          />

          <ColorSwatchPicker
            label="Poyabzal rangi"
            value={config.shoeColor}
            swatches={CLOTHING_COLORS}
            onChange={(shoeColor) => onUpdate({ shoeColor, templateId: 'custom' })}
          />

          <div className="h-px bg-white/8" />

          <OptionGrid
            label="Bosh kiyim"
            value={config.headwear}
            options={HEADWEAR_OPTIONS}
            onChange={(headwear) => onUpdate({ headwear, templateId: 'custom' })}
          />

          <OptionGrid
            label="Ko‘zoynak / Vizor"
            value={config.eyewear}
            options={EYEWEAR_OPTIONS}
            onChange={(eyewear) => onUpdate({ eyewear, templateId: 'custom' })}
          />

          <OptionGrid
            label="Orqa jihoz"
            value={config.backGear}
            options={BACKGEAR_OPTIONS}
            onChange={(backGear) => onUpdate({ backGear, templateId: 'custom' })}
          />

          {(config.headwear !== 'none' ||
            config.eyewear === 'visor' ||
            config.backGear !== 'none') && (
            <ColorSwatchPicker
              label="Aksessuarlar rangi"
              value={config.accessoryColor}
              swatches={CLOTHING_COLORS}
              onChange={(accessoryColor) =>
                onUpdate({ accessoryColor, templateId: 'custom' })
              }
            />
          )}
        </div>
      );
    }

    if (activeTab === 'body') {
      const approxCm = Math.round(176 * config.height);
      return (
        <div className="space-y-5">
          <div className="p-3 rounded-xl bg-[#161c28] border border-white/8 text-xs text-slate-300 leading-relaxed">
            Barcha proporsiyalar xavfsiz anatomik diapazonda cheklangan — kiyim
            va bo‘g‘imlar avtomatik moslashadi.
          </div>

          <SliderControl
            label="Avatar balandligi"
            value={config.height}
            min={SAFE_RANGES.height.min}
            max={SAFE_RANGES.height.max}
            step={SAFE_RANGES.height.step}
            displayValue={`${approxCm} sm`}
            onChange={(height) => onUpdate({ height, templateId: 'custom' })}
          />

          <SliderControl
            label="Yelka va tana kengligi"
            value={config.torsoWidth}
            min={SAFE_RANGES.torsoWidth.min}
            max={SAFE_RANGES.torsoWidth.max}
            step={SAFE_RANGES.torsoWidth.step}
            displayValue={`${Math.round(config.torsoWidth * 100)}%`}
            onChange={(torsoWidth) =>
              onUpdate({ torsoWidth, templateId: 'custom' })
            }
          />

          <SliderControl
            label="Qo‘l va oyoq qalinligi"
            value={config.limbScale}
            min={SAFE_RANGES.limbScale.min}
            max={SAFE_RANGES.limbScale.max}
            step={SAFE_RANGES.limbScale.step}
            displayValue={`${Math.round(config.limbScale * 100)}%`}
            onChange={(limbScale) => onUpdate({ limbScale, templateId: 'custom' })}
          />

          <SliderControl
            label="Bosh proporsiyasi"
            value={config.headScale}
            min={SAFE_RANGES.headScale.min}
            max={SAFE_RANGES.headScale.max}
            step={SAFE_RANGES.headScale.step}
            displayValue={`${Math.round(config.headScale * 100)}%`}
            onChange={(headScale) => onUpdate({ headScale, templateId: 'custom' })}
          />

          <button
            type="button"
            onClick={() =>
              onUpdate({
                height: 1.0,
                torsoWidth: 1.0,
                limbScale: 1.0,
                headScale: 1.0,
              })
            }
            className="w-full min-h-[40px] px-4 py-2 rounded-lg border border-white/10 bg-[#171d2b] hover:bg-[#1e2638] text-xs font-medium text-slate-200 transition-colors"
          >
            Standart proporsiyaga qaytarish
          </button>
        </div>
      );
    }

    if (activeTab === 'scene') {
      return (
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="text-xs text-slate-300 font-medium">Yoritish muhiti</div>
            <div className="grid grid-cols-2 gap-2">
              {LIGHTING_OPTIONS.map((opt) => {
                const active = config.lightingPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ lightingPreset: opt.id })}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                        : 'bg-[#161c28] border-white/8 text-slate-200 hover:bg-[#1e2638]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <SliderControl
            label="Asosiy yorug‘lik kuchi"
            value={config.keyLightIntensity}
            min={SAFE_RANGES.keyLightIntensity.min}
            max={SAFE_RANGES.keyLightIntensity.max}
            step={SAFE_RANGES.keyLightIntensity.step}
            displayValue={config.keyLightIntensity.toFixed(2)}
            onChange={(keyLightIntensity) => onUpdate({ keyLightIntensity })}
          />

          <SliderControl
            label="Kontur (Rim) yorug‘ligi"
            value={config.rimLightIntensity}
            min={SAFE_RANGES.rimLightIntensity.min}
            max={SAFE_RANGES.rimLightIntensity.max}
            step={SAFE_RANGES.rimLightIntensity.step}
            displayValue={config.rimLightIntensity.toFixed(2)}
            onChange={(rimLightIntensity) => onUpdate({ rimLightIntensity })}
          />

          <SliderControl
            label="Yorug‘lik burchagi"
            value={config.lightAngle}
            min={SAFE_RANGES.lightAngle.min}
            max={SAFE_RANGES.lightAngle.max}
            step={SAFE_RANGES.lightAngle.step}
            displayValue={`${config.lightAngle}°`}
            onChange={(lightAngle) => onUpdate({ lightAngle })}
          />

          <div className="h-px bg-white/8" />

          <div className="space-y-2">
            <div className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              <span>Sahna foni</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {BACKGROUND_OPTIONS.map((bg) => {
                const active = config.backgroundPreset === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onUpdate({ backgroundPreset: bg.id })}
                    className={`min-h-[40px] px-3 py-2 rounded-lg border flex items-center gap-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                        : 'bg-[#161c28] border-white/8 text-slate-300 hover:bg-[#1e2638]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                      style={{ backgroundColor: bg.color }}
                    />
                    <span className="truncate">{bg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-white/8" />

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#161c28] border border-white/8">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Jonli nafas animatsiyasi
              </div>
              <div className="text-[11px] text-slate-400">
                Avatarning tabiiy harakati
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleIdleAnimation}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                idleAnimation
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#222b3d] text-slate-300 hover:text-white'
              }`}
            >
              {idleAnimation ? 'Yoqilgan' : 'O‘chirilgan'}
            </button>
          </div>

          <div className="h-px bg-white/8" />

          {/* GLTF / GLB Model Loader */}
          <div className="space-y-3 p-3.5 rounded-xl bg-[#161c28] border border-white/8">
            <div className="flex items-center gap-2">
              <Box className="w-4 h-4 text-cyan-400 shrink-0" />
              <div className="text-xs font-semibold text-slate-100">
                GLTF / GLB 3D Model Yuklash
              </div>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              O‘zingizning `.glb` yoki `.gltf` 3D qahramon modelingizni sahnaga
              yuklang. Model bo‘lmasa, o‘rnatilgan 3D avatar ishlaydi.
            </p>
            <input
              ref={gltfInputRef}
              type="file"
              accept=".glb,.gltf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadGltf(file);
                e.target.value = '';
              }}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => gltfInputRef.current?.click()}
                className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/50 hover:bg-cyan-500/25 text-cyan-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>GLB/GLTF tanlash</span>
              </button>
              {gltfModelName && (
                <button
                  type="button"
                  onClick={onClearGltf}
                  className="min-h-[40px] px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-400/40 hover:bg-rose-500/25 text-rose-200 text-xs font-medium transition-colors"
                >
                  Bekor qilish
                </button>
              )}
            </div>
            {gltfModelName && (
              <div className="text-[11px] text-cyan-300 truncate">
                Faol model: {gltfModelName}
              </div>
            )}
          </div>
        </div>
      );
    }

    // projects tab
    return (
      <div className="space-y-6">
        <form onSubmit={handleSaveSubmit} className="space-y-2.5">
          <label className="block text-xs font-medium text-slate-300">
            Yangi avatar loyihasini saqlash
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Masalan: Kiber Qahramon"
              maxLength={60}
              className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#161c28] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={!newProjectName.trim()}
              className="min-h-[40px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Saqlash</span>
            </button>
          </div>
        </form>

        {activeProjectId && (
          <button
            type="button"
            onClick={() => onUpdateExistingProject(activeProjectId)}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/40 hover:bg-cyan-500/25 text-cyan-200 text-xs font-semibold transition-colors"
          >
            Joriy ochiq loyihani yangilash
          </button>
        )}

        <div className="h-px bg-white/8" />

        {/* JSON Export / Import */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-300">
            JSON fayl almashinuvi
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="min-h-[40px] px-3 py-2 rounded-lg bg-[#161c28] border border-white/10 hover:bg-[#1e2638] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>JSON eksport</span>
            </button>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="min-h-[40px] px-3 py-2 rounded-lg bg-[#161c28] border border-white/10 hover:bg-[#1e2638] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>JSON import</span>
            </button>
          </div>
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJson(file);
              e.target.value = '';
            }}
          />
        </div>

        <div className="h-px bg-white/8" />

        {/* Saved Projects List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Saqlangan loyihalar</span>
            <span className="font-mono-num">{savedProjects.length} ta</span>
          </div>

          {savedProjects.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#161c28] border border-white/8 text-xs text-slate-400 text-center">
              Hozircha saqlangan loyiha yo‘q. Yuqorida nom kiritib saqlang.
            </div>
          ) : (
            <div className="space-y-2">
              {savedProjects.map((proj) => {
                const isActive = proj.id === activeProjectId;
                const formattedDate = new Date(proj.updatedAt).toLocaleDateString(
                  'uz-UZ',
                  {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  },
                );
                return (
                  <div
                    key={proj.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? 'bg-amber-500/12 border-amber-400'
                        : 'bg-[#161c28] border-white/8'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onLoadProject(proj)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="text-sm font-medium text-white truncate">
                        {proj.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                        {formattedDate}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20"
                        style={{ backgroundColor: proj.config.topColor }}
                      />
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Loyihani o‘chirish"
                        aria-label={`${proj.name} loyihasini o‘chirish`}
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <aside className="flex flex-col bg-[#10141d] border-t lg:border-t-0 lg:border-l border-white/10 w-full lg:w-[376px] lg:h-full shrink-0 z-20">
      {/* Mobile Expand/Collapse Handle */}
      <button
        type="button"
        onClick={onToggleMobileExpanded}
        className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-white/8 text-xs font-semibold text-slate-200 bg-[#141925]"
      >
        <span>Avatar Sozlamalari</span>
        <span className="flex items-center gap-1 text-amber-400">
          {mobileExpanded ? 'Yopish' : 'Ochish'}
          {mobileExpanded ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </span>
      </button>

      {/* Tabs + Content */}
      <div
        className={`${
          mobileExpanded ? 'flex h-[46vh]' : 'hidden'
        } lg:flex lg:h-full flex-col min-h-0`}
      >
        {/* Tab Bar */}
        <div className="grid grid-cols-6 gap-1 p-2 border-b border-white/8 bg-[#0e121a] shrink-0">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-1 py-1.5 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-400/50'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                }`}
              >
                {tab.icon}
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Settings Body */}
        <div className="flex-1 overflow-y-auto studio-scroll p-4">
          {renderTabContent()}
        </div>
      </div>
    </aside>
  );
};
