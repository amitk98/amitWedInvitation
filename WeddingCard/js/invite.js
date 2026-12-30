(function () {
  const music = document.getElementById("weddingMusic");
  const musicButton = document.getElementById("musicButton");
  const FADE_DURATION = 1200;
  const FADE_STEPS = 40;

  let config = window.DEFAULT_WEDDING;
  let currentView = "invitation";
  let countdownTimer = null;
  let fadeTimer = null;
  let musicGeneration = 0;
  let targetVolume = 0.5;
  let musicEnabled = true;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = value || "";
  }

  function fillFields(root) {
    root.querySelectorAll("[data-field]").forEach((node) => {
      node.textContent = config[node.dataset.field] || "";
    });
  }

  function toCalendarStamp(iso) {
    const date = new Date(iso);
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: config.timezone || "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type).value;
    return `${get("year")}${get("month")}${get("day")}T${get("hour")}${get("minute")}${get("second")}`;
  }

  function applyLanguage(view) {
    const bn = view === "bn";
    document.documentElement.lang = bn ? "bn" : "en";
    setText("countdownTitle", bn ? config.countdownTitleBn : config.countdownTitle);
    setText("countdownSubtitle", bn ? config.countdownSubtitleBn : config.countdownSubtitle);
    setText("countdownDateLabel", bn ? config.countdownDateLabelBn : config.countdownDateLabel);
    setText("saveTitle", bn ? "✧ তারিখটি মনে রাখুন ✧" : "✧ Save the Date ✧");
    setText("saveText", bn ? config.saveTheDateTextBn : config.saveTheDateText);
    setText("touchTitle", bn ? "✧ যোগাযোগ করুন ✧" : "✧ Get in Touch ✧");
    setText("closingLine", bn ? config.closingLineBn : config.closingLine);
    setText("cdDaysLabel", bn ? "দিন" : "Days");
    setText("cdHoursLabel", bn ? "ঘণ্টা" : "Hours");
    setText("cdMinutesLabel", bn ? "মিনিট" : "Minutes");
    setText("cdSecondsLabel", bn ? "সেকেন্ড" : "Seconds");
    setText("countdownExpired", bn ? "✧ শুভ অনুষ্ঠানের শুভ সূচনা ✧" : "✧ The Celebration Has Begun! ✧");
    document.getElementById("googleCalendar").textContent = bn ? "গুগল ক্যালেন্ডারে যোগ করুন" : "Add to Google Calendar";
    document.getElementById("downloadCalendar").textContent = bn ? "ক্যালেন্ডার ডাউনলোড করুন" : "Download Calendar Event";
    document.getElementById("callLink").textContent = bn ? "ফোন করুন" : "Call Us";
    document.getElementById("whatsappLink").textContent = bn ? "হোয়াটসঅ্যাপ করুন" : "WhatsApp Us";
  }

  function setView(view) {
    currentView = view;
    const views = {
      invitation: document.getElementById("invitationView"),
      en: document.getElementById("englishView"),
      bn: document.getElementById("bengaliView")
    };
    Object.values(views).forEach((section) => section.classList.remove("active"));
    views[view].classList.add("active");
    const invitationVideo = document.getElementById("invitationVideo");
    if (view !== "invitation" && invitationVideo && !invitationVideo.paused) {
      invitationVideo.pause();
    }
    document.getElementById("invBtn").classList.toggle("active", view === "invitation");
    document.getElementById("enBtn").classList.toggle("active", view === "en");
    document.getElementById("bnBtn").classList.toggle("active", view === "bn");
    applyLanguage(view);
    syncMusic();
  }

  function musicAllowed() {
    return currentView === "en" || currentView === "bn";
  }

  function updateCountdown() {
    const distance = new Date(config.eventStartIso).getTime() - Date.now();
    const countdown = document.getElementById("countdown");
    const expired = document.getElementById("countdownExpired");
    if (distance <= 0) {
      countdown.hidden = true;
      expired.hidden = false;
      clearInterval(countdownTimer);
      return;
    }
    countdown.hidden = false;
    expired.hidden = true;
    setText("cdDays", pad(Math.floor(distance / 86400000)));
    setText("cdHours", pad(Math.floor((distance / 3600000) % 24)));
    setText("cdMinutes", pad(Math.floor((distance / 60000) % 60)));
    setText("cdSeconds", pad(Math.floor((distance / 1000) % 60)));
  }

  function fadeMusic(nextVolume, callback) {
    clearInterval(fadeTimer);
    const generation = ++musicGeneration;
    const startVolume = music.volume;
    const difference = nextVolume - startVolume;
    let step = 0;
    fadeTimer = setInterval(() => {
      if (generation !== musicGeneration) return;
      step += 1;
      const progress = step / FADE_STEPS;
      const eased = progress * progress * (3 - 2 * progress);
      music.volume = startVolume + difference * eased;
      if (step >= FADE_STEPS) {
        clearInterval(fadeTimer);
        music.volume = nextVolume;
        if (callback) callback();
      }
    }, FADE_DURATION / FADE_STEPS);
  }

  function updateMusicButton() {
    const playing = musicAllowed() && musicEnabled && !music.paused && !music.muted;
    musicButton.textContent = playing ? "🔊 Mute" : "🔇 Unmute";
  }

  function pauseMusic() {
    clearInterval(fadeTimer);
    musicGeneration += 1;
    music.pause();
    music.volume = 0;
    updateMusicButton();
  }

  async function startMusic() {
    if (!musicAllowed() || !musicEnabled) {
      pauseMusic();
      return;
    }
    try {
      music.muted = false;
      music.volume = 0;
      await music.play();
      fadeMusic(targetVolume);
    } catch (error) {
      // Autoplay is blocked until the visitor interacts with the page.
    }
    updateMusicButton();
  }

  function syncMusic() {
    if (musicAllowed() && musicEnabled) startMusic();
    else pauseMusic();
  }

  function toggleMusic() {
    if (!musicAllowed()) {
      musicEnabled = true;
      music.muted = false;
      pauseMusic();
      return;
    }
    if (musicEnabled && !music.paused && !music.muted) {
      musicEnabled = false;
      music.muted = true;
      pauseMusic();
      return;
    }
    musicEnabled = true;
    music.muted = false;
    startMusic();
  }

  function downloadIcs() {
    const start = toCalendarStamp(config.eventStartIso);
    const end = toCalendarStamp(config.eventEndIso);
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wedding Invitation//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${start}-wedding@invite`,
      `DTSTAMP:${start}`,
      `DTSTART;TZID=${config.timezone}:${start}`,
      `DTEND;TZID=${config.timezone}:${end}`,
      `SUMMARY:${config.calendarTitle}`,
      `DESCRIPTION:${config.calendarDescription}`,
      `LOCATION:${config.venueLocationFull}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${config.groomName}-${config.brideName}-Invitation.ics`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function render(state) {
    config = state.config;
    targetVolume = Number(config.musicVolume) || 0.5;
    document.title = config.pageTitle;
    setText("headerNames", `${config.groomName} & ${config.brideName}`);
    setText("headerEvent", config.eventLabel);
    setText("introNames", `${config.groomName} & ${config.brideName}`);
    setText("introEvent", config.eventLabel);
    fillFields(document);

    const invitationImage = document.getElementById("invitationImage");
    const invitationVideo = document.getElementById("invitationVideo");
    const mediaEmpty = document.getElementById("invitationMediaEmpty");
    if (state.posterUrl) {
      invitationImage.hidden = false;
      invitationImage.src = state.posterUrl;
    } else {
      invitationImage.hidden = true;
      invitationImage.removeAttribute("src");
    }
    if (state.videoUrl) {
      invitationVideo.hidden = false;
      if (invitationVideo.getAttribute("src") !== state.videoUrl) {
        invitationVideo.src = state.videoUrl;
      }
    } else {
      invitationVideo.pause();
      invitationVideo.hidden = true;
      invitationVideo.removeAttribute("src");
    }
    mediaEmpty.hidden = Boolean(state.posterUrl || state.videoUrl);

    const qr = "https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=" + encodeURIComponent(config.mapUrl);
    ["venueQREn", "venueQRBn"].forEach((id) => {
      document.getElementById(id).src = qr;
    });
    ["mapLinkEn", "mapLinkBn"].forEach((id) => {
      document.getElementById(id).href = config.mapUrl;
    });

    const start = toCalendarStamp(config.eventStartIso);
    const end = toCalendarStamp(config.eventEndIso);
    document.getElementById("googleCalendar").href =
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent(config.calendarTitle) +
      "&dates=" + start + "/" + end +
      "&details=" + encodeURIComponent(config.calendarDescription) +
      "&location=" + encodeURIComponent(config.venueLocationFull) +
      "&ctz=" + encodeURIComponent(config.timezone);

    document.getElementById("callLink").href = "tel:" + config.callNumber;
    document.getElementById("whatsappLink").href =
      "https://wa.me/" + config.whatsappNumber + "?text=" + encodeURIComponent(config.whatsappMessage);

    music.src = state.soundtrackUrl;
    music.volume = 0;
    applyLanguage(currentView);
    updateCountdown();
    syncMusic();
  }

  function addSparks() {
    for (let i = 0; i < 15; i += 1) {
      const spark = document.createElement("span");
      spark.className = "spark";
      spark.textContent = ["✦", "✧", "❀"][i % 3];
      spark.style.left = Math.random() * 100 + "%";
      spark.style.animationDuration = 10 + Math.random() * 12 + "s";
      spark.style.animationDelay = -Math.random() * 18 + "s";
      spark.style.fontSize = 10 + Math.random() * 12 + "px";
      document.body.appendChild(spark);
    }
  }

  async function boot() {
    const state = await window.WeddingStore.loadWedding();
    render(state);
    setView("invitation");
    countdownTimer = setInterval(updateCountdown, 1000);
    addSparks();

    document.getElementById("invBtn").addEventListener("click", () => setView("invitation"));
    document.getElementById("enBtn").addEventListener("click", () => setView("en"));
    document.getElementById("bnBtn").addEventListener("click", () => setView("bn"));
    document.getElementById("printBtn").addEventListener("click", () => window.print());
    document.getElementById("downloadCalendar").addEventListener("click", downloadIcs);
    musicButton.addEventListener("click", toggleMusic);
    document.getElementById("invitationVideo").addEventListener("play", pauseMusic);

    const intro = document.getElementById("envelopeIntro");
    function revealInvitation() {
      document.body.classList.remove("is-sealed");
      if (intro && intro.parentNode) intro.remove();
    }
    if (intro) {
      intro.addEventListener("animationend", (event) => {
        if (event.target === intro && event.animationName === "introOut") revealInvitation();
      });
      setTimeout(revealInvitation, 4800);
    } else {
      revealInvitation();
    }

    syncMusic();
    document.addEventListener("click", function startOnInteraction() {
      if (musicAllowed() && musicEnabled && music.paused) startMusic();
    }, { once: true });

    window.addEventListener("message", async (event) => {
      if (event.origin !== window.location.origin) return;
      if (!event.data || event.data.type !== "wedding-preview" || !event.data.config) return;
      const previewState = await window.WeddingStore.loadWedding();
      previewState.config = window.WeddingStore.mergeConfig(previewState.config, event.data.config);
      previewState.posterUrl = previewState.config.posterSrc || "";
      previewState.videoUrl = previewState.config.videoSrc || "";
      previewState.soundtrackUrl = previewState.config.soundtrackSrc || "assets/soundtrack.wav";
      render(previewState);
    });
  }

  boot();
})();
