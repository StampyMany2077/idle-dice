const STORAGE_KEY = "idle-dice-save-v2";

const upgradeConfig = Array.from({ length: 15 }, (_, i) => ({
  id: `u${i + 1}`,
  name: `Upgrade ${i + 1}`,
  bonus: 0.15 + i * 0.05,
  baseCost: Math.floor(20 * Math.pow(1.6, i)),
  level: 0,
}));

const state = {
  coins: 0,
  totalRolls: 0,
  bestRoll: 0,
  autoIntervalMs: 2000,
  upgrades: upgradeConfig,
  lastRoll: 1,
};

const el = {
  menuBtn: document.getElementById("menu-btn"),
  menu: document.getElementById("menu"),
  navBtns: [...document.querySelectorAll(".nav-btn")],
  views: {
    main: document.getElementById("view-main"),
    upgrades: document.getElementById("view-upgrades"),
    stats: document.getElementById("view-stats"),
  },
  rollBtn: document.getElementById("roll-btn"),
  coins: document.getElementById("coins"),
  rolls: document.getElementById("rolls"),
  bestRoll: document.getElementById("best-roll"),
  lastRoll: document.getElementById("last-roll"),
  interval: document.getElementById("interval"),
  multiplier: document.getElementById("multiplier"),
  upgradeLevels: document.getElementById("upgrade-levels"),
  upgradeList: document.getElementById("upgrade-list"),
  dice: document.getElementById("dice"),
  pips: [...document.querySelectorAll(".pip")],
};

let autoTimer;

function getUpgradeCost(upgrade) {
  return Math.floor(upgrade.baseCost * Math.pow(1.4, upgrade.level));
}

function getIncomeMultiplier() {
  return state.upgrades.reduce((acc, upg) => acc + upg.level * upg.bonus, 1);
}

function clampState() {
  state.coins = Math.max(0, Math.floor(state.coins));
  state.totalRolls = Math.max(0, Math.floor(state.totalRolls));
  state.bestRoll = Math.max(0, Math.floor(state.bestRoll));
  state.lastRoll = Math.min(6, Math.max(1, Math.floor(state.lastRoll)));
  state.autoIntervalMs = Math.max(250, Math.floor(state.autoIntervalMs));
  state.upgrades = state.upgrades
    .slice(0, 15)
    .map((u, i) => ({ ...upgradeConfig[i], level: Math.max(0, Math.floor(u.level ?? 0)) }));
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function load() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    state.coins = data.coins ?? state.coins;
    state.totalRolls = data.totalRolls ?? state.totalRolls;
    state.bestRoll = data.bestRoll ?? state.bestRoll;
    state.autoIntervalMs = data.autoIntervalMs ?? state.autoIntervalMs;
    state.upgrades = data.upgrades ?? state.upgrades;
    state.lastRoll = data.lastRoll ?? state.lastRoll;
    clampState();
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function formatInt(value) {
  return value.toLocaleString();
}

function drawDice(value) {
  const map = {
    1: [4],
    2: [1, 7],
    3: [1, 4, 7],
    4: [1, 3, 5, 6],
    5: [1, 3, 4, 5, 6],
    6: [1, 3, 4, 5, 6, 7],
  };
  el.pips.forEach((pip, i) => {
    pip.style.opacity = map[value].includes(i + 1) ? "1" : "0";
  });
}

function roll(times = 1, source = "Manual") {
  let last = 1;
  const mult = getIncomeMultiplier();
  for (let i = 0; i < times; i += 1) {
    const value = Math.floor(Math.random() * 6) + 1;
    const gain = Math.floor(value * mult);
    state.coins += gain;
    state.totalRolls += 1;
    state.bestRoll = Math.max(state.bestRoll, value);
    last = value;
  }
  state.lastRoll = last;
  el.lastRoll.textContent = `Last roll (${source}): ${last}`;
  render();
}

function buyUpgrade(id) {
  const upg = state.upgrades.find((u) => u.id === id);
  if (!upg) return;
  const cost = getUpgradeCost(upg);
  if (state.coins < cost) return;
  state.coins -= cost;
  upg.level += 1;
  render();
}

function renderUpgradeList() {
  el.upgradeList.innerHTML = "";
  state.upgrades.forEach((upg) => {
    const cost = getUpgradeCost(upg);
    const item = document.createElement("div");
    item.className = "upgrade-item";
    item.innerHTML = `
      <div>
        <h3>${upg.name} (Lv ${upg.level})</h3>
        <p>+${(upg.bonus * 100).toFixed(0)}% income per level</p>
      </div>
      <button ${state.coins < cost ? "disabled" : ""} data-buy="${upg.id}">
        Buy (${formatInt(cost)})
      </button>
    `;
    el.upgradeList.appendChild(item);
  });
}

function setView(viewName) {
  Object.entries(el.views).forEach(([name, node]) => {
    node.classList.toggle("active", name === viewName);
  });
  el.navBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  el.menu.classList.add("hidden");
  el.menuBtn.setAttribute("aria-expanded", "false");
}

function startAutoRoller() {
  clearInterval(autoTimer);
  autoTimer = setInterval(() => roll(1, "Auto"), state.autoIntervalMs);
}

function render() {
  const totalLevels = state.upgrades.reduce((sum, u) => sum + u.level, 0);
  const mult = getIncomeMultiplier();
  el.coins.textContent = formatInt(state.coins);
  el.rolls.textContent = formatInt(state.totalRolls);
  el.bestRoll.textContent = formatInt(state.bestRoll);
  el.interval.textContent = (state.autoIntervalMs / 1000).toFixed(2);
  el.multiplier.textContent = mult.toFixed(2);
  el.upgradeLevels.textContent = formatInt(totalLevels);
  drawDice(state.lastRoll);
  renderUpgradeList();
  save();
}

el.menuBtn.addEventListener("click", () => {
  const isOpen = !el.menu.classList.contains("hidden");
  el.menu.classList.toggle("hidden", isOpen);
  el.menuBtn.setAttribute("aria-expanded", String(!isOpen));
});

el.navBtns.forEach((btn) => {
  btn.addEventListener("click", () => setView(btn.dataset.view));
});

el.rollBtn.addEventListener("click", () => roll(1, "Manual"));

el.upgradeList.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-buy]");
  if (!btn) return;
  buyUpgrade(btn.dataset.buy);
});

window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "r") {
    roll(1, "Manual");
  }
});

load();
clampState();
setView("main");
render();
startAutoRoller();
