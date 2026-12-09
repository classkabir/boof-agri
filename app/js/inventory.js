(() => {
  const client = window.WHEATPI_AUTH;
  const $ = id => document.getElementById(id);

  const form = $("inventoryForm");
  const status = $("inventoryStatus");
  const list = $("inventoryList");
  const barcodeInput = $("inventoryBarcode");

  if (!client || !form) {
    message("inventoryMissing", "Inventory connection or form not found.");
    return;
  }

  let scanner = null;

  function tr(key, fallback) {
    return typeof window.t === "function" ? window.t(key) : fallback;
  }

  function message(key, fallback) {
    status.textContent = fallback === undefined ? key : tr(key, fallback);
  }

  async function loadInventory() {
    const { data, error } = await client
      .from("agro_inventory")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      list.textContent = "خطا در دریافت انبار: " + error.message;
      return;
    }

    list.replaceChildren();

    if (!data.length) {
      list.textContent = tr("inventoryEmpty", "No products have been registered yet.");
      return;
    }

    data.forEach(item => {
      const card = document.createElement("div");
      card.style.cssText =
        "border:1px solid #ccc;border-radius:10px;padding:12px;margin:10px 0";

      const title = document.createElement("strong");
      title.textContent = item.name + " — " + item.category;

      const details = document.createElement("p");
      details.textContent =
        "موجودی: " + item.quantity + " " + item.unit +
        (item.barcode ? " | بارکد: " + item.barcode : "") +
        (item.expiry_date ? " | انقضا: " + item.expiry_date : "");

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = tr("inventoryDelete", "🗑 Delete item");
      remove.addEventListener("click", async () => {
        if (!confirm(tr("inventoryConfirmDelete", "Delete this item from inventory?"))) return;

        const { error } = await client
          .from("agro_inventory")
          .delete()
          .eq("id", item.id);

        if (error) {
          message("inventoryDeleteError", "Delete error: ") ; status.textContent += error.message;
          return;
        }

        message("inventoryDeleted", "Item deleted.");
        await loadInventory();
        window.BOOF_DATA?.emit("agro_inventory", "delete");
      });

      card.append(title, details, remove);
      list.appendChild(card);
    });
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const { data: { user }, error: userError } =
      await client.auth.getUser();

    if (userError || !user) {
      message("inventoryLogin", "Please sign in first.");
      return;
    }

    const barcode = barcodeInput.value.trim();

    const item = {
      user_id: user.id,
      barcode: barcode || null,
      name: $("inventoryName").value.trim(),
      category: $("inventoryCategory").value,
      active_ingredient: $("inventoryIngredient").value.trim(),
      manufacturer: $("inventoryManufacturer").value.trim(),
      quantity: Number($("inventoryQuantity").value),
      unit: $("inventoryUnit").value,
      expiry_date: $("inventoryExpiry").value || null,
      notes: $("inventoryNotes").value.trim()
    };

    if (!item.name || !Number.isFinite(item.quantity) || item.quantity < 0) {
      message("inventoryInvalid", "Enter a product name and a valid quantity.");
      return;
    }

    message("inventorySaving", "Saving product...");

    let result;

    if (barcode) {
      result = await client
        .from("agro_inventory")
        .upsert(item, { onConflict: "user_id,barcode" });
    } else {
      result = await client
        .from("agro_inventory")
        .insert(item);
    }

    if (result.error) {
      message("inventorySaveError", "Save error: ") ; status.textContent += result.error.message;
      return;
    }

    form.reset();
    $("inventoryQuantity").value = 0;
    message("کالا با موفقیت در انبار ثبت شد.");
    await loadInventory();
    window.BOOF_DATA?.emit("agro_inventory", "upsert");
  });

  $("startInventoryScan").addEventListener("click", async () => {
    if (!window.Html5Qrcode) {
      message("کتابخانه اسکن بارکد بارگذاری نشده است.");
      return;
    }

    if (scanner) return;

    scanner = new Html5Qrcode("inventoryScanner");

    try {
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 150 } },
        async decodedText => {
          barcodeInput.value = decodedText;
          message("بارکد خوانده شد: " + decodedText);
          await stopScanner();
        },
        () => {}
      );
      message("دوربین فعال است؛ بارکد را مقابل دوربین بگیرید.");
    } catch (error) {
      scanner = null;
      message("خطای دوربین: " + error);
    }
  });

  async function stopScanner() {
    if (!scanner) return;

    try {
      if (scanner.isScanning) await scanner.stop();
      await scanner.clear();
    } catch (error) {
      console.error(error);
    }

    scanner = null;
  }

  $("stopInventoryScan").addEventListener("click", async () => {
    await stopScanner();
    message("دوربین متوقف شد.");
  });

  client.auth.onAuthStateChange(() => {
    loadInventory();
  });

  loadInventory();
})();
