(() => {
  const client = window.WHEATPI_AUTH;

  const varietyCrop = document.getElementById("varietyCrop");
  const varietyList = document.getElementById("varietyList");
  const varietySearch = document.getElementById("varietySearch");
  const varietyNew = document.getElementById("varietyNew");
  const varietyAdd = document.getElementById("varietyAdd");

  let varietyDatabase = {};
  let currentUser = null;
  let customVarieties = [];
  let requestId = 0;

  function message(text) {
    varietyList.textContent = text;
  }

  async function loadCustomVarieties() {
    const thisRequest = ++requestId;
    customVarieties = [];

    if (!client || !currentUser) {
      showVarieties();
      return;
    }

    const { data, error } = await client
      .from("custom_varieties")
      .select("id, crop_id, name, type")
      .eq("user_id", currentUser.id);

    if (thisRequest !== requestId) return;

    if (error) {
      console.error("VARIETIES LOAD ERROR:", error);
      message("خطا در دریافت ارقام اختصاصی: " + error.message);
      return;
    }

    customVarieties = data || [];
    showVarieties();
  }

  function showVarieties() {
    if (!varietyCrop || !varietyList) return;

    const cropId = varietyCrop.value;
    const search = varietySearch.value.trim().toLowerCase();

    const defaults = varietyDatabase[cropId] || [];
    const custom = customVarieties
      .filter(item => item.crop_id === cropId)
      .map(item => ({
        name: item.name,
        type: item.type || "رقم اختصاصی"
      }));

    const all = [...defaults, ...custom].filter(item =>
      item.name.toLowerCase().includes(search)
    );

    varietyList.replaceChildren();

    if (!all.length) {
      message("هنوز رقمی برای این محصول ثبت نشده است.");
      return;
    }

    all.forEach(item => {
      const card = document.createElement("div");
      card.className = "orchard";

      const name = document.createElement("h3");
      name.textContent = "🌱 " + item.name;

      const type = document.createElement("p");
      type.textContent = item.type || "رقم ثبت‌شده";

      card.append(name, type);
      varietyList.appendChild(card);
    });
  }

  async function startVarieties() {
    try {
      const [cropResponse, varietyResponse] = await Promise.all([
        fetch("data/crops.json"),
        fetch("data/varieties.json")
      ]);

      if (!cropResponse.ok || !varietyResponse.ok) {
        throw new Error("فایل بانک اطلاعاتی پیدا نشد");
      }

      const crops = await cropResponse.json();
      varietyDatabase = await varietyResponse.json();

      const allCrops = [...crops.fruit_trees, ...crops.field_crops];

      varietyCrop.replaceChildren();

      allCrops.forEach(crop => {
        const option = document.createElement("option");
        option.value = crop.id;
        option.textContent = crop.name;
        varietyCrop.appendChild(option);
      });

      await loadCustomVarieties();
    } catch (error) {
      message("خطا: " + error.message);
    }
  }

  varietyCrop.addEventListener("change", showVarieties);
  varietySearch.addEventListener("input", showVarieties);

  varietyAdd.addEventListener("click", async () => {
    const cropId = varietyCrop.value;
    const name = varietyNew.value.trim();

    if (!name || !cropId) {
      alert("نام رقم را وارد کن.");
      return;
    }

    if (!client || !currentUser) {
      alert("برای ثبت رقم اختصاصی ابتدا وارد حساب کاربری شو.");
      return;
    }

    const duplicate = customVarieties.some(item =>
      item.crop_id === cropId &&
      item.name.toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
      alert("این رقم قبلاً ثبت شده است.");
      return;
    }

    varietyAdd.disabled = true;

    try {
      const { data, error } = await client
        .from("custom_varieties")
        .insert({
          user_id: currentUser.id,
          crop_id: cropId,
          name,
          type: "رقم اضافه‌شده توسط کاربر"
        })
        .select("id, crop_id, name, type")
        .single();

      if (error) throw error;

      customVarieties.push(data);
      varietyNew.value = "";
      showVarieties();
      alert("رقم جدید با موفقیت ثبت شد.");
    } catch (error) {
      console.error("VARIETY SAVE ERROR:", error);
      alert("خطا در ثبت رقم: " + error.message);
    } finally {
      varietyAdd.disabled = false;
    }
  });

  if (client) {
    client.auth.onAuthStateChange((event, session) => {
      currentUser = session?.user || null;
      loadCustomVarieties();
    });
  }

  if (client) {
    client.auth.getUser().then(({ data, error }) => {
      if (error) {
        console.error("VARIETY USER ERROR:", error);
        return;
      }

      currentUser = data.user || null;
      loadCustomVarieties();
    });
  }

  startVarieties();
})();
