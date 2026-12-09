(() => {
  const profileCrop = document.getElementById("profileCrop");
  const profileForm = document.getElementById("profileForm");
  const profileStatus = document.getElementById("profileStatus");

  const profileFields = [
    "profileVariety",
    "profileDate",
    "profileSoil",
    "profileIrrigation",
    "profileFertilizer",
    "profilePests",
    "profileHarvest",
    "profileNotes"
  ];

  const client = window.WHEATPI_AUTH;

  function localProfiles() {
    try {
      return JSON.parse(localStorage.getItem("wheatpi_profiles") || "{}");
    } catch {
      return {};
    }
  }

  function showProfile(data = {}) {
    profileFields.forEach(id => {
      document.getElementById(id).value = data[id] || "";
    });

    const savedDate = data.profileDate || "";

    document.getElementById("profileDateJalali").value = savedDate
      ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit"
        }).format(new Date(savedDate + "T12:00:00"))
      : "";
  }

  async function getCurrentUser() {
    if (!client) throw new Error("اتصال Supabase آماده نیست.");

    const { data, error } = await client.auth.getUser();

    if (error) throw error;
    if (!data.user) throw new Error("ابتدا وارد حساب کاربری شوید.");

    return data.user;
  }

  async function loadProfile() {
    try {
      const user = await getCurrentUser();

      const { data, error } = await client
        .from("crop_profiles")
        .select("data")
        .eq("user_id", user.id)
        .eq("crop_id", profileCrop.value)
        .maybeSingle();

      if (error) throw error;

      showProfile(data?.data || {});
      profileStatus.textContent = "پرونده محصول از پایگاه داده بارگذاری شد.";

    } catch (error) {
      showProfile(localProfiles()[profileCrop.value] || {});
      profileStatus.textContent = "خطا در دریافت پرونده: " + error.message;
    }
  }

  async function initializeProfiles() {
    try {
      const response = await fetch("data/crops.json");

      if (!response.ok) {
        throw new Error("فایل محصولات پیدا نشد.");
      }

      const crops = await response.json();
      const allCrops = [...crops.fruit_trees, ...crops.field_crops];

      profileCrop.innerHTML = "";

      allCrops.forEach(crop => {
        const option = document.createElement("option");
        option.value = crop.id;
        option.textContent = crop.name;
        profileCrop.appendChild(option);
      });

      await loadProfile();

    } catch (error) {
      profileStatus.textContent = "خطا: " + error.message;
    }
  }

  profileCrop.addEventListener("change", loadProfile);

  profileForm.addEventListener("submit", async event => {
    event.preventDefault();

    const button = profileForm.querySelector('button[type="submit"]');

    try {
      const user = await getCurrentUser();

      const data = {};

      profileFields.forEach(id => {
        data[id] = document.getElementById(id).value.trim();
      });

      if (button) {
        button.disabled = true;
        button.textContent = "در حال ذخیره...";
      }

      const { data: existing, error: findError } = await client
        .from("crop_profiles")
        .select("id")
        .eq("user_id", user.id)
        .eq("crop_id", profileCrop.value)
        .maybeSingle();

      if (findError) throw findError;

      let result;

      if (existing) {
        result = await client
          .from("crop_profiles")
          .update({
            data,
            updated_at: new Date().toISOString()
          })
          .eq("id", existing.id)
          .eq("user_id", user.id);
      } else {
        result = await client
          .from("crop_profiles")
          .insert({
            user_id: user.id,
            crop_id: profileCrop.value,
            data
          });
      }

      if (result.error) throw result.error;

      const backup = localProfiles();
      backup[profileCrop.value] = data;
      localStorage.setItem("wheatpi_profiles", JSON.stringify(backup));
      window.BOOF_DATA?.emit("crop_profiles", existing ? "update" : "insert");

      profileStatus.textContent = "پرونده با موفقیت در Supabase ذخیره شد.";

    } catch (error) {
      profileStatus.textContent = "خطا در ذخیره: " + error.message;

    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "ذخیره پرونده";
      }
    }
  });

  initializeProfiles();
})();
