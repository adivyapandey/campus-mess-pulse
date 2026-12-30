const API_BASE = "https://4gsr5bggivggfnrmd7ib5gv26e0ntohe.lambda-url.ap-southeast-2.on.aws";

// Demo Admin credentials (change if needed)
const ADMIN_USER = "admin";
const ADMIN_PASS = "mess2026";

let isAdmin = sessionStorage.getItem("messpulse_admin") === "true";
let lastDashboardData = null;
let trendChart = null;
let donutChart = null;

const WEEKLY_MENU = {
  Monday: {
    Breakfast: "Poha, Aloo Paratha, Chai, Milk, Fruit",
    Lunch: "Rajma Chawal, Roti, Boondi Raita, Salad",
    Snacks: "Samosa, Imli Chutney, Tea",
    Dinner: "Mix Veg, Dal Tadka, Rice, Roti, Salad"
  },
  Tuesday: {
    Breakfast: "Idli Sambhar, Coconut Chutney, Chai, Milk",
    Lunch: "Chole, Jeera Rice, Puri, Onion Salad",
    Snacks: "Veg Patties, Tea",
    Dinner: "Palak Paneer, Dal Fry, Rice, Roti, Kheer"
  },
  Wednesday: {
    Breakfast: "Aloo Sandwich, Kala Chana, Boiled Egg, Tea, Milk, Cornflakes, Fruit",
    Lunch: "Kadhi Pakodi, Dum Aloo, Rice, Roti, Salad, Mirch",
    Snacks: "Bread Roll, Tea",
    Dinner: "Arhar Dal, Aloo Phool Gobhi, Rice, Roti, Salad"
  },
  Thursday: {
    Breakfast: "Upma, Bread Butter, Chai, Milk, Fruit",
    Lunch: "Aloo Matar, Dal Makhani, Rice, Roti, Papad",
    Snacks: "Maggi, Tea",
    Dinner: "Paneer Butter Masala, Jeera Rice, Roti, Salad"
  },
  Friday: {
    Breakfast: "Pav Bhaji, Chai, Milk, Banana",
    Lunch: "Kadi Chawal, Aloo Jeera, Roti, Salad",
    Snacks: "Aloo Tikki, Tea",
    Dinner: "Egg Curry / Matar Paneer, Dal, Rice, Roti"
  },
  Saturday: {
    Breakfast: "Chole Bhature, Chai, Curd",
    Lunch: "Khichdi, Aloo Chokha, Papad, Pickle",
    Snacks: "Biscuits, Coffee / Tea",
    Dinner: "Soyabean Curry, Dal Tadka, Rice, Roti, Gulab Jamun"
  },
  Sunday: {
    Breakfast: "Masala Dosa, Sambhar, Chutney, Chai",
    Lunch: "Veg Biryani, Raita, Mirch Ka Salan",
    Snacks: "Spring Roll, Tea",
    Dinner: "Shahi Paneer, Dal Fry, Naan / Roti, Rice"
  }
};

function getTodayName() {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[new Date().getDay()];
}

function renderMenu(day) {
  const menu = WEEKLY_MENU[day] || WEEKLY_MENU.Monday;
  document.getElementById("menu-heading").textContent = `${day}'s Hostel Mess Menu`;
  document.getElementById("day-select").value = day;
  const grid = document.getElementById("menu-grid");
  grid.innerHTML = Object.entries(menu)
    .map(
      ([meal, items]) => `
      <div class="menu-item">
        <div class="menu-item-top">
          <h4>${meal}</h4>
          <button class="rate-chip" onclick="openFeedbackModal('${day}', '${meal}')">Rate</button>
        </div>
        <p>${items}</p>
      </div>`
    )
    .join("");
}

