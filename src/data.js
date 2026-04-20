// ──────────────────────────────────────────
// BNZ Planning System — Core Data & Engine
// ──────────────────────────────────────────
import { startOfWeek, addDays, format } from 'date-fns';
import { fr } from 'date-fns/locale';

// ── Operators ────────────────────────────
export const OPERATORS = [
  { id: 'nizar',    nom: 'Nizar',    couleur: '#10b981', contrainte: 'matin_uniquement', avatar: 'N' },
  { id: 'souhail',  nom: 'Souhail',  couleur: '#3b82f6', contrainte: null, avatar: 'S' },
  { id: 'marwene',  nom: 'Marwene',  couleur: '#f59e0b', contrainte: null, avatar: 'M' },
  { id: 'firas',    nom: 'Firas',    couleur: '#8b5cf6', contrainte: null, avatar: 'F' },
  { id: 'adam',     nom: 'Adam',     couleur: '#ef4444', contrainte: null, avatar: 'A' },
];

// ── Shifts ───────────────────────────────
export const SHIFTS = [
  { id: 'matin',      label: 'Matin',       horaire: '06h – 14h', icon: '☀️', hours: 8 },
  { id: 'apres_midi', label: 'Après-midi',  horaire: '14h – 22h', icon: '🌤️', hours: 8 },
  { id: 'nuit',       label: 'Nuit',        horaire: '22h – 06h', icon: '🌙', hours: 8 },
];

// ── Machines ─────────────────────────────
export const MACHINES = [
  { id: 'T22', nom: 'T22', type: 'Tour CNC',     description: 'Tour numérique haute précision' },
  { id: 'T15', nom: 'T15', type: 'Tour Conventionnel', description: 'Tour parallèle semi-automatique' },
  { id: 'F03', nom: 'F03', type: 'Fraiseuse',     description: 'Fraiseuse 3 axes verticale' },
];

// ── Day names ────────────────────────────
export const DAYS_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const DAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

// ── Helpers ──────────────────────────────
export function getWeekDates(referenceDate = new Date()) {
  const monday = startOfWeek(referenceDate, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return {
      date,
      dateStr: format(date, 'yyyy-MM-dd'),
      dayName: DAYS_FR[i],
      dayShort: DAYS_SHORT[i],
      dayNum: format(date, 'd'),
      monthName: format(date, 'MMM', { locale: fr }),
      isWeekend: i >= 5,
    };
  });
}

// ══════════════════════════════════════════
// Overtime Slots — Ordered by priority
// ══════════════════════════════════════════
// Chaque slot = 8h. L'utilisateur choisit combien de slots activer (0-4).
// Les H.Sup sont réparties entre différents opérateurs.

export const OVERTIME_SLOTS = [
  // ── Cases vides d'abord (1 op/shift weekend) ──
  {
    id: 1,
    label: 'Samedi Nuit',
    shift: 'nuit',
    dayIndex: 5,
    operatorId: 'marwene',
    description: 'Marwene couvre la nuit du samedi',
  },
  {
    id: 2,
    label: 'Dimanche Nuit',
    shift: 'nuit',
    dayIndex: 6,
    operatorId: 'adam',
    description: 'Adam couvre la nuit du dimanche',
  },
  // ── Renforts ensuite (2ème op sur shift déjà couvert) ──
  {
    id: 3,
    label: 'Samedi Matin (renfort)',
    shift: 'matin',
    dayIndex: 5,
    operatorId: 'nizar',
    description: 'Nizar renforce le matin du samedi',
  },
  {
    id: 4,
    label: 'Samedi A-Midi (renfort)',
    shift: 'apres_midi',
    dayIndex: 5,
    operatorId: 'marwene',
    description: 'Marwene renforce l\'après-midi du samedi',
  },
  {
    id: 5,
    label: 'Dimanche Matin (renfort)',
    shift: 'matin',
    dayIndex: 6,
    operatorId: 'adam',
    description: 'Adam renforce le matin du dimanche',
  },
];

export const MAX_OVERTIME_SLOTS = OVERTIME_SLOTS.length;

// ══════════════════════════════════════════
// Planning Engine
// ══════════════════════════════════════════
//
// BASE (40h chacun, toujours appliqué) :
//   Nizar   : ☀️ Matin       Lun→Ven
//   Souhail : ☀️ Matin       Mer→Dim
//   Marwene : 🌤️ Après-midi  Lun→Ven
//   Firas   : 🌤️ Après-midi  Mer→Dim
//   Adam    : 🌙 Nuit        Lun→Ven
//
// + N slots d'heures sup (0 à 4) ajoutés
// ══════════════════════════════════════════

function createEmptyWeek(weekDates) {
  const schedule = {};
  weekDates.forEach(day => {
    schedule[day.dateStr] = { matin: [], apres_midi: [], nuit: [] };
  });
  return schedule;
}

