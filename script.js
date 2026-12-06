const STORAGE_KEY = "aquatrack_data_v1";

// DADOS DO USUÁRIO
let data;

try {
  data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
} catch {
  data = {};
}

data.goal = data.goal || 2200;
data.weight = data.weight || null;
data.days = data.days || {};

// SALVAMENTO
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// DATA ATUAL
function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getToday() {
  const key = getTodayKey();

  if (!data.days[key]) {
    data.days[key] = {
      total: 0,
      records: []
    };
  }

  return data.days[key];
}

// FORMATAÇÃO
function formatNumber(number) {
  return Math.round(number).toLocaleString("pt-BR");
}

function formatDate(date) {
  return date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long"
  });
}

// NAVEGAÇÃO ENTRE AS TELAS
function showWelcome() {
  document.getElementById("welcomeScreen").classList.remove("hidden");
  document.getElementById("dashboardScreen").classList.add("hidden");
}

function showDashboard() {
  document.getElementById("welcomeScreen").classList.add("hidden");
  document.getElementById("dashboardScreen").classList.remove("hidden");

  updateDate();
  updateDashboard();
}

// CADASTRO INICIAL
document.getElementById("profileForm").addEventListener("submit", event => {
  event.preventDefault();

  const input = document.getElementById("weightInput");
  const error = document.getElementById("profileError");

  const weight = Number(input.value);

  if (!Number.isFinite(weight) || weight <= 0 || weight > 500) {
    error.textContent = "Digite um peso válido.";
    return;
  }

  data.weight = weight;

  saveData();
  showDashboard();
});

// ATUALIZAR PESO
function editWeight() {
  const newWeight = prompt(
    "Informe seu novo peso em kg:",
    data.weight
  );

  if (newWeight === null) return;

  const weight = Number(newWeight);

  if (!Number.isFinite(weight) || weight <= 0 || weight > 500) {
    alert("Digite um peso válido.");
    return;
  }

  data.weight = weight;

  saveData();
  updateDashboard();
}

document.getElementById("editProfile").addEventListener("click", editWeight);
document.getElementById("editWeight").addEventListener("click", editWeight);

// REGISTRO DE ÁGUA
function addWater(amount) {
  if (!Number.isInteger(amount) || amount <= 0 || amount > 5000) {
    showFeedback("Informe um valor inteiro entre 1 e 5.000 ml.", true);
    return;
  }

  const today = getToday();

  today.total += amount;

  today.records.push({
    amount: amount,
    time: new Date().toISOString()
  });

  saveData();
  updateDashboard();

  showFeedback(`+ ${formatNumber(amount)} ml registrados!`);
}

// MENSAGENS
function showFeedback(message, error = false) {
  const feedback = document.getElementById("feedback");

  feedback.textContent = message;
  feedback.style.color = error ? "#ff8585" : "#49d6a0";

  clearTimeout(showFeedback.timer);

  showFeedback.timer = setTimeout(() => {
    feedback.textContent = "";
  }, 3000);
}

// BOTÕES DE REGISTRO RÁPIDO
document.querySelectorAll(".amount-btn").forEach(button => {
  button.addEventListener("click", () => {
    const amount = Number(button.dataset.amount);
    addWater(amount);
  });
});

// REGISTRO PERSONALIZADO
document.getElementById("addCustom").addEventListener("click", () => {
  const input = document.getElementById("customAmount");
  const amount = Number(input.value);

  if (!Number.isInteger(amount) || amount <= 0 || amount > 5000) {
    showFeedback("Digite um valor entre 1 e 5.000 ml.", true);
    return;
  }

  addWater(amount);
  input.value = "";
});

document.getElementById("customAmount").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    document.getElementById("addCustom").click();
  }
});

// PERSONALIZAR META
document.getElementById("saveGoal").addEventListener("click", () => {
  const input = document.getElementById("goalInput");
  const newGoal = Number(input.value);

  if (!Number.isInteger(newGoal) || newGoal <= 0 || newGoal > 10000) {
    showFeedback("Escolha uma meta entre 1 e 10.000 ml.", true);
    return;
  }

  data.goal = newGoal;

  saveData();
  updateDashboard();

  showFeedback("Meta atualizada com sucesso!");
});