function updateAdminUI() {
  const badge = document.getElementById("admin-status-badge");
  const navBtn = document.getElementById("admin-nav-btn");
  if (isAdmin) {
    badge.classList.remove("hidden");
    navBtn.textContent = "Admin Active";
  } else {
    badge.classList.add("hidden");
    navBtn.textContent = "Admin Access";
  }
  if (lastDashboardData) {
    renderFeedbackList(lastDashboardData.items || []);
  }
}

function renderFeedbackList(items) {
  const listEl = document.getElementById("feedback-list");
  document.getElementById("feedback-count-pill").textContent = `${items.length} entries`;

  if (!items.length) {
    listEl.innerHTML = `<p class="muted-text">No feedback submitted yet.</p>`;
    return;
  }

  listEl.innerHTML = items
    .map((item) => {
      const isGood = Number(item.rating) >= 4;
      const isResolved = item.status === "Resolved";

      let actionHtml = "";
      if (isResolved) {
        actionHtml = `<span class="status-badge status-resolved">Resolved</span>`;
      } else if (isAdmin) {
        actionHtml = `<button class="btn-resolve" onclick="resolveFeedback('${item.id}')">Resolve</button>`;
      } else {
        actionHtml = `<span class="status-badge status-open">Open</span>`;
      }

      return `
        <div class="feedback-item">
          <div>
            <div class="fb-meta">
              <span class="dot ${isGood ? "dot-good" : "dot-bad"}"></span>
              <strong>${item.mealType || "Meal"}</strong> · ${item.day || "Today"} · ${item.rating}/5
              <span class="tag-pill ${isGood ? "good" : ""}">${item.tag || "General"}</span>
            </div>
            <div class="fb-comment">${item.comment || ""}</div>
          </div>
          ${actionHtml}
        </div>`;
    })
    .join("");
}

