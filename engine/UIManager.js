{
window.Lumen = window.Lumen || {};
const fmtTime = seconds => {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}h ${String(m).padStart(2, "0")}m`;
};

const fmtDate = iso => iso ? new Date(iso).toLocaleString("pt-BR") : "Nunca";

window.Lumen.UIManager = class UIManager {
  constructor({ overlay, hud, healthFill, energyFill, currentPower, fpsCounter }) {
    this.overlay = overlay;
    this.hud = hud;
    this.healthFill = healthFill;
    this.energyFill = energyFill;
    this.currentPower = currentPower;
    this.fpsCounter = fpsCounter;
    this.handlers = {};
  }

  bind(handlers) {
    this.handlers = handlers;
  }

  hideOverlay() {
    this.overlay.classList.add("hidden");
  }

  showHud(show) {
    this.hud.classList.toggle("hidden", !show);
  }

  updateHud(player, ability, showFps, fps) {
    this.healthFill.style.width = `${Math.max(0, player.health / player.maxHealth * 100)}%`;
    this.energyFill.style.width = `${Math.max(0, player.energy / player.maxEnergy * 100)}%`;
    this.currentPower.textContent = ability.currentName();
    this.fpsCounter.classList.toggle("hidden", !showFps);
    this.fpsCounter.textContent = `${Math.round(fps)} FPS`;
  }

  mainMenu(saveSystem) {
    const canContinue = saveSystem.hasAnySave();
    this.showHud(false);
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <div class="panel narrow">
        <p class="eyebrow">Uma jornada entre raÃ­zes e memÃ³ria</p>
        <h1>LÃºmen<br><em>das RaÃ­zes</em></h1>
        <p class="intro">ProtÃ³tipo jogÃ¡vel com menu, save, controles remapeÃ¡veis, combate e base para poderes futuros.</p>
        <div class="menu-grid">
          <button class="menu-button" data-action="continue" ${canContinue ? "" : "disabled"}>Continuar</button>
          <button class="menu-button" data-action="new">Novo Jogo</button>
          <button class="menu-button" data-action="load">Carregar Jogo</button>          <button class="menu-button" data-action="credits">CrÃ©ditos</button>
          <button class="menu-button" data-action="exit">Sair</button>
        </div>
        <p class="toast">${canContinue ? "Continuar carrega o Ãºltimo slot usado." : "Nenhum save encontrado para continuar."}</p>
      </div>`;
    this.overlay.onclick = e => {
      const action = e.target.closest("[data-action]")?.dataset.action;
      if (!action) return;
      if (action === "continue") this.handlers.continue?.();
      if (action === "new") this.slotScreen(saveSystem, "new");
      if (action === "load") this.slotScreen(saveSystem, "load");      if (action === "credits") this.credits();
      if (action === "exit") this.exitMessage();
    };
  }

  slotScreen(saveSystem, mode) {
    const slots = saveSystem.getSlots();
    this.overlay.innerHTML = `
      <div class="panel">
        <p class="eyebrow">${mode === "new" ? "Novo Jogo" : "Carregar Jogo"}</p>
        <h2>Escolha um slot</h2>
        <div class="slot-list">
          ${slots.map(slot => `
            <button class="slot" data-slot="${slot.id}" ${mode === "load" && slot.empty ? "disabled" : ""}>
              <span>
                <strong>${slot.empty ? `Slot ${slot.id} â€” Vazio` : slot.name}</strong><br>
                <small>${slot.empty ? "Pronto para uma nova jornada." : `${slot.currentArea} â€¢ ${fmtTime(slot.playTime)} â€¢ ${slot.progress}% â€¢ Vida ${slot.health}/${slot.maxHealth}`}</small>
              </span>
              <small>${slot.empty ? "" : fmtDate(slot.lastSave)}</small>
            </button>
          `).join("")}
        </div>
        <div class="back-row"><button class="small-button" data-back>Voltar</button></div>
      </div>`;
    this.overlay.onclick = e => {
      if (e.target.closest("[data-back]")) return this.mainMenu(saveSystem);
      const button = e.target.closest("[data-slot]");
      if (!button) return;
      const slotId = Number(button.dataset.slot);
      const slot = slots[slotId - 1];
      if (mode === "new" && !slot.empty && !confirm("Sobrescrever este slot?")) return;
      if (mode === "new") this.handlers.newGame?.(slotId);
      else this.handlers.loadGame?.(slotId);
    };
  }

  settingsScreen() {
    const { settings, input } = this.handlers;
    const controls = [
      ["left", "Mover esquerda"], ["right", "Mover direita"], ["down", "Baixo"],
      ["jump", "Pular"], ["dash", "Dash"], ["attack", "Atacar"],
      ["block", "Bloquear/Parry"], ["interact", "Interagir"], ["ability1", "Habilidade 1"],
      ["ability2", "Habilidade 2"], ["ability3", "Habilidade 3"], ["map", "Mapa"], ["pause", "Pausa"]
    ];
    this.overlay.innerHTML = `
      <div class="panel">
        <p class="eyebrow">ConfiguraÃ§Ãµes</p>
        <h2>Ajustes do SantuÃ¡rio</h2>
        <div class="settings">
          <fieldset>
            <legend>Ãudio</legend>
            ${range("master", "Volume geral", settings.audio.master)}
            ${range("music", "Volume da mÃºsica", settings.audio.music)}
            ${range("sfx", "Volume dos efeitos", settings.audio.sfx)}
          </fieldset>
          <fieldset>
            <legend>VÃ­deo</legend>
            <label class="setting-row"><span>Tela cheia</span><input type="checkbox" data-video="fullscreen" ${settings.video.fullscreen ? "checked" : ""}><small></small></label>
            <label class="setting-row"><span>Mostrar FPS</span><input type="checkbox" data-video="showFps" ${settings.video.showFps ? "checked" : ""}><small></small></label>
            <label class="setting-row"><span>Brilho</span><input type="range" min="0.65" max="1.35" step="0.01" data-video="brightness" value="${settings.video.brightness}"><small>${settings.video.brightness}</small></label>
          </fieldset>
          <fieldset>
            <legend>Controles</legend>
            <div class="remap-grid">
              ${controls.map(([action, label]) => `<div class="remap"><span>${label}</span><button data-remap="${action}">${input.label(action)}</button></div>`).join("")}
            </div>
          </fieldset>
        </div>
        <div class="back-row">
          <button class="small-button" data-save>Salvar</button>
          <button class="small-button" data-back>Voltar</button>
        </div>
        <p class="toast" id="settings-toast">Clique em uma tecla para remapear.</p>
      </div>`;
    this.overlay.oninput = e => {
      if (e.target.dataset.audio) {
        settings.audio[e.target.dataset.audio] = Number(e.target.value);
        e.target.nextElementSibling.textContent = e.target.value;
        this.handlers.applySettings?.();
      }
      if (e.target.dataset.video) {
        const key = e.target.dataset.video;
        settings.video[key] = e.target.type === "checkbox" ? e.target.checked : Number(e.target.value);
        if (e.target.nextElementSibling) e.target.nextElementSibling.textContent = e.target.value;
        this.handlers.applySettings?.();
      }
    };
    this.overlay.onclick = e => {
      const remap = e.target.closest("[data-remap]");
      if (remap) {
        remap.textContent = "Pressione...";
        input.startRemap(remap.dataset.remap);
        input.onRemap = (action, code) => {
          remap.textContent = window.Lumen.cleanCode(code);
          document.querySelector("#settings-toast").textContent = "Controle alterado. Salve para manter.";
        };
        return;
      }
      if (e.target.closest("[data-save]")) {
        this.handlers.saveSettings?.();
        document.querySelector("#settings-toast").textContent = "ConfiguraÃ§Ãµes salvas.";
      }
      if (e.target.closest("[data-back]")) this.handlers.backFromSettings?.();
    };
  }

  pauseMenu() {
    this.showHud(true);
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <div class="panel narrow">
        <p class="eyebrow">Pausa</p>
        <h2>A respiraÃ§Ã£o da mata espera</h2>
        <div class="menu-grid">
          <button class="menu-button" data-action="resume">Continuar</button>
          <button class="menu-button" data-action="save">Salvar jogo</button>
          <button class="menu-button" data-action="menu">Voltar ao menu principal</button>
        </div>
        <p class="toast" id="pause-toast"></p>
      </div>`;
    this.overlay.onclick = e => {
      const action = e.target.closest("[data-action]")?.dataset.action;
      if (action === "resume") this.handlers.resume?.();
      if (action === "save") {
        this.handlers.manualSave?.();
        document.querySelector("#pause-toast").textContent = "Jogo salvo no altar espiritual.";
      }
      if (action === "menu") this.handlers.returnMenu?.();
    };
  }

  deathScreen() {
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <div class="panel narrow">
        <p class="eyebrow">A floresta ainda chama</p>
        <h2>Sua luz se dispersou</h2>
        <div class="menu-grid">
          <button class="menu-button" data-action="altar">Continuar do Ãºltimo altar</button>
          <button class="menu-button" data-action="load">Carregar save</button>
          <button class="menu-button" data-action="menu">Voltar ao menu</button>
        </div>
      </div>`;
    this.overlay.onclick = e => {
      const action = e.target.closest("[data-action]")?.dataset.action;
      if (action === "altar") this.handlers.respawnAtAltar?.();
      if (action === "load") this.handlers.openLoad?.();
      if (action === "menu") this.handlers.returnMenu?.();
    };
  }

  credits() {
    this.overlay.innerHTML = `
      <div class="panel narrow">
        <p class="eyebrow">CrÃ©ditos</p>
        <h2>LÃºmen das RaÃ­zes</h2>
        <p class="intro">ProtÃ³tipo em HTML, CSS e JavaScript puro. Arte, Ã¡udio procedural e arquitetura feitos sem bibliotecas externas.</p>
        <div class="back-row"><button class="small-button" data-back>Voltar</button></div>
      </div>`;
    this.overlay.onclick = e => e.target.closest("[data-back]") && this.handlers.returnMenu?.();
  }

  exitMessage() {
    this.overlay.innerHTML = `
      <div class="panel narrow">
        <p class="eyebrow">Sair</p>
        <h2>Feche a aba para sair</h2>
        <p class="intro">Navegadores nÃ£o permitem fechar uma pÃ¡gina local aberta manualmente por seguranÃ§a.</p>
        <div class="back-row"><button class="small-button" data-back>Voltar</button></div>
      </div>`;
    this.overlay.onclick = e => e.target.closest("[data-back]") && this.handlers.returnMenu?.();
  }
};

function range(key, label, value) {
  return `<label class="setting-row"><span>${label}</span><input type="range" min="0" max="1" step="0.01" data-audio="${key}" value="${value}"><small>${value}</small></label>`;
}
}

