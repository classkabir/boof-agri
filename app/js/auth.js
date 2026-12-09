(() => {
  const client = window.supabase.createClient(
    window.WHEATPI_SUPABASE_URL,
    window.WHEATPI_SUPABASE_KEY
  );

  const $ = id => document.getElementById(id);
  const status = $("authStatus");
  const userEmail = $("authUserEmail");
  const email = $("authEmail");
  const password = $("authPassword");
  const togglePassword = $("togglePassword");
  togglePassword.addEventListener("click", (event) => {
    event.preventDefault();
    const isHidden = password.type === "password";
    password.type = isHidden ? "text" : "password";
    togglePassword.textContent = isHidden ? "🙈" : "👁️";
  });

  const signUp = $("signUpBtn");
  const signIn = $("signInBtn");
  const reset = $("resetPasswordBtn");
  const signOut = $("signOutBtn");

  function message(text) {
    status.textContent = text;
  }

  function credentials() {
    const e = email.value.trim();
    const p = password.value;
    if (!e || !p) {
      message("لطفاً ایمیل و رمز عبور را وارد کنید.");
      return null;
    }
    return { email: e, password: p };
  }

  signUp.addEventListener("click", async () => {
    const data = credentials();
    if (!data) return;
    message("در حال ثبت‌نام...");
    const { data: result, error } = await client.auth.signUp({
      ...data,
      options: {
        emailRedirectTo: window.location.origin + window.location.pathname
      }
    });
    if (error) return message("خطا: " + error.message);
    message(result.session
      ? "ثبت‌نام موفق بود و وارد حساب شدید."
      : "ثبت‌نام انجام شد. ایمیل خود را برای تأیید حساب بررسی کنید.");
  });

  signIn.addEventListener("click", async () => {
    const data = credentials();
    if (!data) return;
    message("در حال ورود...");
    const { error } = await client.auth.signInWithPassword(data);
    if (error) return message("خطا: " + error.message);
  });

  reset.addEventListener("click", async () => {
    const e = email.value.trim();
    if (!e) return message("ابتدا ایمیل خود را وارد کنید.");
    message("در حال ارسال لینک بازیابی...");
    const { error } = await client.auth.resetPasswordForEmail(e, {
      redirectTo: window.location.origin + window.location.pathname
    });
    message(error ? "خطا: " + error.message : "اگر ایمیل ثبت‌شده باشد، لینک بازیابی برای آن ارسال می‌شود.");
  });

  const updateButton = document.createElement("button");
  updateButton.type = "button";
  updateButton.textContent = "ثبت رمز جدید";
  updateButton.hidden = true;
  $("authCard").appendChild(updateButton);

  updateButton.addEventListener("click", async () => {
    const p = password.value;
    if (!p || p.length < 6) return message("رمز جدید باید حداقل ۶ نویسه باشد.");
    const { error } = await client.auth.updateUser({ password: p });
    message(error ? "خطا: " + error.message : "رمز عبور با موفقیت تغییر کرد.");
    if (!error) updateButton.hidden = true;
  });

  signOut.addEventListener("click", async () => {
    message("در حال خروج...");
    const { error } = await client.auth.signOut();
    if (error) message("خطا: " + error.message);
  });

  client.auth.onAuthStateChange((event, session) => {
    if (session) {
      userEmail.textContent = session.user.email || "";
      message("وارد حساب شدید: " + session.user.email);
      signOut.hidden = false;
    } else {
      userEmail.textContent = "";
      message("برای همگام‌سازی اطلاعات، وارد حساب خود شوید.");
      signOut.hidden = true;
    }
    if (event === "PASSWORD_RECOVERY") {
      updateButton.hidden = false;
      message("رمز جدید را وارد کنید و روی «ثبت رمز جدید» بزنید.");
    }
  });


  // Pi Network authentication - independent from Supabase
  const piSignIn = $("piSignInBtn");
  const piStatus = $("piAuthStatus");

  if (piSignIn && piStatus) {
    piSignIn.addEventListener("click", async () => {
      if (piSignIn.disabled) return;

      piSignIn.disabled = true;
      piStatus.textContent = "در حال آماده‌سازی Pi Network...";

      try {
        const initialized = await window.BOOF_PI?.initPromise;

        if (!initialized || !window.Pi) {
          throw new Error(window.BOOF_PI?.error || "Pi SDK آماده نیست.");
        }

        piStatus.textContent = "لطفاً ورود را در Pi تأیید کنید...";
        const auth = await window.Pi.authenticate(["username"]);

        if (!auth || !auth.accessToken) {
          throw new Error("توکن ورود از Pi دریافت نشد.");
        }

        piStatus.textContent = "در حال تأیید هویت در سرور...";

        const response = await fetch("/api/pi/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: auth.accessToken })
        });

        const result = await response.json();

        if (!response.ok || result.verified !== true) {
          throw new Error(result.error || "تأیید هویت ناموفق بود.");
        }

        window.BOOF_PI.user = {
          uid: result.uid,
          username: result.username
        };

        piStatus.textContent = "ورود موفق با Pi: " +
          (result.username || "کاربر Pi");

      } catch (error) {
        console.error("Pi authentication failed:", error);
        piStatus.textContent = "خطا در ورود با Pi: " +
          (error.message || "خطای ناشناخته");
      } finally {
        piSignIn.disabled = false;
      }
    });
  }

  window.WHEATPI_AUTH = client;
})();
