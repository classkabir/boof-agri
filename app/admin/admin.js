(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const loginPanel = $("loginPanel");
  const dashboard = $("dashboard");
  const loginForm = $("loginForm");
  const loginButton = $("loginButton");
  const logoutButton = $("logoutButton");
  const loginMessage = $("loginMessage");

  const roleNames = {
    owner: "مالک سامانه",
    finance_manager: "مدیر مالی",
    support_manager: "مدیر پشتیبانی",
    content_manager: "مدیر محتوا"
  };

  function showLogin(message = "") {
    dashboard.classList.add("hidden");
    loginPanel.classList.remove("hidden");
    loginMessage.textContent = message;
  }

  function showDashboard(user, role) {
    loginPanel.classList.add("hidden");
    dashboard.classList.remove("hidden");
    $("adminEmail").textContent = user.email || "مدیر";
    $("adminRole").textContent = roleNames[role] || role;
    loadStatistics();
  }

  function setBusy(busy) {
    loginButton.disabled = busy;
    loginButton.textContent = busy ? "در حال بررسی..." : "ورود به پنل";
  }

  async function verifyAdmin(user) {
    const { data, error } = await window.ravenAdminClient
      .from("admin_users")
      .select("role,is_active")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Admin verification error:", error);
      showLogin("بررسی دسترسی انجام نشد. اتصال یا مجوز پایگاه داده را بررسی کن.");
      return false;
    }

    if (!data || data.is_active !== true || !roleNames[data.role]) {
      showLogin("این حساب مجوز ورود به پنل مدیریت را ندارد.");
      return false;
    }

    showDashboard(user, data.role);
    return true;
  }


  const statsStatus = $("statsStatus");
  const statsUpdated = $("statsUpdated");
  const refreshStatsButton = $("refreshStats");

  const statFields = {
    auth_users: "statUsers",
    orchards: "statOrchards",
    operations: "statOperations",
    livestock: "statLivestock",
    agro_inventory: "statInventory",
    apiaries: "statApiaries",
    poultry_flocks: "statPoultry",
    admin_users: "statAdmins"
  };

  async function loadStatistics() {
    if (!statsStatus) return;

    if (refreshStatsButton) refreshStatsButton.disabled = true;
    statsStatus.textContent = "در حال دریافت آمار سامانه...";
    if (statsUpdated) statsUpdated.textContent = "";

    try {
      const { data, error } =
        await window.ravenAdminClient.auth.getSession();

      if (error || !data.session?.access_token) {
        throw new Error("نشست معتبر مدیر پیدا نشد. دوباره وارد شوید.");
      }

      const response = await fetch(
        "https://wokpferjafzgswbuiera.supabase.co/functions/v1/hyper-endpoint",
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${data.session.access_token}`,
            "apikey": window.WHEATPI_SUPABASE_KEY
          }
        }
      );

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message || result.error || `خطای سرور: ${response.status}`
        );
      }

      const stats = result.statistics || {};
      const numberFormat = new Intl.NumberFormat("fa-IR");

      Object.entries(statFields).forEach(([key, elementId]) => {
        const element = $(elementId);
        const value = stats[key];
        if (element) {
          element.textContent =
            typeof value === "number" ? numberFormat.format(value) : "—";
        }
      });

      const hasErrors =
        result.status === "partial" ||
        Object.keys(result.errors || {}).length > 0;

      statsStatus.textContent = hasErrors
        ? "آمار دریافت شد؛ بعضی جدول‌ها به دلیل خطای دسترسی یا ارتباط کامل نیستند."
        : "آمار سامانه با موفقیت دریافت شد.";

      if (statsUpdated && result.generated_at) {
        statsUpdated.textContent =
          "آخرین بروزرسانی: " +
          new Date(result.generated_at).toLocaleString("fa-IR");
      }

    } catch (error) {
      console.error("Statistics loading error:", error);
      statsStatus.textContent =
        "دریافت آمار ناموفق بود: " + error.message;
    } finally {
      if (refreshStatsButton) refreshStatsButton.disabled = false;
    }
  }

  if (refreshStatsButton) {
    refreshStatsButton.addEventListener("click", loadStatistics);
  }

  async function initialize() {
    if (!window.supabase || !window.WHEATPI_SUPABASE_URL ||
        !window.WHEATPI_SUPABASE_KEY) {
      showLogin("ارتباط Supabase برقرار نشد. تنظیمات برنامه را بررسی کن.");
      return;
    }

    window.ravenAdminClient = window.supabase.createClient(
      window.WHEATPI_SUPABASE_URL,
      window.WHEATPI_SUPABASE_KEY,
      {
        auth: {
          storageKey: "raven-admin-auth",
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      }
    );

    const { data, error } =
      await window.ravenAdminClient.auth.getSession();

    if (error) {
      showLogin("بازیابی نشست ورود ناموفق بود.");
      return;
    }

    if (data.session?.user) {
      await verifyAdmin(data.session.user);
    }
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginMessage.textContent = "";
    setBusy(true);

    try {
      const email = $("email").value.trim();
      const password = $("password").value;

      const { data, error } =
        await window.ravenAdminClient.auth.signInWithPassword({
          email,
          password
        });

      if (error) {
        loginMessage.textContent = "ورود ناموفق بود؛ ایمیل و رمز عبور را بررسی کن.";
        return;
      }

      if (!data.user) {
        loginMessage.textContent = "اطلاعات حساب دریافت نشد.";
        return;
      }

      await verifyAdmin(data.user);

    } catch (error) {
      console.error("Admin login error:", error);
      loginMessage.textContent = "خطای غیرمنتظره در ورود به پنل.";
    } finally {
      setBusy(false);
    }
  });

  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;

    try {
      const { error } = await window.ravenAdminClient.auth.signOut();

      if (error) {
        alert("خروج ناموفق بود. دوباره تلاش کن.");
        return;
      }

      loginForm.reset();
      showLogin("از پنل مدیریت خارج شدی.");
    } catch (error) {
      console.error("Admin logout error:", error);
      alert("خطا هنگام خروج از پنل.");
    } finally {
      logoutButton.disabled = false;
    }
  });

  initialize().catch((error) => {
    console.error("Admin initialization error:", error);
    showLogin("راه‌اندازی پنل مدیریت با خطا مواجه شد.");
  });
})();
