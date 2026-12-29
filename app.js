const API_BASE = "https://4gsr5bggivggfnrmd7ib5gv26e0ntohe.lambda-url.ap-southeast-2.on.aws";

const WEEKLY_MENU = {
  Monday: {
    Breakfast: "Aloo Sandwich, Poha, Tea, Meetha Daliya, Ketchup, Fruit",
    Lunch: "Rajma, Aloo Beans, Rice, Roti, Salad, Boondi Raita",
    Snacks: "Samosa, Green Chatni, Imli Chatni, Tea",
    Dinner: "Arhar Dal, Mix Veg, Rice, Roti, Salad"
  },
  Tuesday: {
    Breakfast: "Aloo Pyaz Paratha, Bread Butter, Achar, Dahi, Tea, Fruit, Ketchup",
    Lunch: "Chhole, Aloo Patta Gobhi Matar, Rice, Roti, Salad, Boondi Raita",
    Snacks: "Chowmein with Extra Veggies, Tea, Ketchup",
    Dinner: "Palak Paneer, Dal Makhani, Rice, Roti, Salad, Custard"
  },
  Wednesday: {
    Breakfast: "Aloo Sandwich, Kala Chana, Boiled Egg, Tea, Milk, Cornflakes, Fruit",
    Lunch: "Kadhi Pakodi, Dum Aloo, Rice, Roti, Salad, Mirch",
    Snacks: "Bread Roll, Tea",
    Dinner: "Arhar Dal, Aloo Phool Gobhi, Rice, Roti, Salad"
  },
  Thursday: {
    Breakfast: "Methi Paratha, Aloo Sabzi, Bread Butter, Cornflakes, Achar, Tea, Milk, Fruit",
    Lunch: "Kali Masoor, Aloo Baingan, Rice, Roti, Salad, Mix Raita",
    Snacks: "Patties/Burger, Ketchup, Tea",
    Dinner: "Chhole Masala, Aloo Matar, Puri, Roti, Rice, Salad, Gulab Jamun"
  },
  Friday: {
    Breakfast: "Aloo Sandwich, Upma, Boiled Egg, Tea, Milk, Cornflakes, Ketchup, Fruit",
    Lunch: "Arhar Dal, Mix Veg, Rice, Roti, Salad, Boondi Raita",
    Snacks: "Vada Sambhar / Fried Idli, Tea",
    Dinner: "Matar Paneer, Shahi Paneer, Dal Makhani, Rice, Tandoor Atta Roti, Dahi Bhalle, Salad"
  },
  Saturday: {
    Breakfast: "Aloo Gobhi Pyaz Paratha, Achar, Bread Butter, Dahi, Tea, Fruit, Ketchup",
    Lunch: "Dal-Kachodi, Aloo Tamatar, Rice, Roti, Salad, Mix Raita, Kheer",
    Snacks: "Macaroni/Pasta, Ketchup, Tea",
    Dinner: "Rajma, Methi Palak Saag, Rice, Roti, Salad"
  },
  Sunday: {
    Breakfast: "Chhole Bhature, Achar, Tea, Milk, Jalebi / Suji Halwa",
    Lunch: "Mix Dal, Aloo Tamatar Sabzi, Veg Biryani, Roti, Tomato Chatni, Salad, Boondi Raita",
    Snacks: "Stuffed Kulcha / Chhole Kulchhe, Tea, Ketchup",
    Dinner: "Arhar Dal, Egg Curry, Dum Aloo, Rice, Roti, Salad"
  }
};

let selectedRating = 4;
let mealTrendChart = null;
let issueDonutChart = null;

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const todayName = days[new Date().getDay()];

document.getElementById("day-selector").value = todayName;
document.getElementById("fb-day").value = todayName;
document.getElementById("sidebar-day").textContent = `${todayName}'s menu active`;

function renderMenu(day) {
  document.getElementById("menu-day-heading").textContent = `${day}'s Hostel Mess Menu`;
  const menu = WEEKLY_MENU[day] || WEEKLY_MENU.Monday;
  document.getElementById("menu-grid").innerHTML = Object.entries(menu)
    .map(([meal, items]) => `
      <div class="menu-card">
        <div class="menu-card-head">
          <strong>${meal}</strong>
          <button class="btn btn-outline btn-sm" onclick="openModal('${day}','${meal}')">Rate</button>
        </div>
        <p>${items}</p>
      </div>
    `)
    .join("");
}