function assignBlock(schedule, weekDates, opId, shift, dayIndices) {
  dayIndices.forEach(idx => {
    if (idx >= 0 && idx < weekDates.length) {
      schedule[weekDates[idx].dateStr][shift].push(opId);
    }
  });
}

export function generateWeeklySchedule(weekDates, overtimeCount = 0) {
  const s = createEmptyWeek(weekDates);

  // ── BASE TOUJOURS 7/7 (décalé) ──
  assignBlock(s, weekDates, 'nizar',   'matin',      [0,1,2,3,4]); // Lun-Ven
  assignBlock(s, weekDates, 'souhail', 'matin',      [2,3,4,5,6]); // Mer-Dim
  assignBlock(s, weekDates, 'marwene', 'apres_midi', [0,1,2,3,4]); // Lun-Ven
  assignBlock(s, weekDates, 'firas',   'apres_midi', [2,3,4,5,6]); // Mer-Dim
  assignBlock(s, weekDates, 'adam',    'nuit',       [0,1,2,3,4]); // Lun-Ven

  // ── HEURES SUP EN PLUS (shifts weekend supplémentaires) ──
  const slotsToApply = Math.min(overtimeCount, OVERTIME_SLOTS.length);
  for (let i = 0; i < slotsToApply; i++) {
    const slot = OVERTIME_SLOTS[i];
    const dateStr = weekDates[slot.dayIndex].dateStr;
    if (!s[dateStr][slot.shift].includes(slot.operatorId)) {
      s[dateStr][slot.shift].push(slot.operatorId);
    }
  }

  return s;
}

// ══════════════════════════════════════════
// Custom Manual Schedule Generator
// ══════════════════════════════════════════
// Base TOUJOURS décalé : 1er op Lun-Ven + 2ème op Mer-Dim (7/7)
// H.Sup s'ajoutent PAR-DESSUS : d'abord cases vides (nuit), puis renforts
//
// customAssignment = { matin: ['nizar','souhail'], apres_midi: ['marwene','adam'], nuit: ['firas'] }

export function generateCustomSchedule(weekDates, customAssignment, overtimeCount = 0) {
  const s = createEmptyWeek(weekDates);

  // ── BASE TOUJOURS DÉCALÉ (7/7) ──
  // 1 op → Lun-Ven | 2 ops → 1er Lun-Ven + 2ème Mer-Dim
  Object.entries(customAssignment).forEach(([shiftKey, operators]) => {
    if (!operators || operators.length === 0) return;

    if (operators.length === 1) {
      assignBlock(s, weekDates, operators[0], shiftKey, [0,1,2,3,4]);
    } else if (operators.length === 2) {
      assignBlock(s, weekDates, operators[0], shiftKey, [0,1,2,3,4]);
      assignBlock(s, weekDates, operators[1], shiftKey, [2,3,4,5,6]);
    } else if (operators.length >= 3) {
      assignBlock(s, weekDates, operators[0], shiftKey, [0,1,2,3,4]);
      assignBlock(s, weekDates, operators[1], shiftKey, [2,3,4,5,6]);
      if (operators[2]) {
        assignBlock(s, weekDates, operators[2], shiftKey, [1,2,3,4,5]);
      }
    }
  });

  // ── HEURES SUP EN PLUS (shifts weekend supplémentaires) ──
  if (overtimeCount > 0) {
    const allOps = [
      ...(customAssignment.matin || []),
      ...(customAssignment.apres_midi || []),
      ...(customAssignment.nuit || []),
    ];
    const unassigned = OPERATORS.filter(o => !allOps.includes(o.id)).map(o => o.id);
    const otPool = [...allOps, ...unassigned];

    const satStr = weekDates[5].dateStr;
    const sunStr = weekDates[6].dateStr;
    const otSlots = [];
    const usedOps = new Set();

    const pickOp = (dateStr, shift) => {
      const existing = s[dateStr][shift] || [];
      let c = otPool.find(id => !existing.includes(id) && !usedOps.has(id));
      if (!c) c = otPool.find(id => !existing.includes(id));
      if (!c) c = OPERATORS.find(o => !existing.includes(o.id))?.id;
      return c;
    };

    // Priorité: shifts weekend vides ou à renforcer
    const slotDefs = [
      { shift: 'nuit',       day: 5, str: satStr },  // Sam Nuit (souvent vide)
      { shift: 'nuit',       day: 6, str: sunStr },  // Dim Nuit
      { shift: 'matin',      day: 5, str: satStr },  // Sam Matin (renfort)
      { shift: 'apres_midi', day: 5, str: satStr },  // Sam A-Midi (renfort)
      { shift: 'matin',      day: 6, str: sunStr },  // Dim Matin (renfort)
      { shift: 'apres_midi', day: 6, str: sunStr },  // Dim A-Midi (renfort)
    ];

    for (const def of slotDefs) {
      if (otSlots.length >= overtimeCount) break;
      const c = pickOp(def.str, def.shift);
      if (c) {
        otSlots.push({ shift: def.shift, day: def.day, op: c });
        usedOps.add(c);
      }
    }

    for (const sl of otSlots) {
      const dateStr = weekDates[sl.day].dateStr;
      if (!s[dateStr][sl.shift].includes(sl.op)) {
        s[dateStr][sl.shift].push(sl.op);
      }
    }
  }

  return s;
}

