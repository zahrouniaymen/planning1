// ──────────────────────────────────────────
// BNZ Planning System — Zustand Store
// ──────────────────────────────────────────
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { OPERATORS, MACHINES, generateWeeklySchedule, generateCustomSchedule, getWeekDates, validateSchedule } from './data';
import { addDays, subDays, startOfWeek } from 'date-fns';

const useStore = create(
  persist(
    (set, get) => ({
      // ── User (always admin, no login) ──────
      currentUser: { username: 'admin', role: 'admin', nom: 'Responsable Production' },

      // ── Planning ───────────────────────────
      currentWeekStart: startOfWeek(new Date(), { weekStartsOn: 1 }).toISOString(),
      schedule: {},
      validation: { hours: {}, errors: [], warnings: [], isValid: true },

      setWeek: (date) => {
        const monday = startOfWeek(date, { weekStartsOn: 1 });
        set({ currentWeekStart: monday.toISOString() });
      },

      nextWeek: () => {
        const current = new Date(get().currentWeekStart);
        set({ currentWeekStart: addDays(current, 7).toISOString() });
      },

      prevWeek: () => {
        const current = new Date(get().currentWeekStart);
        set({ currentWeekStart: subDays(current, 7).toISOString() });
      },

      generateSchedule: (overtimeCount = 0) => {
        const weekDates = getWeekDates(new Date(get().currentWeekStart));
        const newSchedule = generateWeeklySchedule(weekDates, overtimeCount);
        const weekKey = get().currentWeekStart;
        const allSchedules = { ...get().schedule, [weekKey]: newSchedule };
        const validation = validateSchedule(newSchedule);
        set({ schedule: allSchedules, validation });
      },

      generateCustom: (customAssignment, overtimeCount = 0) => {
        const weekDates = getWeekDates(new Date(get().currentWeekStart));
        const newSchedule = generateCustomSchedule(weekDates, customAssignment, overtimeCount);
        const weekKey = get().currentWeekStart;
        const allSchedules = { ...get().schedule, [weekKey]: newSchedule };
        const validation = validateSchedule(newSchedule);
        set({ schedule: allSchedules, validation });
      },

      getCurrentSchedule: () => {
        const weekKey = get().currentWeekStart;
        return get().schedule[weekKey] || null;
      },

      assignShift: (dateStr, shiftType, operatorId) => {
        const weekKey = get().currentWeekStart;
        const currentSchedule = get().schedule[weekKey];
        if (!currentSchedule) return;

        const currentSlot = currentSchedule[dateStr]?.[shiftType] || [];
        const arr = Array.isArray(currentSlot) ? currentSlot : (currentSlot ? [currentSlot] : []);
        if (arr.includes(operatorId)) return; // already assigned

        const updated = {
          ...currentSchedule,
          [dateStr]: {
            ...currentSchedule[dateStr],
            [shiftType]: [...arr, operatorId],
          },
        };

        const allSchedules = { ...get().schedule, [weekKey]: updated };
        const validation = validateSchedule(updated);
        set({ schedule: allSchedules, validation });
      },

      removeShift: (dateStr, shiftType, operatorId) => {
        const weekKey = get().currentWeekStart;
        const currentSchedule = get().schedule[weekKey];
        if (!currentSchedule) return;

        const currentSlot = currentSchedule[dateStr]?.[shiftType] || [];
        const arr = Array.isArray(currentSlot) ? currentSlot : (currentSlot ? [currentSlot] : []);

        const updated = {
          ...currentSchedule,
          [dateStr]: {
            ...currentSchedule[dateStr],
            [shiftType]: arr.filter(id => id !== operatorId),
          },
        };

        const allSchedules = { ...get().schedule, [weekKey]: updated };
        const validation = validateSchedule(updated);
        set({ schedule: allSchedules, validation });
      },

      // ── Maintenance ────────────────────────
      machineStatus: {
        T22: 'OK',
        T15: 'OK',
        F03: 'OK',
      },

      panneHistory: [],

      reportPanne: (machineId, description, auteur) => {
        const entry = {
          id: Date.now().toString(),
          machineId,
          description,
          auteur,
          date: new Date().toISOString(),
          status: 'active',
        };
        set(state => ({
          machineStatus: { ...state.machineStatus, [machineId]: 'Panne' },
          panneHistory: [entry, ...state.panneHistory],
        }));
      },

      resolvePanne: (panneId, machineId) => {
        set(state => ({
          machineStatus: { ...state.machineStatus, [machineId]: 'OK' },
          panneHistory: state.panneHistory.map(p =>
            p.id === panneId ? { ...p, status: 'resolved', resolvedAt: new Date().toISOString() } : p
          ),
        }));
      },

      // ── UI ─────────────────────────────────
      sidebarOpen: true,
      toggleSidebar: () => set(state => ({ sidebarOpen: !state.sidebarOpen })),

      activeTab: 'dashboard',
      setActiveTab: (tab) => set({ activeTab: tab }),
    }),
    {
      name: 'bnz-planning-store',
      partialize: (state) => ({
        schedule: state.schedule,
        machineStatus: state.machineStatus,
        panneHistory: state.panneHistory,
      }),
    }
  )
);

export default useStore;
