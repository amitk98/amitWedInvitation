(function (global) {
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

  function assetUrl(path, fallback) {
    const value = typeof path === "string" ? path.trim() : "";
    return value || fallback;
  }

  async function loadWedding() {
    const config = clone(global.DEFAULT_WEDDING || {});
    const posterUrl = assetUrl(config.posterSrc, "");
    const videoUrl = assetUrl(config.videoSrc, "");
    const soundtrackUrl = assetUrl(config.soundtrackSrc, "assets/soundtrack.wav");

    return {
      config,
      posterUrl,
      posterName: config.posterFileName || posterUrl.split("/").pop() || "",
      videoUrl,
      videoName: config.videoFileName || videoUrl.split("/").pop() || "",
      soundtrackUrl,
      soundtrackName: config.musicFileName || soundtrackUrl.split("/").pop() || "Default instrumental",
      hasCustomPoster: Boolean(posterUrl),
      hasCustomVideo: Boolean(videoUrl),
      hasCustomSoundtrack: soundtrackUrl !== "assets/soundtrack.wav"
    };
  }

  function downloadFile(filename, contents, type) {
    const blob = new Blob([contents], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function downloadJson(config) {
    downloadFile("wedding.json", JSON.stringify(config, null, 2) + "\n", "application/json");
  }

  function downloadDefaults(config) {
    const contents =
      "// Edit every invitation attribute in this file.\n" +
      "// The invitation page reads these values directly. There is no database.\n" +
      "window.DEFAULT_WEDDING = " +
      JSON.stringify(config, null, 2) +
      ";\n";
    downloadFile("defaults.js", contents, "text/javascript");
  }

  global.WeddingStore = {
    loadWedding,
    downloadJson,
    downloadDefaults,
    mergeConfig,
    clone
  };
})(window);