function renderCharts(mealAvg, tagCounts) {
  // Area / Line Chart: Meal Rating Trend
  const mealOrder = ["Breakfast", "Lunch", "Snacks", "Dinner"];
  const mealValues = mealOrder.map(m => mealAvg[m] ?? 0);

  const trendCtx = document.getElementById("mealTrendChart").getContext("2d");
  if (mealTrendChart) mealTrendChart.destroy();
  mealTrendChart = new Chart(trendCtx, {
    type: "line",
    data: {
      labels: mealOrder,
      datasets: [{
        label: "Avg Rating",
        data: mealValues,
        borderColor: "#1F4D3A",
        backgroundColor: "rgba(31, 77, 58, 0.12)",
        borderWidth: 2.5,
        pointBackgroundColor: "#1F4D3A",
        pointRadius: 4,
        tension: 0.35,
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, max: 5, grid: { color: "#E6E9E0" } },
        x: { grid: { display: false } }
      }
    }
  });

  // Donut Chart: Issue Breakdown
  const labels = Object.keys(tagCounts);
  const values = Object.values(tagCounts);
  const donutCtx = document.getElementById("issueDonutChart").getContext("2d");
  if (issueDonutChart) issueDonutChart.destroy();
  issueDonutChart = new Chart(donutCtx, {
    type: "doughnut",
    data: {
      labels: labels.length ? labels : ["No data"],
      datasets: [{
        data: values.length ? values : [1],
        backgroundColor: ["#1F4D3A", "#D9542B", "#6A8B74", "#C8A96E", "#8FA68E"],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "66%",
      plugins: {
        legend: { position: "bottom", labels: { boxWidth: 10, padding: 14, color: "#14201A" } }
      }
    }
  });
}

// Star rating buttons
document.querySelectorAll(".star-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    selectedRating = Number(btn.dataset.val);
    document.querySelectorAll(".star-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

function openModal(day, meal) {
  if (day) document.getElementById("fb-day").value = day;
  if (meal) document.getElementById("fb-meal").value = meal;
  document.getElementById("modal").classList.add("active");
}
function closeModal() {
  document.getElementById("modal").classList.remove("active");
}

async function loadDashboard() {
  try {
    const res = await fetch(`${API_BASE}/dashboard`);
    const data = await res.json();

    document.getElementById("kpi-avg").textContent = data.avgRating ?? "0.0";
    document.getElementById("kpi-total").textContent = data.total ?? 0;
    document.getElementById("kpi-top-issue").textContent = data.topIssue || "None";
    document.getElementById("kpi-resolved").textContent = data.resolvedCount ?? 0;
    document.getElementById("feed-count").textContent = `${data.total ?? 0} entries`;
    document.getElementById("last-updated").textContent =
      "Live data from DynamoDB · Updated " + new Date().toLocaleTimeString();

    const list = document.getElementById("feed-list");
    if (!data.items || data.items.length === 0) {
      list.innerHTML = `<p class="muted-text">No feedback yet. Submit the first one!</p>`;
    } else {
      list.innerHTML = data.items
        .map(item => {
          const isLow = Number(item.rating) <= 2;
          const isOpen = item.status !== "Resolved";
          return `
            <div class="feed-item">
              <div>
                <div class="feed-meta">
                  <span class="dot ${isLow ? "low" : ""}"></span>
                  <strong>${item.mealType}</strong>
                  <span>· ${item.day || ""}</span>
                  <span>· ${item.rating}/5</span>
                  <span class="badge ${isOpen ? "open" : ""}">${item.tag}</span>
                </div>
                <div class="feed-comment">${item.comment}</div>
              </div>
              <div>
                ${
                  isOpen
                    ? `<button class="btn btn-outline btn-sm" onclick="resolveItem('${item.id}')">Resolve</button>`
                    : `<span class="badge">Resolved</span>`
                }
              </div>
            </div>
          `;
        })
        .join("");
    }

    renderCharts(data.mealAvg || {}, data.tagCounts || {});
  } catch (err) {
    document.getElementById("last-updated").textContent =
      "Could not connect to AWS Lambda. Check CORS or Function URL.";
  }
}

async function submitFeedback() {
  const btn = document.getElementById("submit-btn");
  const comment = document.getElementById("fb-comment").value.trim();
  if (!comment) return alert("Please add a quick comment.");

  btn.disabled = true;
  btn.textContent = "Saving...";
  try {
    await fetch(`${API_BASE}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        day: document.getElementById("fb-day").value,
        mealType: document.getElementById("fb-meal").value,
        rating: selectedRating,
        tag: document.getElementById("fb-tag").value,
        comment
      })
    });
    document.getElementById("fb-comment").value = "";
    closeModal();
    loadDashboard();
  } catch (err) {
    alert("Error submitting feedback.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Submit Feedback";
  }
}

async function resolveItem(id) {
  await fetch(`${API_BASE}/resolve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id })
  });
  loadDashboard();
}

async function generateSummary() {
  const btn = document.getElementById("ai-btn");
  const txt = document.getElementById("ai-summary-text");
  btn.disabled = true;
  btn.textContent = "Analyzing with Bedrock...";
  try {
    const res = await fetch(`${API_BASE}/ai-summary`);
    const data = await res.json();
    txt.textContent = data.summary || "No summary available.";
  } catch (err) {
    txt.textContent = "Error fetching AI summary.";
  } finally {
    btn.disabled = false;
    btn.textContent = "Refresh AI Summary";
  }
}

renderMenu(todayName);
loadDashboard();