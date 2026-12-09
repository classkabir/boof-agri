(() => {
  "use strict";

  const STORAGE_KEY = "boof_agri_theme";

  const themes = {
    forest: {
      name: "جنگل سبز",
      colors: {
        "--bg": "#14251c",
        "--surface": "#1b3024",
        "--surface-2": "#254332",
        "--green": "#83d99a",
        "--gold": "#e5bd68",
        "--muted": "#b2c8b7",
        "--border": "rgba(229,189,104,.24)",
        "--page-glow": "#294a35",
        "--header-start": "#173b29",
        "--header-end": "#10271b",
        "--card-start": "#244331",
        "--card-end": "#172b20",
        "--button-start": "#315b3d",
        "--button-end": "#1b3827",
        "--button-active": "#47794f",
        "--input-bg": "#10251a",
        "--input-border": "#45664c",
        "--welcome-start": "#28583a",
        "--welcome-end": "#10251a"
      }
    },
    ocean: {
      name: "اقیانوس آبی",
      colors: {
        "--bg": "#111d32",
        "--surface": "#1a2b45",
        "--surface-2": "#263e5e",
        "--green": "#83c7f5",
        "--gold": "#f0ca78",
        "--muted": "#b3c9df",
        "--border": "rgba(117,185,242,.28)",
        "--page-glow": "#203e65",
        "--header-start": "#19395b",
        "--header-end": "#10243d",
        "--card-start": "#254466",
        "--card-end": "#182d48",
        "--button-start": "#315d86",
        "--button-end": "#1d3b5d",
        "--button-active": "#3979ad",
        "--input-bg": "#13243a",
        "--input-border": "#42688d",
        "--welcome-start": "#285783",
        "--welcome-end": "#142b48"
      }
    },
    royal: {
      name: "بنفش سلطنتی",
      colors: {
        "--bg": "#21172e",
        "--surface": "#30213f",
        "--surface-2": "#443052",
        "--green": "#d2a4f0",
        "--gold": "#edcc8c",
        "--muted": "#c8b7d8",
        "--border": "rgba(210,164,240,.25)",
        "--page-glow": "#49305e",
        "--header-start": "#432653",
        "--header-end": "#261833",
        "--card-start": "#49335c",
        "--card-end": "#2b1d3b",
        "--button-start": "#65447e",
        "--button-end": "#382448",
        "--button-active": "#80569d",
        "--input-bg": "#261a34",
        "--input-border": "#684d7d",
        "--welcome-start": "#57336e",
        "--welcome-end": "#281a39"
      }
    },
    earth: {
      name: "خاک و چوب",
      colors: {
        "--bg": "#2b211b",
        "--surface": "#3a2b22",
        "--surface-2": "#503b2d",
        "--green": "#b8d49a",
        "--gold": "#e9b878",
        "--muted": "#d0bda9",
        "--border": "rgba(233,184,120,.27)",
        "--page-glow": "#60442e",
        "--header-start": "#543722",
        "--header-end": "#302219",
        "--card-start": "#59402e",
        "--card-end": "#38281f",
        "--button-start": "#765236",
        "--button-end": "#493324",
        "--button-active": "#906440",
        "--input-bg": "#30231b",
        "--input-border": "#76583e",
        "--welcome-start": "#765033",
        "--welcome-end": "#34251c"
      }
    },
    turquoise: {
      name: "فیروزه‌ای",
      colors: {
        "--bg": "#14272c",
        "--surface": "#1b3439",
        "--surface-2": "#285057",
        "--green": "#75ddd1",
        "--gold": "#e8c77d",
        "--muted": "#b2cece",
        "--border": "rgba(101,214,206,.25)",
        "--page-glow": "#24535a",
        "--header-start": "#17464b",
        "--header-end": "#122d34",
        "--card-start": "#285158",
        "--card-end": "#1a343a",
        "--button-start": "#347078",
        "--button-end": "#1e464e",
        "--button-active": "#438f91",
        "--input-bg": "#142b30",
        "--input-border": "#47777a",
        "--welcome-start": "#28666a",
        "--welcome-end": "#17383d"
      }
    },
    light: {
      name: "روشن و مینیمال",
      colors: {
        "--bg": "#eef2ed",
        "--surface": "#ffffff",
        "--surface-2": "#e3ebe3",
        "--green": "#28633d",
        "--gold": "#946b24",
        "--muted": "#526456",
        "--border": "rgba(40,99,61,.2)",
        "--page-glow": "#dce9dc",
        "--header-start": "#e0eee2",
        "--header-end": "#cbded0",
        "--card-start": "#ffffff",
        "--card-end": "#f2f6f1",
        "--button-start": "#dcecdf",
        "--button-end": "#c8dfce",
        "--button-active": "#b3d5bb",
        "--input-bg": "#ffffff",
        "--input-border": "#a9c5ae",
        "--welcome-start": "#d7eadb",
        "--welcome-end": "#c3ddca",
        "--text": "#24372a",
        "--button-text": "#203b29"
      }
    }
  };

  function applyTheme(themeId, save = true) {
    const theme = themes[themeId] || themes.forest;
    const root = document.documentElement;

    root.dataset.theme = themeId in themes ? themeId : "forest";

    root.style.setProperty("--text", theme.colors["--text"] || "#f3f7f1");
    root.style.setProperty("--button-text", theme.colors["--button-text"] || "#f4f8ef");

    Object.entries(theme.colors).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    if (save) {
      try {
        localStorage.setItem(STORAGE_KEY, themeId in themes ? themeId : "forest");
      } catch (error) {
        console.warn("Theme preference could not be saved:", error);
      }
    }

    document.querySelectorAll("[data-theme-choice]").forEach(button => {
      const selected = button.dataset.themeChoice === root.dataset.theme;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

    window.dispatchEvent(new CustomEvent("boofThemeChanged", {
      detail: { id: root.dataset.theme, name: theme.name }
    }));
  }

  function initialize() {
    let savedTheme = "forest";

    try {
      savedTheme = localStorage.getItem(STORAGE_KEY) || "forest";
    } catch (error) {
      console.warn("Theme preference could not be read:", error);
    }

    applyTheme(savedTheme, false);

    document.addEventListener("click", event => {
      const button = event.target.closest("[data-theme-choice]");
      if (!button) return;
      applyTheme(button.dataset.themeChoice);
    });
  }

  window.BOOF_THEME = {
    themes,
    apply: applyTheme,
    current: () => document.documentElement.dataset.theme || "forest"
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
