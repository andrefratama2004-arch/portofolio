import { WORLDS } from "./levels.js";
import { QuizDeck } from "./questions.js";
function getEl(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Element #${id} tidak ditemukan`);
    return el;
}
// Efek suara retro 8-bit murni lewat Web Audio API
class RetroAudio {
    constructor() {
        this.enabled = true;
        this.ctx = null;
    }
    getCtx() {
        if (!this.enabled)
            return null;
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext ||
                    window.webkitAudioContext;
                if (!AudioCtx)
                    return null;
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === "suspended")
                void this.ctx.resume();
            return this.ctx;
        }
        catch {
            return null;
        }
    }
    tone(f1, f2, dur, type = "square", vol = 0.08) {
        const ctx = this.getCtx();
        if (!ctx)
            return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f1, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), ctx.currentTime + dur);
        gain.gain.setValueAtTime(vol, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
    }
    jump() { this.tone(240, 560, 0.12, "square", 0.07); }
    spring() { this.tone(220, 920, 0.22, "triangle", 0.13); }
    pipe() {
        this.tone(420, 140, 0.1, "square", 0.08);
        window.setTimeout(() => this.tone(360, 120, 0.1, "square", 0.08), 95);
        window.setTimeout(() => this.tone(300, 100, 0.12, "square", 0.08), 190);
    }
    coin() {
        this.tone(988, 1318, 0.08, "triangle", 0.12);
        window.setTimeout(() => this.tone(1318, 1568, 0.12, "triangle", 0.1), 65);
    }
    stomp() { this.tone(360, 110, 0.12, "sawtooth", 0.1); }
    bump() { this.tone(180, 420, 0.1, "triangle", 0.12); }
    hurt() { this.tone(240, 80, 0.24, "sawtooth", 0.11); }
    locked() {
        this.tone(190, 130, 0.11, "sawtooth", 0.09);
        window.setTimeout(() => this.tone(140, 95, 0.12, "sawtooth", 0.08), 85);
    }
    unlock() {
        [440, 659, 880, 1175].forEach((n, i) => window.setTimeout(() => this.tone(n, n * 1.03, 0.12, "triangle", 0.11), i * 55));
    }
    powerup() {
        [523, 659, 784, 1046].forEach((n, i) => window.setTimeout(() => this.tone(n, n * 1.02, 0.11, "triangle", 0.12), i * 70));
    }
    win() {
        [523, 659, 784, 1046, 1318, 1568].forEach((n, i) => window.setTimeout(() => this.tone(n, n * 1.01, 0.16, "triangle", 0.13), i * 95));
    }
}
document.addEventListener("DOMContentLoaded", () => {
    const gameFrame = getEl("gameFrame");
    const canvas = getEl("gameCanvas");
    const ctx = canvas.getContext("2d");
    if (!ctx)
        return;
    const hudWorld = getEl("hudWorld");
    const hudQuiz = getEl("hudQuiz");
    const hudLives = getEl("hudLives");
    const hudCoins = getEl("hudCoins");
    const hudScore = getEl("hudScore");
    const soundBtn = getEl("soundBtn");
    const fullscreenBtn = getEl("fullscreenBtn");
    const fsFloatBtn = getEl("fsFloatBtn");
    const worldStrip = getEl("worldStrip");
    const gameOverlay = getEl("gameOverlay");
    const overlayBadge = getEl("overlayBadge");
    const overlayTitle = getEl("overlayTitle");
    const overlayDesc = getEl("overlayDesc");
    const playBtn = getEl("playBtn");
    const nextWorldBtn = getEl("nextWorldBtn");
    const quizOverlay = getEl("quizOverlay");
    const quizTopic = getEl("quizTopic");
    const quizBonusText = getEl("quizBonusText");
    const quizQuestion = getEl("quizQuestion");
    const quizOptions = getEl("quizOptions");
    const quizFeedback = getEl("quizFeedback");
    const quizFeedbackTitle = getEl("quizFeedbackTitle");
    const quizFactText = getEl("quizFactText");
    const quizContinueBtn = getEl("quizContinueBtn");
    const btnLeft = getEl("btnLeft");
    const btnDown = getEl("btnDown");
    const btnRight = getEl("btnRight");
    const btnJump = getEl("btnJump");
    const rotatePrompt = document.getElementById("rotatePrompt");
    const enterLandscapeBtn = document.getElementById("enterLandscapeBtn");
    const dismissRotateBtn = document.getElementById("dismissRotateBtn");
    const sfx = new RetroAudio();
    const quizDeck = new QuizDeck();
    const VIEW_W = canvas.width;
    const VIEW_H = canvas.height;
    const GRAVITY = 0.62;
    const MOVE_ACCEL = 0.72;
    const MAX_SPEED = 5.6;
    const FRICTION = 0.82;
    const JUMP_FORCE = -12.6;
    const SPRING_FORCE = -17.6;
    // Kedalaman proyeksi 3D (2.5D isometric extrusion)
    const D3X = 11;
    const D3Y = -8;
    // Jarak maksimal pemain boleh berjalan ke kanan dari kotak '?' yang belum dijawab (tanpa sekat visual)
    const GATE_OFFSET_X = 280;
    let worldIdx = 0;
    let world = WORLDS[0];
    let mode = "title";
    let lives = 3;
    let coins = 0;
    let score = 0;
    let streak = 0;
    let cameraX = 0;
    let tick = 0;
    let pipeCooldown = 0;
    let barrierWarnCooldown = 0;
    let shakeTimer = 0;
    let shakeIntensity = 0;
    let pendingUnlockBarrierX = null;
    let quizAnswered = false;
    const completedWorlds = new Set();
    try {
        const saved = window.localStorage.getItem("nq_completed_worlds");
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed))
                parsed.forEach((n) => completedWorlds.add(n));
        }
    }
    catch {
        // Abaikan jika storage tidak tersedia
    }
    let player;
    let qBlocks = [];
    let movingPlats = [];
    let enemies = [];
    let coinItems = [];
    let particles = [];
    let popups = [];
    const motes = Array.from({ length: 28 }, (_, i) => ({
        x: (i * 197) % VIEW_W,
        y: 40 + ((i * 83) % 340),
        r: 1.4 + (i % 3) * 0.9,
        speed: 0.25 + (i % 4) * 0.12,
        phase: i * 0.9,
    }));
    const bonusRoom = {
        active: false,
        pipe: null,
        coins: [],
        qBlock: null,
    };
    const usedPipes = new Set();
    const keys = { left: false, right: false, down: false };
    const triggerShake = (intensity = 5, duration = 10) => {
        shakeIntensity = Math.max(shakeIntensity, intensity);
        shakeTimer = Math.max(shakeTimer, duration);
    };
    // Bangun tombol pemilih 7 Pulau Nusantara secara dinamis
    const worldBtns = [];
    const renderWorldStrip = () => {
        worldStrip.innerHTML = "";
        worldBtns.length = 0;
        WORLDS.forEach((w, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "world-btn";
            if (idx === worldIdx)
                btn.classList.add("active");
            if (completedWorlds.has(idx))
                btn.classList.add("completed");
            btn.dataset.world = String(idx);
            btn.textContent = completedWorlds.has(idx) ? `✓ ${w.shortName}` : w.shortName;
            btn.addEventListener("click", () => {
                initWorld(idx, false);
                mode = "title";
                showOverlay(`WORLD ${world.code} · ${world.region.toUpperCase()}`, world.title, `${world.subtitle}<br/>Sundul <strong>blok ? emas</strong> untuk membuka <strong>Gerbang Segel</strong> dan lanjut bertualang!`, "Mulai Main ▶", false);
            });
            worldStrip.appendChild(btn);
            worldBtns.push(btn);
        });
    };
    const refreshWorldStrip = () => {
        worldBtns.forEach((btn, idx) => {
            btn.classList.toggle("active", idx === worldIdx);
            btn.classList.toggle("completed", completedWorlds.has(idx));
            btn.textContent = completedWorlds.has(idx) ? `✓ ${WORLDS[idx].shortName}` : WORLDS[idx].shortName;
        });
    };
    // Layar Penuh (Fullscreen) + Kunci Orientasi Miring (Landscape) otomatis di HP
    const isTouchMobile = () => ("ontouchstart" in window || navigator.maxTouchPoints > 0) && Math.min(window.innerWidth, window.innerHeight) <= 900;
    let rotateDismissed = false;
    const lockLandscape = async () => {
        try {
            const orient = screen.orientation;
            if (orient && typeof orient.lock === "function") {
                await orient.lock("landscape");
            }
        }
        catch {
            // Beberapa browser HP (seperti iOS Safari) tidak mendukung lock API
        }
    };
    const unlockOrientation = () => {
        try {
            if (screen.orientation && typeof screen.orientation.unlock === "function") {
                screen.orientation.unlock();
            }
        }
        catch {
            // Abaikan
        }
    };
    const updateRotatePrompt = () => {
        if (!rotatePrompt)
            return;
        const isPortrait = window.innerHeight > window.innerWidth;
        const shouldShow = isTouchMobile() && isPortrait && !rotateDismissed && !document.fullscreenElement;
        rotatePrompt.classList.toggle("hidden", !shouldShow);
    };
    const toggleFullscreen = async () => {
        try {
            if (!document.fullscreenElement) {
                await gameFrame.requestFullscreen();
                if (isTouchMobile())
                    await lockLandscape();
            }
            else {
                unlockOrientation();
                await document.exitFullscreen();
            }
        }
        catch {
            // Abaikan jika browser membatasi fullscreen
        }
    };
    enterLandscapeBtn?.addEventListener("click", async () => {
        rotateDismissed = true;
        rotatePrompt?.classList.add("hidden");
        try {
            if (!document.fullscreenElement)
                await gameFrame.requestFullscreen();
            await lockLandscape();
        }
        catch {
            // Jika ditolak browser, tetap sembunyikan prompt agar pemain bisa putar HP manual
        }
    });
    dismissRotateBtn?.addEventListener("click", () => {
        rotateDismissed = true;
        rotatePrompt?.classList.add("hidden");
    });
    window.addEventListener("resize", updateRotatePrompt);
    window.addEventListener("orientationchange", updateRotatePrompt);
    fullscreenBtn.addEventListener("click", () => void toggleFullscreen());
    fsFloatBtn.addEventListener("click", () => void toggleFullscreen());
    document.addEventListener("fullscreenchange", () => {
        const isFs = Boolean(document.fullscreenElement);
        fsFloatBtn.textContent = isFs ? "✕ Keluar Fullscreen" : "⛶ Layar Penuh";
        if (!isFs)
            unlockOrientation();
        updateRotatePrompt();
    });
    const updateHud = () => {
        const solved = qBlocks.filter((q) => q.used).length;
        hudWorld.textContent = bonusRoom.active ? `${world.code} (GUA)` : world.code;
        hudQuiz.textContent = `${solved}/${qBlocks.length}`;
        hudLives.textContent = String(lives);
        hudCoins.textContent = String(coins);
        hudScore.textContent = String(score);
    };
    const spawnBurst = (x, y, color, count = 14) => {
        for (let i = 0; i < count; i++) {
            const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
            const spd = 1.6 + Math.random() * 4.4;
            particles.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.6,
                r: 2 + Math.random() * 3.2,
                color,
                life: 0,
                maxLife: 24 + Math.random() * 16,
            });
        }
    };
    const spawnPopup = (x, y, text, color = "#fde047") => {
        popups.push({ x, y, text, color, life: 0 });
    };
    // Ambil blok '?' paling kiri yang belum dijawab sebagai gerbang aktif
    const getActiveGateBlock = () => {
        let earliest = null;
        for (const qb of qBlocks) {
            if (!qb.used && (!earliest || qb.x < earliest.x)) {
                earliest = qb;
            }
        }
        return earliest;
    };
    const initWorld = (idx, resetScore = false) => {
        worldIdx = idx;
        world = WORLDS[idx];
        if (resetScore) {
            lives = 3;
            coins = 0;
            score = 0;
            streak = 0;
        }
        bonusRoom.active = false;
        bonusRoom.pipe = null;
        usedPipes.clear();
        pendingUnlockBarrierX = null;
        refreshWorldStrip();
        player = {
            x: 70,
            y: 340,
            w: 32,
            h: 44,
            vx: 0,
            vy: 0,
            facing: 1,
            onGround: false,
            jumpsLeft: 2,
            invuln: 0,
            runFrame: 0,
            safeX: 70,
            safeY: 340,
            squashX: 1,
            squashY: 1,
        };
        // Ambil pertanyaan acak & bervariasi dari bank soal pulau ini!
        qBlocks = world.qBlocks.map((qb) => ({
            x: qb.x,
            y: qb.y,
            w: 42,
            h: 42,
            used: false,
            bumpY: 0,
            quiz: quizDeck.draw(world.regionKey),
        }));
        movingPlats = world.movingPlatforms.map((mp, i) => ({
            baseX: mp.x,
            baseY: mp.y,
            x: mp.x,
            y: mp.y,
            prevX: mp.x,
            prevY: mp.y,
            w: mp.w,
            h: mp.h,
            axis: mp.axis,
            range: mp.range,
            speed: mp.speed,
            phase: i * 1.4,
        }));
        enemies = world.enemies.map((e) => ({
            x: e.x,
            y: e.y,
            baseY: e.y,
            w: 36,
            h: 36,
            minX: e.minX,
            maxX: e.maxX,
            vx: e.speed,
            kind: e.kind,
            alive: true,
            frame: 0,
        }));
        coinItems = world.coins.map((c) => ({ x: c.x, y: c.y, collected: false }));
        particles = [];
        popups = [];
        cameraX = 0;
        pipeCooldown = 0;
        barrierWarnCooldown = 0;
        updateHud();
    };
    // Masuk ke Ruangan Rahasia Bawah Tanah lewat Terowongan
    const enterBonusRoom = (pipe, pipeIndex) => {
        sfx.pipe();
        usedPipes.add(pipeIndex);
        bonusRoom.active = true;
        bonusRoom.pipe = pipe;
        bonusRoom.coins = [
            { x: 240, y: 310, collected: false },
            { x: 290, y: 270, collected: false },
            { x: 340, y: 245, collected: false },
            { x: 390, y: 235, collected: false },
            { x: 440, y: 235, collected: false },
            { x: 490, y: 235, collected: false },
            { x: 540, y: 245, collected: false },
            { x: 590, y: 270, collected: false },
            { x: 640, y: 310, collected: false },
            { x: 390, y: 355, collected: false },
            { x: 440, y: 355, collected: false },
            { x: 490, y: 355, collected: false },
        ];
        bonusRoom.qBlock = {
            x: 420,
            y: 280,
            w: 44,
            h: 44,
            used: false,
            bumpY: 0,
            quiz: quizDeck.draw(world.regionKey),
        };
        player.x = 110;
        player.y = 140;
        player.vx = 0;
        player.vy = 0;
        cameraX = 0;
        pipeCooldown = 35;
        spawnBurst(126, 160, "#34d399", 22);
        spawnPopup(240, 140, "RUANG RAHASIA!", "#34d399");
        updateHud();
    };
    // Keluar dari Ruangan Rahasia kembali ke dunia utama
    const exitBonusRoom = () => {
        const p = bonusRoom.pipe;
        sfx.pipe();
        bonusRoom.active = false;
        bonusRoom.pipe = null;
        player.x = p ? p.exitX : 400;
        player.y = p ? p.exitY : 260;
        player.vx = 0;
        player.vy = -8;
        pipeCooldown = 40;
        spawnBurst(player.x + 16, player.y + 20, "#34d399", 22);
        spawnPopup(player.x + 16, player.y - 14, "KELUAR TEROWONGAN!", "#34d399");
        updateHud();
    };
    const showOverlay = (badge, title, desc, playText, showNext) => {
        overlayBadge.textContent = badge;
        overlayTitle.textContent = title;
        overlayDesc.innerHTML = desc;
        playBtn.textContent = playText;
        nextWorldBtn.classList.toggle("hidden", !showNext);
        gameOverlay.classList.remove("hidden");
    };
    const openQuizModal = (qb, isGateBlock) => {
        mode = "quiz";
        quizAnswered = false;
        shakeTimer = 0;
        shakeIntensity = 0;
        keys.left = false;
        keys.right = false;
        keys.down = false;
        if (isGateBlock) {
            pendingUnlockBarrierX = qb.x;
        }
        quizTopic.textContent = `${world.region} · ${qb.quiz.topic}`;
        const streakBonus = streak > 0 ? ` · Streak x${streak + 1}` : "";
        quizBonusText.textContent = `+${250 + streak * 50} SKOR & +1 ❤️${streakBonus}`;
        quizQuestion.textContent = qb.quiz.question;
        quizFeedback.classList.add("hidden");
        quizOptions.innerHTML = "";
        const handleChoice = (idx) => {
            if (quizAnswered)
                return;
            quizAnswered = true;
            const allBtns = quizOptions.querySelectorAll(".q-opt");
            allBtns.forEach((b, i) => {
                b.disabled = true;
                if (i === qb.quiz.correctIndex)
                    b.classList.add("correct");
                else if (i === idx)
                    b.classList.add("wrong");
            });
            const correct = idx === qb.quiz.correctIndex;
            if (correct) {
                const bonusPts = 250 + streak * 50;
                streak++;
                sfx.powerup();
                score += bonusPts;
                coins += 3;
                lives = Math.min(5, lives + 1);
                spawnBurst(qb.x + qb.w / 2, qb.y, "#fde047", 26);
                spawnPopup(qb.x + qb.w / 2, qb.y - 14, `+${bonusPts} & +1 ❤️`, "#34d399");
                quizFeedbackTitle.textContent =
                    streak > 1
                        ? `Hebat! Streak ${streak}x! +${bonusPts} Skor, +3 Koin & +1 Nyawa ❤️`
                        : `Tepat! +${bonusPts} Skor, +3 Koin & +1 Nyawa ❤️`;
                quizFeedbackTitle.style.color = "#34d399";
            }
            else {
                streak = 0;
                sfx.hurt();
                score += 50;
                quizFeedbackTitle.textContent = "Belum tepat, yuk ingat fakta budayanya! (+50 Skor)";
                quizFeedbackTitle.style.color = "#fb7185";
            }
            quizFactText.textContent = qb.quiz.fact;
            quizFeedback.classList.remove("hidden");
            updateHud();
        };
        qb.quiz.options.forEach((opt, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "q-opt";
            btn.dataset.choice = String(idx);
            btn.textContent = `${["A", "B", "C", "D"][idx]}. ${opt}`;
            btn.addEventListener("click", () => handleChoice(idx));
            quizOptions.appendChild(btn);
        });
        quizOverlay.classList.remove("hidden");
    };
    const closeQuizModal = () => {
        if (mode !== "quiz" || !quizAnswered)
            return;
        quizOverlay.classList.add("hidden");
        mode = "playing";
        if (pendingUnlockBarrierX !== null && !bonusRoom.active) {
            pendingUnlockBarrierX = null;
            sfx.unlock();
            spawnBurst(player.x + player.w / 2, player.y, "#34d399", 18);
            spawnPopup(player.x + player.w / 2, player.y - 18, "🔓 JALAN TERBUKA!", "#34d399");
        }
    };
    quizContinueBtn.addEventListener("click", closeQuizModal);
    const doJump = () => {
        if (mode !== "playing")
            return;
        if (player.jumpsLeft > 0) {
            player.vy = JUMP_FORCE;
            player.onGround = false;
            player.jumpsLeft--;
            player.squashX = 0.82;
            player.squashY = 1.2;
            sfx.jump();
            spawnBurst(player.x + player.w / 2, player.y + player.h, "#fde68a", 7);
        }
    };
    // Input Keyboard (termasuk pintasan A/B/C/D & 1/2/3/4 di kuis!)
    window.addEventListener("keydown", (e) => {
        if (mode === "quiz") {
            const map = {
                KeyA: 0, Digit1: 0,
                KeyB: 1, Digit2: 1,
                KeyC: 2, Digit3: 2,
                KeyD: 3, Digit4: 3,
            };
            if (!quizAnswered && e.code in map) {
                const targetBtn = quizOptions.querySelector(`.q-opt[data-choice="${map[e.code]}"]`);
                if (targetBtn)
                    targetBtn.click();
                return;
            }
            if (quizAnswered && (e.code === "Enter" || e.code === "Space")) {
                e.preventDefault();
                closeQuizModal();
            }
            return;
        }
        if (e.code === "ArrowLeft" || e.code === "KeyA")
            keys.left = true;
        if (e.code === "ArrowRight" || e.code === "KeyD")
            keys.right = true;
        if (e.code === "ArrowDown" || e.code === "KeyS") {
            if (mode === "playing")
                e.preventDefault();
            keys.down = true;
        }
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
            if (mode === "playing") {
                e.preventDefault();
                doJump();
            }
        }
    });
    window.addEventListener("keyup", (e) => {
        if (e.code === "ArrowLeft" || e.code === "KeyA")
            keys.left = false;
        if (e.code === "ArrowRight" || e.code === "KeyD")
            keys.right = false;
        if (e.code === "ArrowDown" || e.code === "KeyS")
            keys.down = false;
    });
    // Kontrol Sentuh HP / Tablet / Mouse (mendukung multi-touch: tahan jalan sambil lompat!)
    const bindHold = (btn, dir) => {
        const activePointers = new Set();
        const press = (e) => {
            e.preventDefault();
            activePointers.add(e.pointerId);
            keys[dir] = true;
            btn.classList.add("pressed");
            try {
                btn.setPointerCapture(e.pointerId);
            }
            catch {
                // Abaikan jika browser tidak mendukung pointer capture
            }
        };
        const release = (e) => {
            activePointers.delete(e.pointerId);
            if (activePointers.size === 0) {
                keys[dir] = false;
                btn.classList.remove("pressed");
            }
        };
        btn.addEventListener("pointerdown", press);
        btn.addEventListener("pointerup", release);
        btn.addEventListener("pointercancel", release);
        btn.addEventListener("lostpointercapture", release);
        btn.addEventListener("contextmenu", (e) => e.preventDefault());
    };
    bindHold(btnLeft, "left");
    bindHold(btnRight, "right");
    bindHold(btnDown, "down");
    btnJump.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        btnJump.classList.add("pressed");
        doJump();
    });
    const releaseJump = () => btnJump.classList.remove("pressed");
    btnJump.addEventListener("pointerup", releaseJump);
    btnJump.addEventListener("pointercancel", releaseJump);
    btnJump.addEventListener("pointerleave", releaseJump);
    btnJump.addEventListener("contextmenu", (e) => e.preventDefault());
    const overlap = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    const damagePlayer = (fellInPit = false) => {
        if (!fellInPit && player.invuln > 0)
            return;
        lives--;
        streak = 0;
        sfx.hurt();
        triggerShake(7, 14);
        updateHud();
        if (lives <= 0) {
            mode = "gameover";
            showOverlay(`WORLD ${world.code} · GAME OVER`, "Pendekar Kehabisan Nyawa!", `Skor akhir kamu: <strong>${score}</strong> dengan <strong>${coins}</strong> koin. Coba lagi dan jawab <strong>Kotak ?</strong> untuk nyawa bonus!`, "Main Lagi ↻", false);
            return;
        }
        if (fellInPit) {
            player.x = player.safeX;
            player.y = player.safeY - 40;
            player.vx = 0;
            player.vy = 0;
        }
        else {
            player.vy = -8;
            player.vx = -player.facing * 5;
        }
        player.invuln = 85;
        spawnBurst(player.x + player.w / 2, player.y + player.h / 2, "#f43f5e", 16);
    };
    const updateGame = () => {
        if (mode !== "playing")
            return;
        tick++;
        if (pipeCooldown > 0)
            pipeCooldown--;
        if (barrierWarnCooldown > 0)
            barrierWarnCooldown--;
        if (shakeTimer > 0) {
            shakeTimer--;
            if (shakeTimer === 0)
                shakeIntensity = 0;
        }
        // Kembalikan squash & stretch ke normal secara halus
        player.squashX += (1 - player.squashX) * 0.18;
        player.squashY += (1 - player.squashY) * 0.18;
        // Update platform bergerak di dunia utama
        if (!bonusRoom.active) {
            for (const mp of movingPlats) {
                mp.prevX = mp.x;
                mp.prevY = mp.y;
                mp.phase += mp.speed;
                if (mp.axis === "x")
                    mp.x = mp.baseX + Math.sin(mp.phase) * mp.range;
                else
                    mp.y = mp.baseY + Math.sin(mp.phase) * mp.range;
            }
        }
        // Gerak horizontal karakter
        if (keys.left) {
            player.vx = Math.max(-MAX_SPEED, player.vx - MOVE_ACCEL);
            player.facing = -1;
        }
        else if (keys.right) {
            player.vx = Math.min(MAX_SPEED, player.vx + MOVE_ACCEL);
            player.facing = 1;
        }
        else {
            player.vx *= FRICTION;
            if (Math.abs(player.vx) < 0.1)
                player.vx = 0;
        }
        if (Math.abs(player.vx) > 0.5 && player.onGround)
            player.runFrame += 0.24;
        else
            player.runFrame = 0;
        if (player.invuln > 0)
            player.invuln--;
        const solids = [];
        const maxWorldW = bonusRoom.active ? VIEW_W : world.width;
        if (bonusRoom.active) {
            solids.push({ x: 0, y: 416, w: VIEW_W, h: 80, kind: "ground" });
            solids.push({ x: 0, y: 0, w: 36, h: VIEW_H, kind: "brick" });
            solids.push({ x: VIEW_W - 36, y: 0, w: 36, h: VIEW_H, kind: "brick" });
            solids.push({ x: VIEW_W - 140, y: 340, w: 72, h: 76, exitPipe: true });
            if (bonusRoom.qBlock) {
                const qb = bonusRoom.qBlock;
                solids.push({ x: qb.x, y: qb.y, w: qb.w, h: qb.h, qBlock: qb });
            }
        }
        else {
            world.platforms.forEach((p) => solids.push({ x: p.x, y: p.y, w: p.w, h: p.h, kind: p.kind }));
            movingPlats.forEach((mp) => solids.push({ x: mp.x, y: mp.y, w: mp.w, h: mp.h, moving: mp }));
            qBlocks.forEach((qb) => solids.push({ x: qb.x, y: qb.y, w: qb.w, h: qb.h, qBlock: qb }));
            world.pipes.forEach((p, idx) => solids.push({ x: p.x, y: p.y, w: p.w, h: p.h, pipeIdx: idx }));
        }
        // Sumbu X
        player.x += player.vx;
        if (player.x < 0)
            player.x = 0;
        if (player.x + player.w > maxWorldW)
            player.x = maxWorldW - player.w;
        // BATAS TAK TERLIHAT KOTAK PERTANYAAN: mentok setelah beberapa langkah jika kotak '?' belum dijawab
        if (!bonusRoom.active) {
            const gateQb = getActiveGateBlock();
            if (gateQb) {
                const maxRightX = gateQb.x + GATE_OFFSET_X;
                if (player.x + player.w > maxRightX) {
                    player.x = maxRightX - player.w;
                    if (player.vx > 0)
                        player.vx = 0;
                    if (barrierWarnCooldown === 0) {
                        sfx.locked();
                        spawnPopup(player.x + player.w / 2, player.y - 18, "🔒 Jawab Kotak ? Dulu!", "#fde047");
                        barrierWarnCooldown = 48;
                    }
                }
            }
        }
        for (const s of solids) {
            if (overlap(player.x, player.y, player.w, player.h, s.x, s.y, s.w, s.h)) {
                if (player.vx > 0)
                    player.x = s.x - player.w;
                else if (player.vx < 0)
                    player.x = s.x + s.w;
                player.vx = 0;
            }
        }
        // Sumbu Y + Gravitasi
        const wasOnGround = player.onGround;
        player.vy = Math.min(14, player.vy + GRAVITY);
        player.y += player.vy;
        player.onGround = false;
        let standingPipeIdx = null;
        let standingExitPipe = false;
        for (const s of solids) {
            if (overlap(player.x, player.y, player.w, player.h, s.x, s.y, s.w, s.h)) {
                if (player.vy > 0) {
                    if (!wasOnGround && player.vy > 5) {
                        player.squashX = 1.18;
                        player.squashY = 0.84;
                    }
                    player.y = s.y - player.h;
                    player.vy = 0;
                    player.onGround = true;
                    player.jumpsLeft = 2;
                    if (s.moving) {
                        player.x += s.moving.x - s.moving.prevX;
                        player.y += s.moving.y - s.moving.prevY;
                    }
                    if (s.kind === "ground" && !bonusRoom.active) {
                        player.safeX = Math.max(40, player.x - 20);
                        player.safeY = s.y - player.h;
                    }
                    if (s.pipeIdx !== undefined)
                        standingPipeIdx = s.pipeIdx;
                    if (s.exitPipe)
                        standingExitPipe = true;
                }
                else if (player.vy < 0) {
                    player.y = s.y + s.h;
                    player.vy = 0;
                    // Sundul blok '?' dari bawah!
                    if (s.qBlock && !s.qBlock.used) {
                        const isGate = !bonusRoom.active && getActiveGateBlock() === s.qBlock;
                        s.qBlock.used = true;
                        s.qBlock.bumpY = -14;
                        sfx.bump();
                        openQuizModal(s.qBlock, isGate);
                        return;
                    }
                }
            }
        }
        // Masuk / Keluar Terowongan saat menekan S / ▼ di atas pipa
        if (keys.down && pipeCooldown === 0) {
            if (!bonusRoom.active && standingPipeIdx !== null) {
                const p = world.pipes[standingPipeIdx];
                if (p.enterable && !usedPipes.has(standingPipeIdx)) {
                    enterBonusRoom(p, standingPipeIdx);
                    return;
                }
            }
            else if (bonusRoom.active && standingExitPipe) {
                if (bonusRoom.qBlock && !bonusRoom.qBlock.used) {
                    if (barrierWarnCooldown === 0) {
                        sfx.locked();
                        spawnPopup(player.x, player.y - 16, "🔒 Jawab Kotak ? Gua Dulu!", "#fde047");
                        barrierWarnCooldown = 36;
                    }
                }
                else {
                    exitBonusRoom();
                    return;
                }
            }
        }
        // Animasi pantulan blok ?
        for (const qb of qBlocks)
            if (qb.bumpY < 0)
                qb.bumpY = Math.min(0, qb.bumpY + 1.4);
        if (bonusRoom.qBlock && bonusRoom.qBlock.bumpY < 0) {
            bonusRoom.qBlock.bumpY = Math.min(0, bonusRoom.qBlock.bumpY + 1.4);
        }
        // Ambil koin
        const activeCoins = bonusRoom.active ? bonusRoom.coins : coinItems;
        for (const c of activeCoins) {
            if (!c.collected && overlap(player.x, player.y, player.w, player.h, c.x - 12, c.y - 12, 24, 24)) {
                c.collected = true;
                coins++;
                score += 50;
                sfx.coin();
                spawnBurst(c.x, c.y, "#fde047", 8);
                spawnPopup(c.x, c.y - 10, "+50");
                updateHud();
            }
        }
        if (bonusRoom.active) {
            cameraX = 0;
            return;
        }
        // Batu Pegas / Trampolin
        for (const sp of world.springs) {
            if (overlap(player.x, player.y, player.w, player.h, sp.x, sp.y, 38, 18) && player.vy >= 0) {
                player.vy = SPRING_FORCE;
                player.onGround = false;
                player.jumpsLeft = 1;
                player.squashX = 0.78;
                player.squashY = 1.26;
                sfx.spring();
                spawnBurst(sp.x + 19, sp.y, "#38bdf8", 12);
                spawnPopup(sp.x + 19, sp.y - 10, "BOING!", "#38bdf8");
            }
        }
        // Duri / Bara Api Hazard
        for (const hz of world.hazards) {
            if (overlap(player.x + 4, player.y + 4, player.w - 8, player.h - 4, hz.x, hz.y, hz.w, 16)) {
                damagePlayer(false);
            }
        }
        // Jatuh ke jurang
        if (player.y > VIEW_H + 60)
            damagePlayer(true);
        // Musuh darat & musuh terbang
        for (const e of enemies) {
            if (!e.alive)
                continue;
            e.x += e.vx;
            e.frame += 0.14;
            if (e.x <= e.minX) {
                e.x = e.minX;
                e.vx = Math.abs(e.vx);
            }
            if (e.x + e.w >= e.maxX) {
                e.x = e.maxX - e.w;
                e.vx = -Math.abs(e.vx);
            }
            if (e.kind === "flyer") {
                e.y = e.baseY + Math.sin(e.frame * 0.55) * 34;
            }
            if (overlap(player.x, player.y, player.w, player.h, e.x, e.y, e.w, e.h)) {
                const isStomp = player.vy > 0 && player.y + player.h - player.vy <= e.y + 20;
                if (isStomp) {
                    e.alive = false;
                    player.vy = -10.5;
                    player.jumpsLeft = 1;
                    player.squashX = 1.15;
                    player.squashY = 0.85;
                    const pts = e.kind === "flyer" ? 150 : 100;
                    score += pts;
                    sfx.stomp();
                    triggerShake(4, 7);
                    spawnBurst(e.x + e.w / 2, e.y + e.h / 2, world.enemyColor, 18);
                    spawnPopup(e.x + e.w / 2, e.y - 8, `+${pts}`, "#38bdf8");
                    updateHud();
                }
                else {
                    damagePlayer(false);
                }
            }
        }
        // Capai bendera finish!
        if (player.x + player.w >= world.flagX) {
            mode = "won";
            score += 500;
            completedWorlds.add(worldIdx);
            try {
                window.localStorage.setItem("nq_completed_worlds", JSON.stringify([...completedWorlds]));
            }
            catch {
                // Abaikan
            }
            refreshWorldStrip();
            sfx.win();
            updateHud();
            spawnBurst(world.flagX, 240, "#fde047", 36);
            spawnBurst(world.flagX + 20, 210, "#ef4444", 24);
            const hasNext = worldIdx < WORLDS.length - 1;
            showOverlay(`WORLD ${world.code} SELESAI! 🏆`, `${world.region} Berhasil Ditaklukkan!`, `Bonus finish +500! Total skor: <strong>${score}</strong> &bull; Koin: <strong>${coins}</strong> &bull; Pulau ditaklukkan: <strong>${completedWorlds.size}/${WORLDS.length}</strong>.`, "Main Lagi Pulau Ini", hasNext);
        }
        // Kamera mengikuti karakter halus (tetap menjaga kotak '?' belum dijawab terlihat di layar)
        const activeGate = getActiveGateBlock();
        const maxCam = activeGate
            ? Math.min(world.width - VIEW_W, Math.max(0, activeGate.x - 160))
            : world.width - VIEW_W;
        const targetCam = Math.max(0, Math.min(maxCam, player.x - VIEW_W * 0.35));
        cameraX += (targetCam - cameraX) * 0.12;
    };
    // =========================================================================
    // FUNGSI RENDER 3D (2.5D EXTRUDED DEPTH, LIGHTING, PARALLAX LANDMARKS)
    // =========================================================================
    // Gambar kotak 3D dengan sisi atas (top) & sisi kanan (side)
    const draw3DBox = (x, y, w, h, frontColor, topColor, sideColor, dx = D3X, dy = D3Y) => {
        // Sisi atas 3D
        ctx.fillStyle = topColor;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + dx, y + dy);
        ctx.lineTo(x + w + dx, y + dy);
        ctx.lineTo(x + w, y);
        ctx.closePath();
        ctx.fill();
        // Sisi kanan 3D
        ctx.fillStyle = sideColor;
        ctx.beginPath();
        ctx.moveTo(x + w, y);
        ctx.lineTo(x + w + dx, y + dy);
        ctx.lineTo(x + w + dx, y + h + dy);
        ctx.lineTo(x + w, y + h);
        ctx.closePath();
        ctx.fill();
        // Sisi depan
        ctx.fillStyle = frontColor;
        ctx.fillRect(x, y, w, h);
        // Highlight sudut bevel atas-kiri
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.stroke();
    };
    // Gambar siluet ikon budaya tiap pulau di layer parallax
    const drawLandmark = (kind, lx, baseY, color) => {
        ctx.save();
        ctx.fillStyle = color;
        if (kind === "gadang") {
            // Rumah Gadang beratap gonjong melengkung
            ctx.fillRect(lx - 42, baseY - 38, 84, 38);
            ctx.beginPath();
            ctx.moveTo(lx - 64, baseY - 38);
            ctx.quadraticCurveTo(lx - 30, baseY - 46, lx - 48, baseY - 84);
            ctx.quadraticCurveTo(lx - 18, baseY - 56, lx, baseY - 76);
            ctx.quadraticCurveTo(lx + 18, baseY - 56, lx + 48, baseY - 84);
            ctx.quadraticCurveTo(lx + 30, baseY - 46, lx + 64, baseY - 38);
            ctx.closePath();
            ctx.fill();
        }
        else if (kind === "candi") {
            // Candi Prambanan bertingkat menjulang
            ctx.fillRect(lx - 44, baseY - 26, 88, 26);
            ctx.fillRect(lx - 32, baseY - 54, 64, 28);
            ctx.fillRect(lx - 20, baseY - 84, 40, 30);
            ctx.beginPath();
            ctx.moveTo(lx - 16, baseY - 84);
            ctx.lineTo(lx, baseY - 122);
            ctx.lineTo(lx + 16, baseY - 84);
            ctx.closePath();
            ctx.fill();
            // Candi perwara kiri & kanan
            ctx.beginPath();
            ctx.moveTo(lx - 58, baseY - 20);
            ctx.lineTo(lx - 48, baseY - 62);
            ctx.lineTo(lx - 38, baseY - 20);
            ctx.moveTo(lx + 38, baseY - 20);
            ctx.lineTo(lx + 48, baseY - 62);
            ctx.lineTo(lx + 58, baseY - 20);
            ctx.fill();
        }
        else if (kind === "betang") {
            // Rumah Betang panjang berpanggung + pohon rimba
            ctx.fillRect(lx - 76, baseY - 54, 152, 26);
            ctx.beginPath();
            ctx.moveTo(lx - 86, baseY - 54);
            ctx.lineTo(lx - 70, baseY - 78);
            ctx.lineTo(lx + 70, baseY - 78);
            ctx.lineTo(lx + 86, baseY - 54);
            ctx.closePath();
            ctx.fill();
            for (let px = -66; px <= 66; px += 22) {
                ctx.fillRect(lx + px, baseY - 28, 6, 28);
            }
        }
        else if (kind === "tongkonan") {
            // Rumah Tongkonan atap perahu melengkung tinggi
            ctx.fillRect(lx - 30, baseY - 36, 60, 36);
            ctx.beginPath();
            ctx.moveTo(lx - 66, baseY - 78);
            ctx.quadraticCurveTo(lx, baseY - 40, lx + 66, baseY - 78);
            ctx.lineTo(lx + 42, baseY - 34);
            ctx.lineTo(lx - 42, baseY - 34);
            ctx.closePath();
            ctx.fill();
        }
        else if (kind === "pura") {
            // Candi Bentar (gerbang terbelah) & Meru Bali
            ctx.beginPath();
            ctx.moveTo(lx - 54, baseY);
            ctx.lineTo(lx - 54, baseY - 22);
            ctx.lineTo(lx - 30, baseY - 90);
            ctx.lineTo(lx - 14, baseY - 90);
            ctx.lineTo(lx - 14, baseY);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(lx + 14, baseY);
            ctx.lineTo(lx + 14, baseY - 90);
            ctx.lineTo(lx + 30, baseY - 90);
            ctx.lineTo(lx + 54, baseY - 22);
            ctx.lineTo(lx + 54, baseY);
            ctx.closePath();
            ctx.fill();
        }
        else if (kind === "benteng") {
            // Benteng Rempah Maluku dengan menara
            ctx.fillRect(lx - 64, baseY - 46, 128, 46);
            for (let bx = -64; bx <= 50; bx += 22) {
                ctx.fillRect(lx + bx, baseY - 58, 12, 12);
            }
            ctx.fillRect(lx - 16, baseY - 82, 32, 36);
            ctx.fillRect(lx - 2, baseY - 102, 4, 20);
        }
        else {
            // Rumah Honai Papua bundar + puncak salju
            ctx.fillRect(lx - 28, baseY - 32, 56, 32);
            ctx.beginPath();
            ctx.arc(lx, baseY - 32, 34, Math.PI, 0);
            ctx.fill();
            ctx.fillRect(lx + 42, baseY - 24, 40, 24);
            ctx.beginPath();
            ctx.arc(lx + 62, baseY - 24, 24, Math.PI, 0);
            ctx.fill();
        }
        ctx.restore();
    };
    // Gambar Pipa / Terowongan 3D Silindris
    const drawPipe = (x, y, w, h, hintText) => {
        // Bayangan jatuh di tanah
        ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
        ctx.beginPath();
        ctx.ellipse(x + w / 2 + 8, y + h, w * 0.58, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Badan silinder 3D dengan gradien horizontal
        const bodyGrad = ctx.createLinearGradient(x + 6, 0, x + w - 6, 0);
        bodyGrad.addColorStop(0, "#064e3b");
        bodyGrad.addColorStop(0.28, "#34d399");
        bodyGrad.addColorStop(0.55, "#10b981");
        bodyGrad.addColorStop(1, "#022c22");
        ctx.fillStyle = bodyGrad;
        ctx.fillRect(x + 6, y + 18, w - 12, h - 18);
        // Bibir atas pipa silinder 3D
        const rimGrad = ctx.createLinearGradient(x, 0, x + w, 0);
        rimGrad.addColorStop(0, "#047857");
        rimGrad.addColorStop(0.26, "#6ee7b7");
        rimGrad.addColorStop(0.58, "#10b981");
        rimGrad.addColorStop(1, "#022c22");
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.roundRect(x, y, w, 20, 6);
        ctx.fill();
        ctx.strokeStyle = "#064e3b";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Mulut lubang 3D elips di bagian atas pipa
        ctx.fillStyle = "#021f18";
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + 4, w * 0.44, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#a7f3d0";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (hintText) {
            const bob = Math.sin(tick * 0.12) * 4;
            ctx.fillStyle = "rgba(2, 44, 34, 0.82)";
            ctx.beginPath();
            ctx.roundRect(x + w / 2 - 52, y - 30 + bob, 104, 20, 99);
            ctx.fill();
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = "#6ee7b7";
            ctx.font = "700 11px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(hintText, x + w / 2, y - 20 + bob);
        }
    };
    // Gambar Kotak Pertanyaan '?' 3D Emas
    const drawQBlock = (qb, isGateTarget = false) => {
        const by = qb.y + qb.bumpY;
        // Aura cahaya 3D untuk kotak yang belum dibuka
        if (!qb.used) {
            const pulse = 0.28 + Math.sin(tick * 0.1) * 0.14;
            const glow = ctx.createRadialGradient(qb.x + qb.w / 2, by + qb.h / 2, 6, qb.x + qb.w / 2, by + qb.h / 2, 40);
            glow.addColorStop(0, `rgba(250, 204, 21, ${pulse + 0.18})`);
            glow.addColorStop(1, "rgba(250, 204, 21, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(qb.x + qb.w / 2, by + qb.h / 2, 40, 0, Math.PI * 2);
            ctx.fill();
        }
        // Bayangan jatuh lembut di bawah kotak
        ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        ctx.fillRect(qb.x + 5, by + qb.h + 3, qb.w, 5);
        const frontGrad = ctx.createLinearGradient(qb.x, by, qb.x, by + qb.h);
        if (qb.used) {
            frontGrad.addColorStop(0, "#64748b");
            frontGrad.addColorStop(1, "#334155");
        }
        else {
            frontGrad.addColorStop(0, "#fde047");
            frontGrad.addColorStop(0.45, "#f59e0b");
            frontGrad.addColorStop(1, "#b45309");
        }
        draw3DBox(qb.x, by, qb.w, qb.h, frontGrad, qb.used ? "#94a3b8" : "#fef08a", qb.used ? "#1e293b" : "#92400e", 9, -7);
        // Bingkai dalam + paku sudut 3D
        ctx.strokeStyle = qb.used ? "rgba(15,23,42,0.45)" : "rgba(254, 249, 195, 0.7)";
        ctx.lineWidth = 1.6;
        ctx.strokeRect(qb.x + 3, by + 3, qb.w - 6, qb.h - 6);
        const rivetColor = qb.used ? "#1e293b" : "#78350f";
        ctx.fillStyle = rivetColor;
        [
            [6, 6],
            [qb.w - 6, 6],
            [6, qb.h - 6],
            [qb.w - 6, qb.h - 6],
        ].forEach(([rx, ry]) => {
            ctx.beginPath();
            ctx.arc(qb.x + rx, by + ry, 2, 0, Math.PI * 2);
            ctx.fill();
        });
        // Tanda '?' atau '✓' dengan bayangan emboss
        ctx.font = "800 23px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillText(qb.used ? "✓" : "?", qb.x + qb.w / 2 + 1.5, by + qb.h / 2 + 2.5);
        ctx.fillStyle = qb.used ? "#cbd5e1" : "#1c1917";
        ctx.fillText(qb.used ? "✓" : "?", qb.x + qb.w / 2, by + qb.h / 2 + 1);
        // Penunjuk melayang di atas kotak '?' yang mengunci jalan
        if (isGateTarget && !qb.used) {
            const bob = Math.sin(tick * 0.14) * 5;
            ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
            ctx.beginPath();
            ctx.roundRect(qb.x + qb.w / 2 - 46, by - 36 + bob, 92, 20, 99);
            ctx.fill();
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = "#fde047";
            ctx.font = "800 10px 'JetBrains Mono', monospace";
            ctx.fillText("▼ SUNDUL ?", qb.x + qb.w / 2, by - 26 + bob);
        }
    };
    // Cari permukaan di bawah entitas untuk menggambar bayangan jatuh 3D
    const findGroundBelow = (cx, bottomY) => {
        let bestY = null;
        if (bonusRoom.active) {
            if (bottomY <= 416)
                return 416;
            return null;
        }
        for (const p of world.platforms) {
            if (cx >= p.x && cx <= p.x + p.w && p.y >= bottomY - 4) {
                if (bestY === null || p.y < bestY)
                    bestY = p.y;
            }
        }
        for (const mp of movingPlats) {
            if (cx >= mp.x && cx <= mp.x + mp.w && mp.y >= bottomY - 4) {
                if (bestY === null || mp.y < bestY)
                    bestY = mp.y;
            }
        }
        return bestY;
    };
    const renderGame = () => {
        ctx.save();
        if (mode === "playing" && shakeTimer > 0) {
            const sx = (Math.random() - 0.5) * shakeIntensity * 2;
            const sy = (Math.random() - 0.5) * shakeIntensity * 2;
            ctx.translate(sx, sy);
        }
        if (bonusRoom.active) {
            // Latar Gua Rahasia Bawah Tanah 3D
            const cave = ctx.createLinearGradient(0, 0, 0, VIEW_H);
            cave.addColorStop(0, "#040814");
            cave.addColorStop(0.6, "#0c172b");
            cave.addColorStop(1, "#09202e");
            ctx.fillStyle = cave;
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
            // Kristal bercahaya di latar gua
            for (let i = 0; i < 6; i++) {
                const cx = 130 + i * 145;
                const glow = ctx.createRadialGradient(cx, 120, 4, cx, 120, 65);
                glow.addColorStop(0, "rgba(52, 211, 153, 0.18)");
                glow.addColorStop(1, "rgba(52, 211, 153, 0)");
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(cx, 120, 65, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = "rgba(110, 231, 183, 0.25)";
            ctx.font = "800 24px 'Cinzel', serif";
            ctx.textAlign = "center";
            ctx.fillText("RUANG HARTA RAHASIA NUSANTARA", VIEW_W / 2, 70);
            // Dinding & lantai 3D gua
            draw3DBox(0, 0, 36, VIEW_H, "#1e293b", "#334155", "#0f172a", 8, 0);
            draw3DBox(VIEW_W - 36, 0, 36, VIEW_H, "#1e293b", "#334155", "#0f172a", 0, 0);
            draw3DBox(0, 416, VIEW_W, 80, "#1e293b", "#34d399", "#0f172a", 0, -9);
            const exitHint = bonusRoom.qBlock && !bonusRoom.qBlock.used ? "🔒 JAWAB ? DULU" : "▼ KELUAR (S)";
            drawPipe(VIEW_W - 140, 340, 72, 76, exitHint);
            if (bonusRoom.qBlock)
                drawQBlock(bonusRoom.qBlock, !bonusRoom.qBlock.used);
        }
        else {
            // 1. Langit gradien 3-stop & Matahari / Bulan 3D
            const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
            sky.addColorStop(0, world.skyTop);
            sky.addColorStop(0.58, world.skyMid);
            sky.addColorStop(1, world.skyBottom);
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
            // Bintang berkelip di langit atas
            for (let i = 0; i < 24; i++) {
                const sx = ((i * 173 - cameraX * 0.04) % VIEW_W + VIEW_W) % VIEW_W;
                const sy = 18 + ((i * 41) % 130);
                const alpha = 0.25 + Math.abs(Math.sin(tick * 0.03 + i)) * 0.55;
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                ctx.beginPath();
                ctx.arc(sx, sy, i % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
                ctx.fill();
            }
            // Matahari/Bulan bercahaya + sinar halus
            const sunX = 760 - (cameraX * 0.03) % 240;
            const sunY = 104;
            const halo = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 130);
            halo.addColorStop(0, world.sunColor);
            halo.addColorStop(0.35, "rgba(255, 255, 255, 0.16)");
            halo.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = world.sunColor;
            ctx.beginPath();
            ctx.arc(sunX, sunY, 28, 0, Math.PI * 2);
            ctx.fill();
            // Awan berlapis 3D
            for (let i = 0; i < 6; i++) {
                const cx = (((i * 250 - cameraX * 0.14) % (VIEW_W + 240)) + (VIEW_W + 240)) % (VIEW_W + 240) - 120;
                const cy = 58 + (i % 3) * 34;
                ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
                ctx.beginPath();
                ctx.roundRect(cx, cy, 120, 24, 14);
                ctx.fill();
                ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
                ctx.beginPath();
                ctx.roundRect(cx + 16, cy - 10, 76, 20, 12);
                ctx.fill();
            }
            // Layer Parallax 1: Pegunungan jauh (3D sisi terang & gelap)
            for (let i = -1; i < 6; i++) {
                const mx = i * 280 - ((cameraX * 0.16) % 280);
                const peakH = 170 + (Math.abs(i) % 2) * 45;
                ctx.fillStyle = world.mountainFar;
                ctx.beginPath();
                ctx.moveTo(mx - 170, 420);
                ctx.lineTo(mx, 420 - peakH);
                ctx.lineTo(mx + 170, 420);
                ctx.closePath();
                ctx.fill();
                // Sisi bayangan pegunungan untuk efek 3D
                ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
                ctx.beginPath();
                ctx.moveTo(mx, 420 - peakH);
                ctx.lineTo(mx + 170, 420);
                ctx.lineTo(mx + 18, 420);
                ctx.closePath();
                ctx.fill();
            }
            // Layer Parallax 2: Pegunungan tengah & Landmark khas Pulau!
            for (let i = -1; i < 5; i++) {
                const lx = i * 360 - ((cameraX * 0.28) % 360) + 120;
                drawLandmark(world.landmark, lx, 412, world.mountainNear);
            }
            // Layer Parallax 3: Perbukitan depan
            ctx.fillStyle = world.hillColor;
            for (let i = -1; i < 6; i++) {
                const hx = i * 310 - ((cameraX * 0.42) % 310);
                ctx.beginPath();
                ctx.arc(hx, 450, 165, Math.PI, 0);
                ctx.fill();
            }
            // Partikel kunang-kunang / cahaya atmosferik
            for (const m of motes) {
                const mx = ((m.x - cameraX * 0.55 + tick * m.speed) % VIEW_W + VIEW_W) % VIEW_W;
                const my = m.y + Math.sin(tick * 0.04 + m.phase) * 14;
                ctx.fillStyle = world.ambientColor;
                ctx.globalAlpha = 0.22 + Math.abs(Math.sin(tick * 0.05 + m.phase)) * 0.4;
                ctx.beginPath();
                ctx.arc(mx, my, m.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }
        ctx.save();
        ctx.translate(-Math.round(cameraX), 0);
        if (!bonusRoom.active) {
            // Platform statis 3D
            for (const p of world.platforms) {
                if (p.x + p.w < cameraX - 80 || p.x > cameraX + VIEW_W + 80)
                    continue;
                if (p.kind === "ground") {
                    const bodyGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
                    bodyGrad.addColorStop(0, world.groundBody);
                    bodyGrad.addColorStop(1, world.groundSide);
                    draw3DBox(p.x, p.y, p.w, p.h, bodyGrad, world.groundTopLight, world.groundSide, D3X, D3Y);
                    // Lapisan rumput/permukaan depan tebal 3D
                    ctx.fillStyle = world.groundTop;
                    ctx.fillRect(p.x, p.y, p.w, 13);
                    ctx.fillStyle = "rgba(0,0,0,0.22)";
                    ctx.fillRect(p.x, p.y + 13, p.w, 4);
                    // Tekstur batu/tanah 3D
                    ctx.fillStyle = "rgba(255,255,255,0.06)";
                    for (let tx = p.x + 14; tx < p.x + p.w - 20; tx += 44) {
                        ctx.fillRect(tx, p.y + 24, 18, 9);
                        ctx.fillRect(tx + 16, p.y + 42, 14, 8);
                    }
                }
                else {
                    const bGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
                    bGrad.addColorStop(0, world.brickColor);
                    bGrad.addColorStop(1, world.brickSide);
                    // Bayangan jatuh halus di bawah platform melayang
                    ctx.fillStyle = "rgba(0,0,0,0.26)";
                    ctx.fillRect(p.x + 6, p.y + p.h + 2, p.w, 5);
                    draw3DBox(p.x, p.y, p.w, p.h, bGrad, "rgba(255,255,255,0.28)", world.brickSide, 9, -7);
                    // Overlay warna atas sesuai bata
                    ctx.fillStyle = world.brickColor;
                    ctx.globalAlpha = 0.72;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x + 9, p.y - 7);
                    ctx.lineTo(p.x + p.w + 9, p.y - 7);
                    ctx.lineTo(p.x + p.w, p.y);
                    ctx.closePath();
                    ctx.fill();
                    ctx.globalAlpha = 1;
                    // Garis susunan bata 3D
                    ctx.strokeStyle = "rgba(0,0,0,0.28)";
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y + p.h / 2);
                    ctx.lineTo(p.x + p.w, p.y + p.h / 2);
                    for (let bx = p.x + 32; bx < p.x + p.w; bx += 32) {
                        ctx.moveTo(bx, p.y);
                        ctx.lineTo(bx, p.y + p.h / 2);
                        ctx.moveTo(bx - 16, p.y + p.h / 2);
                        ctx.lineTo(bx - 16, p.y + p.h);
                    }
                    ctx.stroke();
                }
            }
            // Platform bergerak 3D (hover crystal)
            for (const mp of movingPlats) {
                const glow = ctx.createRadialGradient(mp.x + mp.w / 2, mp.y + mp.h + 6, 4, mp.x + mp.w / 2, mp.y + mp.h + 6, 36);
                glow.addColorStop(0, "rgba(56, 189, 248, 0.55)");
                glow.addColorStop(1, "rgba(56, 189, 248, 0)");
                ctx.fillStyle = glow;
                ctx.fillRect(mp.x, mp.y + mp.h - 4, mp.w, 26);
                const mpGrad = ctx.createLinearGradient(0, mp.y, 0, mp.y + mp.h);
                mpGrad.addColorStop(0, "#0ea5e9");
                mpGrad.addColorStop(1, "#0369a1");
                draw3DBox(mp.x, mp.y, mp.w, mp.h, mpGrad, "#7dd3fc", "#0c4a6e", 8, -6);
            }
            // Batu Pegas / Trampolin 3D
            for (const sp of world.springs) {
                // Kumparan pegas 3D
                ctx.strokeStyle = "#f59e0b";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(sp.x + 8, sp.y + 18);
                ctx.lineTo(sp.x + 30, sp.y + 14);
                ctx.lineTo(sp.x + 8, sp.y + 10);
                ctx.lineTo(sp.x + 30, sp.y + 7);
                ctx.stroke();
                draw3DBox(sp.x, sp.y, 38, 8, "#0284c7", "#7dd3fc", "#075985", 6, -5);
            }
            // Duri / Bara Api Hazard 3D (faceted crystal spikes)
            for (const hz of world.hazards) {
                for (let sx = hz.x; sx < hz.x + hz.w; sx += 16) {
                    // Sisi kiri terang
                    ctx.fillStyle = "#fb7185";
                    ctx.beginPath();
                    ctx.moveTo(sx, hz.y + 16);
                    ctx.lineTo(sx + 8, hz.y - 2);
                    ctx.lineTo(sx + 8, hz.y + 16);
                    ctx.closePath();
                    ctx.fill();
                    // Sisi kanan gelap 3D
                    ctx.fillStyle = "#be123c";
                    ctx.beginPath();
                    ctx.moveTo(sx + 8, hz.y + 16);
                    ctx.lineTo(sx + 8, hz.y - 2);
                    ctx.lineTo(sx + 16, hz.y + 16);
                    ctx.closePath();
                    ctx.fill();
                }
            }
            // Terowongan / Warp Pipes 3D
            world.pipes.forEach((p, idx) => {
                const canEnter = p.enterable && !usedPipes.has(idx);
                drawPipe(p.x, p.y, p.w, p.h, canEnter ? "▼ MASUK (S)" : undefined);
            });
            // Blok '?' 3D
            const activeGate = getActiveGateBlock();
            qBlocks.forEach((qb) => drawQBlock(qb, qb === activeGate));
            // Tiang Bendera Finish Merah Putih 3D + Podium Batu 3D
            draw3DBox(world.flagX - 18, 396, 46, 20, "#475569", "#94a3b8", "#1e293b", 10, -7);
            const poleGrad = ctx.createLinearGradient(world.flagX, 0, world.flagX + 10, 0);
            poleGrad.addColorStop(0, "#94a3b8");
            poleGrad.addColorStop(0.4, "#ffffff");
            poleGrad.addColorStop(1, "#475569");
            ctx.fillStyle = poleGrad;
            ctx.fillRect(world.flagX, 174, 10, 224);
            // Bola emas puncak tiang 3D
            const orbGrad = ctx.createRadialGradient(world.flagX + 2, 166, 2, world.flagX + 5, 170, 11);
            orbGrad.addColorStop(0, "#fef9c3");
            orbGrad.addColorStop(0.5, "#facc15");
            orbGrad.addColorStop(1, "#b45309");
            ctx.fillStyle = orbGrad;
            ctx.beginPath();
            ctx.arc(world.flagX + 5, 170, 11, 0, Math.PI * 2);
            ctx.fill();
            // Kain bendera Merah Putih berkibar bergelombang 3D
            const segs = 12;
            const flagW = 68;
            for (let i = 0; i < segs; i++) {
                const fx = world.flagX + 10 + (i * flagW) / segs;
                const sw = flagW / segs + 1;
                const wy = Math.sin(tick * 0.14 - i * 0.55) * 4.5;
                const shade = Math.cos(tick * 0.14 - i * 0.55);
                ctx.fillStyle = shade > 0 ? "#ef4444" : "#dc2626";
                ctx.fillRect(fx, 180 + wy, sw, 19);
                ctx.fillStyle = shade > 0 ? "#ffffff" : "#e2e8f0";
                ctx.fillRect(fx, 199 + wy, sw, 19);
            }
            // Musuh Darat & Musuh Terbang 3D
            for (const e of enemies) {
                if (!e.alive)
                    continue;
                const hop = e.kind === "walker" ? Math.abs(Math.sin(e.frame)) * 3.5 : 0;
                // Bayangan jatuh musuh di tanah
                const eg = findGroundBelow(e.x + e.w / 2, e.y + e.h);
                if (eg !== null) {
                    const dist = Math.max(0, eg - (e.y + e.h));
                    const scale = Math.max(0.3, 1 - dist / 220);
                    ctx.fillStyle = `rgba(0,0,0,${0.32 * scale})`;
                    ctx.beginPath();
                    ctx.ellipse(e.x + e.w / 2, eg + 1, 16 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                if (e.kind === "flyer") {
                    const flap = Math.sin(e.frame * 1.4) * 11;
                    ctx.strokeStyle = "#fde68a";
                    ctx.lineWidth = 4;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(e.x + 2, e.y + 14);
                    ctx.quadraticCurveTo(e.x - 10, e.y + 2 + flap, e.x - 18, e.y + 8 + flap);
                    ctx.moveTo(e.x + e.w - 2, e.y + 14);
                    ctx.quadraticCurveTo(e.x + e.w + 10, e.y + 2 + flap, e.x + e.w + 18, e.y + 8 + flap);
                    ctx.stroke();
                }
                // Badan 3D radial shading
                const eGrad = ctx.createRadialGradient(e.x + 11, e.y + 10 - hop, 3, e.x + e.w / 2, e.y + e.h / 2 - hop, 24);
                eGrad.addColorStop(0, e.kind === "flyer" ? "#fdba74" : "#fda4af");
                eGrad.addColorStop(0.45, e.kind === "flyer" ? "#f97316" : world.enemyColor);
                eGrad.addColorStop(1, "#450a0a");
                ctx.fillStyle = eGrad;
                ctx.beginPath();
                ctx.roundRect(e.x, e.y - hop, e.w, e.h, 12);
                ctx.fill();
                // Mata & alis garang
                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(e.x + 11, e.y + 14 - hop, 4.5, 0, Math.PI * 2);
                ctx.arc(e.x + 25, e.y + 14 - hop, 4.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#090d16";
                const look = e.vx >= 0 ? 1.5 : -1.5;
                ctx.beginPath();
                ctx.arc(e.x + 11 + look, e.y + 14 - hop, 2.2, 0, Math.PI * 2);
                ctx.arc(e.x + 25 + look, e.y + 14 - hop, 2.2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        // Koin Emas 3D berputar (dengan ketebalan pinggir!)
        const activeCoins = bonusRoom.active ? bonusRoom.coins : coinItems;
        for (const c of activeCoins) {
            if (c.collected)
                continue;
            const angle = tick * 0.09 + c.x * 0.02;
            const spinW = Math.max(3, Math.abs(Math.cos(angle)) * 11);
            const cy = c.y + Math.sin(tick * 0.08 + c.x) * 3.5;
            // Sisi tebal koin 3D
            ctx.fillStyle = "#b45309";
            ctx.beginPath();
            ctx.ellipse(c.x + 2.5, cy, spinW, 11.5, 0, 0, Math.PI * 2);
            ctx.fill();
            // Muka koin emas 3D
            const cGrad = ctx.createRadialGradient(c.x - 2, cy - 3, 1, c.x, cy, 12);
            cGrad.addColorStop(0, "#fef9c3");
            cGrad.addColorStop(0.55, "#facc15");
            cGrad.addColorStop(1, "#ca8a04");
            ctx.fillStyle = cGrad;
            ctx.beginPath();
            ctx.ellipse(c.x, cy, spinW, 11.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#fef08a";
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }
        // Bayangan jatuh 3D Karakter Pendekar di permukaan bawah
        const pGround = findGroundBelow(player.x + player.w / 2, player.y + player.h);
        if (pGround !== null) {
            const dist = Math.max(0, pGround - (player.y + player.h));
            const scale = Math.max(0.25, 1 - dist / 240);
            ctx.fillStyle = `rgba(0, 0, 0, ${0.38 * scale})`;
            ctx.beginPath();
            ctx.ellipse(player.x + player.w / 2, pGround + 1, 17 * scale, 5 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // Karakter Pendekar Nusantara 3D (dengan squash & stretch + shading)
        if (!(player.invuln > 0 && Math.floor(player.invuln / 4) % 2 === 0)) {
            ctx.save();
            ctx.translate(player.x + player.w / 2, player.y + player.h);
            ctx.scale(player.facing * player.squashX, player.squashY);
            ctx.translate(0, -player.h / 2);
            // Jubah berkibar 3D
            const capeGrad = ctx.createLinearGradient(-24, -4, -4, 16);
            capeGrad.addColorStop(0, "#f97316");
            capeGrad.addColorStop(1, "#9a3412");
            ctx.fillStyle = capeGrad;
            const capeWave = Math.sin(tick * 0.2) * 2.5;
            ctx.beginPath();
            ctx.moveTo(-6, -5);
            ctx.lineTo(-24 - Math.abs(player.vx) * 1.1, 14 + capeWave);
            ctx.lineTo(-4, 14);
            ctx.closePath();
            ctx.fill();
            // Kaki dengan ayunan lari
            const legSwing = Math.sin(player.runFrame) * 6;
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.roundRect(-9 + legSwing, 12, 7, 10, 3);
            ctx.roundRect(2 - legSwing, 12, 7, 10, 3);
            ctx.fill();
            // Badan pendekar bersabuk emas 3D
            const torsoGrad = ctx.createLinearGradient(-12, -6, 12, 14);
            torsoGrad.addColorStop(0, "#334155");
            torsoGrad.addColorStop(0.5, "#1e293b");
            torsoGrad.addColorStop(1, "#0f172a");
            ctx.fillStyle = torsoGrad;
            ctx.beginPath();
            ctx.roundRect(-12, -6, 24, 20, 6);
            ctx.fill();
            ctx.strokeStyle = "#f59e0b";
            ctx.lineWidth = 2;
            ctx.stroke();
            // Sabuk emas
            ctx.fillStyle = "#facc15";
            ctx.fillRect(-11, 6, 22, 3.5);
            // Kepala 3D radial shading
            const headGrad = ctx.createRadialGradient(2, -17, 2, 0, -14, 12);
            headGrad.addColorStop(0, "#fef3c7");
            headGrad.addColorStop(0.7, "#fde68a");
            headGrad.addColorStop(1, "#d97706");
            ctx.fillStyle = headGrad;
            ctx.beginPath();
            ctx.arc(0, -14, 11.5, 0, Math.PI * 2);
            ctx.fill();
            // Ikat kepala merah Nusantara + pita belakang
            ctx.fillStyle = "#dc2626";
            ctx.beginPath();
            ctx.roundRect(-12.5, -23.5, 25, 7, 3);
            ctx.fill();
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.moveTo(-12, -20);
            ctx.lineTo(-20 - Math.abs(player.vx) * 0.6, -15 + capeWave * 0.6);
            ctx.lineTo(-12, -16);
            ctx.closePath();
            ctx.fill();
            // Mata
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.roundRect(4, -15.5, 3.5, 4.5, 1.5);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(5.2, -14.8, 1.2, 1.4);
            ctx.restore();
        }
        // Partikel & Popup Skor
        for (let i = particles.length - 1; i >= 0; i--) {
            const pt = particles[i];
            pt.life++;
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.vy += 0.16;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            if (pt.life >= pt.maxLife)
                particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
            const pp = popups[i];
            pp.life++;
            pp.y -= 1.1;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - pp.life / 46);
            ctx.font = "800 15px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "rgba(0,0,0,0.55)";
            ctx.fillText(pp.text, pp.x + 1.5, pp.y + 1.5);
            ctx.fillStyle = pp.color;
            ctx.fillText(pp.text, pp.x, pp.y);
            ctx.restore();
            if (pp.life >= 46)
                popups.splice(i, 1);
        }
        ctx.restore();
        // Mini Progress Bar Perjalanan + Penanda Lokasi Kotak '?' di kiri atas kanvas
        if (!bonusRoom.active) {
            const pct = Math.max(0, Math.min(1, player.x / world.flagX));
            ctx.fillStyle = "rgba(7, 11, 20, 0.72)";
            ctx.beginPath();
            ctx.roundRect(14, 14, 210, 16, 99);
            ctx.fill();
            ctx.strokeStyle = "rgba(255,255,255,0.16)";
            ctx.lineWidth = 1;
            ctx.stroke();
            const barGrad = ctx.createLinearGradient(16, 0, 222, 0);
            barGrad.addColorStop(0, "#f59e0b");
            barGrad.addColorStop(1, "#fde047");
            ctx.fillStyle = barGrad;
            ctx.beginPath();
            ctx.roundRect(16, 16, Math.max(10, 206 * pct), 12, 99);
            ctx.fill();
            // Titik penanda kotak '?' pada progress bar
            for (const qb of qBlocks) {
                const qx = 16 + (qb.x / world.flagX) * 206;
                ctx.fillStyle = qb.used ? "#34d399" : "#ffffff";
                ctx.beginPath();
                ctx.arc(qx, 22, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    };
    const loop = () => {
        updateGame();
        renderGame();
        window.requestAnimationFrame(loop);
    };
    playBtn.addEventListener("click", () => {
        initWorld(worldIdx, mode === "gameover");
        gameOverlay.classList.add("hidden");
        mode = "playing";
    });
    nextWorldBtn.addEventListener("click", () => {
        const next = Math.min(WORLDS.length - 1, worldIdx + 1);
        initWorld(next, false);
        gameOverlay.classList.add("hidden");
        mode = "playing";
    });
    soundBtn.addEventListener("click", () => {
        sfx.enabled = !sfx.enabled;
        soundBtn.textContent = sfx.enabled ? "🔊" : "🔇";
    });
    renderWorldStrip();
    initWorld(0, true);
    updateRotatePrompt();
    window.requestAnimationFrame(loop);
});
