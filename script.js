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

  // 13. Latar Belakang Animasi Aurora & Gelombang Sutra (Canvas 60fps ringan)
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

    // Partikel cahaya halus mengambang di dalam aurora
    const motes = Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 1.7,
      speedY: 0.00018 + Math.random() * 0.00038,
      driftX: (Math.random() - 0.5) * 0.00018,
      phase: Math.random() * Math.PI * 2,
    }));

    // 4 lapis tirai gelombang aurora dengan warna & ritme organik
    const waves = [
      {
        yBase: 0.24,
        amp1: 0.09,
        amp2: 0.045,
        freq1: 1.8,
        freq2: 3.3,
        speed: 0.00042,
        phase: 0.4,
        height: 0.38,
        colorTop: "rgba(16, 185, 129, 0)",
        colorMid: "rgba(16, 185, 129, 0.30)",
        colorEdge: "rgba(56, 189, 248, 0.48)",
        colorBottom: "rgba(6, 182, 212, 0)",
      },
      {
        yBase: 0.34,
        amp1: 0.11,
        amp2: 0.05,
        freq1: 1.4,
        freq2: 2.9,
        speed: -0.00034,
        phase: 2.1,
        height: 0.42,
        colorTop: "rgba(56, 189, 248, 0)",
        colorMid: "rgba(56, 189, 248, 0.26)",
        colorEdge: "rgba(99, 102, 241, 0.42)",
        colorBottom: "rgba(99, 102, 241, 0)",
      },
      {
        yBase: 0.48,
        amp1: 0.08,
        amp2: 0.04,
        freq1: 2.1,
        freq2: 3.8,
        speed: 0.00028,
        phase: 4.0,
        height: 0.36,
        colorTop: "rgba(99, 102, 241, 0)",
        colorMid: "rgba(129, 140, 248, 0.22)",
        colorEdge: "rgba(168, 85, 247, 0.34)",
        colorBottom: "rgba(168, 85, 247, 0)",
      },
      {
        yBase: 0.72,
        amp1: 0.07,
        amp2: 0.035,
        freq1: 1.6,
        freq2: 2.6,
        speed: -0.00024,
        phase: 1.2,
        height: 0.34,
        colorTop: "rgba(6, 182, 212, 0)",
        colorMid: "rgba(6, 182, 212, 0.22)",
        colorEdge: "rgba(52, 211, 153, 0.34)",
        colorBottom: "rgba(15, 23, 42, 0)",
      },
    ];

    const resizeAurora = () => {
      // Skala internal 0.7x menjaga animasi super halus & hemat baterai
      const scale = Math.min(window.devicePixelRatio || 1, 1.2) * 0.7;
      cw = Math.max(320, Math.round(window.innerWidth * scale));
      ch = Math.max(320, Math.round(window.innerHeight * scale));
      auroraCanvas.width = cw;
      auroraCanvas.height = ch;
    };

    window.addEventListener("resize", resizeAurora);
    window.addEventListener(
      "pointermove",
      (e) => {
        mouseNormX = e.clientX / (window.innerWidth || 1);
        mouseNormY = e.clientY / (window.innerHeight || 1);
      },
      { passive: true }
    );

    const drawAurora = (now) => {
      smoothMouseX += (mouseNormX - smoothMouseX) * 0.035;
      smoothMouseY += (mouseNormY - smoothMouseY) * 0.035;

      // Dasar langit malam gelap
      aCtx.globalCompositeOperation = "source-over";
      aCtx.fillStyle = "#050811";
      aCtx.fillRect(0, 0, cw, ch);

      // Campuran cahaya aditif agar gelombang aurora berpendar alami saat bersilangan
      aCtx.globalCompositeOperation = "lighter";

      const steps = 44;
      const dx = cw / steps;
      const parallaxX = (smoothMouseX - 0.5) * 0.9;
      const parallaxY = (smoothMouseY - 0.5) * ch * 0.06;

      waves.forEach((w, idx) => {
        const t = now * w.speed + w.phase + parallaxX * (0.6 + idx * 0.25);
        const topPoints = [];
        const ribbonH = ch * w.height;

        for (let i = 0; i <= steps; i++) {
          const nx = i / steps;
          const x = i * dx;
          const waveY =
            Math.sin(nx * Math.PI * w.freq1 + t) * ch * w.amp1 +
            Math.cos(nx * Math.PI * w.freq2 - t * 0.78) * ch * w.amp2 +
            Math.sin(nx * Math.PI * 0.8 + t * 0.45) * ch * 0.03;

          const y = ch * w.yBase + waveY + parallaxY * (idx % 2 === 0 ? 1 : -0.7);
          topPoints.push({ x, y });
        }

        // Isi pita gelombang aurora dengan gradasi vertikal lembut
        const grad = aCtx.createLinearGradient(0, ch * w.yBase - ribbonH * 0.55, 0, ch * w.yBase + ribbonH * 0.85);
        grad.addColorStop(0, w.colorTop);
        grad.addColorStop(0.35, w.colorMid);
        grad.addColorStop(0.55, w.colorEdge);
        grad.addColorStop(1, w.colorBottom);

        aCtx.beginPath();
        aCtx.moveTo(topPoints[0].x, topPoints[0].y - ribbonH * 0.45);
        for (let i = 1; i < topPoints.length; i++) {
          const prev = topPoints[i - 1];
          const curr = topPoints[i];
          const midX = (prev.x + curr.x) * 0.5;
          const midY = (prev.y + curr.y) * 0.5 - ribbonH * 0.45;
          aCtx.quadraticCurveTo(prev.x, prev.y - ribbonH * 0.45, midX, midY);
        }
        const last = topPoints[topPoints.length - 1];
        aCtx.lineTo(last.x, last.y + ribbonH * 0.65);

        for (let i = topPoints.length - 2; i >= 0; i--) {
          const curr = topPoints[i];
          const next = topPoints[i + 1];
          const midX = (curr.x + next.x) * 0.5;
          const midY = (curr.y + next.y) * 0.5 + ribbonH * 0.65;
          aCtx.quadraticCurveTo(next.x, next.y + ribbonH * 0.65, midX, midY);
        }
        aCtx.closePath();
        aCtx.fillStyle = grad;
        aCtx.fill();

        // Garis tipis kilau puncak gelombang (memberi tekstur sutra/aurora yang elegan)
        aCtx.beginPath();
        aCtx.moveTo(topPoints[0].x, topPoints[0].y);
        for (let i = 1; i < topPoints.length; i++) {
          const prev = topPoints[i - 1];
          const curr = topPoints[i];
          aCtx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
        }
        aCtx.strokeStyle = w.colorEdge;
        aCtx.lineWidth = 1.4;
        aCtx.stroke();
      });

      // Partikel cahaya bintang halus yang melayang pelan
      aCtx.globalCompositeOperation = "screen";
      motes.forEach((m) => {
        if (!reducedMotion) {
          m.y -= m.speedY;
          m.x += m.driftX;
          if (m.y < -0.02) {
            m.y = 1.02;
            m.x = Math.random();
          }
          if (m.x < 0) m.x = 1;
          if (m.x > 1) m.x = 0;
        }
        const alpha = 0.18 + 0.35 * (0.5 + 0.5 * Math.sin(now * 0.002 + m.phase));
        aCtx.beginPath();
        aCtx.arc(m.x * cw, m.y * ch, m.r, 0, Math.PI * 2);
        aCtx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
        aCtx.fill();
      });

      if (!reducedMotion) {
        requestAnimationFrame(drawAurora);
      }
    };

    resizeAurora();
    requestAnimationFrame(drawAurora);
  }
});
