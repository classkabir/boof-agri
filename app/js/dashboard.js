(() => {
  console.log("BOOF Agri DASHBOARD LOADED");

  const client = window.WHEATPI_AUTH;
  const dashboard = document.getElementById("dashboard");

  let currentUser = null;
  let requestId = 0;

  const $ = id => document.getElementById(id);
  const translate = key => typeof t === "function" ? t(key) : key;

  function number(value) {
    const lang = localStorage.getItem("wheatpi_language") || "fa";
    return Number(value || 0).toLocaleString(
      lang === "en" ? "en-US" : "fa-IR"
    );
  }

  function money(value) {
    return `${number(value)} ${translate("toman")}`;
  }

  function clearDashboard(message) {
    if (!dashboard) return;

    dashboard.innerHTML = `
      <h3 class="dashboard-heading">
        ${translate("dashboardTitle")}
      </h3>
      <p>${message}</p>
    `;
  }

  async function updateDashboard() {
    if (!dashboard) return;

    const thisRequest = ++requestId;

    if (!client || !currentUser) {
      clearDashboard(translate("loginFirst"));
      return;
    }

    clearDashboard(translate("loading"));

    try {
      const userId = currentUser.id;

      const [orchardResult, operationResult, financeResult] =
        await Promise.all([
          client
            .from("orchards")
            .select("id, trees")
            .eq("user_id", userId),

          client
            .from("operations")
            .select("id, type")
            .eq("user_id", userId),

          client
            .from("finance")
            .select("id, type, amount")
            .eq("user_id", userId)
        ]);

      if (thisRequest !== requestId) return;

      if (orchardResult.error) throw orchardResult.error;
      if (operationResult.error) throw operationResult.error;
      if (financeResult.error) throw financeResult.error;

      if (!currentUser || currentUser.id !== userId) return;

      const orchards = orchardResult.data || [];
      const operations = operationResult.data || [];
      const finance = financeResult.data || [];

      const totalTrees = orchards.reduce(
        (sum, item) => sum + (Number(item.trees) || 0),
        0
      );

      const irrigation = operations.filter(
        item => item.type === "آبیاری"
      ).length;

      const fertilizer = operations.filter(
        item => item.type === "کوددهی"
      ).length;

      const spraying = operations.filter(
        item => item.type === "سم‌پاشی"
      ).length;

      const income = finance
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

      const expense = finance
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

      const profit = income - expense;

      const cards = [
        ["🌳", "orchardCount", orchards.length],
        ["🌱", "treesCount", totalTrees],
        ["📋", "operationCount", operations.length],
        ["💧", "irrigationCount", irrigation],
        ["🌿", "fertilizerCount", fertilizer],
        ["🧪", "sprayingCount", spraying],
        ["💰", "totalIncome", money(income)],
        ["💸", "totalExpense", money(expense)],
        ["📈", "netProfit", money(profit), profit >= 0]
      ];

      dashboard.innerHTML = `
        <h3 class="dashboard-heading">
          ${translate("dashboardTitle")}
        </h3>
        <div class="dashboard-grid">
          ${cards.map(([icon, key, value, positive]) => `
            <div class="dashboard-stat">
              <div class="dashboard-stat-icon">${icon}</div>
              <div class="dashboard-stat-label">${translate(key)}</div>
              <div class="dashboard-stat-value"
                ${key === "netProfit"
                  ? `style="color:${positive ? "#91e69d" : "#ff8b8b"}"`
                  : ""}>
                ${value}
              </div>
            </div>
          `).join("")}
        </div>
      `;
    } catch (error) {
      if (thisRequest !== requestId) return;

      console.error("BOOF Agri DASHBOARD ERROR:", error);
      clearDashboard(
        "خطا در دریافت آمار: " + (error.message || "Unknown error")
      );
    }
  }

  async function initializeDashboard() {
    if (!client) {
      clearDashboard(translate("supabaseUnavailable"));
      return;
    }

    const { data, error } = await client.auth.getSession();

    if (error) {
      console.error("DASHBOARD SESSION ERROR:", error);
      clearDashboard(error.message);
      return;
    }

    currentUser = data.session?.user || null;
    await updateDashboard();

    client.auth.onAuthStateChange((event, session) => {
      currentUser = session?.user || null;
      updateDashboard();
    });
  }

  window.addEventListener("languageChanged", updateDashboard);

  if (window.BOOF_DATA) {
    window.BOOF_DATA.onChange(detail => {
      console.log("BOOF LIVE DATA UPDATE:", detail);
      updateDashboard();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeDashboard);
  } else {
    initializeDashboard();
  }
})();
