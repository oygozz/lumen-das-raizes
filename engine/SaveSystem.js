{
window.Lumen = window.Lumen || {};
const SAVE_KEY = "lumenDasRaizes.saves";
const LAST_KEY = "lumenDasRaizes.lastSlot";
const SETTINGS_KEY = "lumenDasRaizes.settings";
const { createEmptySaveSlot, createNewGameSave, SAVE_VERSION } = window.Lumen;

window.Lumen.SaveSystem = class SaveSystem {
  constructor() {
    this.slots = this.loadSlots();
  }

  loadSlots() {
    try {
      const parsed = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (parsed?.version === SAVE_VERSION && Array.isArray(parsed.slots)) {
        return Array.from({ length: 5 }, (_, i) => parsed.slots[i] || createEmptySaveSlot(i + 1));
      }
    } catch {}
    return Array.from({ length: 5 }, (_, i) => createEmptySaveSlot(i + 1));
  }

  persist() {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, slots: this.slots }));
  }

  getSlots() {
    return this.slots;
  }

  hasAnySave() {
    return this.slots.some(slot => !slot.empty);
  }

  getLastSlotId() {
    return Number(localStorage.getItem(LAST_KEY)) || null;
  }

  getLastSave() {
    const id = this.getLastSlotId();
    return id ? this.slots[id - 1] : this.slots.find(slot => !slot.empty);
  }

  startNewGame(slotId) {
    const save = createNewGameSave(slotId);
    this.slots[slotId - 1] = save;
    localStorage.setItem(LAST_KEY, String(slotId));
    this.persist();
    return structuredClone(save);
  }

  loadGame(slotId) {
    const save = this.slots[slotId - 1];
    if (!save || save.empty) return null;
    localStorage.setItem(LAST_KEY, String(slotId));
    return structuredClone(save);
  }

  saveGame(slotId, data) {
    const current = this.slots[slotId - 1] || createEmptySaveSlot(slotId);
    const save = {
      ...current,
      ...data,
      id: slotId,
      empty: false,
      lastSave: new Date().toISOString()
    };
    this.slots[slotId - 1] = save;
    localStorage.setItem(LAST_KEY, String(slotId));
    this.persist();
    return structuredClone(save);
  }

  loadSettings(defaults) {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
      return saved ? deepMerge(structuredClone(defaults), saved) : structuredClone(defaults);
    } catch {
      return structuredClone(defaults);
    }
  }

  saveSettings(settings) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
};

function deepMerge(base, patch) {
  for (const [key, value] of Object.entries(patch || {})) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      base[key] = deepMerge(base[key] || {}, value);
    } else {
      base[key] = value;
    }
  }
  return base;
}
}
