(() => {
  console.log("BOOF Agri IRRIGATION MODULE LOADED");

  const client = window.WHEATPI_AUTH;
  const $ = id => document.getElementById(id);

  const form = $("irrigationForm");
  const list = $("irrigationList");
  const orchardSelect = $("irrigationOrchard");
  const filterSelect = $("irrigationFilterOrchard");
  const submitButton = $("irrigationSubmit");
  const cancelButton = $("irrigationCancelEdit");

  let currentUser = null;
  let orchards = [];
  let allIrrigations = [];
  let editingId = null;

  const methods = {
    drip: "قطره‌ای",
    flood: "غرقابی",
    sprinkler: "بارانی",
    other: "سایر"
  };

  const faNumber = value =>
    new Intl.NumberFormat("fa-IR").format(value);

  const formatDate = value =>
    new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date(value + "T12:00:00"));

  function addOption(select, value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function loadOrchardOptions() {
    const selectedOrchard = orchardSelect.value;
    const selectedFilter = filterSelect.value;

    orchardSelect.innerHTML = "";
    filterSelect.innerHTML = "";

    addOption(orchardSelect, "", "انتخاب باغ یا مزرعه");
    addOption(filterSelect, "", "همه باغ‌ها");

    orchards.forEach(orchard => {
      addOption(orchardSelect, orchard.id, orchard.name);
      addOption(filterSelect, orchard.id, orchard.name);
    });

    if (orchards.some(o => o.id === selectedOrchard)) {
      orchardSelect.value = selectedOrchard;
    }

    if (orchards.some(o => o.id === selectedFilter)) {
      filterSelect.value = selectedFilter;
    }
  }

  function renderIrrigations() {
    list.innerHTML = "";

    const selectedFilter = filterSelect.value;
    const records = allIrrigations.filter(item =>
      !selectedFilter || item.orchard_id === selectedFilter
    );

    let totalMinutes = 0;
    let totalM3 = 0;
    let totalLiters = 0;

    records.forEach(item => {
      totalMinutes += Number(item.duration_minutes || 0);

      if (item.water_amount != null) {
        if (item.water_unit === "liter") {
          totalLiters += Number(item.water_amount);
        } else {
          totalM3 += Number(item.water_amount);
        }
      }
    });

    $("irrigationSummary").textContent =
      "تعداد نوبت‌ها: " + faNumber(records.length) +
      " | مدت کل: " + faNumber(totalMinutes) + " دقیقه" +
      " | آب: " + faNumber(totalM3) + " متر مکعب" +
      " و " + faNumber(totalLiters) + " لیتر";

    if (!records.length) {
      list.textContent = "هنوز سابقه آبیاری ثبت نشده است.";
      return;
    }

    records.forEach(item => {
      const orchard = orchards.find(o => o.id === item.orchard_id);
      const card = document.createElement("div");
      card.className = "card";

      const title = document.createElement("h3");
      title.textContent = "💧 " + (orchard?.name || "باغ نامشخص");
      card.appendChild(title);

      const details = document.createElement("p");
      const parts = ["تاریخ: " + formatDate(item.irrigation_date)];

      if (item.duration_minutes != null) {
        parts.push("مدت: " + faNumber(item.duration_minutes) + " دقیقه");
      }

      if (item.water_amount != null) {
        const unit = item.water_unit === "liter" ? "لیتر" : "متر مکعب";
        parts.push("مقدار آب: " + faNumber(item.water_amount) + " " + unit);
      }

      parts.push("روش: " + (methods[item.method] || "سایر"));
      details.textContent = parts.join(" | ");
      card.appendChild(details);

      if (item.notes) {
        const notes = document.createElement("p");
        notes.textContent = "توضیحات: " + item.notes;
        card.appendChild(notes);
      }

      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "ویرایش";
      edit.addEventListener("click", () => startEdit(item));
      card.appendChild(edit);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete";
      del.textContent = "حذف";
      del.addEventListener("click", () => deleteIrrigation(item, del));
      card.appendChild(del);

      list.appendChild(card);
    });
  }

  async function loadAll() {
    if (!currentUser) {
      orchards = [];
      allIrrigations = [];
      loadOrchardOptions();
      renderIrrigations();
      list.textContent = "برای ثبت و مشاهده سوابق آبیاری ابتدا وارد حساب شوید.";
      return;
    }

    list.textContent = "در حال دریافت اطلاعات...";

    const { data: orchardData, error: orchardError } = await client
      .from("orchards")
      .select("id,name")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (orchardError) {
      list.textContent = "خطا در دریافت باغ‌ها: " + orchardError.message;
      return;
    }

    orchards = orchardData || [];
    loadOrchardOptions();

    const { data, error } = await client
      .from("irrigations")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("irrigation_date", { ascending: false });

    if (error) {
      list.textContent = "خطا در دریافت سوابق آبیاری: " + error.message;
      return;
    }

    allIrrigations = data || [];
    console.log("BOOF Agri IRRIGATION DEBUG:", {
      userId: currentUser.id,
      orchardCount: orchards.length,
      irrigationCount: allIrrigations.length,
      records: allIrrigations
    });
    renderIrrigations();
  }

  function resetForm() {
    form.reset();
    editingId = null;
    submitButton.textContent = "ثبت آبیاری";
    cancelButton.style.display = "none";
  }

  function startEdit(item) {
    editingId = item.id;

    orchardSelect.value = item.orchard_id;
    $("irrigationDate").value = item.irrigation_date;
    $("irrigationDateJalali").value = formatDate(item.irrigation_date);

    $("irrigationDuration").value = item.duration_minutes ?? "";
    $("irrigationWaterAmount").value = item.water_amount ?? "";
    $("irrigationWaterUnit").value = item.water_unit || "m3";
    $("irrigationMethod").value = item.method || "drip";
    $("irrigationNotes").value = item.notes || "";

    submitButton.textContent = "ذخیره تغییرات";
    cancelButton.style.display = "block";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function deleteIrrigation(item, button) {
    if (!confirm("این سابقه آبیاری حذف شود؟")) return;

    button.disabled = true;

    const { error } = await client
      .from("irrigations")
      .delete()
      .eq("id", item.id)
      .eq("user_id", currentUser.id);

    if (error) {
      alert("خطا در حذف: " + error.message);
      button.disabled = false;
      return;
    }

    await loadAll();
    window.BOOF_DATA?.emit("irrigations", "delete");
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser) {
      alert("ابتدا وارد حساب کاربری شوید.");
      return;
    }

    const orchardId = orchardSelect.value;
    const date = $("irrigationDate").value;
    const durationRaw = $("irrigationDuration").value.trim();
    const amountRaw = $("irrigationWaterAmount").value.trim();

    if (!orchardId) {
      alert("لطفاً باغ یا مزرعه را انتخاب کنید.");
      return;
    }

    if (!date) {
      alert("لطفاً تاریخ آبیاری را انتخاب کنید.");
      return;
    }

    if (!durationRaw && !amountRaw) {
      alert("مدت آبیاری یا مقدار آب را وارد کنید.");
      return;
    }

    const duration = durationRaw ? Number(durationRaw) : null;
    const amount = amountRaw ? Number(amountRaw) : null;

    if (durationRaw && (!Number.isInteger(duration) || duration <= 0)) {
      alert("مدت آبیاری باید عدد صحیح و بیشتر از صفر باشد.");
      return;
    }

    if (amountRaw && (!Number.isFinite(amount) || amount <= 0)) {
      alert("مقدار آب باید بیشتر از صفر باشد.");
      return;
    }

    const item = {
      user_id: currentUser.id,
      orchard_id: orchardId,
      irrigation_date: date,
      duration_minutes: duration,
      water_amount: amount,
      water_unit: $("irrigationWaterUnit").value,
      method: $("irrigationMethod").value,
      notes: $("irrigationNotes").value.trim() || null
    };

    submitButton.disabled = true;
    submitButton.textContent = "در حال ذخیره...";

    let result;

    if (editingId) {
      result = await client
        .from("irrigations")
        .update(item)
        .eq("id", editingId)
        .eq("user_id", currentUser.id);
    } else {
      result = await client
        .from("irrigations")
        .insert(item);
    }

    submitButton.disabled = false;

    if (result.error) {
      alert("خطا در ذخیره آبیاری: " + result.error.message);
      submitButton.textContent = editingId ? "ذخیره تغییرات" : "ثبت آبیاری";
      return;
    }

    const action = editingId ? "update" : "insert";
    resetForm();
    await loadAll();
    window.BOOF_DATA?.emit("irrigations", action);
    alert("اطلاعات آبیاری با موفقیت ذخیره شد.");
  });

  cancelButton.addEventListener("click", resetForm);
  filterSelect.addEventListener("change", renderIrrigations);

  async function initialize() {
    if (!client) {
      list.textContent = "اتصال به پایگاه داده برقرار نیست.";
      return;
    }

    const { data, error } = await client.auth.getSession();

    if (error) {
      list.textContent = "خطا در بررسی ورود کاربر: " + error.message;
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
