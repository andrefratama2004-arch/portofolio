import { FILTER_CSS, LAYOUT_SHOT_COUNT, TEMPLATES, drawStickerOverlay, drawTemplateDecor, } from "./templates.js";
function getEl(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Element #${id} tidak ditemukan`);
    return el;
}
function getTodayFormatted() {
    const months = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];
    const now = new Date();
    const d = String(now.getDate()).padStart(2, "0");
    return `${d} ${months[now.getMonth()]} ${now.getFullYear()}`;
}
function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
}
// Efek suara shutter halus murni lewat Web Audio API (tanpa file eksternal)
function playShutterSound() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx)
            return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(720, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.09);
    }
    catch {
        // Abaikan jika audio diblokir browser
    }
}
document.addEventListener("DOMContentLoaded", () => {
    const cameraVideo = getEl("cameraVideo");
    const camEmpty = getEl("camEmpty");
    const cameraStatus = getEl("cameraStatus");
    const cameraFlash = getEl("cameraFlash");
    const countdownBadge = getEl("countdownBadge");
    const shotProgress = getEl("shotProgress");
    const startCamBtn = getEl("startCamBtn");
    const stopCamBtn = getEl("stopCamBtn");
    const mirrorBtn = getEl("mirrorBtn");
    const uploadPhotosBtn = getEl("uploadPhotosBtn");
    const galleryInput = getEl("galleryInput");
    const timerSec = getEl("timerSec");
    const startSessionBtn = getEl("startSessionBtn");
    const retakeBtn = getEl("retakeBtn");
    const capturedSlots = getEl("capturedSlots");
    const templateGrid = getEl("templateGrid");
    const stripCaption = getEl("stripCaption");
    const showDateCheck = getEl("showDateCheck");
    const stripCanvas = getEl("stripCanvas");
    const downloadStripBtn = getEl("downloadStripBtn");
    const filterChips = document.querySelectorAll("#filterChips .chip-btn");
    const layoutTabs = document.querySelectorAll("#layoutTabs .seg-btn");
    const stickerChips = document.querySelectorAll("#stickerChips .chip-btn");
    const state = {
        stream: null,
        mirrored: true,
        filter: "none",
        layout: "strip4",
        sticker: "none",
        template: TEMPLATES[0],
        photos: [],
        isCapturing: false,
    };
    // Render 8 tombol pilihan template estetik
    const renderTemplateButtons = () => {
        templateGrid.innerHTML = "";
        TEMPLATES.forEach((tpl) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `tpl-btn${tpl.id === state.template.id ? " active" : ""}`;
            btn.innerHTML = `
        <span class="tpl-swatch" style="background:${tpl.swatch}"></span>
        <span>${tpl.name}</span>
      `;
            btn.addEventListener("click", () => {
                state.template = tpl;
                templateGrid.querySelectorAll(".tpl-btn").forEach((b) => b.classList.remove("active"));
                btn.classList.add("active");
                renderStrip();
            });
            templateGrid.appendChild(btn);
        });
    };
    const updateSlotsUI = () => {
        const needed = LAYOUT_SHOT_COUNT[state.layout];
        capturedSlots.innerHTML = "";
        for (let i = 0; i < needed; i++) {
            const slot = document.createElement("div");
            slot.className = "slot-thumb";
            const shot = state.photos[i];
            if (shot) {
                slot.classList.add("filled");
                const img = document.createElement("img");
                img.src = shot.toDataURL("image/jpeg", 0.75);
                img.alt = `Foto ${i + 1}`;
                slot.appendChild(img);
            }
            else {
                slot.textContent = `#${i + 1}`;
            }
            capturedSlots.appendChild(slot);
        }
        const hasPhotos = state.photos.length > 0;
        retakeBtn.disabled = !hasPhotos || state.isCapturing;
        downloadStripBtn.disabled = !hasPhotos;
        startSessionBtn.textContent = `Mulai Sesi Foto (${needed}x)`;
        startSessionBtn.disabled = !state.stream || state.isCapturing;
    };
    // Gambar gambar ke area target dengan mode object-fit: cover
    const drawCover = (ctx, source, dx, dy, dw, dh, radius) => {
        const srcRatio = source.width / source.height;
        const dstRatio = dw / dh;
        let sx = 0;
        let sy = 0;
        let sw = source.width;
        let sh = source.height;
        if (srcRatio > dstRatio) {
            sw = source.height * dstRatio;
            sx = (source.width - sw) / 2;
        }
        else {
            sh = source.width / dstRatio;
            sy = (source.height - sh) / 2;
        }
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(dx, dy, dw, dh, radius);
        ctx.clip();
        ctx.filter = FILTER_CSS[state.filter];
        ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
        ctx.restore();
    };
    // Render strip final ke canvas
    const renderStrip = () => {
        const ctx = stripCanvas.getContext("2d");
        if (!ctx)
            return;
        const tpl = state.template;
        const needed = LAYOUT_SHOT_COUNT[state.layout];
        const isFilm = tpl.decor === "film";
        const isNews = tpl.decor === "newspaper";
        const padX = isFilm ? 38 : 28;
        const padTop = isNews ? 64 : 28;
        const footerH = 88;
        const gap = 16;
        let canvasW = 460;
        let canvasH = 1100;
        const frames = [];
        if (state.layout === "grid2x2") {
            canvasW = 720;
            const cellW = (canvasW - padX * 2 - gap) / 2;
            const cellH = Math.round(cellW * 0.78);
            canvasH = padTop + cellH * 2 + gap + footerH;
            for (let i = 0; i < 4; i++) {
                const col = i % 2;
                const row = Math.floor(i / 2);
                frames.push({
                    x: padX + col * (cellW + gap),
                    y: padTop + row * (cellH + gap),
                    w: cellW,
                    h: cellH,
                });
            }
        }
        else if (state.layout === "hero13") {
            canvasW = 720;
            const fullW = canvasW - padX * 2;
            const heroH = Math.round(fullW * 0.62);
            const subW = (fullW - gap * 2) / 3;
            const subH = Math.round(subW * 0.85);
            canvasH = padTop + heroH + gap + subH + footerH;
            frames.push({ x: padX, y: padTop, w: fullW, h: heroH });
            for (let i = 0; i < 3; i++) {
                frames.push({
                    x: padX + i * (subW + gap),
                    y: padTop + heroH + gap,
                    w: subW,
                    h: subH,
                });
            }
        }
        else if (state.layout === "polaroid2") {
            canvasW = 520;
            const cellW = canvasW - padX * 2;
            const cellH = Math.round(cellW * 0.88);
            canvasH = padTop + cellH * 2 + gap + footerH + 16;
            for (let i = 0; i < 2; i++) {
                frames.push({
                    x: padX,
                    y: padTop + i * (cellH + gap),
                    w: cellW,
                    h: cellH,
                });
            }
        }
        else {
            canvasW = 460;
            const cellW = canvasW - padX * 2;
            const cellH = state.layout === "strip3" ? Math.round(cellW * 0.78) : Math.round(cellW * 0.68);
            canvasH = padTop + cellH * needed + gap * (needed - 1) + footerH;
            for (let i = 0; i < needed; i++) {
                frames.push({
                    x: padX,
                    y: padTop + i * (cellH + gap),
                    w: cellW,
                    h: cellH,
                });
            }
        }
        stripCanvas.width = canvasW;
        stripCanvas.height = canvasH;
        // 1. Latar template
        if (tpl.bgType === "gradient") {
            const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
            grad.addColorStop(0, tpl.bgColors[0]);
            grad.addColorStop(1, tpl.bgColors[1]);
            ctx.fillStyle = grad;
        }
        else {
            ctx.fillStyle = tpl.bgColors[0];
        }
        ctx.fillRect(0, 0, canvasW, canvasH);
        // 2. Dekorasi khas template
        drawTemplateDecor(ctx, tpl, canvasW, canvasH);
        // 3. Isi tiap frame foto
        frames.forEach((f, idx) => {
            const photo = state.photos[idx];
            const radius = isFilm || isNews ? 4 : 10;
            if (photo) {
                drawCover(ctx, photo, f.x, f.y, f.w, f.h, radius);
            }
            else {
                ctx.save();
                ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
                ctx.beginPath();
                ctx.roundRect(f.x, f.y, f.w, f.h, radius);
                ctx.fill();
                ctx.fillStyle = tpl.subTextColor;
                ctx.font = `600 15px ${tpl.fontFamily}`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(`Pose ${idx + 1}`, f.x + f.w / 2, f.y + f.h / 2);
                ctx.restore();
            }
            // Garis bingkai halus
            ctx.save();
            ctx.strokeStyle = tpl.frameBorder;
            ctx.lineWidth = isNews ? 2 : 1.5;
            ctx.beginPath();
            ctx.roundRect(f.x, f.y, f.w, f.h, radius);
            ctx.stroke();
            // Kode frame kecil untuk tema Film 35mm
            if (isFilm) {
                ctx.fillStyle = "#fbbf24";
                ctx.font = "600 11px 'JetBrains Mono', monospace";
                ctx.textAlign = "right";
                ctx.fillText(`0${idx + 1}A`, f.x + f.w - 6, f.y + f.h - 8);
            }
            ctx.restore();
        });
        // 4. Caption & tanggal di bagian bawah strip
        const caption = stripCaption.value.trim() || "PHOTOBOX STUDIO";
        const footerCenterY = canvasH - footerH / 2;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = tpl.textColor;
        ctx.font = `800 20px ${tpl.fontFamily}`;
        ctx.fillText(caption, canvasW / 2, showDateCheck.checked ? footerCenterY - 10 : footerCenterY);
        if (showDateCheck.checked) {
            ctx.fillStyle = tpl.subTextColor;
            ctx.font = "600 12px 'JetBrains Mono', monospace";
            ctx.fillText(getTodayFormatted(), canvasW / 2, footerCenterY + 14);
        }
        ctx.restore();
        // 5. Stiker dekorasi di sudut strip
        drawStickerOverlay(ctx, state.sticker, canvasW, canvasH);
    };
    // Aktifkan kamera lokal
    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
                audio: false,
            });
            state.stream = stream;
            cameraVideo.srcObject = stream;
            camEmpty.classList.add("hidden");
            stopCamBtn.disabled = false;
            cameraStatus.textContent = "Kamera aktif • 100% lokal";
            updateSlotsUI();
        }
        catch {
            cameraStatus.textContent = "Izin kamera ditolak / tidak tersedia";
            alert("Kamera tidak bisa diakses. Pastikan izin kamera aktif, atau gunakan tombol 'Upload Foto'.");
        }
    };
    // Matikan kamera & bersihkan stream
    const stopCamera = () => {
        if (state.stream) {
            state.stream.getTracks().forEach((track) => track.stop());
            state.stream = null;
        }
        cameraVideo.srcObject = null;
        camEmpty.classList.remove("hidden");
        stopCamBtn.disabled = true;
        cameraStatus.textContent = "Kamera dimatikan";
        updateSlotsUI();
    };
    // Jepret 1 frame dari video ke canvas offscreen
    const captureOneFrame = () => {
        const off = document.createElement("canvas");
        const vw = cameraVideo.videoWidth || 960;
        const vh = cameraVideo.videoHeight || 720;
        off.width = vw;
        off.height = vh;
        const oCtx = off.getContext("2d");
        if (oCtx) {
            if (state.mirrored) {
                oCtx.translate(vw, 0);
                oCtx.scale(-1, 1);
            }
            oCtx.drawImage(cameraVideo, 0, 0, vw, vh);
        }
        return off;
    };
    const triggerFlash = () => {
        cameraFlash.classList.add("active");
        playShutterSound();
        window.setTimeout(() => cameraFlash.classList.remove("active"), 130);
    };
    // Sesi jepret otomatis (3-2-1)
    const runPhotoSession = async () => {
        if (!state.stream || state.isCapturing)
            return;
        const totalShots = LAYOUT_SHOT_COUNT[state.layout];
        const seconds = Number(timerSec.value) || 3;
        state.isCapturing = true;
        state.photos = [];
        updateSlotsUI();
        renderStrip();
        shotProgress.classList.remove("hidden");
        for (let i = 0; i < totalShots; i++) {
            if (!state.stream)
                break;
            shotProgress.textContent = `Foto ${i + 1} / ${totalShots}`;
            countdownBadge.classList.remove("hidden");
            for (let s = seconds; s >= 1; s--) {
                countdownBadge.textContent = String(s);
                await sleep(900);
            }
            countdownBadge.classList.add("hidden");
            triggerFlash();
            state.photos.push(captureOneFrame());
            updateSlotsUI();
            renderStrip();
            if (i < totalShots - 1) {
                await sleep(650);
            }
        }
        shotProgress.classList.add("hidden");
        state.isCapturing = false;
        updateSlotsUI();
    };
    // Alternatif: Upload foto dari galeri (maks 4 foto)
    const handleGalleryUpload = (files) => {
        const allowed = ["image/jpeg", "image/png", "image/webp"];
        const needed = LAYOUT_SHOT_COUNT[state.layout];
        const selected = Array.from(files).filter((f) => allowed.includes(f.type)).slice(0, needed);
        if (selected.length === 0)
            return;
        state.photos = [];
        let loaded = 0;
        selected.forEach((file, idx) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                const off = document.createElement("canvas");
                off.width = Math.min(img.naturalWidth, 1280);
                off.height = Math.round((off.width / img.naturalWidth) * img.naturalHeight);
                off.getContext("2d")?.drawImage(img, 0, 0, off.width, off.height);
                state.photos[idx] = off;
                loaded++;
                if (loaded === selected.length) {
                    updateSlotsUI();
                    renderStrip();
                }
            };
            img.onerror = () => URL.revokeObjectURL(url);
            img.src = url;
        });
    };
    // Event Listeners
    startCamBtn.addEventListener("click", startCamera);
    stopCamBtn.addEventListener("click", () => {
        stopCamera();
        state.photos = [];
        updateSlotsUI();
        renderStrip();
    });
    mirrorBtn.addEventListener("click", () => {
        state.mirrored = !state.mirrored;
        cameraVideo.classList.toggle("mirrored", state.mirrored);
        mirrorBtn.textContent = `Mirror: ${state.mirrored ? "ON" : "OFF"}`;
    });
    uploadPhotosBtn.addEventListener("click", () => galleryInput.click());
    galleryInput.addEventListener("change", () => {
        if (galleryInput.files) {
            handleGalleryUpload(galleryInput.files);
            galleryInput.value = "";
        }
    });
    startSessionBtn.addEventListener("click", runPhotoSession);
    retakeBtn.addEventListener("click", () => {
        state.photos = [];
        updateSlotsUI();
        renderStrip();
    });
    filterChips.forEach((btn) => {
        btn.addEventListener("click", () => {
            filterChips.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            state.filter = btn.dataset.filter || "none";
            cameraVideo.style.filter = FILTER_CSS[state.filter];
            renderStrip();
        });
    });
    layoutTabs.forEach((btn) => {
        btn.addEventListener("click", () => {
            layoutTabs.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            state.layout = btn.dataset.layout || "strip4";
            updateSlotsUI();
            renderStrip();
        });
    });
    stickerChips.forEach((btn) => {
        btn.addEventListener("click", () => {
            stickerChips.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            state.sticker = btn.dataset.sticker || "none";
            renderStrip();
        });
    });
    stripCaption.addEventListener("input", renderStrip);
    showDateCheck.addEventListener("change", renderStrip);
    downloadStripBtn.addEventListener("click", () => {
        if (state.photos.length === 0)
            return;
        stripCanvas.toBlob((blob) => {
            if (!blob)
                return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `photobox-${state.template.id}-${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, "image/png");
    });
    // Privasi: otomatis matikan kamera & hapus memori saat tab ditutup
    window.addEventListener("pagehide", () => {
        stopCamera();
        state.photos = [];
    });
    renderTemplateButtons();
    updateSlotsUI();
    renderStrip();
});
