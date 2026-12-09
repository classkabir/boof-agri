(() => {
  const client = window.WHEATPI_AUTH;
  const $ = id => document.getElementById(id);

  const form = $("livestockForm");
  const list = $("livestockList");
  const statusBox = $("livestockStatus");
  const submitButton = $("livestockSubmitButton");
  const cancelEditButton = $("cancelLivestockEdit");

const groupForm = $("livestockGroupForm");
const groupList = $("livestockGroupsList");
const groupStatusBox = $("livestockGroupsStatus");
const groupNameInput = $("livestockGroupName");
const groupSpeciesSelect = $("livestockGroupSpecies");
const groupLocationInput = $("livestockGroupLocation");
const groupNotesInput = $("livestockGroupNotes");
const groupSelect = $("livestockGroup");
const groupSubmitButton = $("livestockGroupSubmitButton");
const cancelGroupEditButton = $("cancelLivestockGroupEdit");

  if (!client || !form || !list) {
    console.error("BOOF Agri livestock initialization failed.");
    return;
  }

  let currentUser = null;
  let activeSpeciesFilter = "";
  let loadRequestId = 0;
  let authStateVersion = 0;
  let editingLivestockId = null;
let livestockGroups = [];
let editingLivestockGroupId = null;
let groupLoadRequestId = 0;

  const datePairs = [
    {
      jalali: $("livestockBirthJalali"),
      gregorian: $("livestockBirthGregorian"),
      hidden: $("livestockBirthDate")
    },
    {
      jalali: $("livestockAcquisitionJalali"),
      gregorian: $("livestockAcquisitionGregorian"),
      hidden: $("livestockAcquisitionDate")
    }
  ];

  function currentLanguage() {
    return localStorage.getItem("wheatpi_language") || "fa";
  }

  function jalaliDisplay(iso) {
    if (!iso) return "";
    const date = new Date(iso + "T12:00:00Z");
    const parts = new Intl.DateTimeFormat(
      "fa-IR-u-ca-persian",
      { year: "numeric", month: "2-digit", day: "2-digit" }
    ).formatToParts(date);

    const get = type => parts.find(p => p.type === type)?.value || "";
    return `${get("year")}/${get("month")}/${get("day")}`;
  }

  function updateDateMode() {
    const english = currentLanguage() === "en";

    datePairs.forEach(pair => {
      if (!pair.jalali || !pair.gregorian || !pair.hidden) return;

      pair.jalali.style.display = english ? "none" : "block";
      pair.gregorian.style.display = english ? "block" : "none";

      if (english) {
        pair.gregorian.value = pair.hidden.value || "";
      } else {
        pair.jalali.value = jalaliDisplay(pair.hidden.value);
      }
    });
  }

  function startLivestockEdit(animal) {
    editingLivestockId = animal.id;

    $("livestockTag").value = animal.tag_number || "";
    $("livestockName").value = animal.name || "";
    $("livestockSpecies").value = animal.species || "cattle";
    renderLivestockGroupSelect(
      $("livestockSpecies").value,
      animal.group_id || ""
    );
    $("livestockBreed").value = animal.breed || "";
    $("livestockSex").value = animal.sex || "female";
    $("livestockWeight").value = animal.weight ?? "";
    $("livestockStatusSelect").value = animal.status || "active";
    $("livestockNotes").value = animal.notes || "";

    $("livestockBirthDate").value = animal.birth_date || "";
    $("livestockAcquisitionDate").value = animal.acquisition_date || "";

    updateDateMode();

    submitButton.textContent = currentLanguage() === "en"
      ? "Save changes"
      : "ذخیره تغییرات";

    cancelEditButton.hidden = false;

    showStatus(currentLanguage() === "en"
      ? "Editing livestock record."
      : "در حال ویرایش اطلاعات دام.");

    form.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  function cancelLivestockEdit() {
    editingLivestockId = null;
    form.reset();

    datePairs.forEach(pair => {
      if (pair.hidden) pair.hidden.value = "";
    });

    updateDateMode();

    submitButton.textContent = currentLanguage() === "en"
      ? "Register livestock"
      : "ثبت دام";

    cancelEditButton.hidden = true;

    showStatus(currentLanguage() === "en"
      ? "Edit cancelled."
      : "ویرایش لغو شد.");
  }

  cancelEditButton.addEventListener("click", cancelLivestockEdit);

  datePairs.forEach(pair => {
    if (!pair.gregorian || !pair.hidden) return;

    pair.gregorian.addEventListener("change", () => {
      pair.hidden.value = pair.gregorian.value;
    });
  });

  window.addEventListener("languageChanged", () => {
    updateDateMode();
    loadLivestock();
    loadLivestockGroups();
  });

  function showStatus(message, isError = false) {
    if (!statusBox) return;

    statusBox.textContent = message;
    statusBox.style.color = isError ? "#c62828" : "";
  }

  function showGroupStatus(message, isError = false) {
    if (!groupStatusBox) return;

    groupStatusBox.textContent = message;
    groupStatusBox.style.color = isError ? "#c62828" : "";
  }

  function cancelLivestockGroupEdit() {
    editingLivestockGroupId = null;
    groupForm.reset();

    groupSubmitButton.textContent = currentLanguage() === "en"
      ? "Add group"
      : "ثبت گروه";

    cancelGroupEditButton.hidden = true;

    showGroupStatus(
      currentLanguage() === "en"
        ? "Group editing cancelled."
        : "ویرایش گروه لغو شد."
    );
  }

  cancelGroupEditButton.addEventListener(
    "click",
    cancelLivestockGroupEdit
  );

  function formatDate(iso) {
    if (!iso) return "-";

    const date = new Date(iso + "T12:00:00Z");
    const locale = currentLanguage() === "en" ? "en-GB" : "fa-IR";
    const options = currentLanguage() === "en"
      ? { year: "numeric", month: "2-digit", day: "2-digit" }
      : { calendar: "persian", year: "numeric", month: "2-digit", day: "2-digit" };

    return new Intl.DateTimeFormat(locale, options).format(date);
  }

  function addText(parent, tag, value) {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.appendChild(element);
  }

  function renderLivestockGroupSelect(species, selectedGroupId = "") {
    if (!groupSelect) return;

    groupSelect.replaceChildren();

    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.textContent = currentLanguage() === "en"
      ? "No group"
      : "بدون گروه";
    groupSelect.appendChild(emptyOption);

    livestockGroups
      .filter(group => group.species === species)
      .forEach(group => {
        const option = document.createElement("option");
        option.value = group.id;
        option.textContent = group.name;
        groupSelect.appendChild(option);
      });

    groupSelect.value = selectedGroupId || "";
  }

  async function loadLivestockGroups() {
    const requestId = ++groupLoadRequestId;
    const userId = currentUser?.id || null;

    if (!userId) {
      livestockGroups = [];
      groupList.replaceChildren();
      renderLivestockGroupSelect($("livestockSpecies").value);
      showGroupStatus(
        currentLanguage() === "en"
          ? "Please sign in to view groups."
          : "برای مشاهده گروه‌ها وارد حساب خود شوید."
      );
      return;
    }

    showGroupStatus(
      currentLanguage() === "en"
        ? "Loading groups..."
        : "در حال دریافت گروه‌ها..."
    );

    try {
      const { data, error } = await client
        .from("livestock_groups")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (
        requestId !== groupLoadRequestId ||
        currentUser?.id !== userId
      ) return;

      if (error) throw error;

      livestockGroups = data || [];

      renderLivestockGroupSelect($("livestockSpecies").value);

      groupList.replaceChildren();

      if (livestockGroups.length === 0) {
        showGroupStatus(
          currentLanguage() === "en"
            ? "No groups registered yet."
            : "هنوز گروهی ثبت نشده است."
        );
        return;
      }

      livestockGroups.forEach(group => {
        const box = document.createElement("div");
        box.className = "item";

        const speciesName = group.species === "cattle"
          ? (currentLanguage() === "en" ? "Cattle" : "گاو")
          : (currentLanguage() === "en" ? "Sheep" : "گوسفند");

        addText(box, "h4", group.name);
        addText(
          box,
          "p",
          `${currentLanguage() === "en" ? "Type" : "نوع دام"}: ${speciesName}`
        );

        if (group.location) {
          addText(
            box,
            "p",
            `${currentLanguage() === "en" ? "Location" : "محل نگهداری"}: ${group.location}`
          );
        }

        if (group.notes) {
          addText(box, "p", group.notes);
        }

        const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.textContent = currentLanguage() === "en" ? "Edit" : "ویرایش";

      editButton.addEventListener("click", () => {
        editingLivestockGroupId = group.id;
        groupNameInput.value = group.name || "";
        groupSpeciesSelect.value = group.species || "cattle";
        groupLocationInput.value = group.location || "";
        groupNotesInput.value = group.notes || "";
        groupSubmitButton.textContent = currentLanguage() === "en"
          ? "Save changes"
          : "ذخیره تغییرات";
        cancelGroupEditButton.hidden = false;

        showGroupStatus(
          currentLanguage() === "en" ? "Editing group." : "در حال ویرایش گروه."
        );

        groupForm.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = currentLanguage() === "en" ? "Delete" : "حذف";

      deleteButton.addEventListener("click", async () => {
        const confirmed = window.confirm(
          currentLanguage() === "en"
            ? "Delete this group? Livestock records will remain, but their group assignment will be cleared."
            : "این گروه حذف شود؟ اطلاعات دام‌ها باقی می‌ماند، اما عضویت آن‌ها در این گروه پاک می‌شود."
        );

        if (!confirmed || !currentUser) return;

        const deletingUserId = currentUser.id;
        deleteButton.disabled = true;

        try {
          const { data, error } = await client
            .from("livestock_groups")
            .delete()
            .eq("id", group.id)
            .eq("user_id", deletingUserId)
            .select("id")
            .maybeSingle();

          if (currentUser?.id !== deletingUserId) return;
          if (error) throw error;

          if (!data) {
            throw new Error(
              currentLanguage() === "en"
                ? "Group not found or access denied."
                : "گروه پیدا نشد یا دسترسی مجاز نیست."
            );
          }

          if (editingLivestockGroupId === group.id) {
            cancelLivestockGroupEdit();
          }

          window.BOOF_DATA?.emit("livestock_groups", "delete");

          await loadLivestockGroups();
          await loadLivestock();

          showGroupStatus(
            currentLanguage() === "en"
              ? "Group deleted successfully."
              : "گروه با موفقیت حذف شد."
          );
        } catch (error) {
          if (currentUser?.id === deletingUserId) {
            showGroupStatus(
              (currentLanguage() === "en" ? "Group delete error: " : "خطا در حذف گروه: ") +
              (error?.message || "Unknown error"),
              true
            );
            console.error("BOOF Agri group delete error:", error);
          }
        } finally {
          deleteButton.disabled = false;
        }
      });

      box.append(editButton, deleteButton);
      groupList.appendChild(box);
      });

      showGroupStatus(
        currentLanguage() === "en"
          ? `${livestockGroups.length} group(s) loaded.`
          : `${livestockGroups.length} گروه بارگذاری شد.`
      );
    } catch (error) {
      if (
        requestId !== groupLoadRequestId ||
        currentUser?.id !== userId
      ) return;

      showGroupStatus(
        (currentLanguage() === "en" ? "Group loading error: " : "خطا در دریافت گروه‌ها: ") +
        (error?.message || "Unknown error"),
        true
      );

      console.error("BOOF Agri livestock groups load error:", error);
    }
  }

  groupForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser) {
      showGroupStatus(
        currentLanguage() === "en"
          ? "Please sign in first."
          : "ابتدا وارد حساب کاربری شوید.",
        true
      );
      return;
    }

    const userId = currentUser.id;
    const isEditing = Boolean(editingLivestockGroupId);
    const editingId = editingLivestockGroupId;
    const name = groupNameInput.value.trim();
    const species = groupSpeciesSelect.value;
    const location = groupLocationInput.value.trim();
    const notes = groupNotesInput.value.trim();

    if (!name) {
      showGroupStatus(
        currentLanguage() === "en"
          ? "Enter a group name."
          : "نام گروه را وارد کنید.",
        true
      );
      return;
    }

    groupSubmitButton.disabled = true;
    showGroupStatus(
      currentLanguage() === "en"
        ? "Saving group..."
        : "در حال ذخیره گروه..."
    );

    try {
      let result;

      if (isEditing) {
        result = await client
          .from("livestock_groups")
          .update({
            name,
            species,
            location: location || null,
            notes: notes || null
          })
          .eq("id", editingId)
          .eq("user_id", userId)
          .select("id")
          .maybeSingle();
      } else {
        result = await client
          .from("livestock_groups")
          .insert({
            user_id: userId,
            name,
            species,
            location: location || null,
            notes: notes || null
          });
      }

      if (currentUser?.id !== userId) return;
      if (result.error) throw result.error;

      if (isEditing && !result.data) {
        throw new Error(
          currentLanguage() === "en"
            ? "Group not found or access denied."
            : "گروه پیدا نشد یا دسترسی به آن مجاز نیست."
        );
      }

      groupForm.reset();
      editingLivestockGroupId = null;

      groupSubmitButton.textContent = currentLanguage() === "en"
        ? "Add group"
        : "ثبت گروه";

      cancelGroupEditButton.hidden = true;

      window.BOOF_DATA?.emit(
        "livestock_groups",
        isEditing ? "update" : "insert"
      );
      await loadLivestockGroups();

      showGroupStatus(
        currentLanguage() === "en"
          ? (isEditing ? "Group updated successfully." : "Group registered successfully.")
          : (isEditing ? "گروه با موفقیت ویرایش شد." : "گروه با موفقیت ثبت شد.")
      );
    } catch (error) {
      if (currentUser?.id === userId) {
        showGroupStatus(
          (currentLanguage() === "en"
            ? "Group save error: "
            : "خطا در ثبت گروه: ") +
          (error?.message || "Unknown error"),
          true
        );
        console.error("BOOF Agri group save error:", error);
      }
    } finally {
      groupSubmitButton.disabled = false;
    }
  });

  async function loadLivestock() {
    const requestId = ++loadRequestId;
    const userId = currentUser?.id || null;

    if (!userId) {
      list.textContent = currentLanguage() === "en"
        ? "Please sign in to view livestock."
        : "برای مشاهده دام‌ها وارد حساب خود شوید.";
      return;
    }

    list.textContent = currentLanguage() === "en"
      ? "Loading..."
      : "در حال دریافت اطلاعات...";

    try {
      const { data, error } = await client
        .from("livestock")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (requestId !== loadRequestId || currentUser?.id !== userId) return;

      if (error) {
        list.textContent = error.message;
        return;
      }

      const filteredData = (data || []).filter(animal =>
        !activeSpeciesFilter || animal.species === activeSpeciesFilter
      );

      list.replaceChildren();

      if (filteredData.length === 0) {
        list.textContent = currentLanguage() === "en"
          ? (activeSpeciesFilter
              ? "No animals in this section yet."
              : "No livestock registered yet.")
          : (activeSpeciesFilter
              ? "هنوز دامی در این بخش ثبت نشده است."
              : "هنوز دامی ثبت نشده است.");
        return;
      }

      filteredData.forEach(animal => {
        const box = document.createElement("div");
        box.className = "item";

        const species = animal.species === "cattle"
          ? (currentLanguage() === "en" ? "Cattle" : "گاو")
          : (currentLanguage() === "en" ? "Sheep" : "گوسفند");

        addText(box, "h3",
          `${animal.species === "cattle" ? "🐄" : "🐑"} ${animal.name || animal.tag_number || species}`
        );
        addText(box, "p", `${currentLanguage() === "en" ? "Type" : "نوع"}: ${species}`);
        addText(box, "p", `${currentLanguage() === "en" ? "Tag" : "پلاک"}: ${animal.tag_number || "-"}`);
        addText(box, "p", `${currentLanguage() === "en" ? "Breed" : "نژاد"}: ${animal.breed || "-"}`);
        addText(box, "p", `${currentLanguage() === "en" ? "Sex" : "جنسیت"}: ${animal.sex || "-"}`);
        addText(box, "p", `${currentLanguage() === "en" ? "Birth date" : "تاریخ تولد"}: ${formatDate(animal.birth_date)}`);
        addText(box, "p", `${currentLanguage() === "en" ? "Weight" : "وزن"}: ${animal.weight ?? "-"} kg`);
        addText(box, "p", `${currentLanguage() === "en" ? "Status" : "وضعیت"}: ${animal.status || "-"}`);

        const actions = document.createElement("div");
        actions.className = "livestock-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = currentLanguage() === "en" ? "Edit" : "ویرایش";
        editButton.addEventListener("click", () => startLivestockEdit(animal));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = currentLanguage() === "en" ? "Delete" : "حذف";
        deleteButton.addEventListener("click", async () => {
          const confirmed = window.confirm(
            currentLanguage() === "en"
              ? "Are you sure you want to delete this livestock record?"
              : "آیا از حذف این دام مطمئن هستید؟"
          );

          if (!confirmed || deleteButton.disabled) return;

          const deletingUserId = currentUser?.id;
          if (!deletingUserId || deletingUserId !== userId) return;

          deleteButton.disabled = true;

          try {
            const { data, error } = await client
              .from("livestock")
              .delete()
              .eq("id", animal.id)
              .eq("user_id", deletingUserId)
              .select("id")
              .maybeSingle();

            if (error) throw error;

            if (!data) {
              throw new Error(
                currentLanguage() === "en"
                  ? "Record not found or you do not have permission to delete it."
                  : "رکورد پیدا نشد یا اجازه حذف آن را ندارید."
              );
            }

            if (currentUser?.id !== deletingUserId) return;

            if (editingLivestockId === animal.id) {
              cancelLivestockEdit();
            }

            showStatus(
              currentLanguage() === "en"
                ? "Livestock deleted successfully."
                : "دام با موفقیت حذف شد."
            );

            window.BOOF_DATA?.emit("livestock", "delete");
            await loadLivestock();
          } catch (error) {
            if (currentUser?.id === deletingUserId) {
              showStatus(
                (currentLanguage() === "en" ? "Delete error: " : "خطا در حذف: ") +
                  (error?.message || "Unknown error"),
                true
              );
            }
            console.error("BOOF Agri livestock delete error:", error);
          } finally {
            deleteButton.disabled = false;
          }
        });

        actions.append(editButton, deleteButton);
        box.appendChild(actions);
        list.appendChild(box);
      });
    } catch (error) {
      if (requestId !== loadRequestId || currentUser?.id !== userId) return;

      list.textContent = error.message || (
        currentLanguage() === "en"
          ? "Unable to load livestock."
          : "دریافت اطلاعات دام‌ها ناموفق بود."
      );
      console.error("BOOF Agri livestock load error:", error);
    }
  }

  $("livestockSpecies").addEventListener("change", () => {
    renderLivestockGroupSelect($("livestockSpecies").value);
  });

  document.querySelectorAll("[data-livestock-filter]").forEach(button => {
    button.addEventListener("click", () => {
      activeSpeciesFilter = button.dataset.livestockFilter || "";

      document.querySelectorAll("[data-livestock-filter]").forEach(item => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      $("livestockSpecies").value = activeSpeciesFilter || "cattle";

      loadLivestock();
    });
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser) {
      showStatus(
        currentLanguage() === "en"
          ? "Please sign in first."
          : "ابتدا وارد حساب کاربری شوید.",
        true
      );
      return;
    }

    if (!submitButton || submitButton.disabled) return;

    const submittingUserId = currentUser.id;
    const isEditing = Boolean(editingLivestockId);
    const editingId = editingLivestockId;

    const payload = {
      tag_number: $("livestockTag").value.trim() || null,
      name: $("livestockName").value.trim() || null,
      species: $("livestockSpecies").value,
      breed: $("livestockBreed").value.trim() || null,
      sex: $("livestockSex").value,
      birth_date: $("livestockBirthDate").value || null,
      acquisition_date: $("livestockAcquisitionDate").value || null,
      weight: $("livestockWeight").value
        ? Number($("livestockWeight").value)
        : null,
      status: $("livestockStatusSelect").value,
      notes: $("livestockNotes").value.trim() || null
    };

    submitButton.disabled = true;

    try {
      showStatus(currentLanguage() === "en"
        ? (isEditing ? "Updating livestock..." : "Saving livestock...")
        : (isEditing ? "در حال به‌روزرسانی اطلاعات دام..." : "در حال ثبت دام..."));

      if (isEditing) {
        const { data, error } = await client
          .from("livestock")
          .update({
            ...payload,
            updated_at: new Date().toISOString()
          })
          .eq("id", editingId)
          .eq("user_id", submittingUserId)
          .select("id")
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          throw new Error(
            currentLanguage() === "en"
              ? "Record not found or you do not have permission to update it."
              : "رکورد پیدا نشد یا اجازه ویرایش آن را ندارید."
          );
        }
      } else {
        const { error } = await client
          .from("livestock")
          .insert({
            ...payload,
            user_id: submittingUserId
          });

        if (error) throw error;
      }

      if (currentUser?.id !== submittingUserId) return;

      form.reset();
      datePairs.forEach(pair => {
        if (pair.hidden) pair.hidden.value = "";
      });

      editingLivestockId = null;
      cancelEditButton.hidden = true;
      submitButton.textContent = currentLanguage() === "en"
        ? "Register livestock"
        : "ثبت دام";

      updateDateMode();

      showStatus(currentLanguage() === "en"
        ? (isEditing ? "Livestock updated successfully." : "Livestock registered successfully.")
        : (isEditing ? "اطلاعات دام با موفقیت ویرایش شد." : "دام با موفقیت ثبت شد."));

      window.BOOF_DATA?.emit("livestock", isEditing ? "update" : "insert");
      await loadLivestock();

    } catch (error) {
      if (currentUser?.id === submittingUserId) {
        showStatus(
          (currentLanguage() === "en" ? "Save error: " : "خطا در ذخیره: ") +
            (error?.message || "Unknown error"),
          true
        );
      }
      console.error("BOOF Agri livestock save error:", error);

    } finally {
      submitButton.disabled = false;
    }
  });

  async function initialize() {
    const versionAtStart = authStateVersion;

    try {
      const { data, error } = await client.auth.getSession();

      if (versionAtStart !== authStateVersion) return;

      if (error) {
        showStatus(error.message, true);
        return;
      }

      currentUser = data.session?.user || null;
      updateDateMode();
      await Promise.all([
        loadLivestock(),
        loadLivestockGroups()
      ]);

    } catch (error) {
      if (versionAtStart === authStateVersion) {
        showStatus(
          error?.message || "Unable to initialize authentication.",
          true
        );
        console.error("BOOF Agri livestock auth initialization error:", error);
      }
    }
  }

  client.auth.onAuthStateChange((event, session) => {
    const eventVersion = ++authStateVersion;
    currentUser = session?.user || null;
    updateDateMode();

    setTimeout(() => {
      if (eventVersion !== authStateVersion) return;
      loadLivestock();
      loadLivestockGroups();
    }, 0);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }

  console.log("BOOF Agri livestock module loaded.");
})();
