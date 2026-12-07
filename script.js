/* =====================================================
   PORTFOLIO INTERACTIVITY — script.js
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Tahun otomatis di footer
  const yearEl = document.getElementById("yearNow");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 2. Efek navbar saat di-scroll
  const navbar = document.getElementById("navbar");
  const handleNavbarScroll = () => {
    if (!navbar) return;
    navbar.classList.toggle("scrolled", window.scrollY > 24);
  };
  window.addEventListener("scroll", handleNavbarScroll, { passive: true });
  handleNavbarScroll();

  // 3. Menu navigasi mobile (Hamburger)
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    // Tutup menu otomatis saat salah satu link diklik
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 4. Efek ketik bergantian pada role di Hero
  const roles = [
    "Web & Mobile App Developer",
    "Laravel, Node.js & Expo Builder",
    "Pembuat Aplikasi Bermanfaat",
  ];
  const typingEl = document.getElementById("typingRole");

  if (typingEl && roles.length > 0) {
    let roleIndex = 0;
    let charIndex = roles[0].length;
    let isDeleting = true;

    const runTyping = () => {
      const currentRole = roles[roleIndex];

      if (isDeleting) {
        charIndex--;
        typingEl.textContent = currentRole.slice(0, charIndex);
        if (charIndex === 0) {
          isDeleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          setTimeout(runTyping, 350);
          return;
        }
        setTimeout(runTyping, 40);
      } else {
        charIndex++;
        typingEl.textContent = currentRole.slice(0, charIndex);
        if (charIndex === currentRole.length) {
          isDeleting = true;
          setTimeout(runTyping, 1800);
          return;
        }
        setTimeout(runTyping, 75);
      }
    };

    setTimeout(runTyping, 1800);
  }

  // 5. Filter kategori proyek (Semua / Web / APK)
  const filterButtons = document.querySelectorAll(".filter-btn");
  const projectCards = document.querySelectorAll(".project-card");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.filter;

      filterButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      projectCards.forEach((card) => {
        const category = card.dataset.category;
        const shouldShow = target === "all" || category === target;
        card.classList.toggle("hidden", !shouldShow);
      });
    });
  });

  // 6. Tombol salin email 1 klik
  const copyBtn = document.getElementById("copyEmailBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.dataset.email || "";
      const originalText = copyBtn.textContent;

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
        } else {
          // Fallback jika dibuka langsung lewat file://
          const tempInput = document.createElement("input");
          tempInput.value = email;
          document.body.appendChild(tempInput);
          tempInput.select();
          document.execCommand("copy");
          document.body.removeChild(tempInput);
        }
        copyBtn.textContent = "Tersalin ✓";
      } catch {
        copyBtn.textContent = "Gagal salin";
      }

      setTimeout(() => {
        copyBtn.textContent = originalText;
      }, 2000);
    });
  }

  // 7. Animasi muncul halus saat halaman di-scroll
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("visible"));
  }

  // 8. Kartu ID Lanyard 3D Interaktif (Fisika Tali Verlet — bebas ditarik & dilempar ke segala arah)
  const heroSection = document.getElementById("hero");
  const lanyardStage = document.getElementById("lanyardStage");
  const lanyardRig = document.getElementById("lanyardRig");
  const idCard = document.getElementById("idCard");
  const pathShadow = document.getElementById("lanyardPathShadow");
  const pathBody = document.getElementById("lanyardPathBody");
  const pathAccent = document.getElementById("lanyardPathAccent");

  if (heroSection && lanyardStage && lanyardRig && idCard && pathBody) {
    const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

    // Konfigurasi tali Verlet (9 titik: titik 0 terpaku di atas, titik terakhir di klip kartu)
    const NODE_COUNT = 9;
    const SEG_LEN = 18; // Total panjang tali ~144px
    const GRAVITY = 0.68;
    const AIR_DRAG = 0.986;

    const getAnchor = () => ({
      x: (lanyardStage.getBoundingClientRect().width || window.innerWidth) / 2,
      y: window.innerWidth <= 900 ? -12 : -58,
    });

    const anchor = getAnchor();
    const nodes = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      const nx = anchor.x;
      const ny = anchor.y + i * SEG_LEN;
      nodes.push({ x: nx, y: ny, oldX: nx, oldY: ny });
    }

    // Sedikit dorongan awal biar langsung berayun lembut saat halaman dibuka
    nodes[NODE_COUNT - 1].oldX -= 10;

    const cardPhys = {
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      vRotX: 0,
      vRotY: 0,
      vRotZ: 0,
      hoverRotX: 0,
      hoverRotY: 0,
      isDragging: false,
      pointerId: null,
      grabOffsetX: 0,
      grabOffsetY: 0,
      dragTargetX: anchor.x,
      dragTargetY: anchor.y + (NODE_COUNT - 1) * SEG_LEN,
      lastPointerX: 0,
      lastPointerY: 0,
      throwVx: 0,
      throwVy: 0,
      lastCursorX: null,
      lastCursorY: null,
    };

    // Update titik jangkar agar selalu tepat di tengah saat layar di-resize / selesai load
    const recenterAnchor = () => {
      const next = getAnchor();
      const dx = next.x - nodes[0].x;
      const dy = next.y - nodes[0].y;
      nodes[0].x = next.x;
      nodes[0].y = next.y;
      for (let i = 1; i < NODE_COUNT; i++) {
        nodes[i].x += dx;
        nodes[i].oldX += dx;
        nodes[i].y += dy;
        nodes[i].oldY += dy;
      }
    };

    window.addEventListener("resize", recenterAnchor);
    window.addEventListener("load", recenterAnchor);
    if ("ResizeObserver" in window) {
      new ResizeObserver(recenterAnchor).observe(lanyardStage);
    }

    // Gerakan kursor di sekitar kartu: memberi dorongan angin halus + miring 3D + kilau holografik
    heroSection.addEventListener("pointermove", (e) => {
      if (cardPhys.isDragging) return;

      const rect = idCard.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      const moveDx = cardPhys.lastCursorX !== null ? e.clientX - cardPhys.lastCursorX : 0;
      const moveDy = cardPhys.lastCursorY !== null ? e.clientY - cardPhys.lastCursorY : 0;
      cardPhys.lastCursorX = e.clientX;
      cardPhys.lastCursorY = e.clientY;

      const radius = 340;
      if (dist < radius) {
        const influence = 1 - dist / radius;
        const normX = clamp(dx / (rect.width * 0.65), -1.3, 1.3);
        const normY = clamp(dy / (rect.height * 0.65), -1.3, 1.3);

        cardPhys.hoverRotY = normX * 26 * influence;
        cardPhys.hoverRotX = -normY * 20 * influence;

        // Kalau kursor menyapu cepat di dekat/atas kartu, beri dorongan fisik!
        if (dist < 190) {
          const tip = nodes[NODE_COUNT - 1];
          tip.oldX -= clamp(moveDx * 0.16 * influence, -5, 5);
          tip.oldY -= clamp(moveDy * 0.12 * influence, -4, 4);
        }

        const glareX = clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
        const glareY = clamp(((e.clientY - rect.top) / rect.height) * 100, 0, 100);
        idCard.style.setProperty("--glare-x", `${glareX}%`);
        idCard.style.setProperty("--glare-y", `${glareY}%`);
        idCard.style.setProperty("--glare-opacity", `${0.2 + 0.42 * influence}`);
      } else {
        cardPhys.hoverRotX = 0;
        cardPhys.hoverRotY = 0;
        idCard.style.setProperty("--glare-opacity", "0.18");
      }
    });

    heroSection.addEventListener("pointerleave", () => {
      cardPhys.lastCursorX = null;
      cardPhys.lastCursorY = null;
      if (!cardPhys.isDragging) {
        cardPhys.hoverRotX = 0;
        cardPhys.hoverRotY = 0;
        idCard.style.setProperty("--glare-opacity", "0.18");
      }
    });

    // Tarik & lempar bebas ke segala arah (atas, bawah, kiri, kanan)
    idCard.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const stageRect = lanyardStage.getBoundingClientRect();
      const tip = nodes[NODE_COUNT - 1];
      const pointerInStageX = e.clientX - stageRect.left;
      const pointerInStageY = e.clientY - stageRect.top;

      cardPhys.isDragging = true;
      cardPhys.pointerId = e.pointerId;
      cardPhys.grabOffsetX = tip.x - pointerInStageX;
      cardPhys.grabOffsetY = tip.y - pointerInStageY;
      cardPhys.dragTargetX = tip.x;
      cardPhys.dragTargetY = tip.y;
      cardPhys.lastPointerX = e.clientX;
      cardPhys.lastPointerY = e.clientY;
      cardPhys.throwVx = 0;
      cardPhys.throwVy = 0;

      idCard.classList.add("dragging");
      idCard.setPointerCapture(e.pointerId);
    });

    window.addEventListener("pointermove", (e) => {
      if (!cardPhys.isDragging || e.pointerId !== cardPhys.pointerId) return;

      const stageRect = lanyardStage.getBoundingClientRect();
      const rawX = e.clientX - stageRect.left + cardPhys.grabOffsetX;
      const rawY = e.clientY - stageRect.top + cardPhys.grabOffsetY;

      // Bebas digerakkan ke segala arah (termasuk jauh ke atas, kiri, kanan, bawah)
      const minX = -stageRect.left + 40;
      const maxX = window.innerWidth - stageRect.left - 40;
      const minY = -stageRect.top + 10;
      const maxY = window.innerHeight - stageRect.top - 80;

      cardPhys.dragTargetX = clamp(rawX, minX, maxX);
      cardPhys.dragTargetY = clamp(rawY, minY, maxY);

      const moveDx = e.clientX - cardPhys.lastPointerX;
      const moveDy = e.clientY - cardPhys.lastPointerY;
      cardPhys.lastPointerX = e.clientX;
      cardPhys.lastPointerY = e.clientY;

      // Simpan kecepatan lemparan (halus)
      cardPhys.throwVx = cardPhys.throwVx * 0.45 + moveDx * 0.55;
      cardPhys.throwVy = cardPhys.throwVy * 0.45 + moveDy * 0.55;

      // Kilau holografik dinamis saat ditarik
      const glareX = clamp(50 + moveDx * 2.5, 10, 90);
      const glareY = clamp(45 + moveDy * 2.5, 10, 90);
      idCard.style.setProperty("--glare-x", `${glareX}%`);
      idCard.style.setProperty("--glare-y", `${glareY}%`);
      idCard.style.setProperty("--glare-opacity", "0.52");
    });

    const releaseCard = (e) => {
      if (!cardPhys.isDragging) return;
      if (e && e.pointerId !== undefined && e.pointerId !== cardPhys.pointerId) return;

      cardPhys.isDragging = false;
      idCard.classList.remove("dragging");

      // Berikan momentum lemparan ke ujung tali tempat kartu menempel
      const tip = nodes[NODE_COUNT - 1];
      tip.oldX = tip.x - clamp(cardPhys.throwVx * 1.15, -36, 36);
      tip.oldY = tip.y - clamp(cardPhys.throwVy * 1.15, -36, 36);
      idCard.style.setProperty("--glare-opacity", "0.18");
    };

    window.addEventListener("pointerup", releaseCard);
    window.addEventListener("pointercancel", releaseCard);

    // Bangun kurva SVG halus melalui semua simpul tali
    const buildRopePath = () => {
      let d = `M ${nodes[0].x.toFixed(1)} ${nodes[0].y.toFixed(1)}`;
      for (let i = 1; i < NODE_COUNT - 1; i++) {
        const midX = (nodes[i].x + nodes[i + 1].x) * 0.5;
        const midY = (nodes[i].y + nodes[i + 1].y) * 0.5;
        d += ` Q ${nodes[i].x.toFixed(1)} ${nodes[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
      }
      const last = nodes[NODE_COUNT - 1];
      d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
      return d;
    };

    // Loop simulasi fisika 60fps
    const stepPhysics = (now) => {
      const a = getAnchor();
      nodes[0].x = a.x;
      nodes[0].y = a.y;

      const tipIndex = NODE_COUNT - 1;
      const prevTipX = nodes[tipIndex].x;
      const prevTipY = nodes[tipIndex].y;

      // 1. Integrasi Verlet (gravitasi + inersia)
      for (let i = 1; i < NODE_COUNT; i++) {
        const n = nodes[i];
        if (cardPhys.isDragging && i === tipIndex) {
          n.x += (cardPhys.dragTargetX - n.x) * 0.45;
          n.y += (cardPhys.dragTargetY - n.y) * 0.45;
          n.oldX = n.x;
          n.oldY = n.y;
          continue;
        }

        const vx = (n.x - n.oldX) * AIR_DRAG;
        const vy = (n.y - n.oldY) * AIR_DRAG;
        n.oldX = n.x;
        n.oldY = n.y;

        // Angin sepoi-sepoi halus saat diam agar tetap hidup
        const breeze = i === tipIndex ? Math.sin(now * 0.0014) * 0.035 : 0;
        n.x += vx + breeze;
        n.y += vy + GRAVITY;
      }

      // 2. Constraint tali (hanya menarik saat dist > SEG_LEN agar tali bisa kendor alami saat diangkat ke atas!)
      const iterations = 14;
      for (let iter = 0; iter < iterations; iter++) {
        nodes[0].x = a.x;
        nodes[0].y = a.y;

        for (let i = 0; i < NODE_COUNT - 1; i++) {
          const p1 = nodes[i];
          const p2 = nodes[i + 1];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.hypot(dx, dy) || 0.0001;

          // Tali hanya menahan regangan (tidak kaku seperti tongkat saat kartu didorong ke atas)
          if (dist > SEG_LEN) {
            const diff = (dist - SEG_LEN) / dist;
            const p1Pinned = i === 0;
            const p2Pinned = cardPhys.isDragging && i + 1 === tipIndex;

            if (p1Pinned && p2Pinned) {
              // Keduanya terkunci
            } else if (p1Pinned) {
              p2.x -= dx * diff;
              p2.y -= dy * diff;
            } else if (p2Pinned) {
              p1.x += dx * diff;
              p1.y += dy * diff;
            } else {
              // Ujung kartu lebih berat sehingga lebih dominan saat berayun
              const w1 = 0.5;
              const w2 = i + 1 === tipIndex ? 0.25 : 0.5;
              const sum = w1 + w2;
              p1.x += dx * diff * (w1 / sum);
              p1.y += dy * diff * (w1 / sum);
              p2.x -= dx * diff * (w2 / sum);
              p2.y -= dy * diff * (w2 / sum);
            }
          }
        }
      }

      // 3. Hitung kecepatan & rotasi 3D kartu dari gerak tali
      const tip = nodes[tipIndex];
      const prevNode = nodes[tipIndex - 1];
      const tipVx = tip.x - prevTipX;
      const tipVy = tip.y - prevTipY;

      // Sudut ayunan kartu (rotZ) mengikuti sudut tarikan tali + ayunan inersia
      const ropeAngleRad = Math.atan2(tip.x - prevNode.x, Math.max(12, tip.y - prevNode.y));
      const ropeAngleDeg = clamp((-ropeAngleRad * 180) / Math.PI, -65, 65);
      const targetRotZ = cardPhys.isDragging
        ? clamp(-tipVx * 1.45, -55, 55)
        : clamp(ropeAngleDeg * 0.72 - tipVx * 1.1, -68, 68);

      // Putaran 3D saat digoyang/dilempar ke samping & atas-bawah
      const targetRotY = cardPhys.isDragging
        ? clamp(tipVx * 2.4, -52, 52)
        : clamp(cardPhys.hoverRotY + tipVx * 2.1, -56, 56);

      const targetRotX = cardPhys.isDragging
        ? clamp(-tipVy * 1.8, -40, 40)
        : clamp(cardPhys.hoverRotX - tipVy * 1.3, -42, 42);

      // Pegas rotasi halus agar terasa punya bobot nyata
      cardPhys.vRotZ = (cardPhys.vRotZ + (targetRotZ - cardPhys.rotZ) * 0.14) * 0.8;
      cardPhys.vRotY = (cardPhys.vRotY + (targetRotY - cardPhys.rotY) * 0.14) * 0.82;
      cardPhys.vRotX = (cardPhys.vRotX + (targetRotX - cardPhys.rotX) * 0.14) * 0.82;

      cardPhys.rotZ += cardPhys.vRotZ;
      cardPhys.rotY += cardPhys.vRotY;
      cardPhys.rotX += cardPhys.vRotX;

      // 4. Render posisi tali SVG & kartu 3D
      const d = buildRopePath();
      pathBody.setAttribute("d", d);
      if (pathShadow) pathShadow.setAttribute("d", d);
      if (pathAccent) pathAccent.setAttribute("d", d);

      lanyardRig.style.transform = `translate3d(${tip.x.toFixed(2)}px, ${tip.y.toFixed(2)}px, 0) rotateZ(${cardPhys.rotZ.toFixed(2)}deg)`;
      idCard.style.transform = `rotateX(${cardPhys.rotX.toFixed(2)}deg) rotateY(${cardPhys.rotY.toFixed(2)}deg)`;

      requestAnimationFrame(stepPhysics);
    };

    requestAnimationFrame(stepPhysics);
  }

  // 9. Foto Interaktif "Henshin Reveal" (Kamen Rider mengikuti kursor di Tentang Saya)
  const henshinStage = document.getElementById("henshinStage");

  if (henshinStage) {
    const hState = {
      x: 150,
      y: 160,
      targetX: 150,
      targetY: 160,
      radius: 0,
      targetRadius: 0,
      isHovering: false,
      isFull: false,
    };

    const updateTargetFromEvent = (e) => {
      const rect = henshinStage.getBoundingClientRect();
      hState.targetX = e.clientX - rect.left;
      hState.targetY = e.clientY - rect.top;
    };

    henshinStage.addEventListener("pointerenter", (e) => {
      updateTargetFromEvent(e);
      hState.x = hState.targetX;
      hState.y = hState.targetY;
      hState.isHovering = true;
      henshinStage.classList.add("is-hovering");
      if (!hState.isFull) {
        hState.targetRadius = 115;
      }
    });

    henshinStage.addEventListener("pointermove", (e) => {
      updateTargetFromEvent(e);
      if (!hState.isHovering) {
        hState.isHovering = true;
        henshinStage.classList.add("is-hovering");
      }
      if (!hState.isFull) {
        hState.targetRadius = 115;
      }
    });

    henshinStage.addEventListener("pointerleave", () => {
      hState.isHovering = false;
      henshinStage.classList.remove("is-hovering");
      if (!hState.isFull) {
        hState.targetRadius = 0;
      }
    });

    const toggleFullHenshin = (e) => {
      if (e && e.clientX !== undefined) {
        updateTargetFromEvent(e);
      }
      hState.isFull = !hState.isFull;
      henshinStage.classList.toggle("is-full", hState.isFull);

      if (hState.isFull) {
        const rect = henshinStage.getBoundingClientRect();
        hState.targetRadius = Math.hypot(rect.width, rect.height) + 40;
      } else {
        hState.targetRadius = hState.isHovering ? 115 : 0;
      }
    };

    henshinStage.addEventListener("click", toggleFullHenshin);
    henshinStage.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFullHenshin();
      }
    });

    const animateHenshin = () => {
      hState.x += (hState.targetX - hState.x) * 0.22;
      hState.y += (hState.targetY - hState.y) * 0.22;
      hState.radius += (hState.targetRadius - hState.radius) * 0.16;

      henshinStage.style.setProperty("--mx", `${hState.x.toFixed(1)}px`);
      henshinStage.style.setProperty("--my", `${hState.y.toFixed(1)}px`);
      henshinStage.style.setProperty("--mr", `${Math.max(0, hState.radius).toFixed(1)}px`);

      requestAnimationFrame(animateHenshin);
    };

    requestAnimationFrame(animateHenshin);
  }

  // 10. Scroll Progress Bar & Highlight Menu Navbar Aktif
  const scrollProgress = document.getElementById("scrollProgress");
  const sections = document.querySelectorAll("main section[id]");
  const navItems = document.querySelectorAll(".nav-links a[href^='#']");

  const handleScrollPolish = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
      scrollProgress.style.width = `${pct.toFixed(1)}%`;
    }

    let currentId = "";
    sections.forEach((sec) => {
      const top = sec.offsetTop - 160;
      if (scrollTop >= top) {
        currentId = sec.id;
      }
    });

    navItems.forEach((link) => {
      const targetId = link.getAttribute("href").slice(1);
      link.classList.toggle("active", targetId === currentId);
    });
  };

  window.addEventListener("scroll", handleScrollPolish, { passive: true });
  handleScrollPolish();

  // 11. Modal Detail Proyek
  const projectData = {
    screencraft: {
      badge: "Live Web App · TypeScript",
      title: "ScreenCraft Pro — Perekam Layar & Webcam",
      desc: "Aplikasi web perekam layar bergaya Screen Studio yang dibangun menggunakan TypeScript: dilengkapi latar belakang studio gradien, webcam bubble yang bisa digeser bebas, anotasi coretan live saat merekam, mixing audio mic + sistem, serta ekspor video HD 100% lokal di browser tanpa upload ke server.",
      features: [
        "Rekam Layar, Jendela, atau Tab dalam resolusi 1080p/720p (30/60 FPS) dengan Web Worker clock agar video tetap mulus walau berpindah tab",
        "Latar Studio Profesional: 8 preset gradien & mode Full Layar, pengaturan padding, sudut melengkung, bayangan 3D, serta watermark credit otomatis",
        "Webcam Bubble Interaktif: bentuk Bulat, Kotak, atau 16:9, bisa digeser langsung (drag & drop) di kanvas, mode mirror, dan bingkai elegan",
        "Anotasi Live (Pena, Stabilo, Panah, Kotak, Undo Ctrl+Z) & Audio Mixer Web Audio API (Mikrofon + Audio Sistem) 100% lokal dengan CSP strict",
      ],
      tech: ["TypeScript", "Screen Recorder", "Webcam Bubble", "Live Annotation"],
      demoUrl: "apps/screencraft-pro/",
    },
    imagestudio: {
      badge: "Live Web App · TypeScript",
      title: "Smart Image Studio — BG Remover & Editor",
      desc: "Aplikasi web edit gambar 4-in-1 yang dibangun menggunakan TypeScript untuk menghapus latar belakang otomatis/Magic Wand, kompres banyak gambar sekaligus, social crop preset, dan color grading 100% lokal di browser tanpa upload ke server.",
      features: [
        "Smart Background Remover: hapus latar otomatis dari tepi atau klik langsung (Magic Wand), atur toleransi & kehalusan tepi, ganti background (transparan, pas foto merah/biru, warna solid, gradien), serta slider Before/After",
        "Batch Compressor & Converter: kompres banyak gambar sekaligus, konversi ke WebP/JPEG/PNG, atur kualitas & dimensi maksimal lengkap dengan statistik hemat ukuran file",
        "Social Crop & Resize: preset ukuran siap pakai untuk Instagram Feed (1:1), IG Portrait (4:5), Story/TikTok/Reels (9:16), YouTube Thumbnail (16:9), dan Pas Foto (3:4) dengan drag-to-pan, zoom, rotate & flip",
        "Filter & Color Grading: 8 preset filter estetik + pengaturan manual (Brightness, Contrast, Saturation, Sepia, Hue, Blur) dan tombol bandingkan asli",
      ],
      tech: ["TypeScript", "BG Remover", "Batch Compress", "HTML5 Canvas"],
      demoUrl: "apps/image-studio/",
    },
    photobox: {
      badge: "Live Web App · TypeScript",
      title: "Photobox Studio — Strip Foto Estetik",
      desc: "Aplikasi web photobox studio yang dibangun menggunakan TypeScript dengan kamera live, timer 3-2-1 otomatis, efek flash & suara shutter, 12 template bingkai estetik, 5 tata letak, 6 filter warna, dan stiker dekorasi.",
      features: [
        "Dibangun dengan TypeScript strict & 100% privasi lokal (CSP connect-src 'none', kamera otomatis mati saat tab ditutup)",
        "12 template bingkai (Minimalist, Obsidian, Retro Film 35mm, Papan Catur Korea, Matcha, Sakura, Cyber Neon, Galaxy, Sunset Y2K, Comic Pop Art, Washi Tape, Koran Vintage)",
        "5 tata letak (Strip 4, Grid 2×2, Kolase 1+3, Film 3, Polaroid 2) + 6 pilihan stiker & 6 filter warna live",
        "Mendukung jepret otomatis dengan kamera maupun upload foto dari galeri, langsung unduh PNG tajam",
      ],
      tech: ["TypeScript", "12 Templates", "5 Layouts", "CSP Strict"],
      demoUrl: "apps/photobox-studio/",
    },
    cvats: {
      badge: "Live Web App",
      title: "CVPro ATS — Pembuat CV & Resume Profesional",
      desc: "Aplikasi web pembuat CV & Resume ATS-Friendly secara real-time dengan 10 pilihan template profesional, analisis skor kesiapan ATS otomatis, dan ekspor PDF vektor teks tajam 100% lokal di browser.",
      features: [
        "10 template CV bervariasi (ATS Klasik Harvard, Eksekutif, Tech Minimal, Korporat Sidebar, Kreatif Banner, Swiss Grid, Elegan Gelap, Timeline, Akademik BUMN/Beasiswa, dan Kompak Pro)",
        "Skor kesiapan ATS real-time (kontak, ringkasan, metrik pencapaian, keahlian, dan struktur layout)",
        "Ekspor PDF vektor A4 (teks 100% bisa dibaca sistem ATS, bukan gambar) + kustomisasi warna, font & bahasa ID/EN",
        "100% privasi lokal (CSP connect-src 'none', anti-XSS tanpa innerHTML, sanitasi foto lewat Canvas, serta Backup/Muat JSON)",
      ],
      tech: ["10 Templates", "Skor ATS", "PDF Vektor", "CSP Strict"],
      demoUrl: "apps/cv-ats/",
    },
    ttd: {
      badge: "Live Web App · Proyek #2",
      title: "TTD Digital — Tanda Tangan PNG Transparan",
      desc: "Alat web untuk membuat tanda tangan digital yang halus dan tajam (mode tulis tangan dengan efek tekanan pulpen maupun mode ketik kaligrafi), otomatis terpotong rapi (auto-crop) dan siap ditempel ke Word atau PDF.",
      features: [
        "100% privasi lokal (CSP connect-src 'none'), tanpa upload server & otomatis hapus memori saat tab ditutup",
        "Mode Tulis Tangan (mouse/touchpad/HP/stylus) dengan kurva Bezier halus + Undo/Redo",
        "Mode Ketik Nama dengan 4 pilihan gaya tanda tangan kaligrafi",
        "Auto-crop ruang kosong otomatis & export PNG transparan HiDPI atau SVG vektor",
      ],
      tech: ["HTML5 Canvas", "HiDPI PNG", "SVG Export", "CSP Strict"],
      demoUrl: "apps/ttd-digital/",
    },
    watermark: {
      badge: "Live Web App · Proyek #1",
      title: "Watermark Aman — KTP & Dokumen Digital",
      desc: "Aplikasi web untuk melindungi foto KTP, KK, SIM, NPWP, ijazah, dan dokumen penting dengan watermark verifikasi & sensor pikselasi langsung di browser. Dirancang dengan privasi ketat tanpa upload ke server.",
      features: [
        "100% diproses lokal di browser dengan header keamanan CSP (connect-src 'none')",
        "Mode sensor pikselasi (mosaic) untuk menutupi NIK, tanda tangan, atau data sensitif",
        "Metadata EXIF (lokasi GPS & tipe HP) otomatis dihapus saat gambar diunduh",
        "4 template cepat, tanggal otomatis, mode pola anti-crop, dan tombol hapus memori",
      ],
      tech: ["HTML5 Canvas", "JavaScript", "CSP Strict", "Offline Ready"],
      demoUrl: "apps/watermark-aman/",
    },
    pontren: {
      badge: "Web & APK",
      title: "Pesantren Digital (Pontren & Mobile Santri)",
      desc: "Sistem manajemen pesantren digital berbasis web yang terintegrasi langsung dengan aplikasi Android (Mobile Santri) untuk memudahkan administrasi pengurus serta pemantauan kegiatan harian santri.",
      features: [
        "Dashboard manajemen data santri, ustadz, dan kegiatan pesantren",
        "Aplikasi Mobile Santri berbasis React Native & Expo",
        "Sinkronisasi data terpusat dengan database MySQL",
        "Tampilan ringan dan mudah dipakai pengurus maupun wali santri",
      ],
      tech: ["React Native", "Expo", "Web", "MySQL"],
    },
    radar: {
      badge: "Android APK",
      title: "Radar Mesin Waktu & API",
      desc: "Aplikasi mobile Android berbasis lokasi dan zona interaktif yang dibangun menggunakan Expo dan TypeScript, dilengkapi backend API khusus untuk menambah dan mengelola titik zona secara dinamis.",
      features: [
        "Deteksi dan pemantauan zona berbasis lokasi secara real-time",
        "Backend API PHP & Node.js untuk manajemen data zona",
        "Dibangun dengan TypeScript agar kode rapi dan stabil",
        "Siap dibuild menjadi file Android APK",
      ],
      tech: ["Expo", "TypeScript", "Node.js", "PHP API"],
    },
    radio: {
      badge: "Web & APK",
      title: "Tekkomdik Radio & Mobile JB Radio",
      desc: "Platform siaran radio digital multi-platform yang memungkinkan pendengar mengakses siaran melalui website maupun aplikasi mobile secara praktis.",
      features: [
        "Pemutar siaran radio digital di web dan aplikasi mobile",
        "Backend server Node.js & manajemen konten Laravel",
        "Antarmuka bersih dan cepat diakses dari berbagai perangkat",
      ],
      tech: ["Node.js", "Laravel", "Mobile App"],
    },
    chatbot: {
      badge: "Web App",
      title: "Portal & Chatbot Tekkomdik",
      desc: "Website portal layanan informasi instansi yang dilengkapi asisten chatbot interaktif serta panel admin untuk mengelola konten dan respons pertanyaan pengguna.",
      features: [
        "Chatbot interaktif untuk menjawab pertanyaan umum secara otomatis",
        "Panel admin untuk pengelolaan data dan layanan informasi",
        "Arsitektur rapi berbasis Laravel, PHP, dan REST API",
      ],
      tech: ["Laravel", "PHP", "Chatbot", "REST API"],
    },
    perpus: {
      badge: "Web App",
      title: "Sistem Perpustakaan SD",
      desc: "Aplikasi web operasional perpustakaan sekolah dasar yang membantu petugas mengelola katalog buku, anggota siswa, hingga transaksi peminjaman dan pengembalian.",
      features: [
        "Pendataan buku, kategori, dan anggota siswa",
        "Pencatatan transaksi peminjaman & pengembalian otomatis",
        "Dashboard admin dengan sistem login aman",
      ],
      tech: ["PHP", "MySQL", "HTML & CSS"],
    },
    game: {
      badge: "Web Game",
      title: "Game Edukasi Interaktif",
      desc: "Permainan edukasi berbasis web yang ringan dan dapat langsung dimainkan di browser tanpa install, dirancang untuk membuat proses belajar lebih menyenangkan.",
      features: [
        "Langsung berjalan di browser HP maupun laptop tanpa install",
        "Interaksi responsif dengan sistem skor dan umpan balik instan",
        "Dibangun murni menggunakan HTML5, CSS3, dan JavaScript",
      ],
      tech: ["HTML5", "CSS3", "JavaScript"],
    },
  };

  const projectModal = document.getElementById("projectModal");
  const modalBadge = document.getElementById("modalBadge");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalFeatures = document.getElementById("modalFeatures");
  const modalTech = document.getElementById("modalTech");
  const modalDemoBtn = document.getElementById("modalDemoBtn");
  const modalWaBtn = document.getElementById("modalWaBtn");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalCloseSecondary = document.getElementById("modalCloseSecondary");

  const openProjectModal = (id) => {
    const item = projectData[id];
    if (!item || !projectModal) return;

    modalBadge.textContent = item.badge;
    modalTitle.textContent = item.title;
    modalDesc.textContent = item.desc;
    modalFeatures.innerHTML = item.features.map((f) => `<li>${f}</li>`).join("");
    modalTech.innerHTML = item.tech.map((t) => `<span>${t}</span>`).join("");

    if (modalDemoBtn) {
      if (item.demoUrl) {
        modalDemoBtn.href = item.demoUrl;
        modalDemoBtn.classList.remove("hidden");
        modalWaBtn.classList.remove("btn-primary");
        modalWaBtn.classList.add("btn-secondary");
      } else {
        modalDemoBtn.classList.add("hidden");
        modalWaBtn.classList.add("btn-primary");
        modalWaBtn.classList.remove("btn-secondary");
      }
    }

    const waText = encodeURIComponent(
      `Halo Andre, saya tertarik melihat demo proyek "${item.title}" dari portofolio kamu.`
    );
    modalWaBtn.href = `https://wa.me/6285259186322?text=${waText}`;

    projectModal.classList.add("open");
    projectModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeProjectModal = () => {
    if (!projectModal) return;
    projectModal.classList.remove("open");
    projectModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  document.querySelectorAll(".project-card[data-project]").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      openProjectModal(card.dataset.project);
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openProjectModal(card.dataset.project);
      }
    });
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeProjectModal);
  if (modalCloseSecondary) modalCloseSecondary.addEventListener("click", closeProjectModal);
  if (projectModal) {
    projectModal.addEventListener("click", (e) => {
      if (e.target === projectModal) closeProjectModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && projectModal && projectModal.classList.contains("open")) {
      closeProjectModal();
    }
  });

  // 12. Form Kirim Pesan Cepat ke WhatsApp
  const waForm = document.getElementById("waContactForm");
  if (waForm) {
    waForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("waName")?.value.trim() || "";
      const msg = document.getElementById("waMessage")?.value.trim() || "";
      if (!name || !msg) return;

      const text = encodeURIComponent(
        `Halo Andre, saya ${name} (dari web portofolio).\n\n${msg}`
      );
      window.open(`https://wa.me/6285259186322?text=${text}`, "_blank", "noopener");
    });
  }

  // 13. Latar Belakang Aurora Minimalis & Reaktif terhadap Scroll + Kursor
  const auroraCanvas = document.getElementById("auroraCanvas");
  if (auroraCanvas) {
    const aCtx = auroraCanvas.getContext("2d");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cw = 0;
    let ch = 0;
    let mouseNormX = 0.5;
    let mouseNormY = 0.35;
    let smoothMouseX = 0.5;
    let smoothMouseY = 0.35;

    // State scroll interaktif (posisi & kecepatan scroll naik/turun)
    let lastScrollY = window.scrollY;
    let scrollProgress = 0; // 0 (atas) -> 1 (bawah)
    let smoothScroll = 0;
    let scrollVelocity = 0; // + saat scroll ke bawah, - saat scroll ke atas
    let smoothVelocity = 0;
    let phaseOffset = 0;

    // Sedikit partikel cahaya halus (tidak ramai) yang ikut meluncur saat scroll
    const motes = Array.from({ length: 14 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    }));

    // Warna mood halus yang berubah pelan mengikuti section saat scroll
    const lerp = (a, b, t) => a + (b - a) * t;
    const lerpColor = (c1, c2, t) => [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t)),
    ];

    const paletteStops = [
      { p: 0.0, a: [16, 185, 129], b: [56, 189, 248] },  // Hero: Emerald -> Cyan
      { p: 0.35, a: [56, 189, 248], b: [99, 102, 241] }, // Tentang: Cyan -> Indigo
      { p: 0.7, a: [99, 102, 241], b: [139, 92, 246] },  // Proyek: Indigo -> Violet
      { p: 1.0, a: [20, 184, 166], b: [56, 189, 248] },  // Kontak: Teal -> Sky
    ];

    const getMoodColors = (progress) => {
      const p = Math.max(0, Math.min(1, progress));
      for (let i = 0; i < paletteStops.length - 1; i++) {
        const s1 = paletteStops[i];
        const s2 = paletteStops[i + 1];
        if (p >= s1.p && p <= s2.p) {
          const localT = (p - s1.p) / (s2.p - s1.p);
          return {
            primary: lerpColor(s1.a, s2.a, localT),
            secondary: lerpColor(s1.b, s2.b, localT),
          };
        }
      }
      return { primary: [16, 185, 129], secondary: [56, 189, 248] };
    };

    const resizeAurora = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.2) * 0.7;
      cw = Math.max(320, Math.round(window.innerWidth * scale));
      ch = Math.max(320, Math.round(window.innerHeight * scale));
      auroraCanvas.width = cw;
      auroraCanvas.height = ch;
    };

    const updateScrollState = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress = Math.max(0, Math.min(1, currentY / maxScroll));
      scrollVelocity = Math.max(-45, Math.min(45, scrollVelocity + delta * 0.12));
    };

    window.addEventListener("resize", resizeAurora);
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener(
      "pointermove",
      (e) => {
        mouseNormX = e.clientX / (window.innerWidth || 1);
        mouseNormY = e.clientY / (window.innerHeight || 1);
      },
      { passive: true }
    );

    const drawAurora = (now) => {
      smoothMouseX += (mouseNormX - smoothMouseX) * 0.04;
      smoothMouseY += (mouseNormY - smoothMouseY) * 0.04;
      smoothScroll += (scrollProgress - smoothScroll) * 0.06;

      // Redam kecepatan scroll agar terasa seperti momentum fluida
      scrollVelocity *= 0.88;
      smoothVelocity += (scrollVelocity - smoothVelocity) * 0.14;

      // Arah aliran gelombang bereaksi langsung saat scroll naik/turun
      phaseOffset += 0.0045 + smoothVelocity * 0.012;

      aCtx.globalCompositeOperation = "source-over";
      aCtx.fillStyle = "#050811";
      aCtx.fillRect(0, 0, cw, ch);

      const mood = getMoodColors(smoothScroll);
      const [r1, g1, b1] = mood.primary;
      const [r2, g2, b2] = mood.secondary;

      // Pendar lembut mengikuti kursor
      aCtx.globalCompositeOperation = "lighter";
      const glowX = smoothMouseX * cw;
      const glowY = smoothMouseY * ch;
      const cursorGlow = aCtx.createRadialGradient(glowX, glowY, 0, glowX, glowY, cw * 0.34);
      cursorGlow.addColorStop(0, `rgba(${r2}, ${g2}, ${b2}, 0.08)`);
      cursorGlow.addColorStop(1, "rgba(5, 8, 17, 0)");
      aCtx.fillStyle = cursorGlow;
      aCtx.fillRect(0, 0, cw, ch);

      // Hanya 2 pita gelombang aurora yang tenang, bersih, dan elegan
      const layers = [
        {
          yBase: 0.30 + smoothScroll * 0.24,
          amp: 0.065 + Math.min(0.055, Math.abs(smoothVelocity) * 0.0022),
          freq: 1.5,
          height: 0.34,
          dir: 1,
          rgb: [r1, g1, b1],
          alphaFill: 0.13,
          alphaLine: 0.32,
        },
        {
          yBase: 0.56 - smoothScroll * 0.18,
          amp: 0.055 + Math.min(0.05, Math.abs(smoothVelocity) * 0.0018),
          freq: 1.85,
          height: 0.32,
          dir: -0.85,
          rgb: [r2, g2, b2],
          alphaFill: 0.11,
          alphaLine: 0.26,
        },
      ];

      const steps = 42;
      const dx = cw / steps;
      const tiltByScroll = smoothVelocity * 0.0028; // Miring dinamis saat scroll naik/turun

      layers.forEach((layer, idx) => {
        const t = phaseOffset * layer.dir + idx * 2.2;
        const pts = [];
        const ribbonH = ch * layer.height;
        const [lr, lg, lb] = layer.rgb;

        for (let i = 0; i <= steps; i++) {
          const nx = i / steps;
          const x = i * dx;

          // Lengkungan halus ke arah kursor saat kursor mendekat
          const distToMouse = Math.abs(nx - smoothMouseX);
          const mousePull = Math.exp(-distToMouse * distToMouse * 10) * (smoothMouseY - 0.5) * ch * 0.08;

          const waveY =
            Math.sin(nx * Math.PI * layer.freq + t) * ch * layer.amp +
            Math.cos(nx * Math.PI * (layer.freq * 1.65) - t * 0.65) * ch * (layer.amp * 0.42) +
            (nx - 0.5) * ch * tiltByScroll;

          const y = ch * layer.yBase + waveY + mousePull;
          pts.push({ x, y });
        }

        const grad = aCtx.createLinearGradient(0, ch * layer.yBase - ribbonH * 0.5, 0, ch * layer.yBase + ribbonH * 0.7);
        grad.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, 0)`);
        grad.addColorStop(0.48, `rgba(${lr}, ${lg}, ${lb}, ${layer.alphaFill})`);
        grad.addColorStop(1, `rgba(${lr}, ${lg}, ${lb}, 0)`);

        aCtx.beginPath();
        aCtx.moveTo(pts[0].x, pts[0].y - ribbonH * 0.45);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          aCtx.quadraticCurveTo(
            prev.x,
            prev.y - ribbonH * 0.45,
            (prev.x + curr.x) * 0.5,
            (prev.y + curr.y) * 0.5 - ribbonH * 0.45
          );
        }
        const last = pts[pts.length - 1];
        aCtx.lineTo(last.x, last.y + ribbonH * 0.55);

        for (let i = pts.length - 2; i >= 0; i--) {
          const curr = pts[i];
          const next = pts[i + 1];
          aCtx.quadraticCurveTo(
            next.x,
            next.y + ribbonH * 0.55,
            (curr.x + next.x) * 0.5,
            (curr.y + next.y) * 0.5 + ribbonH * 0.55
          );
        }
        aCtx.closePath();
        aCtx.fillStyle = grad;
        aCtx.fill();

        // Garis tipis lembut di punggung gelombang
        aCtx.beginPath();
        aCtx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          aCtx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
        }
        aCtx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${layer.alphaLine})`;
        aCtx.lineWidth = 1.1;
        aCtx.stroke();
      });

      // Partikel halus yang ikut mengalir sesuai arah scroll (naik/turun)
      aCtx.globalCompositeOperation = "screen";
      motes.forEach((m) => {
        if (!reducedMotion) {
          m.y -= 0.00018 + smoothVelocity * 0.00045;
          if (m.y < -0.02) m.y = 1.02;
          if (m.y > 1.02) m.y = -0.02;
        }
        const alpha = 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(now * 0.0018 + m.phase));
        aCtx.beginPath();
        aCtx.arc(m.x * cw, m.y * ch, m.r, 0, Math.PI * 2);
        aCtx.fillStyle = `rgba(203, 213, 225, ${alpha.toFixed(2)})`;
        aCtx.fill();
      });

      if (!reducedMotion) {
        requestAnimationFrame(drawAurora);
      }
    };

    resizeAurora();
    updateScrollState();
    requestAnimationFrame(drawAurora);
  }

  // 14. Command Palette (Ctrl + K) — Pencarian Cepat Proyek & Aksi
  const cmdTriggerBtn = document.getElementById("cmdTriggerBtn");
  const cmdBackdrop = document.getElementById("cmdBackdrop");
  const cmdInput = document.getElementById("cmdInput");
  const cmdList = document.getElementById("cmdList");

  // 15. Asisten AI Andre (Floating Chat 100% Lokal)
  const aiLauncher = document.getElementById("aiLauncher");
  const aiPanel = document.getElementById("aiPanel");
  const aiCloseBtn = document.getElementById("aiCloseBtn");
  const aiMessages = document.getElementById("aiMessages");
  const aiChips = document.getElementById("aiChips");
  const aiForm = document.getElementById("aiForm");
  const aiInput = document.getElementById("aiInput");

  let aiInitialized = false;

  const scrollAiToBottom = () => {
    if (aiMessages) {
      aiMessages.scrollTop = aiMessages.scrollHeight;
    }
  };

  const appendAiMessage = (role, text, actions = []) => {
    if (!aiMessages) return;
    const bubble = document.createElement("div");
    bubble.className = `ai-msg ${role === "user" ? "ai-msg-user" : "ai-msg-bot"}`;
    bubble.textContent = text;

    if (actions.length > 0) {
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "ai-msg-actions";
      actions.forEach((act) => {
        if (act.href) {
          const link = document.createElement("a");
          link.className = "ai-action-btn";
          link.href = act.href;
          if (act.external) {
            link.target = "_blank";
            link.rel = "noopener";
          }
          link.textContent = act.label;
          actionsWrap.appendChild(link);
        } else if (act.onClick) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ai-action-btn";
          btn.textContent = act.label;
          btn.addEventListener("click", act.onClick);
          actionsWrap.appendChild(btn);
        }
      });
      bubble.appendChild(actionsWrap);
    }

    aiMessages.appendChild(bubble);
    scrollAiToBottom();
  };

  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  const openAiPanel = () => {
    if (!aiPanel || !aiLauncher) return;
    aiPanel.classList.add("open");
    aiPanel.setAttribute("aria-hidden", "false");
    aiLauncher.setAttribute("aria-expanded", "true");
    if (!aiInitialized) {
      aiInitialized = true;
      appendAiMessage(
        "bot",
        pick([
          "Hai! 👋 Lagi mampir lihat-lihat portofolio Andre ya? Tanya aja santai—mau kepoin proyek, skill, atau mau diskusi bikin web/APK juga boleh.",
          "Halo! Selamat mampir di tempatnya Andre 😊 Mau tanya soal proyek, kampus, atau lagi butuh bantuan bikin website/aplikasi?",
        ]),
        [
          { label: "🎬 Coba ScreenCraft Pro", href: "apps/screencraft-pro/", external: true },
          { label: "Lihat Semua Proyek", onClick: () => document.getElementById("proyek")?.scrollIntoView({ behavior: "smooth" }) },
        ]
      );
    }
    setTimeout(() => aiInput?.focus(), 160);
  };

  const closeAiPanel = () => {
    if (!aiPanel || !aiLauncher) return;
    aiPanel.classList.remove("open");
    aiPanel.setAttribute("aria-hidden", "true");
    aiLauncher.setAttribute("aria-expanded", "false");
  };

  const getAiReply = (rawText) => {
    const q = rawText.toLowerCase().trim();
    const has = (words) => words.some((w) => q.includes(w));

    // Sapaan & basa-basi santai
    if (has(["assalam", "asalam"])) {
      return {
        text: "Waalaikumsalam warahmatullahi wabarakatuh! 🙏 Ada yang bisa aku bantu soal proyek atau mau langsung ngobrol sama Andre?",
        actions: [
          { label: "Lihat Proyek", onClick: () => handleAiQuestion("Proyek terbaik Andre apa saja?") },
          { label: "Chat WhatsApp", href: "https://wa.me/6285259186322?text=Assalamualaikum%20Andre%2C%20saya%20melihat%20portofolio%20kamu.", external: true },
        ],
      };
    }

    if (has(["apa kabar", "gimana kabar", "kabarmu", "sehat"])) {
      return {
        text: pick([
          "Alhamdulillah baik banget! Kamu sendiri gimana? Lagi cari referensi proyek atau mau bikin web/APK bareng Andre nih?",
          "Baik dong, selalu siap nemenin yang mampir ke sini 😄 Kamu gimana kabarnya?",
        ]),
      };
    }

    if (has(["makasih", "terima kasih", "thanks", "thx", "mantap", "keren", "bagus", "gokil", "cakep"])) {
      return {
        text: pick([
          "Sama-sama! Senang banget kalau kamu suka 🙌 Kalau nanti kepikiran ide proyek atau mau ngobrol langsung sama Andre, tinggal klik tombol WA ya.",
          "Wah makasih apresiasinya! Bikin Andre makin semangat ngoding nih 🔥 Mau coba salah satu Live Demo-nya sekalian?",
        ]),
        actions: [
          { label: "📸 Coba Photobox", href: "apps/photobox-studio/", external: true },
          { label: "💬 Chat Andre", href: "https://wa.me/6285259186322?text=Halo%20Andre%2C%20keren%20banget%20portofolionya!", external: true },
        ],
      };
    }

    if (has(["kamen rider", "henshin", "rider", "tokusatsu"])) {
      return {
        text: "Wihh ketahuan nih nemu easter egg-nya! 😎 Iya, di bagian 'Mengenal Lebih Dekat' kalau fotonya kamu arahin kursor atau diklik, Andre langsung Henshin jadi Kamen Rider. Udah dicoba belum?",
        actions: [
          {
            label: "Cek Foto Henshin",
            onClick: () => {
              document.getElementById("tentang")?.scrollIntoView({ behavior: "smooth" });
              closeAiPanel();
            },
          },
        ],
      };
    }

    if (has(["halo", "hai", "hello", "hi", "pagi", "siang", "sore", "malam", "tes", "p", "oy", "woy"])) {
      return {
        text: pick([
          "Halo juga! 🙌 Lagi pengen lihat proyek apa nih? Atau mau langsung kenalan sama Andre?",
          "Hai! Ada yang lagi dicari di sini? Bisa tanya soal proyek Web/APK, keahlian Andre, atau langsung chat WA juga bisa.",
        ]),
        actions: [
          { label: "Proyek Unggulan", onClick: () => handleAiQuestion("Proyek terbaik Andre apa saja?") },
          { label: "Chat WhatsApp", href: "https://wa.me/6285259186322?text=Halo%20Andre%2C%20saya%20melihat%20portofolio%20kamu.", external: true },
        ],
      };
    }

    // Proyek spesifik
    if (has(["screencraft", "rekam", "screen", "webcam", "video"])) {
      return {
        text: "Oh, ScreenCraft Pro! Itu alat rekam layar & webcam ala Screen Studio yang dibikin pakai TypeScript. Bisa tambah latar gradien, geser-geser webcam bubble, coret anotasi pas lagi rekam, sampai mode Portrait HP — semuanya langsung di browser tanpa install.",
        actions: [
          { label: "Coba Langsung →", href: "apps/screencraft-pro/", external: true },
          { label: "Lihat Detail", onClick: () => openProjectModal("screencraft") },
        ],
      };
    }

    if (has(["image studio", "hapus background", "bg remover", "kompres", "edit gambar"])) {
      return {
        text: "Kalau butuh edit gambar cepat, coba Smart Image Studio deh. Ada hapus background (Magic Wand), kompres banyak foto sekaligus, preset crop sosmed, sama filter warna. Tenang, 100% lokal di browser jadi fotomu nggak dikirim ke mana-mana.",
        actions: [
          { label: "Buka Image Studio →", href: "apps/image-studio/", external: true },
          { label: "Lihat Detail", onClick: () => openProjectModal("imagestudio") },
        ],
      };
    }

    if (has(["photobox", "strip foto", "kamera", "foto"])) {
      return {
        text: "Photobox Studio seru banget buat dicoba! Bisa jepret 4 pose otomatis pakai timer 3-2-1, ada 12 template bingkai (dari Papan Catur Korea sampai Film 35mm), 5 layout, 6 filter, plus stiker. Semua jalan lokal di perangkatmu.",
        actions: [
          { label: "Main Photobox →", href: "apps/photobox-studio/", external: true },
          { label: "Lihat Detail", onClick: () => openProjectModal("photobox") },
        ],
      };
    }

    if (has(["cv", "ats", "resume", "lamar"])) {
      return {
        text: "Lagi nyiapin lamaran kerja? Pakai CVPro ATS aja, gratis kok! Ada 10 template yang ramah sistem ATS, langsung kelihatan skor ATS-nya, terus tinggal simpan jadi PDF rapi.",
        actions: [
          { label: "Bikin CV Sekarang →", href: "apps/cv-ats/", external: true },
          { label: "Lihat Detail", onClick: () => openProjectModal("cvats") },
        ],
      };
    }

    if (has(["ttd", "tanda tangan", "signature"])) {
      return {
        text: "TTD Digital itu enak banget kalau lagi butuh tanda tangan buat Word/PDF. Bisa tulis langsung pakai mouse/jari (goresannya halus kayak pulpen asli) atau ketik nama kaligrafi, terus otomatis dipotong rapi jadi PNG transparan.",
        actions: [
          { label: "Buka TTD Digital →", href: "apps/ttd-digital/", external: true },
          { label: "Lihat Detail", onClick: () => openProjectModal("ttd") },
        ],
      };
    }

    if (has(["watermark", "ktp", "sensor", "dokumen"])) {
      return {
        text: "Watermark Aman bikin kamu lebih tenang kalau diminta kirim foto KTP atau dokumen penting. Tinggal kasih teks verifikasi + sensor area sensitif (kayak NIK), terus download. Dijamin aman karena nggak di-upload ke server sama sekali.",
        actions: [
          { label: "Coba Watermark Aman →", href: "apps/watermark-aman/", external: true },
          { label: "Lihat Detail", onClick: () => openProjectModal("watermark") },
        ],
      };
    }

    if (has(["apk", "android", "mobile", "react native", "expo", "hp"])) {
      return {
        text: "Bisa banget! Andre biasa bikin aplikasi Android (APK) pakai React Native, Expo, dan TypeScript yang nyambung ke backend Laravel/Node.js. Contoh yang udah pernah dibuat ada Pesantren Digital (Mobile Santri), Radar Mesin Waktu, sama Mobile JB Radio.",
        actions: [
          {
            label: "Lihat Proyek APK",
            onClick: () => {
              document.querySelector('.filter-btn[data-filter="apk"]')?.click();
              document.getElementById("proyek")?.scrollIntoView({ behavior: "smooth" });
              closeAiPanel();
            },
          },
          { label: "Diskusi APK via WA →", href: "https://wa.me/6285259186322?text=Halo%20Andre%2C%20saya%20mau%20diskusi%20soal%20bikin%20aplikasi%20Android%20APK.", external: true },
        ],
      };
    }

    if (has(["skill", "keahlian", "tech", "stack", "bahasa", "framework", "laravel", "typescript", "node", "php"])) {
      return {
        text: "Sehari-hari Andre mainnya di TypeScript, JavaScript, HTML/CSS buat tampilan web; React Native & Expo buat bikin Android APK; terus di sisi backend biasanya pakai PHP, Laravel, Node.js, sama MySQL.",
        actions: [
          {
            label: "Cek Bagian Keahlian",
            onClick: () => {
              document.getElementById("keahlian")?.scrollIntoView({ behavior: "smooth" });
              closeAiPanel();
            },
          },
        ],
      };
    }

    if (has(["siapa", "andre", "profil", "tentang", "kuliah", "kampus", "unu", "asal", "riau", "kampar", "umur", "tinggal"])) {
      return {
        text: "Andre Fratama itu developer web & mobile asal Kampar, Riau yang sekarang lagi kuliah di Universitas Nahdlatul Ulama (UNU) Yogyakarta. Orangnya suka banget bikin aplikasi yang langsung kepakai di kehidupan sehari-hari.",
        actions: [
          {
            label: "Kenalan Lebih Dekat",
            onClick: () => {
              document.getElementById("tentang")?.scrollIntoView({ behavior: "smooth" });
              closeAiPanel();
            },
          },
        ],
      };
    }

    if (has(["proyek", "project", "karya", "terbaik", "unggulan", "demo", "portfolio", "portofolio", "bikin apa"])) {
      return {
        text: "Udah lumayan banyak nih — ada 12 proyek, dan 6 di antaranya bisa langsung kamu coba sekarang juga di browser (ScreenCraft Pro, Smart Image Studio, Photobox Studio, CVPro ATS, TTD Digital, sama Watermark Aman). Mau mulai coba yang mana?",
        actions: [
          { label: "🎬 ScreenCraft Pro", href: "apps/screencraft-pro/", external: true },
          { label: "📸 Photobox Studio", href: "apps/photobox-studio/", external: true },
          {
            label: "Lihat Semua →",
            onClick: () => {
              document.getElementById("proyek")?.scrollIntoView({ behavior: "smooth" });
              closeAiPanel();
            },
          },
        ],
      };
    }

    if (has(["kontak", "hubungi", "wa", "whatsapp", "email", "github", "jasa", "harga", "biaya", "tarif", "order", "hire", "kolaborasi", "kerja", "bikin web"])) {
      return {
        text: "Kalau soal biaya, bikin website/APK, atau ajak kolaborasi, enaknya langsung ngobrol santai sama Andre lewat WhatsApp (0852-5918-6322) biar bisa disesuaikan sama kebutuhanmu. Emailnya juga aktif di andrefratama2004@gmail.com.",
        actions: [
          { label: "💬 Chat WhatsApp", href: "https://wa.me/6285259186322?text=Halo%20Andre%2C%20saya%20tertarik%20diskusi%20proyek%20dengan%20kamu.", external: true },
          { label: "📋 Salin Email", onClick: () => document.getElementById("copyEmailBtn")?.click() },
        ],
      };
    }

    return {
      text: pick([
        "Hmm, buat yang itu aku belum punya infonya nih 😅 Soalnya aku cuma hafal seputar Andre, proyek-proyeknya, sama cara hubungin dia. Kalau mau tanya hal spesifik, langsung chat Andre di WhatsApp aja ya!",
        "Waduh, yang itu di luar hafalanku hehe. Coba tanya soal proyek Andre (kayak Photobox, CV ATS, ScreenCraft), skill-nya, atau klik tombol WA kalau mau ngobrol langsung sama orangnya!",
      ]),
      actions: [
        { label: "🔎 Cari Cepat (Ctrl+K)", onClick: () => { closeAiPanel(); openCmd(); } },
        { label: "💬 Chat Andre di WA", href: "https://wa.me/6285259186322?text=Halo%20Andre%2C%20saya%20mau%20tanya%20langsung%20nih.", external: true },
      ],
    };
  };

  const handleAiQuestion = (text) => {
    const clean = text.trim();
    if (!clean) return;
    appendAiMessage("user", clean);

    const typing = document.createElement("div");
    typing.className = "ai-msg ai-msg-bot";
    typing.textContent = "Sedang mengetik...";
    aiMessages?.appendChild(typing);
    scrollAiToBottom();

    const reply = getAiReply(clean);
    const naturalDelay = Math.min(950, Math.max(480, reply.text.length * 4));

    window.setTimeout(() => {
      typing.remove();
      appendAiMessage("bot", reply.text, reply.actions || []);
    }, naturalDelay);
  };

  if (aiLauncher && aiPanel) {
    aiLauncher.addEventListener("click", () => {
      if (aiPanel.classList.contains("open")) {
        closeAiPanel();
      } else {
        openAiPanel();
      }
    });
    aiCloseBtn?.addEventListener("click", closeAiPanel);

    aiChips?.querySelectorAll(".ai-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const q = chip.dataset.q || chip.textContent || "";
        handleAiQuestion(q);
      });
    });

    aiForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!aiInput) return;
      const val = aiInput.value;
      aiInput.value = "";
      handleAiQuestion(val);
    });
  }

  // Command Palette Data & Interactions
  const buildCommandItems = () => {
    const items = [];

    Object.entries(projectData).forEach(([id, item]) => {
      if (item.demoUrl) {
        items.push({
          icon: "🚀",
          title: `Live Demo: ${item.title}`,
          sub: item.tech.join(" · "),
          tag: "Live App",
          keywords: `${item.title} ${item.tech.join(" ")} demo live`,
          run: () => window.open(item.demoUrl, "_blank", "noopener"),
        });
      }
      items.push({
        icon: "📁",
        title: item.title,
        sub: item.badge,
        tag: "Detail",
        keywords: `${item.title} ${item.badge} ${item.tech.join(" ")} detail`,
        run: () => openProjectModal(id),
      });
    });

    items.push(
      {
        icon: "✦",
        title: "Buka Asisten AI Andre",
        sub: "Tanya cepat soal profil, skill, dan proyek",
        tag: "AI Chat",
        keywords: "ai chat asisten tanya bot",
        run: () => openAiPanel(),
      },
      {
        icon: "👤",
        title: "Lompat ke Tentang Saya",
        sub: "Profil, pendidikan UNU Yogyakarta, & foto Henshin",
        tag: "Bagian",
        keywords: "tentang profil bio andre",
        run: () => document.getElementById("tentang")?.scrollIntoView({ behavior: "smooth" }),
      },
      {
        icon: "⚡",
        title: "Lompat ke Keahlian",
        sub: "Frontend, Mobile APK, & Backend Stack",
        tag: "Bagian",
        keywords: "keahlian skill teknologi",
        run: () => document.getElementById("keahlian")?.scrollIntoView({ behavior: "smooth" }),
      },
      {
        icon: "📋",
        title: "Salin Email Andre",
        sub: "andrefratama2004@gmail.com",
        tag: "Aksi",
        keywords: "email salin copy kontak",
        run: () => document.getElementById("copyEmailBtn")?.click(),
      },
      {
        icon: "💬",
        title: "Hubungi via WhatsApp",
        sub: "0852-5918-6322",
        tag: "Kontak",
        keywords: "whatsapp wa chat kontak hubungi",
        run: () =>
          window.open(
            "https://wa.me/6285259186322?text=Halo%20Andre%2C%20saya%20melihat%20portofolio%20kamu.",
            "_blank",
            "noopener"
          ),
      },
      {
        icon: "🐙",
        title: "Buka Profil GitHub",
        sub: "github.com/andrefratama2004-arch",
        tag: "Link",
        keywords: "github repo kode source",
        run: () => window.open("https://github.com/andrefratama2004-arch", "_blank", "noopener"),
      }
    );

    return items;
  };

  let allCmdItems = [];
  let filteredCmdItems = [];
  let activeCmdIdx = 0;

  const renderCmdList = () => {
    if (!cmdList) return;
    cmdList.replaceChildren();

    if (filteredCmdItems.length === 0) {
      const empty = document.createElement("div");
      empty.className = "cmd-empty";
      empty.textContent = "Tidak ada hasil yang cocok. Coba kata kunci lain.";
      cmdList.appendChild(empty);
      return;
    }

    filteredCmdItems.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cmd-item${idx === activeCmdIdx ? " active" : ""}`;
      btn.setAttribute("role", "option");

      const left = document.createElement("div");
      left.className = "cmd-item-left";

      const icon = document.createElement("span");
      icon.className = "cmd-item-icon";
      icon.textContent = item.icon;

      const textWrap = document.createElement("div");
      textWrap.className = "cmd-item-text";

      const title = document.createElement("span");
      title.className = "cmd-item-title";
      title.textContent = item.title;

      const sub = document.createElement("span");
      sub.className = "cmd-item-sub";
      sub.textContent = item.sub;

      textWrap.append(title, sub);
      left.append(icon, textWrap);

      const tag = document.createElement("span");
      tag.className = "cmd-item-tag";
      tag.textContent = item.tag;

      btn.append(left, tag);
      btn.addEventListener("mouseenter", () => {
        activeCmdIdx = idx;
        cmdList.querySelectorAll(".cmd-item").forEach((el, i) => {
          el.classList.toggle("active", i === activeCmdIdx);
        });
      });
      btn.addEventListener("click", () => {
        closeCmd();
        item.run();
      });

      cmdList.appendChild(btn);
    });
  };

  const openCmd = () => {
    if (!cmdBackdrop || !cmdInput) return;
    allCmdItems = buildCommandItems();
    filteredCmdItems = allCmdItems;
    activeCmdIdx = 0;
    cmdInput.value = "";
    renderCmdList();
    cmdBackdrop.classList.add("open");
    cmdBackdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => cmdInput.focus(), 40);
  };

  const closeCmd = () => {
    if (!cmdBackdrop) return;
    cmdBackdrop.classList.remove("open");
    cmdBackdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  if (cmdBackdrop && cmdInput) {
    cmdTriggerBtn?.addEventListener("click", () => {
      navLinks?.classList.remove("open");
      menuToggle?.setAttribute("aria-expanded", "false");
      openCmd();
    });

    cmdBackdrop.addEventListener("click", (e) => {
      if (e.target === cmdBackdrop) closeCmd();
    });

    cmdInput.addEventListener("input", () => {
      const q = cmdInput.value.toLowerCase().trim();
      filteredCmdItems = q
        ? allCmdItems.filter((it) => `${it.title} ${it.sub} ${it.keywords}`.toLowerCase().includes(q))
        : allCmdItems;
      activeCmdIdx = 0;
      renderCmdList();
    });

    cmdInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filteredCmdItems.length > 0) {
          activeCmdIdx = (activeCmdIdx + 1) % filteredCmdItems.length;
          renderCmdList();
          cmdList?.children[activeCmdIdx]?.scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filteredCmdItems.length > 0) {
          activeCmdIdx = (activeCmdIdx - 1 + filteredCmdItems.length) % filteredCmdItems.length;
          renderCmdList();
          cmdList?.children[activeCmdIdx]?.scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        const chosen = filteredCmdItems[activeCmdIdx];
        if (chosen) {
          closeCmd();
          chosen.run();
        }
      } else if (e.key === "Escape") {
        closeCmd();
      }
    });

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (cmdBackdrop.classList.contains("open")) {
          closeCmd();
        } else {
          openCmd();
        }
      } else if (e.key === "Escape") {
        if (cmdBackdrop.classList.contains("open")) closeCmd();
        if (aiPanel?.classList.contains("open")) closeAiPanel();
      }
    });
  }
});
