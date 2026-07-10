// STORAGE KEYS
const STORAGE_KEY_TRIPS = "tbeplanner_trips";
const STORAGE_KEY_GENERAL = "tbeplanner_general";

// DATA MODELS

// Start with NO demo data; load from storage if exists
let trips = [];

// General household / non-travel expenses
let generalBudget = 0;
const generalExpenses = [];
let generalCurrency = "EUR";

// Static demo currency rates (base: EUR)
const currencyRates = {
  EUR: 1,
  USD: 1.1,
  INR: 90,
  GBP: 0.85,
  JPY: 165,
  KWD: 0.357 // static demo rate for Kuwaiti Dinar
};

// DOM ELEMENTS

// Nav + views
const navButtons = document.querySelectorAll(".nav-btn");
const views = document.querySelectorAll(".view");

const homeView = document.getElementById("homeView");
const travelView = document.getElementById("travelView");
const expensesView = document.getElementById("expensesView");
const converterView = document.getElementById("converterView");

// Home mode buttons + clear all
const modeButtons = document.querySelectorAll(".go-view");
const clearAllDataBtn = document.getElementById("clearAllDataBtn");

// Travel elements
const travelTripsList = document.getElementById("travelTripsList");
const travelHome = document.getElementById("travelHome");
const travelDetail = document.getElementById("travelDetail");
const backToTravelHomeBtn = document.getElementById("backToTravelHome");

const travelDetailName = document.getElementById("travelDetailName");
const travelDetailMeta = document.getElementById("travelDetailMeta");
const travelDetailBudgetText = document.getElementById("travelDetailBudgetText");
const travelDetailBudgetProgress = document.getElementById("travelDetailBudgetProgress");
const travelDetailNotes = document.getElementById("travelDetailNotes");
const tripExpenseForm = document.getElementById("tripExpenseForm");
const tripExpenseList = document.getElementById("tripExpenseList");

const openNewTripModalBtn = document.getElementById("openNewTripModal");
const newTripModal = document.getElementById("newTripModal");
const newTripForm = document.getElementById("newTripForm");
const cancelNewTripBtn = document.getElementById("cancelNewTrip");

// General expense tracker elements
const generalBudgetInput = document.getElementById("generalBudgetInput");
const generalCurrencySelect = document.getElementById("generalCurrencySelect");
const setGeneralBudgetBtn = document.getElementById("setGeneralBudgetBtn");
const generalBudgetText = document.getElementById("generalBudgetText");
const generalBudgetProgress = document.getElementById("generalBudgetProgress");
const generalExpenseForm = document.getElementById("generalExpenseForm");
const generalExpenseList = document.getElementById("generalExpenseList");

// Currency converter elements
const currencyForm = document.getElementById("currencyForm");
const convAmount = document.getElementById("convAmount");
const convFrom = document.getElementById("convFrom");
const convTo = document.getElementById("convTo");
const convResult = document.getElementById("convResult");

let selectedTripId = null;

// HELPERS 

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function getTripById(id) {
  return trips.find((t) => t.id === id);
}

function getTripTotalSpent(trip) {
  return trip.expenses.reduce((sum, exp) => sum + exp.amount, 0);
}

function getGeneralTotalSpent() {
  return generalExpenses.reduce((sum, exp) => sum + exp.amount, 0);
}

function formatCurrency(amount, currency) {
  const c = currency || "EUR";
  return `${amount.toFixed(2)} ${c}`;
}

function convertAmount(amount, fromCurrency, toCurrency) {
  if (!fromCurrency) fromCurrency = "EUR";
  if (!toCurrency) toCurrency = "EUR";
  if (fromCurrency === toCurrency) return amount;

  const fromRate = currencyRates[fromCurrency] || 1;
  const toRate = currencyRates[toCurrency] || 1;
  const amountInEur = amount / fromRate;
  return amountInEur * toRate;
}

// LOCAL STORAGE HELPERS

