(() => {
  "use strict";

  const client = window.WHEATPI_AUTH;
  const $ = id => document.getElementById(id);
  const charts = {};
  let currentUser = null;
  let loading = false;
  let reloadRequested = false;

  const chartIds = {
    finance: ["financePieChart", "financeDoughnutChart"],
    operations: ["operationsPieChart", "operationsDoughnutChart"],
    orchards: ["orchardsPieChart", "orchardsDoughnutChart"],
    irrigation: ["irrigationPieChart", "irrigationDoughnutChart"]
  };

  const palette = () => {
    const css = getComputedStyle(document.documentElement);
    return [
      css.getPropertyValue("--green").trim() || "#388e3c",
      css.getPropertyValue("--gold").trim() || "#d4a72c",
      "#4b91c8", "#9b75bd", "#d17b55", "#65a89a",
      "#b6a04a", "#788b9c"
    ];
  };

  function showStatus(message) {
    const el = $("analyticsStatus");
    if (el) el.textContent = message;
  }

  function destroyChart(id) {
    if (charts[id]) {
      charts[id].destroy();
      delete charts[id];
    }
  }

  function renderChart(id, kind, labels, values) {
    const canvas = $(id);
    if (!canvas) return;

    destroyChart(id);

    const parent = canvas.parentElement;
    let empty = parent.querySelector(".analytics-empty");

    const valid = labels
      .map((label, index) => ({ label, value: Number(values[index]) }))
      .filter(item => Number.isFinite(item.value) && item.value > 0);

    if (!valid.length) {
      canvas.style.display = "none";
      if (!empty) {
        empty = document.createElement("p");
        empty.className = "analytics-empty";
        empty.textContent = "داده‌ای برای نمایش وجود ندارد";
        parent.appendChild(empty);
      }
      empty.hidden = false;
      return;
    }

    if (empty) empty.hidden = true;
    canvas.style.display = "block";

    const colors = palette();

    charts[id] = new Chart(canvas.getContext("2d"), {
      type: kind,
      data: {
        labels: valid.map(item => item.label),
        datasets: [{
          data: valid.map(item => item.value),
          backgroundColor: valid.map((_, index) => colors[index % colors.length]),
          borderColor: getComputedStyle(document.documentElement)
            .getPropertyValue("--surface").trim() || "#ffffff",
          borderWidth: 2,
          hoverOffset: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: { padding: 14, usePointStyle: true }
          },
          tooltip: {
            callbacks: {
              label(context) {
                return `${context.label}: ${new Intl.NumberFormat("fa-IR")
                  .format(context.parsed)}`;
              }
            }
          }
        }
      }
    });
  }

  function aggregate(rows, key, numericKey = null) {
    const totals = new Map();

    rows.forEach(row => {
      const rawLabel = row[key];
      const label = rawLabel == null || String(rawLabel).trim() === ""
        ? "نامشخص"
        : String(rawLabel);

      const value = numericKey
        ? Number(row[numericKey])
        : 1;

      if (!Number.isFinite(value) || value <= 0) return;
      totals.set(label, (totals.get(label) || 0) + value);
    });

    return {
      labels: [...totals.keys()],
      values: [...totals.values()]
    };
  }

  async function fetchRows(table, fields) {
    const { data, error } = await client
      .from(table)
      .select(fields)
      .eq("user_id", currentUser.id);

    if (error) throw new Error(`${table}: ${error.message}`);
    return data || [];
  }

  async function loadAnalytics() {
    if (!client || !currentUser) {
      showStatus("برای مشاهده آمار، ابتدا وارد حساب کاربری شوید.");
      return;
    }

    if (loading) {
      reloadRequested = true;
      return;
    }

    loading = true;
    showStatus("در حال دریافت اطلاعات واقعی...");

    try {
      const results = await Promise.all([
        fetchRows("finance", "type,amount"),
        fetchRows("operations", "type"),
        fetchRows("orchards", "product,area,trees"),
        fetchRows("irrigations", "method,water_unit,water_amount")
      ]);

      const [finance, operations, orchards, irrigations] = results;

      const income = finance
        .filter(row => row.type === "income")
        .reduce((sum, row) => sum + Math.max(0, Number(row.amount) || 0), 0);

      const expense = finance
        .filter(row => row.type === "expense")
        .reduce((sum, row) => sum + Math.max(0, Number(row.amount) || 0), 0);

      renderChart("financePieChart", "pie",
        ["درآمد", "هزینه"], [income, expense]);
      renderChart("financeDoughnutChart", "doughnut",
        ["درآمد", "هزینه"], [income, expense]);

      const operationData = aggregate(operations, "type");
      renderChart("operationsPieChart", "pie",
        operationData.labels, operationData.values);
      renderChart("operationsDoughnutChart", "doughnut",
        operationData.labels, operationData.values);

      const areaData = aggregate(orchards, "product", "area");
      const treeData = aggregate(orchards, "product", "trees");

      renderChart("orchardsPieChart", "pie",
        areaData.labels, areaData.values);
      renderChart("orchardsDoughnutChart", "doughnut",
        treeData.labels, treeData.values);

      const methodData = aggregate(irrigations, "method");
      const unitData = aggregate(irrigations, "water_unit");

      renderChart("irrigationPieChart", "pie",
        methodData.labels, methodData.values);
      renderChart("irrigationDoughnutChart", "doughnut",
        unitData.labels, unitData.values);

      const totalRecords = finance.length + operations.length +
        orchards.length + irrigations.length;

      showStatus(totalRecords
        ? `آمار بر اساس ${new Intl.NumberFormat("fa-IR").format(totalRecords)} رکورد واقعی به‌روزرسانی شد.`
        : "داده‌ای برای نمایش وجود ندارد.");
    } catch (error) {
      console.error("BOOF Analytics error:", error);
      showStatus("خطا در دریافت آمار: " + error.message);
    } finally {
      loading = false;
      if (reloadRequested) {
        reloadRequested = false;
        loadAnalytics();
      }
    }
  }

  function clearCharts() {
    Object.values(chartIds).flat().forEach(destroyChart);
    showStatus("برای مشاهده آمار، ابتدا وارد حساب کاربری شوید.");
  }

  if (!client) {
    showStatus("اتصال پایگاه داده در دسترس نیست.");
    return;
  }

  client.auth.getSession().then(({ data, error }) => {
    if (error) {
      showStatus("خطا در بررسی ورود کاربر: " + error.message);
      return;
    }
    currentUser = data.session?.user || null;
    if (currentUser) loadAnalytics();
    else clearCharts();
  });

  client.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    if (currentUser) {
      setTimeout(loadAnalytics, 0);
    } else {
      clearCharts();
    }
  });

  window.BOOF_DATA?.onChange(detail => {
    const relevantTables = ["finance", "operations", "orchards", "irrigations"];
    if (relevantTables.includes(detail?.table) && currentUser) {
      loadAnalytics();
    }
  });

  document.addEventListener("click", event => {
    const button = event.target.closest('[data-page="analytics"]');
    if (button) setTimeout(loadAnalytics, 0);
  });

  window.addEventListener("languageChanged", () => {
    if (currentUser) loadAnalytics();
  });

  console.log("BOOF Agri Analytics module ready.");
})();
