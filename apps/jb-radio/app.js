/* =====================================================
   JB RADIO — LIVE WEB, PORTAL PENYIAR & PANEL ADMIN
   (Mode Demo Portofolio — Tanpa Password Hardcoded)
   ===================================================== */

const STREAM_URL = "https://live.jbradio.jogjabelajar.org/stream";
const STORAGE_KEYS = {
  chats: "jbradio_portfolio_chat_v3",
  reviews: "jbradio_portfolio_reviews_v3",
  schedules: "jbradio_portfolio_schedules_v3",
  session: "jbradio_portfolio_session_v3",
};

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

const DEMO_PENYIAR = [
  { nama: "Andre Fratama", kampus: "UNU Yogyakarta" },
  { nama: "Ridwan Saputra", kampus: "UIN Sunan Kalijaga" },
  { nama: "Siska Rahmawati", kampus: "UNY Yogyakarta" },
  { nama: "Nadia Putri", kampus: "UMY Yogyakarta" },
];

const DAY_MAP = { MINGGU: 0, SENIN: 1, SELASA: 2, RABU: 3, KAMIS: 4, JUMAT: 5, SABTU: 6 };
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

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
  showToast._t = setTimeout(() => el.classList.remove("show"), 2700);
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

function formatTimer(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}

document.addEventListener("DOMContentLoaded", () => {
  const todayStr = getLocalDateStr();

  // === STATE DATA (Tersinkron antar Publik, Penyiar, dan Admin) ===
  let chats = loadStorage(STORAGE_KEYS.chats, [
    { nama: "Raka", wilayah: "Sleman", pesan: "Halo penyiar JB Radio! Request lagu Sheila On 7 - Dan dong buat nemenin belajar!", waktu: "13:15" },
    { nama: "Nadia", wilayah: "Bantul", pesan: "Salam buat teman-teman magang di Balai Tekkomdik DIY, semangat siarannya!", waktu: "12:40" },
  ]);

  let reviews = loadStorage(STORAGE_KEYS.reviews, [
    { nama: "Siska Rahmawati", rating: 5, komentar: "Kualitas audio streaming-nya jernih banget, pilihan lagunya juga cocok buat nemenin belajar!", waktu: "Hari ini" },
    { nama: "Dimas Pratama", rating: 5, komentar: "Keren banget aplikasinya! Jadwal siarannya rapi dan langsung kelihatan acara apa yang lagi tayang.", waktu: "Kemarin" },
  ]);

  let schedules = loadStorage(STORAGE_KEYS.schedules, [
    {
      id: 101,
      penyiar: "Andre Fratama",
      kampus: "UNU Yogyakarta",
      programId: 1,
      tanggal: todayStr,
      status: "Proses",
      catatan: "Semangat pagi sobat belajar DIY!",
      naskah: "",
    },
    {
      id: 102,
      penyiar: "Andre Fratama",
      kampus: "UNU Yogyakarta",
      programId: 6,
      tanggal: todayStr,
      status: "Selesai",
      catatan: "Berita edukasi harian selesai dibawakan.",
      naskah: "naskah_lintas_informasi.pdf",
    },
    {
      id: 103,
      penyiar: "Ridwan Saputra",
      kampus: "UIN Sunan Kalijaga",
      programId: 7,
      tanggal: todayStr,
      status: "Pending",
      catatan: "[PENGAJUAN TAMBAH JADWAL] Siap membawakan program kebudayaan.",
      naskah: "",
    },
  ]);

  let session = loadStorage(STORAGE_KEYS.session, null); // { role: 'penyiar'|'admin', nama, kampus }

  // === VIEW SWITCHER ===
  const portalActionBtn = document.getElementById("portalActionBtn");
  const portalActionLabel = document.getElementById("portalActionLabel");

  function switchAppView(viewName) {
    document.querySelectorAll(".app-view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });

    if (viewName === "public") {
      portalActionLabel.textContent = session
        ? session.role === "admin"
          ? "Panel Admin"
          : "Portal Saya"
        : "Portal Penyiar";
    } else if (viewName === "login") {
      portalActionLabel.textContent = "Beranda Live";
    } else {
      portalActionLabel.textContent = "Beranda Live";
    }

    if (viewName === "penyiar") renderPenyiarDashboard();
    if (viewName === "admin") renderAdminDashboard();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  portalActionBtn.addEventListener("click", () => {
    const isPublicActive = document.getElementById("view-public").classList.contains("active");
    if (isPublicActive) {
      if (session) {
        switchAppView(session.role);
      } else {
        switchAppView("login");
      }
    } else {
      switchAppView("public");
    }
  });

  document.getElementById("brandHomeBtn")?.addEventListener("click", () => switchAppView("public"));
  document.getElementById("backToPublicFromLogin")?.addEventListener("click", () => switchAppView("public"));

  // === LOGIN PORTAL (Aman: tanpa password hardcoded) ===
  let selectedLoginRole = "penyiar";

  document.querySelectorAll("#portalLoginForm .role-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedLoginRole = btn.dataset.role;
      document.querySelectorAll("#portalLoginForm .role-opt").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const kampusInput = document.getElementById("loginKampus");
      const kampusLabel = document.getElementById("loginKampusLabel");
      const isAdmin = selectedLoginRole === "admin";
      kampusInput.hidden = isAdmin;
      kampusLabel.hidden = isAdmin;
    });
  });

  function loginAs(role, nama, kampus = "Balai Tekkomdik DIY") {
    session = { role, nama, kampus };
    saveStorage(STORAGE_KEYS.session, session);
    showToast(`Berhasil masuk sebagai ${role === "admin" ? "Administrator" : "Penyiar"}: ${nama}`);
    switchAppView(role);
  }

  document.getElementById("quickLoginPenyiar")?.addEventListener("click", () => {
    loginAs("penyiar", "Andre Fratama", "UNU Yogyakarta");
  });

  document.getElementById("quickLoginAdmin")?.addEventListener("click", () => {
    loginAs("admin", "Admin Tekkomdik", "Balai Tekkomdik DIY");
  });

  document.getElementById("portalLoginForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = document.getElementById("loginNama").value.trim();
    const kampus = document.getElementById("loginKampus").value.trim() || "Kampus Mitra";
    if (!nama) return;
    loginAs(selectedLoginRole, nama, selectedLoginRole === "admin" ? "Balai Tekkomdik DIY" : kampus);
  });

  function handleLogout() {
    if (!window.confirm("Yakin ingin keluar dari portal JB Radio?")) return;
    session = null;
    saveStorage(STORAGE_KEYS.session, null);
    stopOnAirTimer();
    showToast("Anda telah keluar dari portal.");
    switchAppView("public");
  }

  document.getElementById("penyiarLogoutBtn")?.addEventListener("click", handleLogout);
  document.getElementById("adminLogoutBtn")?.addEventListener("click", handleLogout);

  // === AUDIO STREAMING (PUBLIK) ===
  const studioLayout = document.querySelector(".studio-layout");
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

  // === NAVIGATION PUBLIK (Desktop Tabs + Mobile Bottom Nav) ===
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
    if (viewName !== "live") activateRightPanel(viewName);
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

  // === CLOCK & PUBLIC BROADCAST ===
  let jadwalFilter = "today";

  function updateClockAndBroadcast() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");

    const clockText = document.getElementById("liveClockText");
    if (clockText) clockText.textContent = `${hh}:${mm} WIB`;

    const liveSchedule = schedules.find((s) => s.status === "On Air");
    const activeProg = liveSchedule
      ? PROGRAMS.find((p) => p.id === liveSchedule.programId)
      : PROGRAMS.find((p) => isCurrentlyOnAir(p.waktu, p.jadwal, now));

    const titleEl = document.getElementById("activeShowTitle");
    const miniTitleEl = document.getElementById("miniShowTitle");
    const metaEl = document.getElementById("activeShowMeta");
    const genreEl = document.getElementById("activeShowGenre");
    const todayInfoEl = document.getElementById("todayInfoText");

    if (activeProg) {
      const hostName = liveSchedule ? liveSchedule.penyiar.toUpperCase() : "JB RADIO";
      titleEl.textContent = activeProg.nama;
      if (miniTitleEl) miniTitleEl.textContent = activeProg.nama;
      metaEl.textContent = `Penyiar: ${hostName} · ${activeProg.waktu} WIB`;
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
    const today = getLocalDateStr(now);

    container.innerHTML = list
      .map((p) => {
        const assigned = schedules.find(
          (s) => s.tanggal === today && s.programId === p.id && s.status !== "Pending" && s.status !== "Ditolak"
        );
        const live = assigned?.status === "On Air" || isCurrentlyOnAir(p.waktu, p.jadwal, now);
        const host = assigned ? assigned.penyiar : "JB RADIO";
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
              <span>🎙️ ${escapeHtml(host)} · ${escapeHtml(p.musik)}</span>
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

  // === LIVE CHAT & ULASAN ===
  function renderChats() {
    const listEl = document.getElementById("chatList");
    const badgeEl = document.getElementById("chatCountBadge");
    const penyiarFeed = document.getElementById("penyiarChatFeed");
    if (badgeEl) badgeEl.textContent = String(chats.length);

    const html = chats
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

    if (listEl) listEl.innerHTML = html;
    if (penyiarFeed) penyiarFeed.innerHTML = html || '<div class="empty-state">Belum ada pesan pendengar.</div>';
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
    saveStorage(STORAGE_KEYS.chats, chats.slice(0, 30));
    document.getElementById("chatPesan").value = "";
    renderChats();
    showToast("Pesan & request berhasil dikirim ke studio!");
  });

  function renderReviews() {
    const listEl = document.getElementById("reviewList");
    const adminListEl = document.getElementById("adminUlasanList");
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

    const html = reviews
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

    if (listEl) listEl.innerHTML = html;
    if (adminListEl) adminListEl.innerHTML = html || '<div class="empty-state">Belum ada ulasan masuk.</div>';
  }

  // MODAL ULASAN
  const reviewModal = document.getElementById("reviewModal");
  const ratingLabel = document.getElementById("ratingLabel");
  let selectedRating = 5;

  function renderStars() {
    document.querySelectorAll(".star-btn").forEach((btn) => {
      btn.classList.toggle("active", parseInt(btn.dataset.star, 10) <= selectedRating);
    });
    ratingLabel.textContent = `${selectedRating} dari 5 Bintang`;
  }

  document.querySelectorAll(".star-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRating = parseInt(btn.dataset.star, 10);
      renderStars();
    });
  });

  const openReviewModal = () => (reviewModal.hidden = false);
  const closeReviewModal = () => (reviewModal.hidden = true);

  ["openReviewBtn", "openReviewBtnMobile", "openReviewBtn2"].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", openReviewModal);
  });
  ["closeReviewBtn", "closeReviewX"].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", closeReviewModal);
  });
  reviewModal.addEventListener("click", (e) => {
    if (e.target === reviewModal) closeReviewModal();
  });

  document.getElementById("reviewForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = document.getElementById("reviewNama").value.trim();
    const komentar = document.getElementById("reviewKomentar").value.trim();
    if (!nama || !komentar) return;
    reviews.unshift({ nama, rating: selectedRating, komentar, waktu: "Baru saja" });
    saveStorage(STORAGE_KEYS.reviews, reviews.slice(0, 30));
    document.getElementById("reviewNama").value = "";
    document.getElementById("reviewKomentar").value = "";
    selectedRating = 5;
    renderStars();
    renderReviews();
    closeReviewModal();
    showToast("Terima kasih atas ulasan & rating Anda!");
  });

  // =========================================================
  // PORTAL PENYIAR MAGANG
  // =========================================================
  let onAirTimerId = null;
  let onAirSeconds = 0;
  let finishingScheduleId = null;
  let ajukanType = "tambah";

  function stopOnAirTimer() {
    if (onAirTimerId) clearInterval(onAirTimerId);
    onAirTimerId = null;
    onAirSeconds = 0;
    const el = document.getElementById("penyiarTimer");
    if (el) el.textContent = "00:00:00";
  }

  function startOnAirTimer() {
    if (onAirTimerId) return;
    onAirTimerId = setInterval(() => {
      onAirSeconds++;
      const el = document.getElementById("penyiarTimer");
      if (el) el.textContent = formatTimer(onAirSeconds);
    }, 1000);
  }

  document.querySelectorAll("[data-ptab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.ptab;
      document.querySelectorAll("[data-ptab]").forEach((b) => b.classList.toggle("active", b.dataset.ptab === target));
      document.querySelectorAll('[id^="ppanel-"]').forEach((p) => p.classList.toggle("active", p.id === `ppanel-${target}`));
    });
  });

  document.querySelectorAll("[data-ajukan-type]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ajukanType = btn.dataset.ajukanType;
      document.querySelectorAll("[data-ajukan-type]").forEach((b) => b.classList.toggle("active", b.dataset.ajukanType === ajukanType));
      document.getElementById("ajukanTambahFields").hidden = ajukanType !== "tambah";
      document.getElementById("ajukanGantiFields").hidden = ajukanType !== "ganti";
    });
  });

  function renderPenyiarDashboard() {
    if (!session) return;
    document.getElementById("penyiarNamaTitle").textContent = session.nama.toUpperCase();
    document.getElementById("penyiarKampusTitle").textContent = `${(session.kampus || "KAMPUS MITRA").toUpperCase()} · Penyiar Magang`;

    const mySchedules = schedules.filter((s) => s.penyiar.toLowerCase() === session.nama.toLowerCase());
    const activeList = mySchedules.filter((s) => s.status !== "Selesai" && s.status !== "Ditolak");
    const doneList = mySchedules.filter((s) => s.status === "Selesai");
    const currentLive = activeList.find((s) => s.status === "On Air");

    // On Air Card
    const onAirCard = document.getElementById("penyiarOnAirCard");
    const finishBtn = document.getElementById("penyiarFinishActiveBtn");
    if (currentLive) {
      const prog = PROGRAMS.find((p) => p.id === currentLive.programId);
      onAirCard.classList.add("is-live");
      document.getElementById("penyiarOnAirBadge").textContent = "SEDANG ON AIR";
      document.getElementById("penyiarOnAirShow").textContent = prog ? prog.nama : "Program Siaran";
      document.getElementById("penyiarOnAirSub").textContent = `🕒 ${prog?.waktu || "-"} WIB · Live Chat Pendengar terbuka!`;
      finishBtn.hidden = false;
      finishBtn.onclick = () => openNaskahModal(currentLive.id);
      startOnAirTimer();
    } else {
      onAirCard.classList.remove("is-live");
      document.getElementById("penyiarOnAirBadge").textContent = "STANDBY STUDIO";
      document.getElementById("penyiarOnAirShow").textContent = "Belum ada sesi On Air aktif";
      document.getElementById("penyiarOnAirSub").textContent = "Klik tombol status pada jadwal di bawah untuk memulai On Air.";
      finishBtn.hidden = true;
      stopOnAirTimer();
    }

    // Jadwal Aktif
    const jadwalEl = document.getElementById("penyiarJadwalList");
    if (activeList.length === 0) {
      jadwalEl.innerHTML = '<div class="empty-state">Belum ada jadwal aktif. Gunakan tab "+ Ajukan Jadwal" untuk menambah jadwal!</div>';
    } else {
      jadwalEl.innerHTML = activeList
        .map((s) => {
          const prog = PROGRAMS.find((p) => p.id === s.programId);
          const statusClass = s.status === "On Air" ? "onair" : s.status === "Pending" ? "pending" : "proses";
          const btnLabel =
            s.status === "On Air"
              ? "Akhiri Sesi ✅"
              : s.status === "Pending"
                ? "Pending ⏳"
                : "Mulai On Air 🎙️";
          return `
            <article class="prog-card ${s.status === "On Air" ? "active-now" : ""}">
              <div class="prog-top">
                <div class="prog-name">${escapeHtml(prog?.nama || "Program")}</div>
                <button type="button" class="status-action-btn ${statusClass}" data-toggle-status="${s.id}">
                  ${btnLabel}
                </button>
              </div>
              <div class="prog-footer">
                <span>🗓️ ${escapeHtml(s.tanggal)} · 🕒 ${escapeHtml(prog?.waktu || "-")}</span>
                <span class="day-tag">${escapeHtml(s.status)}</span>
              </div>
            </article>
          `;
        })
        .join("");

      jadwalEl.querySelectorAll("[data-toggle-status]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.toggleStatus);
          const item = schedules.find((x) => x.id === id);
          if (!item) return;
          if (item.status === "Pending") {
            showToast("Jadwal ini masih Pending menunggu persetujuan Admin.");
            return;
          }
          if (item.status === "On Air") {
            openNaskahModal(id);
            return;
          }
          // Set semua sesi On Air lain milik penyiar ini ke Proses/Selesai
          schedules.forEach((x) => {
            if (x.penyiar.toLowerCase() === session.nama.toLowerCase() && x.status === "On Air") {
              x.status = "Proses";
            }
          });
          item.status = "On Air";
          saveStorage(STORAGE_KEYS.schedules, schedules);
          showToast("Status diubah menjadi ON AIR! Timer siaran dimulai.");
          renderPenyiarDashboard();
          updateClockAndBroadcast();
        });
      });
    }

    // Riwayat Selesai
    const riwayatEl = document.getElementById("penyiarRiwayatList");
    if (doneList.length === 0) {
      riwayatEl.innerHTML = '<div class="empty-state">Belum ada riwayat siaran selesai.</div>';
    } else {
      riwayatEl.innerHTML = doneList
        .map((s) => {
          const prog = PROGRAMS.find((p) => p.id === s.programId);
          return `
            <div class="feed-card">
              <div class="feed-top">
                <strong>📻 ${escapeHtml(prog?.nama || "Program")}</strong>
                <span class="status-action-btn selesai">Selesai ✅</span>
              </div>
              <p class="feed-body">🗓️ ${escapeHtml(s.tanggal)} · 🕒 ${escapeHtml(prog?.waktu || "-")}<br/>📝 ${escapeHtml(s.catatan || "-")}</p>
              <small style="color: var(--emerald); display:block; margin-top:6px;">📄 Naskah: ${escapeHtml(s.naskah || "naskah_siaran.pdf")}</small>
            </div>
          `;
        })
        .join("");
    }

    // Populate Form Ajukan
    const progSelect = document.getElementById("ajukanProgram");
    if (progSelect && progSelect.options.length === 0) {
      progSelect.innerHTML = PROGRAMS.map((p) => `<option value="${p.id}">${escapeHtml(p.nama)} (${p.waktu})</option>`).join("");
    }
    const tglInput = document.getElementById("ajukanTanggal");
    if (tglInput && !tglInput.value) tglInput.value = todayStr;

    const lamaSelect = document.getElementById("ajukanJadwalLama");
    if (lamaSelect) {
      const eligible = activeList.filter((s) => s.status !== "Pending");
      lamaSelect.innerHTML =
        eligible.length > 0
          ? eligible
              .map((s) => {
                const prog = PROGRAMS.find((p) => p.id === s.programId);
                return `<option value="${s.id}">${escapeHtml(prog?.nama || "Program")} (${s.tanggal})</option>`;
              })
              .join("")
          : '<option value="">Tidak ada jadwal aktif untuk diganti</option>';
    }
  }

  // Modal Upload Naskah
  const naskahModal = document.getElementById("naskahModal");
  function openNaskahModal(scheduleId) {
    finishingScheduleId = scheduleId;
    const item = schedules.find((s) => s.id === scheduleId);
    const prog = PROGRAMS.find((p) => p.id === item?.programId);
    document.getElementById("naskahShowLabel").textContent = `Acara: ${prog?.nama || "Siaran"}`;
    naskahModal.hidden = false;
  }
  const closeNaskahModal = () => (naskahModal.hidden = true);
  document.getElementById("closeNaskahBtn")?.addEventListener("click", closeNaskahModal);
  document.getElementById("closeNaskahX")?.addEventListener("click", closeNaskahModal);

  document.getElementById("naskahForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const item = schedules.find((s) => s.id === finishingScheduleId);
    if (!item) return;
    const fileInput = document.getElementById("naskahFileInput");
    const fileName = fileInput.files?.[0]?.name || `naskah_${Date.now()}.pdf`;
    const catatan = document.getElementById("naskahCatatan").value.trim();
    item.status = "Selesai";
    item.naskah = fileName;
    if (catatan) item.catatan = catatan;
    saveStorage(STORAGE_KEYS.schedules, schedules);
    fileInput.value = "";
    document.getElementById("naskahCatatan").value = "";
    closeNaskahModal();
    stopOnAirTimer();
    showToast("Siaran selesai & naskah berhasil diarsipkan!");
    renderPenyiarDashboard();
    updateClockAndBroadcast();
  });

  // Form Pengajuan Tambah / Ganti Jadwal Penyiar
  document.getElementById("penyiarAjukanForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!session) return;
    const catatan = document.getElementById("ajukanCatatan").value.trim();
    if (!catatan) return;

    if (ajukanType === "tambah") {
      const tanggal = document.getElementById("ajukanTanggal").value || todayStr;
      const programId = Number(document.getElementById("ajukanProgram").value);
      schedules.unshift({
        id: Date.now(),
        penyiar: session.nama,
        kampus: session.kampus || "Kampus Mitra",
        programId,
        tanggal,
        status: "Pending",
        catatan: `[PENGAJUAN TAMBAH JADWAL] ${catatan}`,
        naskah: "",
      });
      showToast("Pengajuan jadwal baru terkirim! Masuk antrean Approval Admin.");
    } else {
      const lamaId = Number(document.getElementById("ajukanJadwalLama").value);
      const item = schedules.find((s) => s.id === lamaId);
      if (!item) {
        showToast("Tidak ada jadwal aktif yang bisa diajukan ganti.");
        return;
      }
      item.status = "Pending";
      item.catatan = `[PENGAJUAN GANTI JADWAL] Alasan: ${catatan}`;
      showToast("Pengajuan ganti jadwal terkirim ke Admin!");
    }

    saveStorage(STORAGE_KEYS.schedules, schedules);
    document.getElementById("ajukanCatatan").value = "";
    renderPenyiarDashboard();
  });

  // Tombol Live Chat & Kalender di Portal Penyiar
  const penyiarChatModal = document.getElementById("penyiarChatModal");
  document.getElementById("penyiarOpenChatBtn")?.addEventListener("click", () => {
    renderChats();
    penyiarChatModal.hidden = false;
  });
  document.getElementById("closePenyiarChatX")?.addEventListener("click", () => (penyiarChatModal.hidden = true));
  penyiarChatModal.addEventListener("click", (e) => {
    if (e.target === penyiarChatModal) penyiarChatModal.hidden = true;
  });
  document.getElementById("penyiarOpenCalBtn")?.addEventListener("click", () => {
    switchAppView("public");
    setMobileView("jadwal");
    activateRightPanel("jadwal");
  });

  // =========================================================
  // PANEL ADMINISTRATOR
  // =========================================================
  document.querySelectorAll("[data-atab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.atab;
      document.querySelectorAll("[data-atab]").forEach((b) => b.classList.toggle("active", b.dataset.atab === target));
      document.querySelectorAll('[id^="apanel-"]').forEach((p) => p.classList.toggle("active", p.id === `apanel-${target}`));
    });
  });

  function getAllPenyiarNames() {
    const map = new Map();
    DEMO_PENYIAR.forEach((p) => map.set(p.nama.toLowerCase(), { ...p }));
    schedules.forEach((s) => {
      if (!map.has(s.penyiar.toLowerCase())) {
        map.set(s.penyiar.toLowerCase(), { nama: s.penyiar, kampus: s.kampus || "Kampus Mitra" });
      }
    });
    return Array.from(map.values());
  }

  function renderAdminDashboard() {
    const pendingList = schedules.filter((s) => s.status === "Pending");
    const penyiarAll = getAllPenyiarNames();
    const avg =
      reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
        : "5.0";

    document.getElementById("adminStatRating").textContent = `${avg} / 5`;
    document.getElementById("adminStatUlasan").textContent = String(reviews.length);
    document.getElementById("adminStatPending").textContent = String(pendingList.length);
    document.getElementById("adminStatPenyiar").textContent = String(penyiarAll.length);

    // 1. Pengajuan Pending
    const pengajuanEl = document.getElementById("adminPengajuanList");
    if (pendingList.length === 0) {
      pengajuanEl.innerHTML = '<div class="empty-state">Tidak ada pengajuan jadwal pending saat ini. ✅</div>';
    } else {
      pengajuanEl.innerHTML = pendingList
        .map((s) => {
          const prog = PROGRAMS.find((p) => p.id === s.programId);
          return `
            <div class="feed-card">
              <div class="feed-top">
                <strong>🎙️ ${escapeHtml(s.penyiar)}</strong>
                <span class="time-pill">📅 ${escapeHtml(s.tanggal)}</span>
              </div>
              <p class="feed-body">📻 ${escapeHtml(prog?.nama || "Program")} (${escapeHtml(prog?.waktu || "-")})<br/>📝 "${escapeHtml(s.catatan)}"</p>
              <div class="approval-actions">
                <button type="button" class="btn-approve" data-approve="${s.id}">Setujui ✓</button>
                <button type="button" class="btn-reject" data-reject="${s.id}">Tolak ✕</button>
              </div>
            </div>
          `;
        })
        .join("");

      pengajuanEl.querySelectorAll("[data-approve]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.approve);
          const item = schedules.find((x) => x.id === id);
          if (!item) return;
          if ((item.catatan || "").includes("[PENGAJUAN GANTI JADWAL]")) {
            schedules = schedules.filter((x) => x.id !== id);
            showToast("Pengajuan ganti jadwal disetujui. Jadwal lama dihapus.");
          } else {
            item.status = "Proses";
            showToast("Pengajuan jadwal baru disetujui!");
          }
          saveStorage(STORAGE_KEYS.schedules, schedules);
          renderAdminDashboard();
          updateClockAndBroadcast();
        });
      });

      pengajuanEl.querySelectorAll("[data-reject]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.reject);
          const item = schedules.find((x) => x.id === id);
          if (!item) return;
          if ((item.catatan || "").includes("[PENGAJUAN GANTI JADWAL]")) {
            item.status = "Proses";
            showToast("Pengajuan ganti jadwal ditolak. Penyiar tetap siaran.");
          } else {
            item.status = "Ditolak";
            showToast("Pengajuan jadwal baru ditolak.");
          }
          saveStorage(STORAGE_KEYS.schedules, schedules);
          renderAdminDashboard();
        });
      });
    }

    // 2. Form Tetapkan Jadwal
    const selPenyiar = document.getElementById("adminSelectPenyiar");
    if (selPenyiar) {
      selPenyiar.innerHTML = penyiarAll
        .map((p) => `<option value="${escapeHtml(p.nama)}">${escapeHtml(p.nama)} (${escapeHtml(p.kampus)})</option>`)
        .join("");
    }
    const selProg = document.getElementById("adminSelectProgram");
    if (selProg && selProg.options.length === 0) {
      selProg.innerHTML = PROGRAMS.map((p) => `<option value="${p.id}">${escapeHtml(p.nama)} (${p.waktu})</option>`).join("");
    }
    const adminTgl = document.getElementById("adminTanggal");
    if (adminTgl && !adminTgl.value) adminTgl.value = todayStr;

    // 3. Rekap Penyiar
    renderAdminPenyiarList();

    // 4. Kalender Monitoring
    const filterTgl = document.getElementById("adminFilterTanggal");
    if (filterTgl && !filterTgl.value) filterTgl.value = todayStr;
    renderAdminKalender(filterTgl.value || todayStr);

    renderReviews();
  }

  function renderAdminPenyiarList() {
    const q = (document.getElementById("adminSearchPenyiar")?.value || "").toLowerCase();
    const list = getAllPenyiarNames()
      .map((p) => ({
        ...p,
        totalSelesai: schedules.filter((s) => s.penyiar.toLowerCase() === p.nama.toLowerCase() && s.status === "Selesai").length,
      }))
      .filter((p) => p.nama.toLowerCase().includes(q) || p.kampus.toLowerCase().includes(q))
      .sort((a, b) => a.totalSelesai - b.totalSelesai);

    const el = document.getElementById("adminPenyiarList");
    el.innerHTML = list
      .map(
        (p) => `
        <div class="feed-card">
          <div class="feed-top">
            <div class="feed-author">
              <div class="avatar-circle">${escapeHtml(getInitials(p.nama))}</div>
              <div>
                <strong>${escapeHtml(p.nama)}</strong>
                <small>${escapeHtml(p.kampus)}</small>
              </div>
            </div>
            <span class="status-action-btn ${p.totalSelesai > 0 ? "selesai" : "pending"}">
              ${p.totalSelesai > 0 ? `Aktif · ${p.totalSelesai} Sesi` : "Belum Siaran"}
            </span>
          </div>
        </div>
      `
      )
      .join("");
  }

  function renderAdminKalender(targetDate) {
    const el = document.getElementById("adminKalenderList");
    el.innerHTML = PROGRAMS.map((p) => {
      const found = schedules.find(
        (s) => s.tanggal === targetDate && s.programId === p.id && s.status !== "Pending" && s.status !== "Ditolak"
      );
      const status = found ? found.status : "Kosong";
      return `
        <article class="prog-card ${found ? "active-now" : ""}">
          <div class="prog-top">
            <div class="prog-name">${escapeHtml(p.nama)}</div>
            <span class="time-pill">${escapeHtml(p.waktu)}</span>
          </div>
          <div class="prog-footer">
            <span>🎙️ ${escapeHtml(found ? found.penyiar : "Belum Ditugaskan")}</span>
            <span class="day-tag">${escapeHtml(status)}</span>
          </div>
        </article>
      `;
    }).join("");
  }

  document.getElementById("adminSearchPenyiar")?.addEventListener("input", renderAdminPenyiarList);
  document.getElementById("adminFilterTanggal")?.addEventListener("change", (e) => renderAdminKalender(e.target.value));

  document.getElementById("adminTetapkanForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const penyiarNama = document.getElementById("adminSelectPenyiar").value;
    const tanggal = document.getElementById("adminTanggal").value;
    const programId = Number(document.getElementById("adminSelectProgram").value);
    const pObj = getAllPenyiarNames().find((p) => p.nama === penyiarNama);

    const bentrok = schedules.find(
      (s) => s.tanggal === tanggal && s.programId === programId && s.status !== "Ditolak" && s.status !== "Pending"
    );
    if (bentrok) {
      showToast(`Slot sudah diisi oleh ${bentrok.penyiar} pada tanggal tersebut!`);
      return;
    }

    schedules.unshift({
      id: Date.now(),
      penyiar: penyiarNama,
      kampus: pObj?.kampus || "Kampus Mitra",
      programId,
      tanggal,
      status: "Proses",
      catatan: "Ditetapkan oleh Admin",
      naskah: "",
    });
    saveStorage(STORAGE_KEYS.schedules, schedules);
    showToast(`Jadwal berhasil ditetapkan untuk ${penyiarNama}!`);
    renderAdminDashboard();
    updateClockAndBroadcast();
  });

  // INIT
  syncPlayerUI();
  updateClockAndBroadcast();
  renderChats();
  renderReviews();
  switchAppView("public");
  setInterval(updateClockAndBroadcast, 30000);
});