function loadFromStorage() {
  try {
    const storedTrips = localStorage.getItem(STORAGE_KEY_TRIPS);
    if (storedTrips) {
      const parsedTrips = JSON.parse(storedTrips);
      if (Array.isArray(parsedTrips)) {
        trips = parsedTrips;
        // Ensure old data has currency
        trips.forEach((t) => {
          if (!t.currency) t.currency = "EUR";
          if (!Array.isArray(t.expenses)) t.expenses = [];
        });
      }
    }
  } catch (err) {
    console.error("Failed to load trips from storage:", err);
  }

  try {
    const storedGeneral = localStorage.getItem(STORAGE_KEY_GENERAL);
    if (storedGeneral) {
      const parsed = JSON.parse(storedGeneral);
      if (parsed && typeof parsed === "object") {
        generalBudget = typeof parsed.budget === "number" ? parsed.budget : 0;
        generalCurrency = parsed.currency || "EUR";
        generalExpenses.length = 0;
        if (Array.isArray(parsed.expenses)) {
          generalExpenses.push(...parsed.expenses);
        }
      }
    }
  } catch (err) {
    console.error("Failed to load general data from storage:", err);
  }
}

function saveTripsToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY_TRIPS, JSON.stringify(trips));
  } catch (err) {
    console.error("Failed to save trips to storage:", err);
  }
}

function saveGeneralToStorage() {
  try {
    localStorage.setItem(
      STORAGE_KEY_GENERAL,
      JSON.stringify({
        budget: generalBudget,
        currency: generalCurrency,
        expenses: generalExpenses
      })
    );
  } catch (err) {
    console.error("Failed to save general data to storage:", err);
  }
}

function clearAllData() {
  try {
    localStorage.removeItem(STORAGE_KEY_TRIPS);
    localStorage.removeItem(STORAGE_KEY_GENERAL);
  } catch (err) {
    console.error("Failed to clear local storage:", err);
  }

  trips = [];
  generalBudget = 0;
  generalCurrency = "EUR";
  generalExpenses.length = 0;
  selectedTripId = null;

  travelDetail.classList.add("hidden");
  travelHome.classList.remove("hidden");
  if (generalCurrencySelect) generalCurrencySelect.value = "EUR";
  setActiveNav("homeView");

  renderTrips();
  renderGeneralBudget();
  renderGeneralExpenses();
}

// VIEW SWITCHING 

function setActiveNav(targetViewId) {
  views.forEach((view) => {
    if (view.id === targetViewId) {
      view.classList.remove("hidden");
    } else {
      view.classList.add("hidden");
    }
  });

  navButtons.forEach((btn) => {
    if (btn.dataset.view === targetViewId) {
      btn.classList.add("nav-active");
    } else {
      btn.classList.remove("nav-active");
    }
  });
}

// Top nav click
navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const viewId = btn.dataset.view;
    setActiveNav(viewId);
  });
});

// "Go to" buttons on home
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.target;
    setActiveNav(target);
  });
});

// Clear all data button
clearAllDataBtn.addEventListener("click", () => {
  const ok = window.confirm(
    "Are you sure you want to delete ALL trips and expenses? This cannot be undone."
  );
  if (!ok) return;
  clearAllData();
});

// TRAVEL: RENDER TRIPS

function renderTrips() {
  travelTripsList.innerHTML = "";

  if (!trips.length) {
    travelTripsList.innerHTML = `<p class="small-note">No trips yet. Use "New Trip" to create one.</p>`;
    return;
  }

  trips.forEach((trip) => {
    const spent = getTripTotalSpent(trip);
    const pct = trip.budget > 0 ? Math.min((spent / trip.budget) * 100, 100) : 0;

    const card = document.createElement("article");
    card.className = "trip-card";
    card.innerHTML = `
      <h3>${trip.name}</h3>
      <p class="trip-dates">${formatDate(trip.startDate)} - ${formatDate(trip.endDate)}</p>
      <p class="trip-budget">
        Destination: ${trip.destination}<br>
        Budget: ${formatCurrency(trip.budget, trip.currency)} • Spent: ${formatCurrency(
      spent,
      trip.currency
    )}
      </p>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${pct}%;"></div>
      </div>
    `;

    card.addEventListener("click", () => {
      openTravelDetail(trip.id);
    });

    travelTripsList.appendChild(card);
  });
}

