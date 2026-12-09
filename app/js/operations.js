(() => {
  console.log("WHEATPI OPERATIONS LOADED");
  const client = window.WHEATPI_AUTH;
  const $ = id => document.getElementById(id);

  const operationForm = $("operationForm");
  const operationList = $("operationList");
  const orchardSelect = $("operationOrchard");
  const filterOrchard = $("operationFilterOrchard");
  const filterType = $("operationFilterType");
  let allOperations = [];

  let currentUser = null;
  let orchards = [];

  async function loadAll() {
    if (!currentUser) {
      orchards = [];
      if (orchardSelect) orchardSelect.innerHTML = "";
      if (operationList) operationList.textContent = t("loginFirst");
      return;
    }

    const { data: orchardData, error: orchardError } = await client
      .from("orchards")
      .select("id, name")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (orchardError) {
      alert(t("orchardLoadErrorPrefix") + orchardError.message);
      return;
    }

    orchards = orchardData || [];
    loadOrchardOptions();
    loadFilterOrchardOptions();

    const { data, error } = await client
      .from("operations")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("operation_date", { ascending: false });

    if (error) {
      operationList.textContent = t("operationLoadErrorPrefix") + error.message;
      return;
    }

    console.log("OPERATIONS LOAD:", data, error);
    allOperations = data || [];
    showOperations(allOperations);
  }

  function loadOrchardOptions() {
    if (!orchardSelect) return;

    const selected = orchardSelect.value;
    orchardSelect.innerHTML = "";

    if (!orchards.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = t("chooseOrchardPrompt");
      orchardSelect.appendChild(option);
      return;
    }

    orchards.forEach(orchard => {
      const option = document.createElement("option");
      option.value = orchard.id;
      option.textContent = orchard.name;
      orchardSelect.appendChild(option);
    });

    if (orchards.some(o => o.id === selected)) {
      orchardSelect.value = selected;
    }
  }

  function loadFilterOrchardOptions() {
    if (!filterOrchard) return;

    const selected = filterOrchard.value;
    filterOrchard.innerHTML = "";

    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = t("allOrchards");
    filterOrchard.appendChild(allOption);

    orchards.forEach(orchard => {
      const option = document.createElement("option");
      option.value = orchard.id;
      option.textContent = orchard.name;
      filterOrchard.appendChild(option);
    });

    if (orchards.some(o => o.id === selected)) {
      filterOrchard.value = selected;
    }
  }

  function operationTypeLabel(type) {
    const keys = {
      "هرس": "pruning",
      "آبیاری": "irrigation",
      "کوددهی": "fertilizer",
      "سم‌پاشی": "spraying",
      "سایر": "other"
    };
    return keys[type] ? t(keys[type]) : type;
  }

  function showOperations(data) {
    const selectedOrchard = filterOrchard?.value || "";
    const selectedType = filterType?.value || "";

    data = data.filter(item =>
      (!selectedOrchard || item.orchard_id === selectedOrchard) &&
      (!selectedType || item.type === selectedType)
    );
    if (!operationList) return;

    operationList.innerHTML = "";

    if (!data.length) {
      operationList.textContent = t("noOperations");
      return;
    }

    data.forEach(item => {
      const card = document.createElement("div");
      card.className = "orchard";
      console.log("OPERATION CARD CREATED:", item);

      const orchard = orchards.find(o => o.id === item.orchard_id);

      const title = document.createElement("h3");
      title.textContent = operationTypeLabel(item.type) + " - " + (orchard?.name || t("orchardFallback"));

      const details = document.createElement("p");
      details.textContent =
        t("operationDateLabel") + ": " + new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
          year: "numeric", month: "2-digit", day: "2-digit"
        }).format(new Date(item.operation_date + "T12:00:00")) +
        " | " + t("operationAmountLabel") + ": " + (item.amount || t("notRecorded"));

      const notes = document.createElement("p");
      notes.textContent = item.notes || "";

      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete";
      del.textContent = t("deleteOperation");

      del.addEventListener("click", async () => {
        if (!confirm(t("deleteOperationConfirm"))) return;

        del.disabled = true;

        const { data: saved, error } = await client
          .from("operations")
          .delete()
          .eq("id", item.id)
          .eq("user_id", currentUser.id);

        if (error) {
          alert(t("operationDeleteErrorPrefix") + error.message);
          del.disabled = false;
          return;
        }

        await loadAll();
        window.BOOF_DATA?.emit("operations", "delete");
      });

      card.append(title, details, notes, del);
      operationList.appendChild(card);
    });
  }

  if (operationForm) {
    operationForm.addEventListener("submit", async event => {
      event.preventDefault();

      if (!currentUser) {
        alert(t("loginFirst"));
        return;
      }

      const orchardId = orchardSelect.value;
      const date = $("operationDate").value;
      const type = $("operationType").value;

      if (!orchardId) {
        alert(t("chooseOrchardAlert"));
        return;
      }

      if (!date) {
        alert(t("enterOperationDateAlert"));
        return;
      }

      const item = {
        user_id: currentUser.id,
        orchard_id: orchardId,
        type,
        operation_date: date,
        amount: $("operationAmount").value.trim(),
        notes: $("operationNotes").value.trim()
      };

      const button = operationForm.querySelector('button[type="submit"]');
      button.disabled = true;
      button.textContent = t("saving");

      const { data: saved, error } = await client
        .from("operations")
        .insert(item).select("id, user_id, orchard_id, type, operation_date");
      console.log("OPERATIONS INSERT RESULT:", saved, error);

      button.disabled = false;
      button.textContent = t("saveOperation");

      if (error) {
        alert(t("operationSaveErrorPrefix") + error.message);
        return;
      }

      operationForm.reset();
      await loadAll();
      window.BOOF_DATA?.emit("operations", "insert");
      alert(t("operationSaved"));
    });
  }

  if (filterOrchard) {
    filterOrchard.addEventListener("change", () => showOperations(allOperations));
  }

  if (filterType) {
    filterType.addEventListener("change", () => showOperations(allOperations));
  }

  window.addEventListener("languageChanged", () => {
    loadOrchardOptions();
    loadFilterOrchardOptions();
    showOperations(allOperations);
    const button = operationForm?.querySelector('button[type="submit"]');
    if (button && !button.disabled) button.textContent = t("saveOperation");
  });

  async function initialize() {
    if (!client) {
      if (operationList) operationList.textContent = t("supabaseUnavailable");
      return;
    }

    const { data, error } = await client.auth.getSession();

    if (error) {
      alert(t("sessionCheckErrorPrefix") + error.message);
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
