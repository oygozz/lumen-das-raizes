{
window.Lumen = window.Lumen || {};
window.Lumen.SAVE_VERSION = 1;

window.Lumen.createEmptySaveSlot = function createEmptySaveSlot(id) {
  return {
    id,
    empty: true,
    name: `Slot ${id}`,
    playTime: 0,
    progress: 0,
    currentArea: "Santuário das Raízes",
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    playerPosition: { x: 120, y: 420 },
    unlockedPowers: [],
    defeatedBosses: [],
    inventory: [],
    lastSave: null,
    altarPosition: { x: 120, y: 420 }
  };
};

window.Lumen.createNewGameSave = function createNewGameSave(slotId) {
  return {
    ...window.Lumen.createEmptySaveSlot(slotId),
    empty: false,
    name: `Raiz ${slotId}`,
    lastSave: new Date().toISOString(),
    inventory: ["Fragmento de Lúmen"],
    unlockedPowers: []
  };
};
}
