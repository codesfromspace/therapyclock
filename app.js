const presets = document.querySelectorAll(".preset-button");
const modeButtons = document.querySelectorAll(".mode-button");
const themeToggle = document.querySelector("#themeToggle");
const startPauseButton = document.querySelector("#startPause");
const resetButton = document.querySelector("#reset");
const gentleMode = document.querySelector("#gentleMode");
const timeRemaining = document.querySelector("#timeRemaining");
const elapsedTime = document.querySelector("#elapsedTime");
const digitalRemaining = document.querySelector("#digitalRemaining");
const digitalElapsed = document.querySelector("#digitalElapsed");
const circlePercent = document.querySelector("#circlePercent");
const circlePhase = document.querySelector("#circlePhase");
const durationText = document.querySelector("#durationText");
const statusText = document.querySelector("#statusText");
const statusDot = document.querySelector("#statusDot");
const readoutLabel = document.querySelector("#readoutLabel");
const ringProgress = document.querySelector("#ringProgress");
const sessionHand = document.querySelector("#sessionHand");
const minuteHand = document.querySelector("#minuteHand");
const hourHand = document.querySelector("#hourHand");
const phases = document.querySelectorAll(".phase");
const patientNote = document.querySelector("#patientNote");
const timelineFill = document.querySelector("#timelineFill");
const middleRange = document.querySelector("#middleRange");
const closingRange = document.querySelector("#closingRange");
const therapistNotes = document.querySelector("#therapistNotes");
const notesText = document.querySelector("#notesText");
const notesState = document.querySelector("#notesState");
const notesMeta = document.querySelector("#notesMeta");
const saveNotesButton = document.querySelector("#saveNotes");
const clearNotesButton = document.querySelector("#clearNotes");
const insertTimestampButton = document.querySelector("#insertTimestamp");
const noteHistoryList = document.querySelector("#noteHistoryList");

const circumference = 2 * Math.PI * 144;
let durationSeconds = 50 * 60;
let remainingSeconds = durationSeconds;
let startedAt = null;
let pausedAt = null;
let rafId = null;
let running = false;
let sessionComplete = false;
let noteHistory = [];

ringProgress.style.strokeDasharray = `${circumference}`;

function setTheme(theme) {
  const nextTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = nextTheme;
  themeToggle.textContent = nextTheme === "dark" ? "Světlý režim" : "Tmavý režim";
  themeToggle.setAttribute("aria-pressed", String(nextTheme === "dark"));
  try {
    localStorage.setItem("therapyClock.theme", nextTheme);
  } catch {
    // The timer still works if browser storage is unavailable.
  }
}

