import {
  AvatarConfig,
  CHARACTER_TEMPLATES,
  SavedProject,
  sanitizeAvatarConfig,
} from '../types/avatar';

const PROJECTS_STORAGE_KEY = 'character_creator_projects_v1';
const ACTIVE_CONFIG_STORAGE_KEY = 'character_creator_active_v1';

export interface StorageResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

function isStorageAvailable(): boolean {
  try {
    const testKey = '__cc_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadSavedProjects(): StorageResult<SavedProject[]> {
  if (!isStorageAvailable()) {
    return {
      ok: false,
      data: [],
      error: 'Brauzer xotirasi (localStorage) bloklangan yoki mavjud emas.',
    };
  }

  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) {
      return { ok: true, data: [] };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        ok: false,
        data: [],
        error: 'Saqlangan loyihalar formati buzilgan. Yangi ro‘yxat yaratildi.',
      };
    }

    const sanitized: SavedProject[] = parsed
      .filter((item) => item && typeof item === 'object')
      .map((item, idx) => ({
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `proj-${Date.now()}-${idx}`,
        name:
          typeof item.name === 'string' && item.name.trim()
            ? item.name.trim().slice(0, 60)
            : `Qahramon #${idx + 1}`,
        updatedAt:
          typeof item.updatedAt === 'string'
            ? item.updatedAt
            : new Date().toISOString(),
        config: sanitizeAvatarConfig(item.config),
      }));

    return { ok: true, data: sanitized };
  } catch (err) {
    return {
      ok: false,
      data: [],
      error:
        err instanceof Error
          ? `Loyihalarni o‘qishda xatolik: ${err.message}`
          : 'Loyihalarni o‘qishda kutilmagan xatolik yuz berdi.',
    };
  }
}

export function persistSavedProjects(
  projects: SavedProject[],
): StorageResult<SavedProject[]> {
  if (!isStorageAvailable()) {
    return {
      ok: false,
      error:
        'Brauzer xotirasiga yozib bo‘lmadi (localStorage o‘chirilgan bo‘lishi mumkin).',
    };
  }

  try {
    const serialized = JSON.stringify(projects);
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, serialized);
    return { ok: true, data: projects };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? 'Brauzer xotirasi to‘lib qoldi! Eski loyihalarni o‘chirib qayta urining.'
        : 'Loyihalarni saqlashda xatolik yuz berdi.',
    };
  }
}

export function loadActiveConfig(): AvatarConfig {
  if (!isStorageAvailable()) {
    return structuredClone(CHARACTER_TEMPLATES[0].config);
  }
  try {
    const raw = window.localStorage.getItem(ACTIVE_CONFIG_STORAGE_KEY);
    if (!raw) {
      return structuredClone(CHARACTER_TEMPLATES[0].config);
    }
    return sanitizeAvatarConfig(JSON.parse(raw));
  } catch {
    return structuredClone(CHARACTER_TEMPLATES[0].config);
  }
}

export function persistActiveConfig(config: AvatarConfig): StorageResult<void> {
  if (!isStorageAvailable()) {
    return { ok: false };
  }
  try {
    window.localStorage.setItem(
      ACTIVE_CONFIG_STORAGE_KEY,
      JSON.stringify(config),
    );
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Joriy holatni avtomatik saqlashda xotira chegarasiga yetildi.',
    };
  }
}

export function exportProjectJson(
  config: AvatarConfig,
  projectName = 'qahramon-loyihasi',
): void {
  const payload = {
    schema: 'character-creator-v1',
    exportedAt: new Date().toISOString(),
    name: projectName,
    config,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeSlug =
    projectName
      .toLowerCase()
      .replace(/[^a-z0-9\u0400-\u04FF_-]+/gi, '-')
      .replace(/^-|-$/g, '') || 'qahramon';
  a.href = url;
  a.download = `${safeSlug}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedProjectJson(
  jsonText: string,
): StorageResult<{ name: string; config: AvatarConfig }> {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON fayl tuzilmasi noto‘g‘ri.' };
    }
    const rawConfig =
      'config' in parsed && parsed.config && typeof parsed.config === 'object'
        ? parsed.config
        : parsed;

    // Require at least one recognizable avatar property so arbitrary JSON isn't silently accepted
    const knownKeys = ['hairStyle', 'topStyle', 'skinColor', 'bottomStyle', 'shoeStyle'];
    const hasKnown = knownKeys.some((k) => k in rawConfig);
    if (!hasKnown) {
      return {
        ok: false,
        error: 'Bu JSON fayl Character Creator loyihasiga tegishli emas.',
      };
    }

    const config = sanitizeAvatarConfig(rawConfig);
    const name =
      typeof parsed.name === 'string' && parsed.name.trim()
        ? parsed.name.trim().slice(0, 60)
        : 'Import qilingan qahramon';

    return { ok: true, data: { name, config } };
  } catch {
    return {
      ok: false,
      error: 'JSON faylni o‘qib bo‘lmadi. Sintaksis xatoligi mavjud.',
    };
  }
}
