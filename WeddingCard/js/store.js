(function (global) {
  const STORAGE_KEY = "weddingInvite.config.v1";
  const DB_NAME = "weddingInvite";
  const DB_STORE = "assets";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function mergeConfig(base, extra) {
    const next = clone(base);
    if (!extra || typeof extra !== "object") return next;
    Object.keys(extra).forEach((key) => {
      if (extra[key] !== undefined && extra[key] !== null) {
        next[key] = extra[key];
      }
    });
    return next;
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function idbGet(key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const request = tx.objectStore(DB_STORE).get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async function idbSet(key, value) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbDelete(key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function loadRemoteDefaults() {
    try {
      const response = await fetch("data/wedding.json", { cache: "no-store" });
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      return null;
    }
  }

  function loadSavedConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  async function loadWedding() {
    let config = clone(global.DEFAULT_WEDDING);
    const remote = await loadRemoteDefaults();
    if (remote) config = mergeConfig(config, remote);
    const saved = loadSavedConfig();
    if (saved) config = mergeConfig(config, saved);

    const poster = await idbGet("poster");
    const video = await idbGet("video");
    const soundtrack = await idbGet("soundtrack");
    const defaultPoster = "assets/invitation-dummy.png";
    const defaultVideo = "assets/invitation-dummy.mp4";

    return {
      config,
      posterUrl: poster ? URL.createObjectURL(poster.blob) : defaultPoster,
      posterName: poster ? poster.name : config.posterFileName || "invitation-dummy.png",
      videoUrl: video ? URL.createObjectURL(video.blob) : defaultVideo,
      videoName: video ? video.name : config.videoFileName || "invitation-dummy.mp4",
      soundtrackUrl: soundtrack ? URL.createObjectURL(soundtrack.blob) : "assets/soundtrack.wav",
      soundtrackName: soundtrack ? soundtrack.name : config.musicFileName || "Default instrumental",
      hasCustomPoster: Boolean(poster),
      hasCustomVideo: Boolean(video),
      hasCustomSoundtrack: Boolean(soundtrack)
    };
  }

  async function saveWedding(config, files) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    if (files && files.poster) {
      await idbSet("poster", { name: files.poster.name, blob: files.poster });
    }
    if (files && files.video) {
      await idbSet("video", { name: files.video.name, blob: files.video });
    }
    if (files && files.soundtrack) {
      await idbSet("soundtrack", { name: files.soundtrack.name, blob: files.soundtrack });
    }
    if (files && files.clearPoster) await idbDelete("poster");
    if (files && files.clearVideo) await idbDelete("video");
    if (files && files.clearSoundtrack) await idbDelete("soundtrack");
    localStorage.setItem("weddingInvite.updatedAt", String(Date.now()));
  }

  async function resetWedding() {
    localStorage.removeItem(STORAGE_KEY);
    await idbDelete("poster");
    await idbDelete("video");
    await idbDelete("soundtrack");
    localStorage.setItem("weddingInvite.updatedAt", String(Date.now()));
  }

  function downloadJson(config) {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "wedding.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  global.WeddingStore = {
    loadWedding,
    saveWedding,
    resetWedding,
    downloadJson,
    mergeConfig,
    clone
  };
})(window);
