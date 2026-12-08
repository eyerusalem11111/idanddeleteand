import { safeStorage } from './safeStorage';

const TUTOR_COUNTER_KEY = 'ador_tutor_seq_counter';
const PARENT_COUNTER_KEY = 'ador_parent_seq_counter';
const JOB_COUNTER_KEY = 'ador_job_seq_counter';

export function sanitizeJobTitle(title: string | undefined | null): string {
  if (!title) return '';
  return String(title)
    .replace(/\bTutorinng\b/gi, (match) => match[0] === 'T' ? 'Tutoring' : 'tutoring')
    .replace(/tutorin+g/gi, (match) => match[0] === 'T' ? 'Tutoring' : 'tutoring')
    .trim();
}

export function formatShortTutorId(id: string | undefined | null, fallbackIndex?: number): string {
  if (!id) {
    const seq = (fallbackIndex ?? 0) + 1;
    return `AT${String(seq).padStart(3, '0')}`;
  }
  const clean = String(id).trim();
  const match = clean.match(/^(?:AT)[-_]?(\d+)$/i) || clean.match(/^(?:tutor|tut)[-_]?(\d+)$/i);
  if (match) {
    const num = parseInt(match[1], 10);
    if (!isNaN(num)) {
      return `AT${String(num).padStart(3, '0')}`;
    }
  }
  const seq = (fallbackIndex ?? 0) + 1;
  return `AT${String(seq).padStart(3, '0')}`;
}

export function formatShortParentId(id: string | undefined | null, fallbackIndex?: number): string {
  if (!id) {
    const seq = (fallbackIndex ?? 0) + 1;
    return `AP${String(seq).padStart(3, '0')}`;
  }
  const clean = String(id).trim();
  const match = clean.match(/^(?:AP|AO)[-_]?(\d+)$/i) || clean.match(/^parent[-_]?(\d+)$/i);
  if (match) {
    const num = parseInt(match[1], 10);
    if (!isNaN(num)) {
      return `AP${String(num).padStart(3, '0')}`;
    }
  }
  const seq = (fallbackIndex ?? 0) + 1;
  return `AP${String(seq).padStart(3, '0')}`;
}

export function formatShortJobId(id: string | undefined | null, fallbackIndex?: number): string {
  if (!id) {
    return `job${String((fallbackIndex ?? 0) + 1).padStart(3, '0')}`;
  }
  const clean = String(id).trim();
  const match = clean.match(/^job[-_]?(\d+)$/i);
  if (match) {
    const num = parseInt(match[1], 10);
    if (!isNaN(num)) {
      const normalized = num > 100 && num < 200 ? num - 100 : num;
      return `job${String(normalized).padStart(3, '0')}`;
    }
  }
  if (typeof fallbackIndex === 'number' && fallbackIndex >= 0) {
    return `job${String(fallbackIndex + 1).padStart(3, '0')}`;
  }
  return `job${String((fallbackIndex ?? 0) + 1).padStart(3, '0')}`;
}

export function getNextTutorId(existingTutors?: { id: string }[]): string {
  let highest = 0;
  const checkList = (list: any[]) => {
    if (!Array.isArray(list)) return;
    for (const t of list) {
      const m = String(t?.id || '').match(/^AT[-_]?(\d+)$/i);
      if (m) {
        const val = parseInt(m[1], 10);
        if (!isNaN(val) && val > highest) highest = val;
      }
    }
  };
  checkList(existingTutors);
  try {
    checkList(JSON.parse(safeStorage.getItem('ador_tutors') || '[]'));
    checkList(JSON.parse(safeStorage.getItem('ador_tutor_registrations') || '[]'));
  } catch {}
  const nextNum = highest + 1;
  return `AT${String(nextNum).padStart(3, '0')}`;
}

export function getNextParentId(existingParents?: { id: string }[]): string {
  let highest = 0;
  const checkList = (list: any[]) => {
    if (!Array.isArray(list)) return;
    for (const p of list) {
      const m = String(p?.id || '').match(/^(?:AP|AO)[-_]?(\d+)$/i);
      if (m) {
        const val = parseInt(m[1], 10);
        if (!isNaN(val) && val > highest) highest = val;
      }
    }
  };
  checkList(existingParents);
  try {
    checkList(JSON.parse(safeStorage.getItem('ador_parent_registrations') || '[]'));
    checkList(JSON.parse(safeStorage.getItem('ador_parent_tutoring_requests') || '[]'));
  } catch {}
  const nextNum = highest + 1;
  return `AP${String(nextNum).padStart(3, '0')}`;
}

export function getNextJobId(existingJobs?: { id: string }[]): string {
  let highest = 0;
  const checkList = (list: any[]) => {
    if (!Array.isArray(list)) return;
    for (const j of list) {
      const m = String(j?.id || '').match(/^job[-_]?(\d+)$/i);
      if (m) {
        const val = parseInt(m[1], 10);
        if (!isNaN(val) && val > highest) highest = val;
      }
    }
  };
  checkList(existingJobs);
  try {
    checkList(JSON.parse(safeStorage.getItem('ador_jobs') || '[]'));
  } catch {}
  const nextNum = highest + 1;
  return `job${String(nextNum).padStart(3, '0')}`;
}

export function buildEmailBoundTutorId(email: string | undefined | null, existingTutors?: { id: string; email?: string }[]): string {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return getNextTutorId(existingTutors);
  if (existingTutors) {
    const found = existingTutors.find(t => String(t.email || '').trim().toLowerCase() === clean);
    if (found?.id) return formatShortTutorId(found.id);
  }
  return getNextTutorId(existingTutors);
}

export function buildEmailBoundParentId(email: string | undefined | null, existingParents?: { id: string; email?: string }[]): string {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return getNextParentId(existingParents);
  if (existingParents) {
    const found = existingParents.find(p => String(p.email || '').trim().toLowerCase() === clean);
    if (found?.id) return formatShortParentId(found.id);
  }
  return getNextParentId(existingParents);
}

export function reindexCollection<T extends { id: string }>(list: T[], prefix: 'AP' | 'AT' | 'job'): T[] {
  if (!Array.isArray(list)) return [];
  return list.map((item, index) => {
    const seq = index + 1;
    const newId = prefix === 'job' 
      ? `job${String(seq).padStart(3, '0')}`
      : `${prefix}${String(seq).padStart(3, '0')}`;
    return { ...item, id: newId };
  });
}
