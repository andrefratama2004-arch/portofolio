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
});