// TRAVEL: DETAIL VIEW

function openTravelDetail(tripId) {
  const trip = getTripById(tripId);
  if (!trip) return;
  selectedTripId = tripId;

  travelHome.classList.add("hidden");
  travelDetail.classList.remove("hidden");

  travelDetailName.textContent = trip.name;
  travelDetailMeta.textContent = `${trip.destination} • ${formatDate(
    trip.startDate
  )} - ${formatDate(trip.endDate)} • ${trip.currency}`;

  travelDetailNotes.value = trip.notes || "";

  renderTravelBudget(trip);
  renderTripExpenses(trip);
}

function renderTravelBudget(trip) {
  const spent = getTripTotalSpent(trip);
  const remaining = trip.budget - spent;
  const pct = trip.budget > 0 ? Math.min((spent / trip.budget) * 100, 100) : 0;

  travelDetailBudgetText.textContent = `Budget: ${formatCurrency(
    trip.budget,
    trip.currency
  )} • Spent: ${formatCurrency(spent, trip.currency)} • Remaining: ${formatCurrency(
    remaining,
    trip.currency
  )}`;

  travelDetailBudgetProgress.style.width = `${pct}%`;
}

function renderTripExpenses(trip) {
  tripExpenseList.innerHTML = "";

  if (!trip.expenses.length) {
    tripExpenseList.innerHTML = `<li class="expense-item"><span class="meta">No expenses yet.</span></li>`;
    return;
  }

  trip.expenses.forEach((exp) => {
    const li = document.createElement("li");
    li.className = "expense-item";
    li.innerHTML = `
      <span class="label">${exp.label}</span>
      <span class="meta">${formatCurrency(exp.amount, trip.currency)} • ${
      exp.date ? formatDate(exp.date) : "No date"
    }</span>
    `;
    tripExpenseList.appendChild(li);
  });
}

// Back from detail
backToTravelHomeBtn.addEventListener("click", () => {
  selectedTripId = null;
  travelDetail.classList.add("hidden");
  travelHome.classList.remove("hidden");
});

// Notes save on blur
travelDetailNotes.addEventListener("blur", () => {
  if (!selectedTripId) return;
  const trip = getTripById(selectedTripId);
  if (!trip) return;
  trip.notes = travelDetailNotes.value;
  saveTripsToStorage();
});

// Add trip expense
tripExpenseForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!selectedTripId) return;
  const trip = getTripById(selectedTripId);
  if (!trip) return;

  const formData = new FormData(tripExpenseForm);
  const label = formData.get("label");
  const amount = Number(formData.get("amount"));
  const date = formData.get("date") || "";

  if (!label || Number.isNaN(amount)) return;

  trip.expenses.push({
    id: Date.now(),
    label,
    amount,
    date
  });

  tripExpenseForm.reset();

  renderTravelBudget(trip);
  renderTripExpenses(trip);
  renderTrips();
  saveTripsToStorage();
});

// TRAVEL: NEW TRIP 

openNewTripModalBtn.addEventListener("click", () => {
  newTripModal.classList.remove("hidden");
});

cancelNewTripBtn.addEventListener("click", () => {
  newTripModal.classList.add("hidden");
  newTripForm.reset();
});

newTripForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const formData = new FormData(newTripForm);
  const name = formData.get("name");
  const destination = formData.get("destination");
  const startDate = formData.get("startDate");
  const endDate = formData.get("endDate");
  const budget = Number(formData.get("budget"));
  const currency = formData.get("currency") || "EUR";

  if (!name || !destination || Number.isNaN(budget)) return;

  const newTrip = {
    id: Date.now(),
    name,
    destination,
    startDate,
    endDate,
    budget,
    currency,
    expenses: [],
    notes: ""
  };

  trips.push(newTrip);
  newTripForm.reset();
  newTripModal.classList.add("hidden");
  renderTrips();
  saveTripsToStorage();
});

// GENERAL EXPENSE TRACKER

function renderGeneralBudget() {
  const spent = getGeneralTotalSpent();
  const remaining = generalBudget - spent;
  const pct = generalBudget > 0 ? Math.min((spent / generalBudget) * 100, 100) : 0;

  generalBudgetText.textContent = `Budget: ${formatCurrency(
    generalBudget,
    generalCurrency
  )} • Spent: ${formatCurrency(spent, generalCurrency)} • Remaining: ${formatCurrency(
    remaining,
    generalCurrency
  )}`;

  generalBudgetProgress.style.width = `${pct}%`;
}

function renderGeneralExpenses() {
  generalExpenseList.innerHTML = "";

  if (!generalExpenses.length) {
    generalExpenseList.innerHTML = `<li class="expense-item"><span class="meta">No expenses yet.</span></li>`;
    return;
  }

  generalExpenses.forEach((exp) => {
    const li = document.createElement("li");
    li.className = "expense-item";
    li.innerHTML = `
      <span class="label">${exp.label} (${exp.category})</span>
      <span class="meta">${formatCurrency(exp.amount, generalCurrency)} • ${
      exp.date ? formatDate(exp.date) : "No date"
    }</span>
    `;
    generalExpenseList.appendChild(li);
  });
}

setGeneralBudgetBtn.addEventListener("click", () => {
  const oldCurrency = generalCurrency;
  const newCurrency = generalCurrencySelect.value || "EUR";

  // Convert existing budget & expenses if currency changed
  if (oldCurrency !== newCurrency) {
    generalBudget = convertAmount(generalBudget, oldCurrency, newCurrency);
    generalExpenses.forEach((exp) => {
      exp.amount = convertAmount(exp.amount, oldCurrency, newCurrency);
    });
    generalCurrency = newCurrency;
  }

  const val = Number(generalBudgetInput.value);
  if (!Number.isNaN(val) && val >= 0) {
    generalBudget = val;
  }

  renderGeneralBudget();
  renderGeneralExpenses();
  saveGeneralToStorage();
});

generalExpenseForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const formData = new FormData(generalExpenseForm);
  const label = formData.get("label");
  const category = formData.get("category");
  const amount = Number(formData.get("amount"));
  const date = formData.get("date") || "";

  if (!label || Number.isNaN(amount)) return;

  generalExpenses.push({
    id: Date.now(),
    label,
    category,
    amount,
    date
  });

  generalExpenseForm.reset();
  renderGeneralBudget();
  renderGeneralExpenses();
  saveGeneralToStorage();
});

// CURRENCY CONVERTER

currencyForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const amount = Number(convAmount.value);
  const from = convFrom.value;
  const to = convTo.value;

  if (Number.isNaN(amount) || amount < 0) {
    convResult.textContent = "Please enter a valid amount.";
    return;
  }

  const fromRate = currencyRates[from];
  const toRate = currencyRates[to];

  if (!fromRate || !toRate) {
    convResult.textContent = "Unsupported currency selected.";
    return;
  }

  const amountInEur = amount / fromRate;
  const converted = amountInEur * toRate;

  convResult.textContent = `${amount.toFixed(2)} ${from} ≈ ${converted.toFixed(
    2
  )} ${to}`;
});

// INIT 

document.addEventListener("DOMContentLoaded", () => {
  loadFromStorage();
  if (generalCurrencySelect) {
    generalCurrencySelect.value = generalCurrency;
  }
  renderTrips();
  renderGeneralBudget();
  renderGeneralExpenses();
  setActiveNav("homeView");
});