// ══════════════════════════════════════════
// Validation
// ══════════════════════════════════════════

// Dynamically detect each operator's "regular" 5-day block
// by finding the shift where they appear most (up to 5 days = 40h)
function detectRegularBlocks(schedule, dateKeys) {
  const blocks = {};

  OPERATORS.forEach(op => {
    // Count appearances per shift
    const shiftDays = { matin: [], apres_midi: [], nuit: [] };

    dateKeys.forEach((dateStr, idx) => {
      Object.entries(schedule[dateStr]).forEach(([shiftKey, ids]) => {
        const arr = Array.isArray(ids) ? ids : [];
        if (arr.includes(op.id)) {
          shiftDays[shiftKey].push(idx);
        }
      });
    });

    // The shift with 5 days is the regular one; if none has 5, take the highest
    let mainShift = null;
    let mainDays = [];

    Object.entries(shiftDays).forEach(([shiftKey, days]) => {
      if (days.length > mainDays.length) {
        mainShift = shiftKey;
        mainDays = days;
      }
    });

    // Regular = first 5 days on their main shift
    if (mainShift && mainDays.length > 0) {
      blocks[op.id] = { shift: mainShift, days: mainDays.slice(0, 5) };
    }
  });

  return blocks;
}

export function validateSchedule(schedule) {
  const hours = {};
  const overtimeHours = {};
  OPERATORS.forEach(op => { hours[op.id] = 0; overtimeHours[op.id] = 0; });

  const errors = [];
  const warnings = [];
  const dateKeys = Object.keys(schedule).sort();

  // Detect regular blocks dynamically
  const regularBlocks = detectRegularBlocks(schedule, dateKeys);

  dateKeys.forEach((dateStr, dateIdx) => {
    const shifts = schedule[dateStr];

    Object.entries(shifts).forEach(([shiftType, opIds]) => {
      const ids = Array.isArray(opIds) ? opIds : (opIds ? [opIds] : []);

      // Night single-operator rule
      if (shiftType === 'nuit' && ids.length > 1) {
        const dayName = DAYS_FR[dateIdx] || dateStr;
        errors.push(`Nuit ${dayName}: ${ids.length} opérateurs (max 1 la nuit)`);
      }

      ids.forEach(opId => {
        const block = regularBlocks[opId];
        const isRegular = block && block.shift === shiftType && block.days.includes(dateIdx);

        if (isRegular) {
          hours[opId] += 8;
        } else {
          overtimeHours[opId] += 8;
        }
      });

      if (ids.length === 0) {
        if (dateIdx === 6 && shiftType === 'nuit') {
          // Dim nuit = semaine suivante
        } else {
          const shiftLabel = SHIFTS.find(s => s.id === shiftType)?.label || shiftType;
          const dayName = DAYS_FR[dateIdx] || dateStr;
          warnings.push(`${shiftLabel} vide le ${dayName}`);
        }
      }
    });
  });

  OPERATORS.forEach(op => {
    if (hours[op.id] !== 40) {
      errors.push(`${op.nom}: ${hours[op.id]}h au lieu de 40h`);
    }
  });

  OPERATORS.forEach(op => {
    if (overtimeHours[op.id] > 0) {
      warnings.push(`${op.nom}: +${overtimeHours[op.id]}h supplémentaires`);
    }
  });

  return { hours, overtimeHours, errors, warnings, isValid: errors.length === 0 };
}

// ── Get operator by ID ───────────────────
export function getOperator(id) {
  return OPERATORS.find(op => op.id === id);
}

// ── Get overtime map for the UI ──────────
// Returns a Set of keys like "dateStr|shiftType|opId" for overtime slots
export function getOvertimeMap(schedule) {
  if (!schedule) return new Set();
  const dateKeys = Object.keys(schedule).sort();
  const blocks = detectRegularBlocks(schedule, dateKeys);
  const overtimeSet = new Set();

  dateKeys.forEach((dateStr, dateIdx) => {
    Object.entries(schedule[dateStr]).forEach(([shiftType, opIds]) => {
      const ids = Array.isArray(opIds) ? opIds : [];
      ids.forEach(opId => {
        const block = blocks[opId];
        const isRegular = block && block.shift === shiftType && block.days.includes(dateIdx);
        if (!isRegular) {
          overtimeSet.add(`${dateStr}|${shiftType}|${opId}`);
        }
      });
    });
  });

  return overtimeSet;
}