function setClockMode(mode) {
  const nextMode = ["analog", "digital", "circle"].includes(mode) ? mode : "analog";
  document.body.dataset.clockMode = nextMode;
  modeButtons.forEach((button) => {
    const isActive = button.dataset.clockMode === nextMode;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  try {
    localStorage.setItem("therapyClock.clockMode", nextMode);
  } catch {
    // Display mode persistence is optional.
  }
}

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function updateNotesMeta(message) {
  const count = notesText.value.length;
  notesMeta.textContent = message ? `${message} · ${count} znaků` : `${count} znaků`;
}

function getElapsedSeconds() {
  return Math.max(0, durationSeconds - remainingSeconds);
}

function getSessionTimestamp() {
  return `T+${formatTime(getElapsedSeconds())}`;
}

function getWallTimeLabel(date = new Date()) {
  return date.toLocaleTimeString("cs-CZ", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderNoteHistory() {
  noteHistoryList.innerHTML = "";
  if (noteHistory.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.innerHTML = `
      <span class="history-session-time">Zatím nic</span>
      <span class="history-preview">Uložené poznámky zde budou mít čas v průběhu sezení.</span>
      <span class="history-wall-time">--:--</span>
    `;
    noteHistoryList.append(emptyItem);
    return;
  }

  noteHistory.forEach((entry) => {
    const item = document.createElement("li");
    const sessionTime = document.createElement("span");
    const preview = document.createElement("span");
    const wallTime = document.createElement("span");
    sessionTime.className = "history-session-time";
    preview.className = "history-preview";
    wallTime.className = "history-wall-time";
    sessionTime.textContent = entry.sessionTime;
    preview.textContent = entry.preview || "Poznámka bez textu";
    wallTime.textContent = entry.wallTime;
    item.append(sessionTime, preview, wallTime);
    noteHistoryList.append(item);
  });
}

function persistNoteHistory() {
  try {
    localStorage.setItem("therapyClock.noteHistory", JSON.stringify(noteHistory));
  } catch {
    // History persistence is optional.
  }
}

function recordNoteTimestamp() {
  const text = notesText.value.trim();
  const preview = text.length > 90 ? `${text.slice(0, 90)}...` : text;
  noteHistory.unshift({
    sessionTime: getSessionTimestamp(),
    wallTime: getWallTimeLabel(),
    preview,
    createdAt: new Date().toISOString(),
  });
  noteHistory = noteHistory.slice(0, 8);
  persistNoteHistory();
  renderNoteHistory();
}

function saveNotes(message = "Uloženo lokálně") {
  try {
    localStorage.setItem("therapyClock.therapistNotes", notesText.value);
  } catch {
    message = "Nelze uložit v tomto prohlížeči";
  }
  recordNoteTimestamp();
  updateNotesMeta(message);
}

function insertTimestamp() {
  const stamp = `[${getSessionTimestamp()} | ${getWallTimeLabel()}] `;
  const start = notesText.selectionStart ?? notesText.value.length;
  const end = notesText.selectionEnd ?? notesText.value.length;
  const before = notesText.value.slice(0, start);
  const after = notesText.value.slice(end);
  const prefix = before && !before.endsWith("\n") ? "\n" : "";
  notesText.value = `${before}${prefix}${stamp}${after}`;
  const nextCursor = before.length + prefix.length + stamp.length;
  notesText.focus();
  notesText.setSelectionRange(nextCursor, nextCursor);
  updateNotesMeta("Čas vložen");
  try {
    localStorage.setItem("therapyClock.therapistNotesDraft", notesText.value);
  } catch {
    // Draft persistence is optional.
  }
}

function setSessionComplete(complete) {
  sessionComplete = complete;
  document.body.classList.toggle("session-complete", complete);
  notesState.textContent = complete ? "Po sezení" : "Připraveno";
}

function setAnalogClock() {
  const now = new Date();
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  minuteHand.style.transform = `translateX(-50%) rotate(${minutes * 6}deg)`;
  hourHand.style.transform = `translateX(-50%) rotate(${hours * 30}deg)`;
}

function getPhase(progress) {
  if (progress < 0.25) {
    return {
      key: "start",
      note: "Je dost času. Hodiny ukazují jen orientační rytmus sezení.",
    };
  }
  if (progress < 0.82) {
    return {
      key: "middle",
      note: "Sezení je v hlavní části. Tempo může zůstat klidné.",
    };
  }
  return {
    key: "closing",
    note: "Blíží se závěr. Je prostor věci pomalu uzavřít.",
  };
}

function updatePhase(progress) {
  const activePhase = getPhase(progress);
  phases.forEach((phase) => {
    const key = phase.dataset.phase;
    phase.classList.toggle("active", key === activePhase.key);
    phase.classList.toggle(
      "complete",
      (key === "start" && progress >= 0.25) || (key === "middle" && progress >= 0.82),
    );
  });
  patientNote.textContent = activePhase.note;
  circlePhase.textContent = activePhase.key === "start" ? "Začátek" : activePhase.key === "middle" ? "Střed" : "Uzavírání";
}

function render() {
  if (running && startedAt !== null) {
    const elapsedMs = performance.now() - startedAt;
    remainingSeconds = Math.max(0, durationSeconds - elapsedMs / 1000);
    if (remainingSeconds === 0) {
      pause(false);
      statusText.textContent = "Dokončeno";
      readoutLabel.textContent = "Hotovo";
      setSessionComplete(true);
      therapistNotes.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  const elapsed = durationSeconds - remainingSeconds;
  const progress = Math.min(1, elapsed / durationSeconds);
  const remainingLabel = formatTime(remainingSeconds);
  const elapsedLabel = `Uplynulo ${formatTime(elapsed)}`;
  timeRemaining.textContent = remainingLabel;
  elapsedTime.textContent = elapsedLabel;
  digitalRemaining.textContent = remainingLabel;
  digitalElapsed.textContent = elapsedLabel;
  circlePercent.textContent = `${Math.round(progress * 100)} %`;
  ringProgress.style.strokeDashoffset = `${circumference * (1 - progress)}`;
  timelineFill.style.width = `${progress * 100}%`;
  sessionHand.style.transform = `translateX(-50%) rotate(${progress * 360}deg)`;
  setAnalogClock();
  updatePhase(progress);

  if (running) {
    rafId = requestAnimationFrame(render);
  }
}

function play() {
  if (running) return;
  if (remainingSeconds === 0) {
    resetTimer();
  }
  running = true;
  startedAt = performance.now() - (durationSeconds - remainingSeconds) * 1000;
  pausedAt = null;
  startPauseButton.textContent = "Pauza";
  statusText.textContent = "Probíhá";
  statusDot.classList.add("running");
  readoutLabel.textContent = "Zbývá";
  render();
}

function pause(showPaused = true) {
  if (!running) return;
  running = false;
  pausedAt = performance.now();
  cancelAnimationFrame(rafId);
  startPauseButton.textContent = "Start";
  statusDot.classList.remove("running");
  if (showPaused) {
    statusText.textContent = "Pozastaveno";
  }
}

function resetTimer() {
  pause(false);
  startedAt = null;
  pausedAt = null;
  remainingSeconds = durationSeconds;
  statusText.textContent = "Připraveno";
  readoutLabel.textContent = "Zbývá";
  setSessionComplete(false);
  render();
}

function setDuration(minutes) {
  durationSeconds = minutes * 60;
  remainingSeconds = durationSeconds;
  durationText.textContent = `${minutes} minut`;
  const closingStart = Math.max(0, minutes - 5);
  middleRange.textContent = `5:00 - ${closingStart}:00`;
  closingRange.textContent = `${closingStart}:00 - ${minutes}:00`;
  presets.forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.minutes) === minutes);
  });
  resetTimer();
}

presets.forEach((button) => {
  button.addEventListener("click", () => setDuration(Number(button.dataset.minutes)));
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => setClockMode(button.dataset.clockMode));
});

startPauseButton.addEventListener("click", () => {
  if (running) {
    pause();
  } else {
    play();
  }
});

resetButton.addEventListener("click", resetTimer);

notesText.addEventListener("input", () => {
  updateNotesMeta("Koncept");
  try {
    localStorage.setItem("therapyClock.therapistNotesDraft", notesText.value);
  } catch {
    // Draft persistence is optional.
  }
});

saveNotesButton.addEventListener("click", () => {
  saveNotes();
  notesState.textContent = sessionComplete ? "Uloženo po sezení" : "Uloženo";
});

insertTimestampButton.addEventListener("click", insertTimestamp);

clearNotesButton.addEventListener("click", () => {
  const shouldClear = window.confirm(
    "Vymazat lokálně uložené terapeutické poznámky z tohoto prohlížeče?",
  );
  if (!shouldClear) return;
  notesText.value = "";
  try {
    localStorage.removeItem("therapyClock.therapistNotes");
    localStorage.removeItem("therapyClock.therapistNotesDraft");
    localStorage.removeItem("therapyClock.noteHistory");
  } catch {
    // Clearing visible text still works if storage is unavailable.
  }
  noteHistory = [];
  renderNoteHistory();
  notesState.textContent = sessionComplete ? "Po sezení" : "Připraveno";
  updateNotesMeta("Vymazáno");
});

gentleMode.addEventListener("change", () => {
  document.body.classList.toggle("direct-mode", !gentleMode.checked);
});

themeToggle.addEventListener("click", () => {
  const currentTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  setTheme(currentTheme === "dark" ? "light" : "dark");
});

setTheme(document.documentElement.dataset.theme);
try {
  setClockMode(localStorage.getItem("therapyClock.clockMode") || "analog");
} catch {
  setClockMode("analog");
}
try {
  notesText.value =
    localStorage.getItem("therapyClock.therapistNotesDraft") ||
    localStorage.getItem("therapyClock.therapistNotes") ||
    "";
  noteHistory = JSON.parse(localStorage.getItem("therapyClock.noteHistory") || "[]");
} catch {
  notesText.value = "";
  noteHistory = [];
}
updateNotesMeta();
renderNoteHistory();
render();
setInterval(() => {
  if (!running) {
    setAnalogClock();
  }
}, 1000);
