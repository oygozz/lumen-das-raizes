{
window.Lumen = window.Lumen || {};
window.Lumen.AbilityManager = class AbilityManager {
  constructor(unlocked = []) {
    this.abilities = structuredClone(window.Lumen.ABILITIES);
    for (const key of unlocked) {
      if (this.abilities[key]) this.abilities[key].unlocked = true;
    }
    this.current = "none";
  }

  unlock(key) {
    if (!this.abilities[key]) return false;
    this.abilities[key].unlocked = true;
    this.current = key;
    return true;
  }

  isUnlocked(key) {
    return Boolean(this.abilities[key]?.unlocked);
  }

  unlockedKeys() {
    return Object.entries(this.abilities).filter(([, value]) => value.unlocked).map(([key]) => key);
  }

  currentName() {
    return this.abilities[this.current]?.name || "Essência Adormecida";
  }
};
}
