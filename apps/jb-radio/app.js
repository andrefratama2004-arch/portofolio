/* =====================================================
   JB RADIO — LIVE WEB & MOBILE APP (Jogja Belajar Radio)
   ===================================================== */

const STREAM_URL = "https://live.jbradio.jogjabelajar.org/stream";
const CHAT_STORAGE_KEY = "jbradio_portfolio_chat_v2";
const REVIEW_STORAGE_KEY = "jbradio_portfolio_reviews_v2";

const PROGRAMS = [
  { id: 1, nama: "GUDEG JOGJA (GOOD MORNING MARI MANDEG MAMPIR JBR AJA)", waktu: "06.00-08.00", musik: "Indo / Manca 2020-2026", jadwal: "SETIAP HARI" },
  { id: 2, nama: "LANOSTA ZONE (LAGU NOSTALGIA)", waktu: "08.00-09.00", musik: "Indo / Manca Nostalgia Lama", jadwal: "SETIAP HARI" },
  { id: 3, nama: "BRUNCH ALA JBR", waktu: "09.00-10.00", musik: "Indo / Manca 2013-2020", jadwal: "SETIAP HARI" },
  { id: 4, nama: "BALAITEKKOMDIK NEWS", waktu: "10.00-11.00", musik: "Indo Slow", jadwal: "SETIAP HARI" },
  { id: 5, nama: "INSPIRATIVE PROGRAM", waktu: "11.00-12.00", musik: "Program Edukasi & Inspirasi", jadwal: "SETIAP HARI" },
  { id: 6, nama: "LINTAS INFORMASI TERKINI", waktu: "12.00-13.00", musik: "Indo / Manca Terbaru", jadwal: "SETIAP HARI" },
  { id: 7, nama: "NGUDARKAWRUH KEBUDAYAAN", waktu: "13.00-14.00", musik: "Campursari / Langgam Lama", jadwal: "SETIAP HARI" },
  { id: 8, nama: "GODAIN (GOYANG DANGDUT PALING IN)", waktu: "14.00-15.00", musik: "Campursari / Dangdut Baru", jadwal: "SETIAP HARI" },
  { id: 9, nama: "TAU GAK SIH?", waktu: "15.00-16.00", musik: "Manca After Hits", jadwal: "SENIN-JUMAT" },
  { id: 10, nama: "SERANGKAI (SHARING DAN BELAJAR BARENG SKAI)", waktu: "15.00-17.00", musik: "Manca After Hits", jadwal: "SABTU-MINGGU" },
  { id: 11, nama: "SUNSET MOOD", waktu: "17.00-18.00", musik: "Indo Lama 2012-2019", jadwal: "SETIAP HARI" },
  { id: 12, nama: "PERSADA ZONE", waktu: "18.00-19.00", musik: "Indo Terbaru", jadwal: "SETIAP HARI" },
  { id: 13, nama: "SINAU BARENG JBR", waktu: "19.00-20.00", musik: "Indo / Manca Terbaru", jadwal: "SENIN-JUMAT" },
  { id: 14, nama: "SATNITE FEVER", waktu: "20.00-21.00", musik: "Indo / Manca Terbaru", jadwal: "SABTU" },
  { id: 15, nama: "SUNDAY GEEK", waktu: "21.00-22.00", musik: "Electronic Dance Music", jadwal: "MINGGU" },
  { id: 16, nama: "INTM", waktu: "22.00-23.00", musik: "Manca 2013-2023", jadwal: "SETIAP HARI" },
  { id: 17, nama: "INSOM CLUB", waktu: "23.00-24.00", musik: "Music Slow", jadwal: "SETIAP HARI" },
];

const DAY_MAP = {
  MINGGU: 0,
  SENIN: 1,
  SELASA: 2,
  RABU: 3,
  KAMIS: 4,
  JUMAT: 5,
  SABTU: 6,
};

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function isScheduledForDay(jadwalHari, now = new Date()) {
  if (!jadwalHari) return true;
  const norm = jadwalHari.trim().toUpperCase();
  if (norm.includes("SETIAP HARI")) return true;
  const today = now.getDay();

  if (norm.includes("-")) {
    const [startRaw, endRaw] = norm.split("-").map((s) => s.trim());
    const start = DAY_MAP[startRaw];
    const end = DAY_MAP[endRaw];
    if (start !== undefined && end !== undefined) {
      return start <= end ? today >= start && today <= end : today >= start || today <= end;
    }
  }
  return DAY_MAP[norm] === today;
}

