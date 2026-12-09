(() => {
  console.log("WHEATPI FINANCE LOADED");

  const client = window.WHEATPI_AUTH;
  const $ = id => document.getElementById(id);

  const financeForm = $("financeForm");
  const financeOrchard = $("financeOrchard");
  const financeList = $("financeList");
  const financeStatus = $("financeStatus");


  let currentUser = null;
  let orchards = [];
  let records = [];

  function formatToman(value) {
    const lang = localStorage.getItem("wheatpi_language") || "fa";
    return Number(value || 0).toLocaleString(lang === "en" ? "en-US" : "fa-IR") + " " + t("financeToman");
  }

  async function loadAll() {
    if (!currentUser) {
      orchards = [];
      records = [];

      if (financeOrchard) financeOrchard.innerHTML = "";
      if (financeList) financeList.textContent = t("financeLoginRequired");

      updateTotals([]);
      return;
    }

    const { data: orchardData, error: orchardError } = await client
      .from("orchards")
      .select("id, name")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (orchardError) {
      alert(t("financeOrchardLoadError") + orchardError.message);
      return;
    }

    orchards = orchardData || [];
    loadOrchardOptions();

    const { data, error } = await client
      .from("finance")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("transaction_date", { ascending: false });

    if (error) {
      financeList.textContent = t("financeLoadError") + error.message;
      return;
    }

    records = data || [];
    renderFinance();
  }

  function loadOrchardOptions() {
    if (!financeOrchard) return;

    const selected = financeOrchard.value;
    financeOrchard.innerHTML = "";

    if (!orchards.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = t("financeOrchardRequired");
      financeOrchard.appendChild(option);
      return;
    }

    orchards.forEach(orchard => {
      const option = document.createElement("option");
      option.value = orchard.id;
      option.textContent = orchard.name;
      financeOrchard.appendChild(option);
    });

    if (orchards.some(o => o.id === selected)) {
      financeOrchard.value = selected;
    }
  }

  function updateTotals(data) {
    const income = data
      .filter(item => item.type === "income")
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const expense = data
      .filter(item => item.type === "expense")
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const incomeBox = $("financeIncome");
    const expenseBox = $("financeExpense");
    const profitBox = $("financeProfit");

    if (incomeBox) incomeBox.textContent = formatToman(income);
    if (expenseBox) expenseBox.textContent = formatToman(expense);

    if (profitBox) {
      const profit = income - expense;
      profitBox.textContent = formatToman(profit);
      profitBox.style.color = profit >= 0 ? "#91e69d" : "#ff8b8b";
    }
  }

  function renderFinance() {
    if (!financeList) return;

    const selectedOrchard = financeOrchard ? financeOrchard.value : "";

    const filtered = records.filter(item =>
      !selectedOrchard || item.orchard_id === selectedOrchard
    );

    updateTotals(filtered);
    financeList.innerHTML = "";

    if (!filtered.length) {
      financeList.textContent = t("financeNoRecords");
      return;
    }

    filtered.forEach(item => {
      const card = document.createElement("div");
      card.className = "orchard";

      const orchard = orchards.find(o => o.id === item.orchard_id);

      const title = document.createElement("h3");
      title.textContent =
        (item.type === "income" ? "🟢 " + t("financeIncomeLabel") : "🔴 " + t("financeExpenseLabel")) +
        (item.category || "بدون دسته‌بندی");

      const details = document.createElement("p");
      details.textContent =
        t("financeLandLabel") + (orchard?.name || t("orchardFallback")) +
        " | " + t("financeAmountLabel") + formatToman(item.amount) +
        " | " + t("financeDateLabel") + new Intl.DateTimeFormat(localStorage.getItem("wheatpi_language") === "en" ? "en-US" : "fa-IR-u-ca-persian", {
          year: "numeric", month: "2-digit", day: "2-digit"
        }).format(new Date(item.transaction_date + "T12:00:00"));

      const notes = document.createElement("p");
      notes.textContent = item.notes || "";

      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete";
      del.textContent = t("financeDelete");

      del.addEventListener("click", async () => {
        if (!confirm(t("financeDeleteConfirm"))) return;

        del.disabled = true;

        const { error } = await client
          .from("finance")
          .delete()
          .eq("id", item.id)
          .eq("user_id", currentUser.id);

        if (error) {
          alert(t("financeDeleteError") + error.message);
          del.disabled = false;
          return;
        }

        await loadAll();
        window.BOOF_DATA?.emit("finance", "delete");
      });

      card.append(title, details, notes, del);
      financeList.appendChild(card);
    });
  }

  if (financeForm) {
    financeForm.addEventListener("submit", async event => {
      event.preventDefault();


      if (!currentUser) {
        alert(t("financeLoginAlert"));
        return;
      }

      const orchardId = financeOrchard.value;
      const type = $("financeType").value;
      const category = $("financeCategory").value;
      const amount = Number($("financeAmount").value);
      const date = $("financeDate").value;
      const notes = $("financeNotes").value.trim();

      if (!orchardId) {
        alert(t("financeChooseOrchardAlert"));
        return;
      }

      if (!Number.isSafeInteger(amount) || amount <= 0) {
        alert(t("financeInvalidAmount"));
        return;
      }

      if (!date) {
        alert(t("financeEnterDate"));
        return;
      }

      if (!["income", "expense"].includes(type)) {
        alert(t("financeInvalidType"));
        return;
      }

      const item = {
        user_id: currentUser.id,
        orchard_id: orchardId,
        type,
        category,
        amount,
        transaction_date: date,
        notes
      };

      const button = financeForm.querySelector('button[type="submit"]');

      if (button) {
        button.disabled = true;
        button.textContent = t("financeSaving");
      }

      const { data: saved, error } = await client
        .from("finance")
        .insert(item)
        .select("id, user_id, orchard_id, type, category, amount, transaction_date");

      if (button) {
        button.disabled = false;
        button.textContent = t("financeSave");
      }

      if (error) {
        alert(t("financeSaveError") + error.message);
        return;
      }

      console.log("FINANCE INSERT RESULT:", saved);

      financeForm.reset();
      await loadAll();
      window.BOOF_DATA?.emit("finance", "insert");
      $("financeStatus").textContent = t("financeSaved");
    });
  }

  if (financeOrchard) {
    financeOrchard.addEventListener("change", renderFinance);
  }

  window.addEventListener("languageChanged", () => {
    loadOrchardOptions();
    renderFinance();
    const button = financeForm?.querySelector('button[type="submit"]');
    if (button && !button.disabled) button.textContent = t("financeSave");
  });

  async function initialize() {
    if (!client) {
      if (financeList) financeList.textContent = t("financeSupabaseUnavailable");
      return;
    }

    const { data, error } = await client.auth.getSession();

    if (error) {
      alert(t("financeSessionError") + error.message);
      return;
    }

    currentUser = data.session?.user || null;
    await loadAll();

    client.auth.onAuthStateChange((event, session) => {
      currentUser = session?.user || null;
      setTimeout(loadAll, 0);
    });
  }

  initialize();
})();
