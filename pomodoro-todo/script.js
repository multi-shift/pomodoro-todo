// --- ポモドーロタイマー ---
const MODES = {
  focus: { label: '集中', minutes: 25 },
  short: { label: '小休憩', minutes: 5 },
  long: { label: '長休憩', minutes: 15 },
};

let currentMode = 'focus';
let remainingSeconds = MODES[currentMode].minutes * 60;
let timerId = null;
let sessionCount = Number(localStorage.getItem('pomodoro_sessions') || 0);

const timerDisplay = document.getElementById('timerDisplay');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const sessionCountEl = document.getElementById('sessionCount');
const modeButtons = document.querySelectorAll('.mode-btn');

sessionCountEl.textContent = sessionCount;

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateDisplay() {
  timerDisplay.textContent = formatTime(remainingSeconds);
  document.title = `${formatTime(remainingSeconds)} - ${MODES[currentMode].label}`;
}

function switchMode(mode) {
  currentMode = mode;
  remainingSeconds = MODES[mode].minutes * 60;
  modeButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
  updateDisplay();
  stopTimer();
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch (e) { /* audio not available */ }
}

function tick() {
  remainingSeconds--;
  updateDisplay();
  if (remainingSeconds <= 0) {
    stopTimer();
    playBeep();
    if (currentMode === 'focus') {
      sessionCount++;
      localStorage.setItem('pomodoro_sessions', sessionCount);
      sessionCountEl.textContent = sessionCount;
      switchMode(sessionCount % 4 === 0 ? 'long' : 'short');
    } else {
      switchMode('focus');
    }
  }
}

function startTimer() {
  if (timerId) return;
  timerId = setInterval(tick, 1000);
  startBtn.disabled = true;
  pauseBtn.disabled = false;
  timerDisplay.classList.add('pulsing');
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  timerDisplay.classList.remove('pulsing');
}

function resetTimer() {
  stopTimer();
  remainingSeconds = MODES[currentMode].minutes * 60;
  updateDisplay();
}

startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', stopTimer);
resetBtn.addEventListener('click', resetTimer);
modeButtons.forEach(btn => btn.addEventListener('click', () => switchMode(btn.dataset.mode)));

updateDisplay();

// --- TODOリスト ---
const todoForm = document.getElementById('todoForm');
const todoInput = document.getElementById('todoInput');
const todoList = document.getElementById('todoList');
const remainingCountEl = document.getElementById('remainingCount');
const clearCompletedBtn = document.getElementById('clearCompleted');

let todos = JSON.parse(localStorage.getItem('pomodoro_todos') || '[]');

function saveTodos() {
  localStorage.setItem('pomodoro_todos', JSON.stringify(todos));
}

function renderTodos() {
  todoList.innerHTML = '';
  todos.forEach(todo => {
    const li = document.createElement('li');
    li.className = todo.done ? 'done' : '';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.done;
    checkbox.addEventListener('change', () => {
      todo.done = checkbox.checked;
      saveTodos();
      renderTodos();
    });

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '✕';
    deleteBtn.addEventListener('click', () => {
      todos = todos.filter(t => t.id !== todo.id);
      saveTodos();
      renderTodos();
    });

    li.append(checkbox, text, deleteBtn);
    todoList.appendChild(li);
  });

  const remaining = todos.filter(t => !t.done).length;
  remainingCountEl.textContent = `${remaining} 件残り`;
}

todoForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;
  todos.push({ id: Date.now(), text, done: false });
  todoInput.value = '';
  saveTodos();
  renderTodos();
});

clearCompletedBtn.addEventListener('click', () => {
  todos = todos.filter(t => !t.done);
  saveTodos();
  renderTodos();
});

renderTodos();