function isCurrentlyOnAir(waktuStr, jadwalHari, now = new Date()) {
  if (!isScheduledForDay(jadwalHari, now)) return false;
  if (!waktuStr || !waktuStr.includes("-")) return false;

  const [startStr, endStr] = waktuStr.split("-").map((s) => s.trim().replace(/\./g, ":"));
  const [sh, sm] = startStr.split(":");
  const [eh, em] = endStr.split(":");
  const startDec = parseInt(sh, 10) + parseInt(sm || "0", 10) / 60;
  const endDec = parseInt(eh, 10) + parseInt(em || "0", 10) / 60;
  const nowDec = now.getHours() + now.getMinutes() / 60;

  return nowDec >= startDec && nowDec < endDec;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getInitials(name) {
  return String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  const studioLayout = document.querySelector(".studio-layout");

  // === AUDIO STREAMING ===
  const audio = new Audio();
  audio.preload = "none";
  audio.volume = 0.9;

  let isPlaying = false;
  let isBuffering = false;
  let currentMobileView = "live";

  const playToggleBtn = document.getElementById("playToggleBtn");
  const miniPlayBtn = document.getElementById("miniPlayBtn");
  const miniPlayer = document.getElementById("miniPlayer");
  const miniIconPlay = document.getElementById("miniIconPlay");
  const miniIconPause = document.getElementById("miniIconPause");
  const vinylDisc = document.getElementById("vinylDisc");
  const ambientGlow = document.getElementById("ambientGlow");
  const equalizer = document.getElementById("equalizer");
  const iconPlay = document.getElementById("iconPlay");
  const iconPause = document.getElementById("iconPause");
  const iconLoading = document.getElementById("iconLoading");
  const streamStatus = document.getElementById("streamStatus");
  const volumeSlider = document.getElementById("volumeSlider");
  const volumeLabel = document.getElementById("volumeLabel");

  volumeSlider.value = "90";
  volumeLabel.textContent = "90%";

  function syncPlayerUI() {
    iconPlay.hidden = isPlaying || isBuffering;
    iconPause.hidden = !isPlaying || isBuffering;
    iconLoading.hidden = !isBuffering;
    vinylDisc.classList.toggle("spinning", isPlaying);
    ambientGlow.classList.toggle("playing", isPlaying);
    equalizer.classList.toggle("active", isPlaying);

    if (miniIconPlay && miniIconPause) {
      miniIconPlay.hidden = isPlaying;
      miniIconPause.hidden = !isPlaying;
    }

    if (miniPlayer) {
      miniPlayer.hidden = !(isPlaying && currentMobileView !== "live");
    }

    if (isBuffering) {
      streamStatus.textContent = "Menghubungkan transmisi audio...";
    } else if (isPlaying) {
      streamStatus.textContent = "♫ Mengudara langsung dengan kualitas HD";
    } else {
      streamStatus.textContent = "Ketuk piringan untuk memutar siaran langsung";
    }
  }

  function togglePlayback() {
    if (!isPlaying && !isBuffering) {
      isBuffering = true;
      syncPlayerUI();
      audio.src = STREAM_URL;
      audio.load();
      audio
        .play()
        .then(() => {
          isBuffering = false;
          isPlaying = true;
          syncPlayerUI();
        })
        .catch(() => {
          isBuffering = false;
          isPlaying = false;
          syncPlayerUI();
          showToast("Stream sedang offline atau diblokir browser. Coba klik lagi.");
        });
    } else {
      audio.pause();
      audio.src = "";
      isBuffering = false;
      isPlaying = false;
      syncPlayerUI();
    }
  }

  playToggleBtn.addEventListener("click", togglePlayback);
  miniPlayBtn?.addEventListener("click", togglePlayback);

  volumeSlider.addEventListener("input", (e) => {
    const pct = parseInt(e.target.value, 10);
    audio.volume = Math.max(0, Math.min(1, pct / 100));
    volumeLabel.textContent = `${pct}%`;
  });

  // === NAVIGATION (Desktop Tabs + Mobile Native Screens) ===
  function activateRightPanel(panelName) {
    document.querySelectorAll(".studio-tab").forEach((b) => {
      const active = b.dataset.panel === panelName;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".studio-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `panel-${panelName}`);
    });
  }

  function setMobileView(viewName) {
    currentMobileView = viewName;
    if (studioLayout) studioLayout.dataset.mobileView = viewName;

    document.querySelectorAll(".mnav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mobileTab === viewName);
    });

    if (viewName !== "live") {
      activateRightPanel(viewName);
    }

    syncPlayerUI();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll(".studio-tab").forEach((btn) => {
    btn.addEventListener("click", () => activateRightPanel(btn.dataset.panel));
  });

  document.querySelectorAll(".mnav-btn").forEach((btn) => {
    btn.addEventListener("click", () => setMobileView(btn.dataset.mobileTab));
  });

  document.querySelectorAll("[data-mobile-goto]").forEach((btn) => {
    btn.addEventListener("click", () => setMobileView(btn.dataset.mobileGoto));
  });

  // === CLOCK & ACTIVE BROADCAST ===
  let jadwalFilter = "today";

  function updateClockAndBroadcast() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");

    const clockText = document.getElementById("liveClockText");
    if (clockText) clockText.textContent = `${hh}:${mm} WIB`;

    const activeProg = PROGRAMS.find((p) => isCurrentlyOnAir(p.waktu, p.jadwal, now));
    const titleEl = document.getElementById("activeShowTitle");
    const miniTitleEl = document.getElementById("miniShowTitle");
    const metaEl = document.getElementById("activeShowMeta");
    const genreEl = document.getElementById("activeShowGenre");
    const todayInfoEl = document.getElementById("todayInfoText");

    if (activeProg) {
      titleEl.textContent = activeProg.nama;
      if (miniTitleEl) miniTitleEl.textContent = activeProg.nama;
      metaEl.textContent = `Penyiar: JB RADIO · ${activeProg.waktu} WIB`;
      genreEl.textContent = activeProg.musik;
    } else {
      titleEl.textContent = "JB RADIO - SUARA EDUKASI";
      if (miniTitleEl) miniTitleEl.textContent = "JB RADIO - SUARA EDUKASI";
      metaEl.textContent = "Penyiar: JB RADIO · Balai Tekkomdik DIY";
      genreEl.textContent = "Suara Edukasi & Hiburan DIY";
    }

    todayInfoEl.textContent = `Hari ini: ${DAY_NAMES[now.getDay()]}, pukul ${hh}:${mm} WIB`;
    renderSchedule(now);
  }

  function renderSchedule(now = new Date()) {
    const container = document.getElementById("scheduleList");
    const list =
      jadwalFilter === "today"
        ? PROGRAMS.filter((p) => isScheduledForDay(p.jadwal, now))
        : PROGRAMS;

    container.innerHTML = list
      .map((p) => {
        const live = isCurrentlyOnAir(p.waktu, p.jadwal, now);
        return `
          <article class="prog-card ${live ? "active-now" : ""}">
            <div>
              ${live ? '<div class="onair-pill">● SEDANG SIARAN</div>' : ""}
              <div class="prog-top">
                <div class="prog-name">${escapeHtml(p.nama)}</div>
                <span class="time-pill">${escapeHtml(p.waktu)}</span>
              </div>
            </div>
            <div class="prog-footer">
              <span>${escapeHtml(p.musik)}</span>
              <span class="day-tag">${escapeHtml(p.jadwal)}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  document.querySelectorAll("[data-jfilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      jadwalFilter = btn.dataset.jfilter;
      document.querySelectorAll("[data-jfilter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderSchedule(new Date());
    });
  });

  // === LIVE CHAT / REQUEST LAGU ===
  const defaultChats = [
    {
      nama: "Raka",
      wilayah: "Sleman",
      pesan: "Halo penyiar JB Radio! Request lagu Sheila On 7 - Dan dong buat nemenin belajar!",
      waktu: "13:15",
    },
    {
      nama: "Nadia",
      wilayah: "Bantul",
      pesan: "Salam buat teman-teman magang di Balai Tekkomdik DIY, semangat siarannya!",
      waktu: "12:40",
    },
  ];

  function loadStorage(key, fallback) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      return Array.isArray(saved) && saved.length > 0 ? saved : fallback;
    } catch {
      return fallback;
    }
  }

  let chats = loadStorage(CHAT_STORAGE_KEY, defaultChats);

  function renderChats() {
    const listEl = document.getElementById("chatList");
    const badgeEl = document.getElementById("chatCountBadge");
    if (badgeEl) badgeEl.textContent = String(chats.length);

    listEl.innerHTML = chats
      .map(
        (c) => `
        <div class="feed-card">
          <div class="feed-top">
            <div class="feed-author">
              <div class="avatar-circle">${escapeHtml(getInitials(c.nama))}</div>
              <div>
                <strong>${escapeHtml(c.nama)}</strong>
                <small>(${escapeHtml(c.wilayah)})</small>
              </div>
            </div>
            <span class="feed-time">${escapeHtml(c.waktu)} WIB</span>
          </div>
          <p class="feed-body">${escapeHtml(c.pesan)}</p>
        </div>
      `
      )
      .join("");
  }

  document.getElementById("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = document.getElementById("chatNama").value.trim();
    const wilayah = document.getElementById("chatWilayah").value.trim();
    const pesan = document.getElementById("chatPesan").value.trim();
    if (!nama || !wilayah || !pesan) return;

    const now = new Date();
    const waktu = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    chats.unshift({ nama, wilayah, pesan, waktu });
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chats.slice(0, 30)));
    } catch {}

    document.getElementById("chatPesan").value = "";
    renderChats();
    showToast("Pesan & request berhasil dikirim ke studio!");
  });

  // === ULASAN & RATING ===
  const defaultReviews = [
    {
      nama: "Siska Rahmawati",
      rating: 5,
      komentar: "Kualitas audio streaming-nya jernih banget, pilihan lagunya juga cocok buat nemenin belajar!",
      waktu: "Hari ini",
    },
    {
      nama: "Dimas Pratama",
      rating: 5,
      komentar: "Keren banget aplikasinya! Jadwal siarannya rapi dan langsung kelihatan acara apa yang lagi tayang.",
      waktu: "Kemarin",
    },
  ];

  let reviews = loadStorage(REVIEW_STORAGE_KEY, defaultReviews);

  function renderReviews() {
    const listEl = document.getElementById("reviewList");
    const avgEl = document.getElementById("avgRatingText");
    const totalEl = document.getElementById("totalReviewText");
    const mobileSub = document.getElementById("mobileRatingSub");

    const avg =
      reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
        : "5.0";

    if (avgEl) avgEl.textContent = avg;
    if (totalEl) totalEl.textContent = `${reviews.length} ulasan pendengar`;
    if (mobileSub) mobileSub.textContent = `Nilai pengalaman mendengarkan (★ ${avg} · ${reviews.length} ulasan)`;

    listEl.innerHTML = reviews
      .map((r) => {
        const stars = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
        return `
          <div class="feed-card">
            <div class="feed-top">
              <div class="feed-author">
                <div class="avatar-circle">${escapeHtml(getInitials(r.nama))}</div>
                <div>
                  <strong>${escapeHtml(r.nama)}</strong>
                  <small>· ${escapeHtml(r.waktu || "Baru saja")}</small>
                </div>
              </div>
              <span class="feed-stars">${stars}</span>
            </div>
            <p class="feed-body">"${escapeHtml(r.komentar)}"</p>
          </div>
        `;
      })
      .join("");
  }

  // MODAL ULASAN
  const reviewModal = document.getElementById("reviewModal");
  const ratingLabel = document.getElementById("ratingLabel");
  let selectedRating = 5;

  function renderStars() {
    document.querySelectorAll(".star-btn").forEach((btn) => {
      const val = parseInt(btn.dataset.star, 10);
      btn.classList.toggle("active", val <= selectedRating);
    });
    ratingLabel.textContent = `${selectedRating} dari 5 Bintang`;
  }

  document.querySelectorAll(".star-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRating = parseInt(btn.dataset.star, 10);
      renderStars();
    });
  });

  function openReviewModal() {
    reviewModal.hidden = false;
  }

  function closeReviewModal() {
    reviewModal.hidden = true;
  }

  document.getElementById("openReviewBtn")?.addEventListener("click", openReviewModal);
  document.getElementById("openReviewBtnMobile")?.addEventListener("click", openReviewModal);
  document.getElementById("openReviewBtn2")?.addEventListener("click", openReviewModal);
  document.getElementById("closeReviewBtn")?.addEventListener("click", closeReviewModal);
  document.getElementById("closeReviewX")?.addEventListener("click", closeReviewModal);
  reviewModal.addEventListener("click", (e) => {
    if (e.target === reviewModal) closeReviewModal();
  });

  document.getElementById("reviewForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = document.getElementById("reviewNama").value.trim();
    const komentar = document.getElementById("reviewKomentar").value.trim();
    if (!nama || !komentar) return;

    reviews.unshift({ nama, rating: selectedRating, komentar, waktu: "Baru saja" });
    try {
      localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(reviews.slice(0, 30)));
    } catch {}

    document.getElementById("reviewNama").value = "";
    document.getElementById("reviewKomentar").value = "";
    selectedRating = 5;
    renderStars();
    renderReviews();
    closeReviewModal();
    showToast("Terima kasih atas ulasan & rating Anda!");
  });

  // INIT
  syncPlayerUI();
  updateClockAndBroadcast();
  renderChats();
  renderReviews();
  setInterval(updateClockAndBroadcast, 30000);
});
