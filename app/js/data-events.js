(() => {
  "use strict";

  window.BOOF_DATA = {
    emit(table, action) {
      window.dispatchEvent(
        new CustomEvent("boof:data-changed", {
          detail: {
            table: table || "unknown",
            action: action || "update",
            timestamp: Date.now()
          }
        })
      );
    },

    onChange(callback) {
      if (typeof callback !== "function") return;

      window.addEventListener("boof:data-changed", event => {
        callback(event.detail);
      });
    }
  };

  console.log("BOOF Agri live data events ready.");
})();
