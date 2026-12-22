/* =====================================================
   JB RADIO — LIVE WEB APP (Jogja Belajar Radio DIY)
   ===================================================== */

const STREAM_URL = "https://live.jbradio.jogjabelajar.org/stream";
const CHAT_STORAGE_KEY = "jbradio_portfolio_chat_v1";
const REVIEW_STORAGE_KEY = "jbradio_portfolio_reviews_v1";

// Daftar resmi 17 Program Siaran JB Radio (Balai Tekkomdik DIY)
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

document.addEventListener("DOMContentLoaded", () => {
  // === AUDIO STREAMING ===
  const audio = new Audio();
  audio.preload = "none";
  audio.volume = 0.9;

  let isPlaying = false;
  let isBuffering = false;

  const playToggleBtn = document.getElementById("playToggleBtn");
  const vinylDisc = document.getElementById("vinylDisc");
  const ambientGlow = document.getElementById("ambientGlow");
  const iconPlay = document.getElementById("iconPlay");
  const iconPause = document.getElementById("iconPause");
  const iconLoading = document.getElementById("iconLoading");
  const streamStatus = document.getElementById("streamStatus");
  const volumeSlider = document.getElementById("volumeSlider");
  const volumeLabel = document.getElementById("volumeLabel");

  function syncPlayerUI() {
    iconPlay.hidden = isPlaying || isBuffering;
    iconPause.hidden = !isPlaying || isBuffering;
    iconLoading.hidden = !isBuffering;
    vinylDisc.classList.toggle("spinning", isPlaying);
    ambientGlow.classList.toggle("playing", isPlaying);

    if (isBuffering) {
      streamStatus.textContent = "Menghubungkan transmisi audio...";
    } else if (isPlaying) {
      streamStatus.textContent = "♫ Mengudara langsung dengan kualitas jernih";
    } else {
      streamStatus.textContent = "Ketuk piringan di atas untuk memutar siaran langsung";
    }
  }

  playToggleBtn.addEventListener("click", () => {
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
  });

  volumeSlider.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    audio.volume = val;
    volumeLabel.textContent = `${Math.round(val * 100)}%`;
  });

  // === ACTIVE BROADCAST & JADWAL ===
  let jadwalFilter = "today";

  function updateActiveBroadcast() {
    const now = new Date();
    const activeProg = PROGRAMS.find((p) => isCurrentlyOnAir(p.waktu, p.jadwal, now));

    const titleEl = document.getElementById("activeShowTitle");
    const metaEl = document.getElementById("activeShowMeta");
    const todayInfoEl = document.getElementById("todayInfoText");

    if (activeProg) {
      titleEl.textContent = activeProg.nama;
      metaEl.textContent = `🎙️ Penyiar: JB RADIO · 🕒 ${activeProg.waktu} WIB`;
    } else {
      titleEl.textContent = "JB RADIO - SUARA EDUKASI";
      metaEl.textContent = "🎙️ Penyiar: JB RADIO · Balai Tekkomdik DIY";
    }

    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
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
            <div class="prog-top">
              <div class="prog-name">${escapeHtml(p.nama)}</div>
              <div class="prog-badges">
                ${live ? '<span class="onair-pill">SEDANG SIARAN</span>' : ""}
                <span class="time-pill">🕒 ${escapeHtml(p.waktu)}</span>
              </div>
            </div>
            <div class="prog-meta">
              🎵 ${escapeHtml(p.musik)} · 🗓️ ${escapeHtml(p.jadwal)}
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

  // === TAB NAVIGATION ===
  function switchTab(tabName) {
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    document.getElementById(`tab-${tabName}`)?.classList.add("active");
    document.querySelectorAll(".nav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.goto));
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

  function loadChats() {
    try {
      const saved = JSON.parse(localStorage.getItem(CHAT_STORAGE_KEY) || "null");
      return Array.isArray(saved) && saved.length > 0 ? saved : defaultChats;
    } catch {
      return defaultChats;
    }
  }

  let chats = loadChats();

  function renderChats() {
    const listEl = document.getElementById("chatList");
    const countEl = document.getElementById("chatCount");
    countEl.textContent = `${chats.length} pesan`;

    listEl.innerHTML = chats
      .map(
        (c) => `
        <div class="chat-item">
          <div class="chat-item-top">
            <strong>💬 ${escapeHtml(c.nama)} <span>(${escapeHtml(c.wilayah)})</span></strong>
            <span>${escapeHtml(c.waktu)}</span>
          </div>
          <p>${escapeHtml(c.pesan)}</p>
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

  // === MODAL ULASAN & RATING ===
  const reviewModal = document.getElementById("reviewModal");
  const openReviewBtn = document.getElementById("openReviewBtn");
  const closeReviewBtn = document.getElementById("closeReviewBtn");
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

  openReviewBtn.addEventListener("click", () => {
    reviewModal.hidden = false;
  });

  closeReviewBtn.addEventListener("click", () => {
    reviewModal.hidden = true;
  });

  reviewModal.addEventListener("click", (e) => {
    if (e.target === reviewModal) reviewModal.hidden = true;
  });

  document.getElementById("reviewForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = document.getElementById("reviewNama").value.trim();
    const komentar = document.getElementById("reviewKomentar").value.trim();
    if (!nama || !komentar) return;

    try {
      const prev = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || "[]");
      prev.unshift({ nama, rating: selectedRating, komentar, createdAt: new Date().toISOString() });
      localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(prev.slice(0, 30)));
    } catch {}

    document.getElementById("reviewNama").value = "";
    document.getElementById("reviewKomentar").value = "";
    selectedRating = 5;
    renderStars();
    reviewModal.hidden = true;
    showToast("Terima kasih atas ulasan & rating Anda!");
  });

  // INIT
  updateActiveBroadcast();
  renderChats();
  setInterval(updateActiveBroadcast, 60000);
});
