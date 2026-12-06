(() => {
  'use strict';

  const STORAGE_KEY = 'cvpro_ats_state_v1';
  const ALLOWED_TEMPLATES = new Set([
    'ats-classic',
    'modern-exec',
    'minimal-tech',
    'corporate-sidebar',
    'creative-pro',
    'swiss-grid',
    'dark-sidebar',
    'timeline-modern',
    'academic-cv',
    'split-header'
  ]);
  const ALLOWED_FONTS = new Set(['jakarta', 'inter', 'ibm', 'serif']);
  const ALLOWED_DENSITIES = new Set(['compact', 'normal', 'comfortable']);
  const ALLOWED_LANGS = new Set(['id', 'en']);

  const LABELS = {
    id: {
      contact: 'Kontak',
      summary: 'Ringkasan Profesional',
      experience: 'Pengalaman Kerja',
      education: 'Pendidikan',
      projects: 'Proyek Unggulan',
      skills: 'Keahlian',
      hardSkills: 'Keahlian Teknis',
      softSkills: 'Soft Skills',
      tools: 'Tools',
      certifications: 'Sertifikasi & Pelatihan',
      languages: 'Bahasa'
    },
    en: {
      contact: 'Contact',
      summary: 'Professional Summary',
      experience: 'Work Experience',
      education: 'Education',
      projects: 'Selected Projects',
      skills: 'Skills',
      hardSkills: 'Technical Skills',
      softSkills: 'Soft Skills',
      tools: 'Tools & Software',
      certifications: 'Certifications',
      languages: 'Languages'
    }
  };

  /* ================= SECURITY & SANITIZATION HELPERS ================= */

  function cleanStr(val, maxLen = 500) {
    if (typeof val !== 'string') return '';
    return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, maxLen);
  }

  function sanitizeHexColor(color) {
    if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
      return color.trim().toLowerCase();
    }
    return '#0f172a';
  }

  function hexToRgba(hex, alpha) {
    const safe = sanitizeHexColor(hex);
    const r = parseInt(safe.slice(1, 3), 16);
    const g = parseInt(safe.slice(3, 5), 16);
    const b = parseInt(safe.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function sanitizeHref(raw) {
    const trimmed = cleanStr(raw, 200).trim();
    if (!trimmed) return null;
    const lower = trimmed.toLowerCase();
    // Blokir skema berbahaya (XSS via javascript:, data:, vbscript:, dll.)
    if (/^(javascript|data|vbscript|file|blob):/i.test(lower)) return null;
    if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
      try {
        const u = new URL(trimmed);
        if (['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol)) {
          return u.href;
        }
      } catch {
        return null;
      }
      return null;
    }
    // Jika user mengetik domain tanpa https:// (mis. github.com/user)
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return null;
  }

  function sanitizePhotoDataUrl(val) {
    if (typeof val !== 'string') return '';
    // Hanya izinkan data URL JPEG/PNG/WebP hasil canvas lokal, max ~400KB
    if (val.length > 420000) return '';
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) {
      return val;
    }
    return '';
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function splitCommaList(str) {
    return cleanStr(str, 600)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function splitBullets(str) {
    return cleanStr(str, 2000)
      .split(/\r?\n/)
      .map((line) => line.replace(/^[\s•\-–—*]+/, '').trim())
      .filter(Boolean);
  }

  /* ================= DEFAULT & SAMPLE STATE ================= */

  function createEmptyState() {
    return {
      settings: {
        template: 'ats-classic',
        accent: '#0f172a',
        font: 'jakarta',
        density: 'normal',
        lang: 'id',
        showPhoto: false
      },
      personal: {
        fullName: '',
        jobTitle: '',
        email: '',
        phone: '',
        location: '',
        linkedin: '',
        website: '',
        photo: ''
      },
      summary: '',
      experience: [],
      education: [],
      projects: [],
      skills: {
        hard: '',
        soft: '',
        tools: ''
      },
      certifications: [],
      languages: []
    };
  }

  function createSampleState() {
    return {
      settings: {
        template: 'ats-classic',
        accent: '#0f172a',
        font: 'jakarta',
        density: 'normal',
        lang: 'id',
        showPhoto: false
      },
      personal: {
        fullName: 'Andre Fratama',
        jobTitle: 'Frontend & Full-Stack Web Developer',
        email: 'andre.fratama@email.com',
        phone: '+62 812-3456-7890',
        location: 'Yogyakarta, Indonesia',
        linkedin: 'linkedin.com/in/andrefratama',
        website: 'andrefratama2004-arch.github.io/portofolio',
        photo: ''
      },
      summary:
        'Web Developer berorientasi hasil dengan pengalaman 2+ tahun membangun aplikasi web responsif, cepat, dan aman menggunakan JavaScript modern, React, dan Node.js. Terbiasa menerjemahkan kebutuhan bisnis menjadi antarmuka intuitif yang meningkatkan efisiensi pengguna hingga 40%.',
      experience: [
        {
          role: 'Frontend Web Developer',
          company: 'PT Solusi Digital Nusantara',
          location: 'Yogyakarta (Hybrid)',
          period: 'Jan 2024 – Sekarang',
          bullets:
            'Merancang dan mengembangkan 6+ dashboard internal responsif menggunakan React dan Tailwind CSS dengan skor Lighthouse Performance 96+.\nMengoptimalkan waktu muat halaman utama sebesar 38% melalui code-splitting, lazy loading, dan caching aset.\nBerkolaborasi dengan tim UI/UX dan Backend (5 orang) untuk merilis fitur tepat waktu pada 12 sprint berturut-turut.'
        },
        {
          role: 'Web Developer Intern',
          company: 'Studio Kreatif Tekno',
          location: 'Yogyakarta',
          period: 'Jul 2023 – Des 2023',
          bullets:
            'Membangun landing page dan sistem manajemen konten untuk 4 klien UMKM yang meningkatkan konversi formulir sebesar 25%.\nMenerapkan standar keamanan dasar (CSP, validasi input, sanitasi XSS) pada seluruh form web klien.'
        }
      ],
      education: [
        {
          school: 'Universitas Teknologi Yogyakarta',
          degree: 'S1 Informatika',
          location: 'Yogyakarta',
          period: '2021 – 2025',
          gpa: 'IPK 3.82 / 4.00 — Fokus Rekayasa Perangkat Lunak & Web Engineering'
        }
      ],
      projects: [
        {
          name: 'TTD Digital — Pembuat Tanda Tangan PNG Transparan',
          stack: 'HTML5 Canvas, Vanilla JS, Strict CSP',
          year: '2026',
          link: 'github.com/andrefratama2004-arch/ttd-digital',
          desc: 'Aplikasi web 100% lokal di browser untuk membuat tanda tangan halus dengan fitur auto-crop otomatis dan ekspor PNG/SVG resolusi tinggi.'
        },
        {
          name: 'Sistem Informasi Perpustakaan Digital',
          stack: 'PHP, MySQL, JavaScript, Bootstrap',
          year: '2025',
          link: '',
          desc: 'Digitalisasi peminjaman buku, pencarian katalog real-time, dan laporan bulanan otomatis untuk mempercepat layanan administrasi sebesar 60%.'
        }
      ],
      skills: {
        hard: 'HTML5, CSS3, JavaScript (ES6+), TypeScript, React, Node.js, PHP, MySQL, REST API, Responsive Design',
        soft: 'Pemecahan Masalah, Komunikasi Tim, Manajemen Waktu, Analisis Kebutuhan, Detail-Oriented',
        tools: 'Git & GitHub, VS Code, Figma, Postman, Laragon, Notion'
      },
      certifications: [
        {
          name: 'Belajar Fundamental Front-End Web Development',
          issuer: 'Dicoding Indonesia',
          year: '2024'
        },
        {
          name: 'Responsive Web Design Certification',
          issuer: 'freeCodeCamp',
          year: '2023'
        }
      ],
      languages: [
        { name: 'Bahasa Indonesia', level: 'Native / Fasih' },
        { name: 'Bahasa Inggris', level: 'Profesional (Membaca & Menulis Teknis)' }
      ]
    };
  }

  function validateAndNormalizeState(raw) {
    const base = createEmptyState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

    if (raw.settings && typeof raw.settings === 'object') {
      const s = raw.settings;
      if (ALLOWED_TEMPLATES.has(s.template)) base.settings.template = s.template;
      base.settings.accent = sanitizeHexColor(s.accent);
      if (ALLOWED_FONTS.has(s.font)) base.settings.font = s.font;
      if (ALLOWED_DENSITIES.has(s.density)) base.settings.density = s.density;
      if (ALLOWED_LANGS.has(s.lang)) base.settings.lang = s.lang;
      base.settings.showPhoto = Boolean(s.showPhoto);
    }

    if (raw.personal && typeof raw.personal === 'object') {
      const p = raw.personal;
      base.personal.fullName = cleanStr(p.fullName, 80);
      base.personal.jobTitle = cleanStr(p.jobTitle, 90);
      base.personal.email = cleanStr(p.email, 90);
      base.personal.phone = cleanStr(p.phone, 32);
      base.personal.location = cleanStr(p.location, 80);
      base.personal.linkedin = cleanStr(p.linkedin, 140);
      base.personal.website = cleanStr(p.website, 160);
      base.personal.photo = sanitizePhotoDataUrl(p.photo);
    }

    base.summary = cleanStr(raw.summary, 600);

    if (Array.isArray(raw.experience)) {
      base.experience = raw.experience.slice(0, 12).map((item) => ({
        role: cleanStr(item?.role, 90),
        company: cleanStr(item?.company, 90),
        location: cleanStr(item?.location, 70),
        period: cleanStr(item?.period, 50),
        bullets: cleanStr(item?.bullets, 1500)
      }));
    }

    if (Array.isArray(raw.education)) {
      base.education = raw.education.slice(0, 8).map((item) => ({
        school: cleanStr(item?.school, 100),
        degree: cleanStr(item?.degree, 100),
        location: cleanStr(item?.location, 70),
        period: cleanStr(item?.period, 50),
        gpa: cleanStr(item?.gpa, 140)
      }));
    }

    if (Array.isArray(raw.projects)) {
      base.projects = raw.projects.slice(0, 10).map((item) => ({
        name: cleanStr(item?.name, 100),
        stack: cleanStr(item?.stack, 100),
        year: cleanStr(item?.year, 30),
        link: cleanStr(item?.link, 160),
        desc: cleanStr(item?.desc, 500)
      }));
    }

    if (raw.skills && typeof raw.skills === 'object') {
      base.skills.hard = cleanStr(raw.skills.hard, 500);
      base.skills.soft = cleanStr(raw.skills.soft, 350);
      base.skills.tools = cleanStr(raw.skills.tools, 300);
    }

    if (Array.isArray(raw.certifications)) {
      base.certifications = raw.certifications.slice(0, 12).map((item) => ({
        name: cleanStr(item?.name, 120),
        issuer: cleanStr(item?.issuer, 90),
        year: cleanStr(item?.year, 30)
      }));
    }

    if (Array.isArray(raw.languages)) {
      base.languages = raw.languages.slice(0, 8).map((item) => ({
        name: cleanStr(item?.name, 60),
        level: cleanStr(item?.level, 80)
      }));
    }

    return base;
  }

  /* ================= STATE & STORAGE ================= */

  let state = loadState();
  let currentZoom = 1;
  let toastTimer = null;

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return validateAndNormalizeState(JSON.parse(saved));
      }
    } catch {
      // Abaikan jika storage rusak atau tidak tersedia
    }
    return createSampleState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Abaikan jika kuota penuh
    }
  }

  /* ================= DOM REFERENCES ================= */

  const $ = (id) => document.getElementById(id);

  const els = {
    studioLayout: $('studioLayout'),
    cvPaper: $('cvPaper'),
    paperScaler: $('paperScaler'),
    previewViewport: $('previewViewport'),
    pageEstimate: $('pageEstimate'),
    zoomVal: $('zoomVal'),
    atsScoreBtn: $('atsScoreBtn'),
    atsScoreValue: $('atsScoreValue'),
    atsDetailCard: $('atsDetailCard'),
    closeAtsCard: $('closeAtsCard'),
    atsProgressFill: $('atsProgressFill'),
    atsStatusText: $('atsStatusText'),
    atsChecklist: $('atsChecklist'),
    templateGrid: $('templateGrid'),
    accentSwatches: $('accentSwatches'),
    customAccent: $('customAccent'),
    fontSelect: $('fontSelect'),
    densitySelect: $('densitySelect'),
    sectionNav: $('sectionNav'),
    fullName: $('fullName'),
    jobTitle: $('jobTitle'),
    email: $('email'),
    phone: $('phone'),
    location: $('location'),
    linkedin: $('linkedin'),
    website: $('website'),
    photoInitials: $('photoInitials'),
    photoThumbImg: $('photoThumbImg'),
    uploadPhotoBtn: $('uploadPhotoBtn'),
    removePhotoBtn: $('removePhotoBtn'),
    photoInput: $('photoInput'),
    showPhotoCheck: $('showPhotoCheck'),
    summary: $('summary'),
    summaryCharCount: $('summaryCharCount'),
    experienceList: $('experienceList'),
    educationList: $('educationList'),
    projectList: $('projectList'),
    hardSkills: $('hardSkills'),
    softSkills: $('softSkills'),
    toolsSkills: $('toolsSkills'),
    certList: $('certList'),
    langList: $('langList'),
    addExperienceBtn: $('addExperienceBtn'),
    addEducationBtn: $('addEducationBtn'),
    addProjectBtn: $('addProjectBtn'),
    addCertBtn: $('addCertBtn'),
    addLangBtn: $('addLangBtn'),
    loadSampleBtn: $('loadSampleBtn'),
    exportJsonBtn: $('exportJsonBtn'),
    importJsonBtn: $('importJsonBtn'),
    importJsonInput: $('importJsonInput'),
    resetBtn: $('resetBtn'),
    downloadPdfBtn: $('downloadPdfBtn'),
    pdfModal: $('pdfModal'),
    closePdfModal: $('closePdfModal'),
    cancelPdfBtn: $('cancelPdfBtn'),
    confirmPrintBtn: $('confirmPrintBtn'),
    zoomOutBtn: $('zoomOutBtn'),
    zoomInBtn: $('zoomInBtn'),
    zoomFitBtn: $('zoomFitBtn'),
    toast: $('toast')
  };

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('show');
    }, 2800);
  }

  /* ================= SYNC FORM <-> STATE ================= */

  function syncStaticInputsFromState() {
    const { personal, summary, skills, settings } = state;
    els.fullName.value = personal.fullName;
    els.jobTitle.value = personal.jobTitle;
    els.email.value = personal.email;
    els.phone.value = personal.phone;
    els.location.value = personal.location;
    els.linkedin.value = personal.linkedin;
    els.website.value = personal.website;
    els.showPhotoCheck.checked = settings.showPhoto;

    els.summary.value = summary;
    els.summaryCharCount.textContent = `${summary.length} / 600`;

    els.hardSkills.value = skills.hard;
    els.softSkills.value = skills.soft;
    els.toolsSkills.value = skills.tools;

    els.fontSelect.value = settings.font;
    els.densitySelect.value = settings.density;
    els.customAccent.value = settings.accent;

    // Template active button
    els.templateGrid.querySelectorAll('.tpl-card').forEach((btn) => {
      const isAct = btn.dataset.template === settings.template;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-checked', String(isAct));
    });

    // Swatch active
    els.accentSwatches.querySelectorAll('.swatch').forEach((sw) => {
      sw.classList.toggle('active', sw.dataset.color === settings.accent);
    });

    // Lang toggle
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === settings.lang);
    });

    updatePhotoPreviewUI();
  }

  function updatePhotoPreviewUI() {
    const name = state.personal.fullName.trim();
    const initials = name
      ? name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('')
      : 'CV';
    els.photoInitials.textContent = initials;

    if (state.personal.photo) {
      els.photoThumbImg.src = state.personal.photo;
      els.photoThumbImg.classList.remove('hidden');
      els.photoInitials.classList.add('hidden');
      els.removePhotoBtn.classList.remove('hidden');
    } else {
      els.photoThumbImg.removeAttribute('src');
      els.photoThumbImg.classList.add('hidden');
      els.photoInitials.classList.remove('hidden');
      els.removePhotoBtn.classList.add('hidden');
    }
  }

  /* ================= DYNAMIC REPEATER BUILDERS (ZERO innerHTML) ================= */

  function makeField(labelText, inputType, value, placeholder, onInput, extra = {}) {
    const wrap = createEl('div', extra.span2 ? 'field grid-span-2' : 'field');
    const lbl = createEl('label', '', labelText);
    const control = inputType === 'textarea' ? document.createElement('textarea') : document.createElement('input');
    if (inputType !== 'textarea') control.type = inputType;
    else control.rows = extra.rows || 4;
    control.value = value || '';
    control.placeholder = placeholder || '';
    if (extra.maxLength) control.maxLength = extra.maxLength;
    control.addEventListener('input', (e) => {
      onInput(e.target.value);
      onStateMutated();
    });
    wrap.append(lbl, control);
    return wrap;
  }

  function buildRepeaterCard(titleText, listArr, index, onRerenderList, bodyNodes) {
    const card = createEl('div', 'rep-item');
    const head = createEl('div', 'rep-head');
    const title = createEl('span', 'rep-title', titleText);
    const actions = createEl('div', 'rep-actions');

    const upBtn = createEl('button', 'mini-icon-btn', '↑');
    upBtn.type = 'button';
    upBtn.title = 'Pindah ke atas';
    upBtn.disabled = index === 0;
    upBtn.addEventListener('click', () => {
      if (index > 0) {
        [listArr[index - 1], listArr[index]] = [listArr[index], listArr[index - 1]];
        onRerenderList();
        onStateMutated();
      }
    });

    const downBtn = createEl('button', 'mini-icon-btn', '↓');
    downBtn.type = 'button';
    downBtn.title = 'Pindah ke bawah';
    downBtn.disabled = index === listArr.length - 1;
    downBtn.addEventListener('click', () => {
      if (index < listArr.length - 1) {
        [listArr[index + 1], listArr[index]] = [listArr[index], listArr[index + 1]];
        onRerenderList();
        onStateMutated();
      }
    });

    const delBtn = createEl('button', 'mini-icon-btn del', 'Hapus');
    delBtn.type = 'button';
    delBtn.addEventListener('click', () => {
      listArr.splice(index, 1);
      onRerenderList();
      onStateMutated();
    });

    actions.append(upBtn, downBtn, delBtn);
    head.append(title, actions);
    card.append(head);

    const grid = createEl('div', 'grid-2');
    bodyNodes.forEach((n) => grid.append(n));
    card.append(grid);
    return card;
  }

  function renderExperienceForm() {
    els.experienceList.replaceChildren();
    if (!state.experience.length) {
      els.experienceList.append(createEl('div', 'empty-rep', 'Belum ada pengalaman. Klik "+ Tambah" untuk menambahkan.'));
      return;
    }
    state.experience.forEach((item, idx) => {
      const label = item.role || item.company ? `${item.role || 'Posisi'} — ${item.company || 'Perusahaan'}` : `Pengalaman #${idx + 1}`;
      const card = buildRepeaterCard(label, state.experience, idx, renderExperienceForm, [
        makeField('Posisi / Jabatan', 'text', item.role, 'Frontend Developer', (v) => (item.role = cleanStr(v, 90)), { maxLength: 90 }),
        makeField('Perusahaan / Organisasi', 'text', item.company, 'PT Contoh Indonesia', (v) => (item.company = cleanStr(v, 90)), { maxLength: 90 }),
        makeField('Lokasi', 'text', item.location, 'Jakarta / Remote', (v) => (item.location = cleanStr(v, 70)), { maxLength: 70 }),
        makeField('Periode', 'text', item.period, 'Jan 2024 – Sekarang', (v) => (item.period = cleanStr(v, 50)), { maxLength: 50 }),
        makeField(
          'Poin Pencapaian (1 baris = 1 bullet)',
          'textarea',
          item.bullets,
          'Meningkatkan performa website sebesar 35%...\nMemimpin pengembangan modul pembayaran...',
          (v) => (item.bullets = cleanStr(v, 1500)),
          { span2: true, rows: 4, maxLength: 1500 }
        )
      ]);
      els.experienceList.append(card);
    });
  }

  function renderEducationForm() {
    els.educationList.replaceChildren();
    if (!state.education.length) {
      els.educationList.append(createEl('div', 'empty-rep', 'Belum ada data pendidikan. Klik "+ Tambah".'));
      return;
    }
    state.education.forEach((item, idx) => {
      const label = item.school || `Pendidikan #${idx + 1}`;
      const card = buildRepeaterCard(label, state.education, idx, renderEducationForm, [
        makeField('Nama Institusi / Kampus', 'text', item.school, 'Universitas Indonesia', (v) => (item.school = cleanStr(v, 100)), { maxLength: 100 }),
        makeField('Gelar & Jurusan', 'text', item.degree, 'S1 Teknik Informatika', (v) => (item.degree = cleanStr(v, 100)), { maxLength: 100 }),
        makeField('Lokasi', 'text', item.location, 'Depok, Jawa Barat', (v) => (item.location = cleanStr(v, 70)), { maxLength: 70 }),
        makeField('Periode', 'text', item.period, '2020 – 2024', (v) => (item.period = cleanStr(v, 50)), { maxLength: 50 }),
        makeField('IPK / Prestasi (Opsional)', 'text', item.gpa, 'IPK 3.78 / 4.00 — Cumlaude', (v) => (item.gpa = cleanStr(v, 140)), { span2: true, maxLength: 140 })
      ]);
      els.educationList.append(card);
    });
  }

  function renderProjectsForm() {
    els.projectList.replaceChildren();
    if (!state.projects.length) {
      els.projectList.append(createEl('div', 'empty-rep', 'Belum ada proyek. Klik "+ Tambah" untuk menampilkan karya terbaikmu.'));
      return;
    }
    state.projects.forEach((item, idx) => {
      const label = item.name || `Proyek #${idx + 1}`;
      const card = buildRepeaterCard(label, state.projects, idx, renderProjectsForm, [
        makeField('Nama Proyek', 'text', item.name, 'Aplikasi Kasir UMKM', (v) => (item.name = cleanStr(v, 100)), { maxLength: 100 }),
        makeField('Tahun / Periode', 'text', item.year, '2025', (v) => (item.year = cleanStr(v, 30)), { maxLength: 30 }),
        makeField('Peran / Tech Stack', 'text', item.stack, 'React, Node.js, PostgreSQL', (v) => (item.stack = cleanStr(v, 100)), { maxLength: 100 }),
        makeField('Link Demo / Repo (Opsional)', 'text', item.link, 'github.com/username/proyek', (v) => (item.link = cleanStr(v, 160)), { maxLength: 160 }),
        makeField('Deskripsi Singkat & Dampak', 'textarea', item.desc, 'Menjelaskan tujuan proyek dan hasil yang dicapai...', (v) => (item.desc = cleanStr(v, 500)), { span2: true, rows: 3, maxLength: 500 })
      ]);
      els.projectList.append(card);
    });
  }

  function renderCertsForm() {
    els.certList.replaceChildren();
    if (!state.certifications.length) {
      els.certList.append(createEl('div', 'empty-rep', 'Belum ada sertifikasi (opsional).'));
      return;
    }
    state.certifications.forEach((item, idx) => {
      const label = item.name || `Sertifikasi #${idx + 1}`;
      const card = buildRepeaterCard(label, state.certifications, idx, renderCertsForm, [
        makeField('Nama Sertifikasi', 'text', item.name, 'AWS Certified Cloud Practitioner', (v) => (item.name = cleanStr(v, 120)), { span2: true, maxLength: 120 }),
        makeField('Penerbit / Lembaga', 'text', item.issuer, 'Amazon Web Services', (v) => (item.issuer = cleanStr(v, 90)), { maxLength: 90 }),
        makeField('Tahun', 'text', item.year, '2025', (v) => (item.year = cleanStr(v, 30)), { maxLength: 30 })
      ]);
      els.certList.append(card);
    });
  }

  function renderLangsForm() {
    els.langList.replaceChildren();
    if (!state.languages.length) {
      els.langList.append(createEl('div', 'empty-rep', 'Belum ada data bahasa (opsional).'));
      return;
    }
    state.languages.forEach((item, idx) => {
      const label = item.name || `Bahasa #${idx + 1}`;
      const card = buildRepeaterCard(label, state.languages, idx, renderLangsForm, [
        makeField('Bahasa', 'text', item.name, 'Bahasa Inggris', (v) => (item.name = cleanStr(v, 60)), { maxLength: 60 }),
        makeField('Tingkat Kemahiran', 'text', item.level, 'Profesional / IELTS 7.0', (v) => (item.level = cleanStr(v, 80)), { maxLength: 80 })
      ]);
      els.langList.append(card);
    });
  }

  function renderAllForms() {
    syncStaticInputsFromState();
    renderExperienceForm();
    renderEducationForm();
    renderProjectsForm();
    renderCertsForm();
    renderLangsForm();
  }

  /* ================= CV A4 RENDERER (100% DOM API, ZERO innerHTML) ================= */

  function buildContactNodes(personal, separator = '•') {
    const items = [];
    if (personal.email.trim()) {
      items.push({ text: personal.email.trim(), href: sanitizeHref(`mailto:${personal.email.trim()}`) });
    }
    if (personal.phone.trim()) {
      items.push({ text: personal.phone.trim(), href: null });
    }
    if (personal.location.trim()) {
      items.push({ text: personal.location.trim(), href: null });
    }
    if (personal.linkedin.trim()) {
      items.push({ text: personal.linkedin.trim().replace(/^https?:\/\//i, ''), href: sanitizeHref(personal.linkedin) });
    }
    if (personal.website.trim()) {
      items.push({ text: personal.website.trim().replace(/^https?:\/\//i, ''), href: sanitizeHref(personal.website) });
    }

    const wrap = createEl('div', 'cv-contact-line');
    items.forEach((it, i) => {
      if (separator && i > 0) {
        wrap.append(createEl('span', 'cv-sep', separator));
      }
      const itemWrap = createEl('span', 'cv-contact-item');
      if (it.href) {
        const a = createEl('a', '', it.text);
        a.href = it.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        itemWrap.append(a);
      } else {
        itemWrap.textContent = it.text;
      }
      wrap.append(itemWrap);
    });
    return wrap;
  }

  function buildSection(title, contentNodes, opts = {}) {
    const sec = createEl('section', 'cv-section');
    sec.append(createEl('h2', 'cv-sec-title', title));
    if (opts.timeline) {
      const tl = createEl('div', 'cv-timeline-wrap');
      contentNodes.forEach((n) => tl.append(n));
      if (opts.wrapBody) {
        const body = createEl('div', 'cv-sec-body');
        body.append(tl);
        sec.append(body);
      } else {
        sec.append(tl);
      }
      return sec;
    }
    if (opts.wrapBody) {
      const body = createEl('div', 'cv-sec-body');
      contentNodes.forEach((n) => body.append(n));
      sec.append(body);
      return sec;
    }
    contentNodes.forEach((n) => sec.append(n));
    return sec;
  }

  function buildSummarySection(L, opts) {
    if (!state.summary.trim()) return null;
    return buildSection(L.summary, [createEl('p', 'cv-summary', state.summary.trim())], opts);
  }

  function buildExperienceSection(L, opts) {
    const valid = state.experience.filter((e) => e.role.trim() || e.company.trim() || e.bullets.trim());
    if (!valid.length) return null;
    const nodes = valid.map((e) => {
      const entry = createEl('div', 'cv-entry');
      const head = createEl('div', 'cv-entry-head');
      head.append(
        createEl('span', 'cv-entry-title', e.role.trim() || e.company.trim()),
        createEl('span', 'cv-entry-date', e.period.trim())
      );
      entry.append(head);

      if (e.company.trim() || e.location.trim()) {
        const sub = createEl('div', 'cv-entry-sub');
        sub.append(
          createEl('span', 'cv-entry-org', e.role.trim() ? e.company.trim() : ''),
          createEl('span', '', e.location.trim())
        );
        entry.append(sub);
      }

      const bullets = splitBullets(e.bullets);
      if (bullets.length) {
        const ul = createEl('ul', 'cv-bullets');
        bullets.forEach((b) => ul.append(createEl('li', '', b)));
        entry.append(ul);
      }
      return entry;
    });
    return buildSection(L.experience, nodes, opts);
  }

  function buildEducationSection(L, opts) {
    const valid = state.education.filter((e) => e.school.trim() || e.degree.trim());
    if (!valid.length) return null;
    const nodes = valid.map((e) => {
      const entry = createEl('div', 'cv-entry');
      const head = createEl('div', 'cv-entry-head');
      head.append(
        createEl('span', 'cv-entry-title', e.school.trim()),
        createEl('span', 'cv-entry-date', e.period.trim())
      );
      entry.append(head);

      if (e.degree.trim() || e.location.trim()) {
        const sub = createEl('div', 'cv-entry-sub');
        sub.append(createEl('span', 'cv-entry-org', e.degree.trim()), createEl('span', '', e.location.trim()));
        entry.append(sub);
      }
      if (e.gpa.trim()) {
        entry.append(createEl('p', 'cv-entry-sub', e.gpa.trim()));
      }
      return entry;
    });
    return buildSection(L.education, nodes, opts);
  }

  function buildProjectsSection(L, opts) {
    const valid = state.projects.filter((p) => p.name.trim() || p.desc.trim());
    if (!valid.length) return null;
    const nodes = valid.map((p) => {
      const entry = createEl('div', 'cv-entry');
      const head = createEl('div', 'cv-entry-head');
      const titleWrap = createEl('span', 'cv-entry-title');
      const safeUrl = sanitizeHref(p.link);
      if (safeUrl) {
        const a = createEl('a', '', p.name.trim() || p.link.trim());
        a.href = safeUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        titleWrap.append(a);
      } else {
        titleWrap.textContent = p.name.trim();
      }
      head.append(titleWrap, createEl('span', 'cv-entry-date', p.year.trim()));
      entry.append(head);

      if (p.stack.trim()) {
        entry.append(createEl('div', 'cv-entry-sub', p.stack.trim()));
      }
      if (p.desc.trim()) {
        entry.append(createEl('p', 'cv-summary', p.desc.trim()));
      }
      return entry;
    });
    return buildSection(L.projects, nodes, opts);
  }

  function buildSkillsSection(L, asPills = false, opts = {}) {
    const hard = splitCommaList(state.skills.hard);
    const soft = splitCommaList(state.skills.soft);
    const tools = splitCommaList(state.skills.tools);
    if (!hard.length && !soft.length && !tools.length) return null;

    if (asPills) {
      const container = createEl('div', 'cv-skill-rows');
      const groups = [
        { label: L.hardSkills, items: hard },
        { label: L.tools, items: tools },
        { label: L.softSkills, items: soft }
      ];
      groups.forEach((g) => {
        if (!g.items.length) return;
        const wrap = createEl('div', 'cv-skill-row');
        const lbl = createEl('strong', '', `${g.label}: `);
        wrap.append(lbl);
        const pills = createEl('div', 'cv-pill-list');
        pills.style.marginTop = '4px';
        pills.style.marginBottom = '4px';
        g.items.forEach((sk) => pills.append(createEl('span', 'cv-pill', sk)));
        wrap.append(pills);
        container.append(wrap);
      });
      return buildSection(L.skills, [container], opts);
    }

    const rows = createEl('div', 'cv-skill-rows');
    const appendRow = (label, arr) => {
      if (!arr.length) return;
      const p = createEl('p', 'cv-skill-row');
      p.append(createEl('strong', '', `${label}: `), document.createTextNode(arr.join(', ')));
      rows.append(p);
    };
    appendRow(L.hardSkills, hard);
    appendRow(L.tools, tools);
    appendRow(L.softSkills, soft);
    return buildSection(L.skills, [rows], opts);
  }

  function buildCertificationsSection(L, opts) {
    const valid = state.certifications.filter((c) => c.name.trim());
    if (!valid.length) return null;
    const list = createEl('div', 'cv-inline-list');
    valid.forEach((c) => {
      const row = createEl('div', 'cv-entry-head');
      const left = createEl('span', '');
      left.append(createEl('strong', '', c.name.trim()));
      if (c.issuer.trim()) {
        left.append(document.createTextNode(` — ${c.issuer.trim()}`));
      }
      row.append(left, createEl('span', 'cv-entry-date', c.year.trim()));
      list.append(row);
    });
    return buildSection(L.certifications, [list], opts);
  }

  function buildLanguagesSection(L, opts) {
    const valid = state.languages.filter((l) => l.name.trim());
    if (!valid.length) return null;
    const list = createEl('div', 'cv-inline-list');
    valid.forEach((l) => {
      const p = createEl('p', 'cv-skill-row');
      p.append(createEl('strong', '', l.name.trim()));
      if (l.level.trim()) p.append(document.createTextNode(` — ${l.level.trim()}`));
      list.append(p);
    });
    return buildSection(L.languages, [list], opts);
  }

  function buildPhotoElement() {
    if (!state.settings.showPhoto || !state.personal.photo) return null;
    const img = createEl('img', 'cv-photo');
    img.src = state.personal.photo;
    img.alt = state.personal.fullName || 'Foto Profil';
    return img;
  }

  function renderCV() {
    const { settings, personal } = state;
    const L = LABELS[settings.lang] || LABELS.id;
    const paper = els.cvPaper;

    // Apply accent CSS variables & classes safely
    document.documentElement.style.setProperty('--cv-accent', settings.accent);
    document.documentElement.style.setProperty('--cv-accent-soft', hexToRgba(settings.accent, 0.1));
    document.documentElement.style.setProperty('--cv-accent-tint', hexToRgba(settings.accent, 0.055));

    paper.className = `cv-paper tpl-${settings.template} font-${settings.font} density-${settings.density}`;
    paper.replaceChildren();

    const fullName = personal.fullName.trim() || 'Nama Lengkap Anda';
    const jobTitle = personal.jobTitle.trim();
    const photoEl = buildPhotoElement();
    const usePills =
      settings.template === 'minimal-tech' ||
      settings.template === 'creative-pro' ||
      settings.template === 'timeline-modern';

    // === TEMPLATES 4 & 7: 2-COLUMN SIDEBAR (KORPORAT & ELEGAN GELAP) ===
    if (settings.template === 'corporate-sidebar' || settings.template === 'dark-sidebar') {
      const sidebar = createEl('aside', 'cv-sidebar');
      if (photoEl) sidebar.append(photoEl);
      sidebar.append(createEl('h1', 'cv-name', fullName));
      if (jobTitle) sidebar.append(createEl('p', 'cv-role', jobTitle));

      const contactWrap = buildContactNodes(personal, '');
      if (contactWrap.childNodes.length) {
        sidebar.append(buildSection(L.contact, [contactWrap]));
      }

      const skSec = buildSkillsSection(L, true);
      if (skSec) sidebar.append(skSec);

      const langSec = buildLanguagesSection(L);
      if (langSec) sidebar.append(langSec);

      const certSec = buildCertificationsSection(L);
      if (certSec) sidebar.append(certSec);

      const main = createEl('div', 'cv-main');
      [
        buildSummarySection(L),
        buildExperienceSection(L),
        buildEducationSection(L),
        buildProjectsSection(L)
      ]
        .filter(Boolean)
        .forEach((sec) => main.append(sec));

      paper.append(sidebar, main);
    }
    // === TEMPLATE 5: KREATIF PROFESIONAL (BANNER) ===
    else if (settings.template === 'creative-pro') {
      const banner = createEl('header', 'cv-banner');
      const info = createEl('div', '');
      info.append(createEl('h1', 'cv-name', fullName));
      if (jobTitle) info.append(createEl('p', 'cv-role', jobTitle));
      info.append(buildContactNodes(personal, '•'));
      banner.append(info);
      if (photoEl) banner.append(photoEl);

      const body = createEl('div', 'cv-body');
      [
        buildSummarySection(L),
        buildExperienceSection(L),
        buildProjectsSection(L),
        buildEducationSection(L),
        buildSkillsSection(L, true),
        buildCertificationsSection(L),
        buildLanguagesSection(L)
      ]
        .filter(Boolean)
        .forEach((sec) => body.append(sec));

      paper.append(banner, body);
    }
    // === TEMPLATE 10: KOMPAK PRO (SPLIT HEADER + 2-COL BOTTOM) ===
    else if (settings.template === 'split-header') {
      const header = createEl('header', 'cv-header');
      const left = createEl('div', 'cv-header-left');
      if (photoEl) left.append(photoEl);
      const nameWrap = createEl('div', '');
      nameWrap.append(createEl('h1', 'cv-name', fullName));
      if (jobTitle) nameWrap.append(createEl('p', 'cv-role', jobTitle));
      left.append(nameWrap);

      const right = createEl('div', 'cv-header-right');
      right.append(buildContactNodes(personal, ''));
      header.append(left, right);
      paper.append(header);

      [
        buildSummarySection(L),
        buildExperienceSection(L),
        buildProjectsSection(L)
      ]
        .filter(Boolean)
        .forEach((sec) => paper.append(sec));

      const bottomGrid = createEl('div', 'cv-bottom-grid');
      const colLeft = createEl('div', '');
      [buildEducationSection(L), buildCertificationsSection(L)]
        .filter(Boolean)
        .forEach((sec) => colLeft.append(sec));

      const colRight = createEl('div', '');
      [buildSkillsSection(L, true), buildLanguagesSection(L)]
        .filter(Boolean)
        .forEach((sec) => colRight.append(sec));

      if (colLeft.childNodes.length || colRight.childNodes.length) {
        bottomGrid.append(colLeft, colRight);
        paper.append(bottomGrid);
      }
    }
    // === SINGLE-COLUMN, SWISS GRID, TIMELINE & AKADEMIK ===
    else {
      const isSwiss = settings.template === 'swiss-grid';
      const isTimeline = settings.template === 'timeline-modern';
      const isAcademic = settings.template === 'academic-cv';
      const secOpts = { wrapBody: isSwiss };
      const tlOpts = { wrapBody: isSwiss, timeline: isTimeline };

      const header = createEl('header', photoEl ? 'cv-header has-photo' : 'cv-header');
      const info = createEl('div', '');
      info.append(createEl('h1', 'cv-name', fullName));
      if (jobTitle) info.append(createEl('p', 'cv-role', jobTitle));
      info.append(buildContactNodes(personal, settings.template === 'minimal-tech' ? '|' : '•'));

      if (photoEl && settings.template === 'ats-classic') {
        header.append(photoEl, info);
      } else {
        header.append(info);
        if (photoEl) header.append(photoEl);
      }

      paper.append(header);

      const sections = isAcademic
        ? [
            buildSummarySection(L, secOpts),
            buildEducationSection(L, secOpts),
            buildExperienceSection(L, secOpts),
            buildProjectsSection(L, secOpts),
            buildCertificationsSection(L, secOpts),
            buildSkillsSection(L, false, secOpts),
            buildLanguagesSection(L, secOpts)
          ]
        : [
            buildSummarySection(L, secOpts),
            buildExperienceSection(L, tlOpts),
            buildEducationSection(L, tlOpts),
            buildProjectsSection(L, secOpts),
            buildSkillsSection(L, usePills, secOpts),
            buildCertificationsSection(L, secOpts),
            buildLanguagesSection(L, secOpts)
          ];

      sections.filter(Boolean).forEach((sec) => paper.append(sec));
    }

    updatePageEstimate();
    evaluateATS();
  }

  /* ================= ATS SCORE ANALYZER ================= */

  function evaluateATS() {
    const p = state.personal;
    const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim());
    const hasPhone = p.phone.replace(/\D/g, '').length >= 9;
    const summaryLen = state.summary.trim().length;
    const validExp = state.experience.filter((e) => e.role.trim() && e.company.trim());
    const allBullets = state.experience.map((e) => e.bullets).join('\n');
    const hasMetrics = /\d+\s*(%|\+|x|kali|tahun|bulan|orang|klien|proyek|juta|ribu|rb|jt|user|pengguna|sprint)/i.test(allBullets);
    const totalSkills =
      splitCommaList(state.skills.hard).length +
      splitCommaList(state.skills.soft).length +
      splitCommaList(state.skills.tools).length;
    const hasEdu = state.education.some((e) => e.school.trim() && e.degree.trim());
    const singleCol = !['corporate-sidebar', 'dark-sidebar'].includes(state.settings.template);

    const checks = [
      {
        pass: Boolean(p.fullName.trim() && p.jobTitle.trim()),
        weight: 15,
        text: 'Nama lengkap & target posisi sudah terisi jelas.'
      },
      {
        pass: hasEmail && hasPhone,
        weight: 15,
        text: 'Email profesional & nomor HP/WhatsApp valid tersedia.'
      },
      {
        pass: summaryLen >= 80 && summaryLen <= 520,
        weight: 15,
        text: 'Ringkasan profesional padat (ideal 80–500 karakter).'
      },
      {
        pass: validExp.length >= 1,
        weight: 20,
        text: 'Minimal 1 pengalaman kerja/magang/organisasi tercantum.'
      },
      {
        pass: hasMetrics,
        weight: 15,
        text: 'Poin pengalaman memuat angka/metrik terukur (mis. 35%, 5 tim, 4 klien).'
      },
      {
        pass: hasEdu && totalSkills >= 4,
        weight: 10,
        text: 'Pendidikan dan minimal 4 kata kunci keahlian (skills) terisi.'
      },
      {
        pass: singleCol && !state.settings.showPhoto,
        weight: 10,
        text: 'Tata letak 1 kolom tanpa foto memberi kompatibilitas ATS tertinggi (opsional untuk lokal).'
      }
    ];

    const score = checks.reduce((acc, c) => acc + (c.pass ? c.weight : 0), 0);
    els.atsScoreValue.textContent = `${score}%`;
    els.atsProgressFill.style.width = `${score}%`;

    if (score >= 85) {
      els.atsStatusText.textContent = `${score}% — Sangat Siap Lamar!`;
      els.atsStatusText.style.color = '#34d399';
    } else if (score >= 60) {
      els.atsStatusText.textContent = `${score}% — Cukup Baik, Bisa Ditingkatkan`;
      els.atsStatusText.style.color = '#fbbf24';
    } else {
      els.atsStatusText.textContent = `${score}% — Lengkapi Data Utama`;
      els.atsStatusText.style.color = '#fb7185';
    }

    els.atsChecklist.replaceChildren();
    checks.forEach((c) => {
      const li = createEl('li', c.pass ? 'pass' : 'warn');
      li.append(
        createEl('span', 'ats-badge-dot', c.pass ? '✓' : '!'),
        createEl('span', '', c.text)
      );
      els.atsChecklist.append(li);
    });
  }

  /* ================= ZOOM & PAGE ESTIMATE ================= */

  function updatePageEstimate() {
    // 297mm ≈ 1122.5px at 96dpi
    const pxHeight = els.cvPaper.scrollHeight;
    const pages = Math.max(1, Math.ceil((pxHeight - 8) / 1122.5));
    els.pageEstimate.textContent = `Estimasi: ${pages} Halaman A4`;
    els.pageEstimate.classList.toggle('multi', pages > 1);
  }

  function applyZoom(zoom) {
    currentZoom = Math.min(1.25, Math.max(0.35, Number(zoom.toFixed(2))));
    els.paperScaler.style.transform = `scale(${currentZoom})`;
    els.zoomVal.textContent = `${Math.round(currentZoom * 100)}%`;
  }

  function fitPreviewToViewport() {
    const vpWidth = els.previewViewport.clientWidth - 48;
    // 210mm ≈ 793.7px at 96dpi
    if (vpWidth > 100) {
      const target = Math.min(1, vpWidth / 794);
      applyZoom(target);
    }
  }

  /* ================= PHOTO SANITIZATION VIA CANVAS ================= */

  function handlePhotoUpload(file) {
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      showToast('Format foto harus JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('Ukuran foto maksimal 3 MB.');
      return;
    }

    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const size = 280;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        // Re-encode via Canvas untuk menghapus EXIF & memastikan data gambar 100% aman
        const safeDataUrl = canvas.toDataURL('image/jpeg', 0.88);
        state.personal.photo = sanitizePhotoDataUrl(safeDataUrl);
        state.settings.showPhoto = true;
        els.showPhotoCheck.checked = true;
        updatePhotoPreviewUI();
        onStateMutated();
        showToast('Foto profil berhasil dimuat & disanitasi lokal.');
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      showToast('File gambar tidak valid atau rusak.');
    };
    img.src = objUrl;
  }

  /* ================= BACKUP & RESTORE JSON ================= */

  function exportJsonBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (state.personal.fullName || 'cv-ats').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cv-ats';
    a.href = url;
    a.download = `backup-${safeName}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Cadangan JSON berhasil diunduh.');
  }

  function importJsonBackup(file) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('File JSON terlalu besar (maks 2 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        state = validateAndNormalizeState(parsed);
        renderAllForms();
        onStateMutated();
        showToast('Data CV berhasil dimuat dari cadangan JSON.');
      } catch {
        showToast('File JSON tidak valid.');
      }
    };
    reader.readAsText(file);
  }

  /* ================= EVENT BINDINGS ================= */

  function onStateMutated() {
    saveState();
    renderCV();
  }

  function bindEvents() {
    // Template selection
    els.templateGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.tpl-card');
      if (!btn || !ALLOWED_TEMPLATES.has(btn.dataset.template)) return;
      state.settings.template = btn.dataset.template;
      syncStaticInputsFromState();
      onStateMutated();
    });

    // Accent swatches
    els.accentSwatches.addEventListener('click', (e) => {
      const sw = e.target.closest('.swatch');
      if (!sw) return;
      state.settings.accent = sanitizeHexColor(sw.dataset.color);
      syncStaticInputsFromState();
      onStateMutated();
    });

    els.customAccent.addEventListener('input', (e) => {
      state.settings.accent = sanitizeHexColor(e.target.value);
      els.accentSwatches.querySelectorAll('.swatch').forEach((sw) => sw.classList.remove('active'));
      onStateMutated();
    });

    // Font & Density
    els.fontSelect.addEventListener('change', (e) => {
      if (ALLOWED_FONTS.has(e.target.value)) {
        state.settings.font = e.target.value;
        onStateMutated();
      }
    });

    els.densitySelect.addEventListener('change', (e) => {
      if (ALLOWED_DENSITIES.has(e.target.value)) {
        state.settings.density = e.target.value;
        onStateMutated();
      }
    });

    // Language toggle
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!ALLOWED_LANGS.has(btn.dataset.lang)) return;
        state.settings.lang = btn.dataset.lang;
        syncStaticInputsFromState();
        onStateMutated();
      });
    });

    // Section tabs
    els.sectionNav.addEventListener('click', (e) => {
      const pill = e.target.closest('.sec-pill');
      if (!pill) return;
      const target = pill.dataset.section;
      els.sectionNav.querySelectorAll('.sec-pill').forEach((b) => b.classList.toggle('active', b === pill));
      document.querySelectorAll('.form-section').forEach((sec) => {
        sec.classList.toggle('active', sec.dataset.sectionPanel === target);
      });
    });

    // Mobile view switcher
    document.querySelectorAll('.mob-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const view = tab.dataset.view;
        els.studioLayout.dataset.mobileView = view;
        document.querySelectorAll('.mob-tab').forEach((t) => {
          const act = t === tab;
          t.classList.toggle('active', act);
          t.setAttribute('aria-selected', String(act));
        });
        if (view === 'preview') {
          requestAnimationFrame(fitPreviewToViewport);
        }
      });
    });

    // ATS detail toggle
    els.atsScoreBtn.addEventListener('click', () => {
      els.atsDetailCard.classList.toggle('hidden');
    });
    els.closeAtsCard.addEventListener('click', () => {
      els.atsDetailCard.classList.add('hidden');
    });

    // Personal fields
    const personalBindings = [
      ['fullName', 80],
      ['jobTitle', 90],
      ['email', 90],
      ['phone', 32],
      ['location', 80],
      ['linkedin', 140],
      ['website', 160]
    ];
    personalBindings.forEach(([key, maxLen]) => {
      els[key].addEventListener('input', (e) => {
        state.personal[key] = cleanStr(e.target.value, maxLen);
        if (key === 'fullName') updatePhotoPreviewUI();
        onStateMutated();
      });
    });

    // Photo controls
    els.uploadPhotoBtn.addEventListener('click', () => els.photoInput.click());
    els.photoInput.addEventListener('change', (e) => {
      handlePhotoUpload(e.target.files?.[0]);
      e.target.value = '';
    });
    els.removePhotoBtn.addEventListener('click', () => {
      state.personal.photo = '';
      state.settings.showPhoto = false;
      els.showPhotoCheck.checked = false;
      updatePhotoPreviewUI();
      onStateMutated();
      showToast('Foto profil dihapus.');
    });
    els.showPhotoCheck.addEventListener('change', (e) => {
      state.settings.showPhoto = Boolean(e.target.checked);
      onStateMutated();
    });

    // Summary & skills
    els.summary.addEventListener('input', (e) => {
      state.summary = cleanStr(e.target.value, 600);
      els.summaryCharCount.textContent = `${state.summary.length} / 600`;
      onStateMutated();
    });

    els.hardSkills.addEventListener('input', (e) => {
      state.skills.hard = cleanStr(e.target.value, 500);
      onStateMutated();
    });
    els.softSkills.addEventListener('input', (e) => {
      state.skills.soft = cleanStr(e.target.value, 350);
      onStateMutated();
    });
    els.toolsSkills.addEventListener('input', (e) => {
      state.skills.tools = cleanStr(e.target.value, 300);
      onStateMutated();
    });

    // Repeater add buttons
    els.addExperienceBtn.addEventListener('click', () => {
      state.experience.push({ role: '', company: '', location: '', period: '', bullets: '' });
      renderExperienceForm();
      onStateMutated();
    });
    els.addEducationBtn.addEventListener('click', () => {
      state.education.push({ school: '', degree: '', location: '', period: '', gpa: '' });
      renderEducationForm();
      onStateMutated();
    });
    els.addProjectBtn.addEventListener('click', () => {
      state.projects.push({ name: '', stack: '', year: '', link: '', desc: '' });
      renderProjectsForm();
      onStateMutated();
    });
    els.addCertBtn.addEventListener('click', () => {
      state.certifications.push({ name: '', issuer: '', year: '' });
      renderCertsForm();
      onStateMutated();
    });
    els.addLangBtn.addEventListener('click', () => {
      state.languages.push({ name: '', level: '' });
      renderLangsForm();
      onStateMutated();
    });

    // Top bar actions
    els.loadSampleBtn.addEventListener('click', () => {
      const currentTpl = state.settings.template;
      const currentAccent = state.settings.accent;
      state = createSampleState();
      state.settings.template = currentTpl;
      state.settings.accent = currentAccent;
      renderAllForms();
      onStateMutated();
      showToast('Contoh CV profesional dimuat.');
    });

    els.exportJsonBtn.addEventListener('click', exportJsonBackup);
    els.importJsonBtn.addEventListener('click', () => els.importJsonInput.click());
    els.importJsonInput.addEventListener('change', (e) => {
      importJsonBackup(e.target.files?.[0]);
      e.target.value = '';
    });

    els.resetBtn.addEventListener('click', () => {
      if (!confirm('Hapus seluruh data CV dari browser ini? (Pastikan sudah Backup jika diperlukan)')) return;
      state = createEmptyState();
      localStorage.removeItem(STORAGE_KEY);
      renderAllForms();
      onStateMutated();
      showToast('Seluruh data CV telah dibersihkan.');
    });

    // PDF Modal & Print
    const closeModal = () => els.pdfModal.classList.add('hidden');
    els.downloadPdfBtn.addEventListener('click', () => els.pdfModal.classList.remove('hidden'));
    els.closePdfModal.addEventListener('click', closeModal);
    els.cancelPdfBtn.addEventListener('click', closeModal);
    els.pdfModal.addEventListener('click', (e) => {
      if (e.target === els.pdfModal) closeModal();
    });

    els.confirmPrintBtn.addEventListener('click', () => {
      closeModal();
      const origTitle = document.title;
      const cleanName = state.personal.fullName.trim().replace(/[\\/:*?"<>|]+/g, '') || 'Resume';
      document.title = `CV - ${cleanName}`;
      setTimeout(() => {
        window.print();
        setTimeout(() => {
          document.title = origTitle;
        }, 600);
      }, 120);
    });

    // Zoom controls
    els.zoomOutBtn.addEventListener('click', () => applyZoom(currentZoom - 0.1));
    els.zoomInBtn.addEventListener('click', () => applyZoom(currentZoom + 0.1));
    els.zoomFitBtn.addEventListener('click', fitPreviewToViewport);
    window.addEventListener('resize', () => {
      clearTimeout(window.__cvResizeTimer);
      window.__cvResizeTimer = setTimeout(fitPreviewToViewport, 120);
    });
  }

  /* ================= INIT ================= */
  renderAllForms();
  renderCV();
  bindEvents();
  requestAnimationFrame(fitPreviewToViewport);
})();