// DESFAZER ÚLTIMO REGISTRO
document.getElementById("undoLast").addEventListener("click", () => {
  const today = getToday();

  if (today.records.length === 0) {
    showFeedback("Não existem registros para desfazer.", true);
    return;
  }

  const lastRecord = today.records.pop();

  today.total = Math.max(0, today.total - lastRecord.amount);

  saveData();
  updateDashboard();

  showFeedback(`${formatNumber(lastRecord.amount)} ml removidos.`);
});

// ATUALIZAR PAINEL
function updateDashboard() {
  const today = getToday();

  const consumed = today.total;
  const goal = data.goal;
  const remaining = Math.max(0, goal - consumed);
  const percentage = Math.round((consumed / goal) * 100);

  document.getElementById("consumed").textContent =
    formatNumber(consumed);

  document.getElementById("goalDisplay").textContent =
    `${formatNumber(goal)} ml`;

  document.getElementById("percentage").textContent =
    `${percentage}%`;

  document.getElementById("remaining").textContent =
    remaining > 0
      ? `Faltam ${formatNumber(remaining)} ml`
      : "Meta alcançada!";

  document.getElementById("progressFill").style.width =
    `${Math.min(100, percentage)}%`;

  document.getElementById("waterCircle").style.background =
    `conic-gradient(#36c5ed ${Math.min(percentage, 100) * 3.6}deg, #20394c 0deg)`;

  document.getElementById("progressCaption").textContent =
    percentage >= 100
      ? "Você atingiu sua meta de hoje!"
      : percentage >= 75
        ? "Você está quase lá!"
        : percentage >= 40
          ? "Bom progresso! Continue registrando."
          : consumed > 0
            ? "Você já começou. Continue no seu ritmo!"
            : "Vamos começar seu dia!";

  document.getElementById("recordCount").textContent =
    today.records.length;

  document.getElementById("goalInput").value = goal;

  // MOSTRAR PESO DO PERFIL
  document.getElementById("profileWeight").textContent =
    `${String(data.weight).replace(".", ",")} kg`;

  updateWeeklyChart();
}

// HISTÓRICO SEMANAL
function updateWeeklyChart() {
  const chart = document.getElementById("weeklyChart");

  const dates = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const key = getTodayKey(date);

    dates.push({
      key,
      day: date.toLocaleDateString("pt-BR", {
        weekday: "short"
      }).replace(".", ""),
      total: data.days[key]?.total || 0,
      isToday: i === 0
    });
  }

  const maxValue = Math.max(
    data.goal,
    ...dates.map(date => date.total),
    1
  );

  chart.innerHTML = dates.map(date => {
    const height = Math.max(
      date.total > 0 ? 3 : 0,
      (date.total / maxValue) * 100
    );

    return `
      <div class="chart-column">
        <div class="bar-wrapper">
          <div
            class="bar ${date.isToday ? "today" : ""}"
            style="height: ${height}%"
            title="${formatNumber(date.total)} ml"
          ></div>
        </div>
        <span class="chart-day">${date.day}</span>
      </div>
    `;
  }).join("");

  const total = dates.reduce((sum, date) => sum + date.total, 0);
  const average = Math.round(total / 7);

  document.getElementById("weeklyAverage").textContent =
    `Média: ${formatNumber(average)} ml`;
}

// DATA DO CABEÇALHO
function updateDate() {
  const date = new Date();
  const formatted = formatDate(date);

  document.getElementById("currentDate").textContent =
    formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

// INICIALIZAÇÃO
function initializeApp() {
  saveData();

  if (data.weight) {
    showDashboard();
  } else {
    showWelcome();
  }
}

initializeApp();

// DETECTAR MUDANÇA DE DIA
let currentDay = getTodayKey();

setInterval(() => {
  const newDay = getTodayKey();

  if (newDay !== currentDay) {
    currentDay = newDay;

    if (data.weight) {
      updateDate();
      updateDashboard();
      saveData();
    }
  }
}, 30000);