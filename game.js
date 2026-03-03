const STORAGE_KEY = "idle-dice-save-v1";

const state = {
  coins: 0,
  totalRolls: 0,
  bestRoll: 0,
  dieSides: 6,
  autoLevel: 0,
  autoIntervalMs: 2000,
  costs: {
    sides: 25,
    auto: 50,
    speed: 100,
  },
};

const el = {
  coins: document.getElementById("coins"),
  rolls: document.getElementById("rolls"),
  bestRoll: document.getElementById("best-roll"),
  interval: document.getElementById("interval"),
  rollBtn: document.getElementById("roll-btn"),
  lastRoll: document.getElementById("last-roll"),
  buySides: document.getElementById("buy-sides"),
  buyAuto: document.getElementById("buy-auto"),
  buySpeed: document.getElementById("buy-speed"),
  sidesCost: document.getElementById("sides-cost"),
  autoCost: document.getElementById("auto-cost"),
  speedCost: document.getElementById("speed-cost"),
  dieSides: document.getElementById("die-sides"),
  autoLevel: document.getElementById("auto-level"),
};

let autoTimer;

function clampState() {
  state.coins = Math.max(0, Math.floor(state.coins));
  state.totalRolls = Math.max(0, Math.floor(state.totalRolls));
  state.bestRoll = Math.max(0, Math.floor(state.bestRoll));
  state.dieSides = Math.max(2, Math.floor(state.dieSides));
  state.autoLevel = Math.max(0, Math.floor(state.autoLevel));
  state.autoIntervalMs = Math.max(250, Math.floor(state.autoIntervalMs));
  for (const key of Object.keys(state.costs)) {
    state.costs[key] = Math.max(1, Math.floor(state.costs[key]));
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function load() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    Object.assign(state, data);
    clampState();
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function formatInt(value) {
  return value.toLocaleString();
}

function roll(times = 1, source = "Manual") {
  let last = 0;
  for (let i = 0; i < times; i += 1) {
    const value = Math.floor(Math.random() * state.dieSides) + 1;
    state.coins += value;
    state.totalRolls += 1;
    state.bestRoll = Math.max(state.bestRoll, value);
    last = value;
  }
  el.lastRoll.textContent = `Last roll (${source}): ${last}`;
  render();
}

function canAfford(cost) {
  return state.coins >= cost;
}

function buy(type) {
  const cost = state.costs[type];
  if (!canAfford(cost)) return;

  state.coins -= cost;
  if (type === "sides") {
    state.dieSides += 1;
    state.costs.sides = Math.ceil(state.costs.sides * 1.4);
  }
  if (type === "auto") {
    state.autoLevel += 1;
    state.costs.auto = Math.ceil(state.costs.auto * 1.6);
  }
  if (type === "speed") {
    state.autoIntervalMs = Math.max(250, Math.floor(state.autoIntervalMs * 0.9));
    state.costs.speed = Math.ceil(state.costs.speed * 1.85);
    startAutoRoller();
  }
  render();
}

function startAutoRoller() {
  clearInterval(autoTimer);
  autoTimer = setInterval(() => {
    if (state.autoLevel > 0) {
      roll(state.autoLevel, "Auto");
    }
  }, state.autoIntervalMs);
}

function render() {
  el.coins.textContent = formatInt(state.coins);
  el.rolls.textContent = formatInt(state.totalRolls);
  el.bestRoll.textContent = formatInt(state.bestRoll);
  el.interval.textContent = (state.autoIntervalMs / 1000).toFixed(2);
  el.sidesCost.textContent = formatInt(state.costs.sides);
  el.autoCost.textContent = formatInt(state.costs.auto);
  el.speedCost.textContent = formatInt(state.costs.speed);
  el.dieSides.textContent = formatInt(state.dieSides);
  el.autoLevel.textContent = formatInt(state.autoLevel);

  el.buySides.disabled = !canAfford(state.costs.sides);
  el.buyAuto.disabled = !canAfford(state.costs.auto);
  el.buySpeed.disabled = !canAfford(state.costs.speed);

  save();
}

el.rollBtn.addEventListener("click", () => roll(1, "Manual"));
el.buySides.addEventListener("click", () => buy("sides"));
el.buyAuto.addEventListener("click", () => buy("auto"));
el.buySpeed.addEventListener("click", () => buy("speed"));

window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "r") {
    roll(1, "Manual");
  }
});

load();
render();
startAutoRoller();
