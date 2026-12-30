(function () {
  const form = document.getElementById("editorForm");
  const status = document.getElementById("status");
  const preview = document.getElementById("previewFrame");
  const importInput = document.getElementById("importInput");
  const volumeInput = document.getElementById("musicVolume");
  const volumeValue = document.getElementById("volumeValue");
  const musicPreview = document.getElementById("musicPreview");

  let current = window.WeddingStore.clone(window.DEFAULT_WEDDING);

  function showStatus(message) {
    status.hidden = false;
    status.textContent = message;
  }

  function zoneOffset(timeZone, utcDate) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).formatToParts(utcDate);
    const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const hour = map.hour === "24" ? "00" : map.hour;
    const zoned = Date.UTC(Number(map.year), Number(map.month) - 1, Number(map.day), Number(hour), Number(map.minute), Number(map.second));
    const diffMin = Math.round((zoned - utcDate.getTime()) / 60000);
    const sign = diffMin >= 0 ? "+" : "-";
    const abs = Math.abs(diffMin);
    return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
  }

  function toLocalInput(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const timeZone = current.timezone || "Asia/Kolkata";
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date);
    const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
  }

  function fromLocalInput(value, fallback) {
    if (!value) return fallback;
    const timeZone = current.timezone || "Asia/Kolkata";
    const guess = new Date(value + zoneOffset(timeZone, new Date(value + "Z")));
    if (Number.isNaN(guess.getTime())) return fallback;
    return `${value}:00${zoneOffset(timeZone, guess)}`;
  }

  function fillForm(config) {
    Array.from(form.elements).forEach((field) => {
      if (!field.name || config[field.name] === undefined) return;
      if (field.name === "eventStartIso" || field.name === "eventEndIso") {
        field.value = toLocalInput(config[field.name]);
      } else if (field.name === "musicVolume") {
        field.value = config.musicVolume;
      } else {
        field.value = config[field.name];
      }
    });
    volumeValue.textContent = Math.round(Number(config.musicVolume) * 100) + "%";
  }

  function readForm() {
    const next = window.WeddingStore.clone(current);
    Array.from(form.elements).forEach((field) => {
      if (!field.name) return;
      if (field.name === "eventStartIso" || field.name === "eventEndIso") {
        next[field.name] = fromLocalInput(field.value, current[field.name]);
      } else if (field.name === "musicVolume") {
        next.musicVolume = Number(field.value);
      } else {
        next[field.name] = field.value;
      }
    });
    return next;
  }

  function updateMediaPreview(config) {
    const posterPreview = document.getElementById("posterPreview");
    if (config.posterSrc) {
      posterPreview.hidden = false;
      posterPreview.src = config.posterSrc;
    } else {
      posterPreview.hidden = true;
      posterPreview.removeAttribute("src");
    }

    const videoPreview = document.getElementById("videoPreview");
    if (config.videoSrc) {
      videoPreview.hidden = false;
      videoPreview.src = config.videoSrc;
    } else {
      videoPreview.hidden = true;
      videoPreview.removeAttribute("src");
    }

    musicPreview.src = config.soundtrackSrc || "assets/soundtrack.wav";
  }

  function sendPreview(config) {
    if (!preview.contentWindow) return;
    preview.contentWindow.postMessage({ type: "wedding-preview", config }, window.location.origin);
  }

  function refreshPreview() {
    preview.src = "index.html?preview=" + Date.now();
  }

  async function hydrate() {
    const state = await window.WeddingStore.loadWedding();
    current = state.config;
    fillForm(current);
    updateMediaPreview(current);
  }

  function parseImportedFile(text) {
    const trimmed = text.trim();
    if (trimmed.startsWith("{")) return JSON.parse(trimmed);
    const sandbox = {};
    const readDefaults = new Function("window", trimmed + "\nreturn window.DEFAULT_WEDDING;");
    const imported = readDefaults(sandbox);
    if (!imported || typeof imported !== "object") throw new Error("Unsupported file");
    return imported;
  }

  volumeInput.addEventListener("input", () => {
    volumeValue.textContent = Math.round(Number(volumeInput.value) * 100) + "%";
    sendPreview(readForm());
  });

  form.addEventListener("input", () => {
    const next = readForm();
    updateMediaPreview(next);
    sendPreview(next);
  });

  document.getElementById("saveBtn").addEventListener("click", () => {
    current = readForm();
    window.WeddingStore.downloadDefaults(current);
    showStatus("defaults.js downloaded. Replace WeddingCard/js/defaults.js with that file, then refresh the invitation.");
  });

  document.getElementById("resetBtn").addEventListener("click", async () => {
    await hydrate();
    showStatus("Reloaded values from js/defaults.js.");
    refreshPreview();
  });

  document.getElementById("exportBtn").addEventListener("click", () => {
    window.WeddingStore.downloadJson(readForm());
    showStatus("wedding.json downloaded. The invitation still reads js/defaults.js.");
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files[0];
    if (!file) return;
    try {
      const imported = parseImportedFile(await file.text());
      current = window.WeddingStore.mergeConfig(window.DEFAULT_WEDDING, imported);
      fillForm(current);
      updateMediaPreview(current);
      sendPreview(current);
      showStatus("Imported details. Download defaults.js and replace js/defaults.js to publish them.");
    } catch (error) {
      showStatus("That file could not be read as wedding.json or defaults.js.");
    }
  });

  preview.addEventListener("load", () => {
    sendPreview(readForm());
  });

  document.getElementById("refreshPreview").addEventListener("click", refreshPreview);

  hydrate();
})();
