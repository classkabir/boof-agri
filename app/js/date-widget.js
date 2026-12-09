(() => {
  function createDateWidget() {
    if (document.getElementById("wheatpiDateWidget")) return;

    const box = document.createElement("div");
    box.id = "wheatpiDateWidget";

    box.innerHTML = `
      <div class="wp-date-day" id="wpDay"></div>
      <div class="wp-date-shamsi" id="wpShamsi"></div>
      <div class="wp-date-line" id="wpGregorian"></div>
      <div class="wp-date-line" id="wpHijri"></div>
    `;

    const style = document.createElement("style");
    style.textContent = `
      #wheatpiDateWidget {
        position: static;
        bottom: auto;
        left: auto;
        z-index: 99999;
        background: transparent;
        color: white;
        border: 0;
        border-radius: 0;
        padding: 5px 15px;
        min-width: 0;
        text-align: right;
        direction: rtl;
        font-family: Tahoma, sans-serif;
        box-shadow: none;
        pointer-events: none;
      }
      #wheatpiDateWidget .wp-date-day {
        color: #91e69d;
        font-size: 12px;
        font-weight: bold;
        margin-bottom: 2px;
      }
      #wheatpiDateWidget .wp-date-shamsi {
        font-size: 12px;
        font-weight: bold;
        margin-bottom: 2px;
      }
      #wheatpiDateWidget .wp-date-line {
        font-size: 11px;
        color: #d1e5d5;
        margin-top: 2px;
      }
    `;

    document.head.appendChild(style);
    document.querySelector("main").before(box);

    function updateDate() {
      const now = new Date();
      const lang = document.documentElement.lang || "fa";
      const fa = lang === "fa";

      const format = (locale, options) =>
        new Intl.DateTimeFormat(locale, options).format(now);

      document.getElementById("wpDay").textContent =
        format("fa-IR-u-ca-persian", { weekday: "long" });

      document.getElementById("wpShamsi").textContent =
        format("fa-IR-u-ca-persian", {
          day: "numeric", month: "long", year: "numeric"
        });

      document.getElementById("wpGregorian").textContent =
        format("en-GB", {
          day: "numeric", month: "long", year: "numeric"
        });

      document.getElementById("wpHijri").textContent =
        format("fa-IR-u-ca-islamic", {
          day: "numeric", month: "long", year: "numeric"
        });
    }

    updateDate();
    setInterval(updateDate, 60000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createDateWidget);
  } else {
    createDateWidget();
  }
})();
