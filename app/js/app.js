(() => {
  console.log("WHEATPI APP JS LOADED");
  const client = window.WHEATPI_AUTH;
  const $ = id => document.getElementById(id);
  let currentUser = null;

  async function loadOrchards() {
    const list = $("orchardList");
    if (!list) return;

    if (!currentUser) {
      list.textContent = t("loginFirst");
      return;
    }

    list.textContent = t("loading");

    const { data, error } = await client
      .from("orchards")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) {
      list.textContent = t("orchardFetchError") + error.message;
      return;
    }

    list.innerHTML = "";

    if (!data.length) {
      list.textContent = t("noOrchards");
      return;
    }

    data.forEach(o => {
      const box = document.createElement("div");
      box.className = "item";

      const title = document.createElement("h3");
      title.textContent = "🌳 " + o.name;

      const info = document.createElement("p");
      info.textContent = t("location") + ": " + (o.location || "-") +
        " | " + t("area") + ": " + (o.area ?? "-") +
        " " + t("meters") + " | " + t("count") + ": " + (o.trees ?? "-");
      const gpsInfo = document.createElement("p");
      gpsInfo.textContent = t("gpsCoordinates") + ": " +
        (o.latitude ?? t("notRegistered")) + " , " +
        (o.longitude ?? t("notRegistered"));

      const product = document.createElement("p");
      product.textContent = t("product") + ": " + (o.product || "-");

      const notes = document.createElement("p");
      notes.textContent = t("notes") + ": " + (o.notes || "-");

      const btn = document.createElement("button");
      btn.textContent = t("deleteOrchard");
      btn.className = "delete";

      btn.addEventListener("click", async () => {
        if (!confirm(t("confirmDelete"))) return;

        const { error } = await client
          .from("orchards")
          .delete()
          .eq("id", o.id)
          .eq("user_id", currentUser.id);

        if (error) {
          alert(t("orchardDeleteError") + error.message);
          return;
        }

        await loadOrchards();
        window.BOOF_DATA?.emit("orchards", "delete");
      });

      box.append(title, info, gpsInfo, product, notes, btn);
      list.appendChild(box);
    });
  }


  window.addEventListener("languageChanged", () => {
    loadOrchards();
  });

  document.addEventListener("DOMContentLoaded", async () => {
    const form = $("orchardForm");
    const list = $("orchardList");

    if (!client) {
      if (list) list.textContent = t("supabaseUnavailable");
      return;
    }

    const { data, error } = await client.auth.getSession();

    if (error) {
      if (list) list.textContent = error.message;
      return;
    }

    currentUser = data.session?.user || null;
    await loadOrchards();

    client.auth.onAuthStateChange((event, session) => {
      setTimeout(() => {
        currentUser = session?.user || null;
        loadOrchards();
      }, 0);
    });

    const gpsButton = $("getOrchardGPS");

  if (gpsButton) {
    gpsButton.addEventListener("click", () => {
      if (!navigator.geolocation) {
        alert(t("gpsUnsupported"));
        return;
      }

      gpsButton.disabled = true;
      gpsButton.textContent = t("gettingLocation");

      navigator.geolocation.getCurrentPosition(
        position => {
          $("latitude").value = position.coords.latitude;
          $("longitude").value = position.coords.longitude;
          gpsButton.disabled = false;
          gpsButton.textContent = t("setGPS");
          alert(t("gpsSuccess"));
        },
        error => {
          gpsButton.disabled = false;
          gpsButton.textContent = t("setGPS");
          alert(t("gpsError") + error.message);
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );
    });
  }

  form.addEventListener("submit", async e => {
      e.preventDefault();

      if (!currentUser) {
        alert(t("loginFirst"));
        return;
      }

      const orchard = {
        user_id: currentUser.id,
        name: $("name").value.trim(),
        location: $("location").value.trim(),
        latitude: $("latitude").value === "" ? null : Number($("latitude").value),
        longitude: $("longitude").value === "" ? null : Number($("longitude").value),
        area: $("area").value === "" ? null : Number($("area").value),
        trees: $("trees").value === "" ? null : Number($("trees").value),
        product: $("product").value,
        notes: $("notes").value.trim()
      };

      if (!orchard.name) {
        alert(t("enterOrchardName"));
        return;
      }

      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      button.textContent = t("saving");

      const { data, error } = await client
        .from("orchards")
        .insert(orchard)
        .select();

      console.log("SUPABASE INSERT RESULT:", { data, error });

      button.disabled = false;
      button.textContent = t("save");

      if (error) {
        alert(t("orchardSaveError") + error.message);
        return;
      }

      form.reset();
      await loadOrchards();
      window.BOOF_DATA?.emit("orchards", "insert");
      alert(t("orchardSaved"));
    });
  });
})();

document.addEventListener("DOMContentLoaded", () => {
  const printButton = document.getElementById("printOrchards");

  if (!printButton) return;

  printButton.addEventListener("click", () => {
    const list = document.getElementById("orchardList");
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert(t("printPermission"));
      return;
    }

    const report = list.cloneNode(true);
    report.querySelectorAll("button").forEach(button => button.remove());

    const lang = localStorage.getItem("wheatpi_language") || "fa";
    const isEnglish = lang === "en";
    const direction = isEnglish ? "ltr" : "rtl";
    const reportTitle = isEnglish ? "Orchard and Farm Report" : t("printReport");
    const printDate = isEnglish ? new Date().toLocaleDateString("en-US") : new Date().toLocaleDateString("fa-IR");
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="${lang}" dir="${direction}">
      <head>
        <meta charset="UTF-8">
        <title>${isEnglish ? "Orchard Report - RAVEN AGRI" : "گزارش باغ‌ها - RAVEN AGRI"}</title>
        <style>
          body { font-family: sans-serif; direction: ${direction}; padding: 25px; color: #222; }
          h1 { text-align: center; }
          .item { border: 1px solid #999; padding: 15px; margin: 15px 0; border-radius: 8px; }
          p { line-height: 2; }
          @page { size: A4; margin: 15mm; }
        </style>
      </head>
      <body>
        <h1>🌾 RAVEN AGRI</h1>
        <h2>${reportTitle}</h2>
        <p>${t("printDate")}: ${printDate}</p>
        ${report.outerHTML}
      </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.onload = () => printWindow.print();
  });
});