function renderCharts(data) {
  const mealOrder = ["Breakfast", "Lunch", "Snacks", "Dinner"];
  const mealValues = mealOrder.map((m) => (data.mealAvg && data.mealAvg[m] ? data.mealAvg[m] : 0));

  const trendCtx = document.getElementById("mealTrendChart").getContext("2d");
  if (trendChart) trendChart.destroy();
  trendChart = new Chart(trendCtx, {
    type: "line",
    data: {
      labels: mealOrder,
      datasets: [
        {
          label: "Avg Rating",
          data: mealValues,
          borderColor: "#1d4635",
          backgroundColor: "rgba(29, 70, 53, 0.12)",
          fill: true,
          tension: 0.35,
          pointRadius: 5,
          pointBackgroundColor: "#1d4635"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { min: 0, max: 5 }
      },
      plugins: { legend: { display: false } }
    }
  });

  const tagCounts = data.tagCounts || {};
  const tagLabels = Object.keys(tagCounts);
  const tagVals = Object.values(tagCounts);

  const donutCtx = document.getElementById("issueDonutChart").getContext("2d");
  if (donutChart) donutChart.destroy();
  donutChart = new Chart(donutCtx, {
    type: "doughnut",
    data: {
      labels: tagLabels,
      datasets: [
        {
          data: tagVals,
          backgroundColor: ["#1d4635", "#d45d31", "#6c8778", "#9ea99f", "#c98b55"]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" }
      }
    }
  });
}

async function loadDashboard() {
  const statusEl = document.getElementById("sync-status");
  try {
    const res = await fetch(`${API_BASE}/dashboard`);
    if (!res.ok) throw new Error("API error");
    const data = await res.json();
    lastDashboardData = data;

    document.getElementById("kpi-avg").textContent = data.avgRating ?? "0";
    document.getElementById("kpi-total").textContent = data.total ?? "0";
    document.getElementById("kpi-issue").textContent = data.topIssue || "None";
    document.getElementById("kpi-resolved").textContent = data.resolvedCount ?? "0";

    const timeStr = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" });
    statusEl.textContent = `Live data from DynamoDB · Updated ${timeStr}`;

    renderFeedbackList(data.items || []);
    renderCharts(data);
  } catch (err) {
    statusEl.textContent = "Could not connect to AWS Lambda. Check CORS or Function URL.";
    document.getElementById("feedback-list").innerHTML = `<p class="muted-text">Unable to load feedback right now.</p>`;
  }
}

async function resolveFeedback(id) {
  if (!isAdmin) return;
  try {
    const res = await fetch(`${API_BASE}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id })
    });
    if (res.ok) {
      await loadDashboard();
    }
  } catch (err) {
    alert("Could not resolve feedback.");
  }
}

async function generateSummary() {
  const btn = document.getElementById("ai-summary-btn");
  const textEl = document.getElementById("ai-summary-text");
  btn.disabled = true;
  btn.textContent = "Generating...";
  try {
    const res = await fetch(`${API_BASE}/ai-summary`);
    const data = await res.json();
    textEl.textContent = data.summary || "No summary available right now.";
    btn.textContent = "Refresh AI Summary";
  } catch (err) {
    textEl.textContent = "Could not reach AI summary endpoint.";
    btn.textContent = "Generate AI Summary";
  } finally {
    btn.disabled = false;
  }
}

function openFeedbackModal(day, meal) {
  if (day) document.getElementById("fb-day").value = day;
  if (meal) document.getElementById("fb-meal").value = meal;
  document.getElementById("feedback-modal").classList.remove("hidden");
}

function closeFeedbackModal() {
  document.getElementById("feedback-modal").classList.add("hidden");
}

function openAdminModal() {
  document.getElementById("admin-error").classList.add("hidden");
  document.getElementById("admin-modal").classList.remove("hidden");
}

function closeAdminModal() {
  document.getElementById("admin-modal").classList.add("hidden");
}

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  const today = getTodayName();
  document.getElementById("sidebar-day-label").textContent = `${today}'s menu active`;
  renderMenu(today);
  updateAdminUI();
  loadDashboard();

  document.getElementById("day-select").addEventListener("change", (e) => renderMenu(e.target.value));
  document.getElementById("refresh-btn").addEventListener("click", loadDashboard);
  document.getElementById("ai-summary-btn").addEventListener("click", generateSummary);

  document.getElementById("open-modal-btn").addEventListener("click", () => openFeedbackModal(today, "Lunch"));
  document.getElementById("hero-submit-btn").addEventListener("click", () => openFeedbackModal(today, "Lunch"));
  document.getElementById("close-modal-btn").addEventListener("click", closeFeedbackModal);

  document.getElementById("admin-nav-btn").addEventListener("click", () => {
    if (!isAdmin) openAdminModal();
  });
  document.getElementById("close-admin-btn").addEventListener("click", closeAdminModal);

  document.getElementById("logout-btn").addEventListener("click", () => {
    isAdmin = false;
    sessionStorage.removeItem("messpulse_admin");
    updateAdminUI();
  });

  document.getElementById("admin-login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const u = document.getElementById("admin-user").value.trim();
    const p = document.getElementById("admin-pass").value.trim();
    if (u === ADMIN_USER && p === ADMIN_PASS) {
      isAdmin = true;
      sessionStorage.setItem("messpulse_admin", "true");
      closeAdminModal();
      e.target.reset();
      updateAdminUI();
    } else {
      document.getElementById("admin-error").classList.remove("hidden");
    }
  });

  document.getElementById("feedback-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("submit-fb-btn");
    btn.disabled = true;
    btn.textContent = "Submitting...";

    const payload = {
      day: document.getElementById("fb-day").value,
      mealType: document.getElementById("fb-meal").value,
      rating: Number(document.getElementById("fb-rating").value),
      tag: document.getElementById("fb-tag").value,
      comment: document.getElementById("fb-comment").value.trim()
    };

    try {
      const res = await fetch(`${API_BASE}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        closeFeedbackModal();
        e.target.reset();
        await loadDashboard();
      }
    } catch (err) {
      alert("Submission failed.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Submit Feedback";
    }
  });
});