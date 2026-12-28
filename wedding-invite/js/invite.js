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
    document.getElementById("invBtn").classList.toggle("active", view === "invitation");
    // document.getElementById("enBtn").classList.toggle("active", view === "en");
    document.getElementById("bnBtn").classList.toggle("active", view === "bn");
    applyLanguage(view);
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
    musicButton.textContent = music.muted || music.paused ? "🔇 Unmute" : "🔊 Mute";
  }

  async function startMusic() {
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

  function toggleMusic() {
    if (music.muted || music.paused) {
      music.muted = false;
      music.volume = 0;
      music.play().then(() => fadeMusic(targetVolume)).catch(() => {});
    } else {
      fadeMusic(0, () => {
        music.muted = true;
        updateMusicButton();
      });
    }
    updateMusicButton();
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

    const posterWrap = document.getElementById("posterWrap");
    const designedCard = document.getElementById("designedCard");
    if (state.posterUrl) {
      posterWrap.hidden = false;
      designedCard.hidden = true;
      document.getElementById("posterImage").src = state.posterUrl;
    } else {
      posterWrap.hidden = true;
      designedCard.hidden = false;
    }

    const qr = "https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=" + encodeURIComponent(config.mapUrl);
    ["venueQR", "venueQREn", "venueQRBn"].forEach((id) => {
      document.getElementById(id).src = qr;
    });
    ["mapLink", "mapLinkEn", "mapLinkBn"].forEach((id) => {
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

    const intro = document.getElementById("envelopeIntro");
    setTimeout(() => intro.remove(), 5300);

    startMusic();
    document.addEventListener("click", function startOnInteraction() {
      if (music.paused) startMusic();
    }, { once: true });

    window.addEventListener("storage", async (event) => {
      if (event.key === "weddingInvite.updatedAt") {
        render(await window.WeddingStore.loadWedding());
      }
    });
  }

  boot();
})();
