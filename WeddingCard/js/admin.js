(function () {
  const form = document.getElementById("editorForm");
  const status = document.getElementById("status");
  const preview = document.getElementById("previewFrame");
  const posterInput = document.getElementById("posterInput");
  const videoInput = document.getElementById("videoInput");
  const musicInput = document.getElementById("musicInput");
  const importInput = document.getElementById("importInput");
  const volumeInput = document.getElementById("musicVolume");
  const volumeValue = document.getElementById("volumeValue");
  const musicPreview = document.getElementById("musicPreview");

  let current = window.WeddingStore.clone(window.DEFAULT_WEDDING);
  let pendingPoster = null;
  let pendingVideo = null;
  let pendingSoundtrack = null;
  let clearPoster = false;
  let clearVideo = false;
  let clearSoundtrack = false;
  let previewUrls = [];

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

  function rememberUrl(url) {
    previewUrls.push(url);
    return url;
  }

  function revokePreviewUrls() {
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    previewUrls = [];
  }

  function refreshPreview() {
    preview.src = "index.html?preview=" + Date.now();
  }

  async function hydrate() {
    const state = await window.WeddingStore.loadWedding();
    current = state.config;
    fillForm(current);
    document.getElementById("posterName").textContent = state.posterName || "No invitation image";
    document.getElementById("videoName").textContent = state.videoName || "No invitation video";
    document.getElementById("musicName").textContent = state.soundtrackName;
    const posterPreview = document.getElementById("posterPreview");
    if (state.posterUrl) {
      posterPreview.hidden = false;
      posterPreview.src = state.posterUrl;
    } else {
      posterPreview.hidden = true;
    }
    const videoPreview = document.getElementById("videoPreview");
    if (state.videoUrl) {
      videoPreview.hidden = false;
      videoPreview.src = state.videoUrl;
    } else {
      videoPreview.hidden = true;
      videoPreview.removeAttribute("src");
    }
    musicPreview.src = state.soundtrackUrl;
  }

  volumeInput.addEventListener("input", () => {
    volumeValue.textContent = Math.round(Number(volumeInput.value) * 100) + "%";
  });

  posterInput.addEventListener("change", () => {
    const file = posterInput.files[0];
    if (!file) return;
    pendingPoster = file;
    clearPoster = false;
    document.getElementById("posterName").textContent = file.name;
    const posterPreview = document.getElementById("posterPreview");
    posterPreview.hidden = false;
    posterPreview.src = rememberUrl(URL.createObjectURL(file));
  });

  videoInput.addEventListener("change", () => {
    const file = videoInput.files[0];
    if (!file) return;
    pendingVideo = file;
    clearVideo = false;
    document.getElementById("videoName").textContent = file.name;
    const videoPreview = document.getElementById("videoPreview");
    videoPreview.hidden = false;
    videoPreview.src = rememberUrl(URL.createObjectURL(file));
  });

  musicInput.addEventListener("change", () => {
    const file = musicInput.files[0];
    if (!file) return;
    pendingSoundtrack = file;
    clearSoundtrack = false;
    document.getElementById("musicName").textContent = file.name;
    musicPreview.src = rememberUrl(URL.createObjectURL(file));
  });

  document.getElementById("clearPosterBtn").addEventListener("click", () => {
    pendingPoster = null;
    clearPoster = true;
    posterInput.value = "";
    document.getElementById("posterName").textContent = "invitation-dummy.png";
    const posterPreview = document.getElementById("posterPreview");
    posterPreview.hidden = false;
    posterPreview.src = "assets/invitation-dummy.png";
  });

  document.getElementById("clearVideoBtn").addEventListener("click", () => {
    pendingVideo = null;
    clearVideo = true;
    videoInput.value = "";
    document.getElementById("videoName").textContent = "invitation-dummy.mp4";
    const videoPreview = document.getElementById("videoPreview");
    videoPreview.hidden = false;
    videoPreview.src = "assets/invitation-dummy.mp4";
  });

  document.getElementById("clearMusicBtn").addEventListener("click", () => {
    pendingSoundtrack = null;
    clearSoundtrack = true;
    musicInput.value = "";
    document.getElementById("musicName").textContent = "Default instrumental";
    musicPreview.src = "assets/soundtrack.wav";
  });

  document.getElementById("saveBtn").addEventListener("click", async () => {
    current = readForm();
    current.posterFileName = pendingPoster ? pendingPoster.name : (clearPoster ? "" : current.posterFileName);
    current.videoFileName = pendingVideo ? pendingVideo.name : (clearVideo ? "" : current.videoFileName);
    current.musicFileName = pendingSoundtrack ? pendingSoundtrack.name : (clearSoundtrack ? "Default instrumental" : current.musicFileName);
    await window.WeddingStore.saveWedding(current, {
      poster: pendingPoster,
      video: pendingVideo,
      soundtrack: pendingSoundtrack,
      clearPoster,
      clearVideo,
      clearSoundtrack
    });
    pendingPoster = null;
    pendingVideo = null;
    pendingSoundtrack = null;
    clearPoster = false;
    clearVideo = false;
    clearSoundtrack = false;
    showStatus("Saved. The invitation page now uses these details and soundtrack.");
    refreshPreview();
  });

  document.getElementById("resetBtn").addEventListener("click", async () => {
    if (!window.confirm("Reset all invitation fields, image, video, and soundtrack to the defaults?")) return;
    await window.WeddingStore.resetWedding();
    pendingPoster = null;
    pendingVideo = null;
    pendingSoundtrack = null;
    clearPoster = false;
    clearVideo = false;
    clearSoundtrack = false;
    await hydrate();
    showStatus("Defaults restored.");
    refreshPreview();
  });

  document.getElementById("exportBtn").addEventListener("click", () => {
    window.WeddingStore.downloadJson(readForm());
    showStatus("wedding.json downloaded.");
  });

  importInput.addEventListener("change", async () => {
    const file = importInput.files[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      current = window.WeddingStore.mergeConfig(window.DEFAULT_WEDDING, imported);
      fillForm(current);
      showStatus("Imported details. Click Save changes to apply them.");
    } catch (error) {
      showStatus("That file could not be read as wedding.json.");
    }
  });

  document.getElementById("refreshPreview").addEventListener("click", refreshPreview);
  window.addEventListener("beforeunload", revokePreviewUrls);

  hydrate();
})();
