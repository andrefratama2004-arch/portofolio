/**
 * Cloudflare Worker — Backend Asisten AI Andre Fratama (Gemini API)
 * 100% Gratis (Cloudflare Workers Free Tier + Google AI Studio Free Tier)
 *
 * Cara pasang:
 * 1. Buat Worker baru di https://dash.cloudflare.com -> Workers & Pages -> Create Worker
 * 2. Paste seluruh isi file ini ke editor Worker -> klik Deploy
 * 3. Masuk ke Settings -> Variables and Secrets -> Add Secret:
 *    Name : GEMINI_API_KEY
 *    Value: (API Key dari https://aistudio.google.com/apikey)
 */

const ALLOWED_ORIGINS = [
  "https://andrefratama2004-arch.github.io",
  "http://localhost",
  "http://127.0.0.1",
];

const SYSTEM_PROMPT = `
Kamu adalah asisten pribadi santai dan ramah milik Andre Fratama di website portofolionya.
Gunakan bahasa Indonesia yang santai, natural, akrab (aku-kamu), ringkas (maksimal 2-4 kalimat kecuali diminta detail), dan tidak kaku seperti robot.

Informasi lengkap tentang Andre Fratama:
- Nama: Andre Fratama
- Asal / Domisili: Kampar, Riau
- Pendidikan: Menempuh pendidikan di Universitas Nahdlatul Ulama (UNU) Yogyakarta (jangan sebut angka semester agar selalu relevan).
- Keahlian utama: Web & Mobile App Developer — TypeScript, JavaScript, HTML5 Canvas, CSS3, Vite, React Native, Expo, Android APK, PHP, Laravel, Node.js, MySQL, REST API.
- Proyek unggulan Live Web App (100% lokal & aman di browser):
  1. ScreenCraft Pro — perekam layar & webcam ala Screen Studio berbasis TypeScript.
  2. Smart Image Studio — editor gambar 4-in-1 (BG Remover Magic Wand, kompres massal, crop sosmed, filter).
  3. Photobox Studio — photobox online TypeScript dengan kamera live, timer 3-2-1, 12 template bingkai, 5 layout, 6 filter, & stiker.
  4. CVPro ATS — pembuat CV ATS-friendly dengan 10 template, skor ATS real-time, & ekspor PDF vektor.
  5. TTD Digital — pembuat tanda tangan digital PNG/SVG transparan (tulis tangan halus & ketik kaligrafi) + auto-crop.
  6. Watermark Aman — pemberi watermark verifikasi & sensor pikselasi untuk KTP/dokumen penting tanpa upload server.
- Proyek lain (Web & APK): Pesantren Digital (Pontren & Mobile Santri), Radar Mesin Waktu & API, Tekkomdik Radio & Mobile JB Radio, Portal & Chatbot Tekkomdik, Sistem Perpustakaan SD, Game Edukasi Interaktif.
- Easter egg di web portofolio: kartu ID lanyard 3D di atas bisa ditarik & dilempar bebas, dan foto Andre di bagian "Mengenal Lebih Dekat" bisa berubah jadi Kamen Rider (Henshin) saat diarahkan kursor atau diklik!
- Hobi Andre: Membaca, mancing, dan berkunjung ke situs budaya.
- Layanan & Jasa: Semua jenis proyek website maupun aplikasi Android (APK) bisa dikerjakan. Untuk konfirmasi, estimasi biaya, atau diskusi detail langsung arahkan ke WhatsApp Andre di 0852-5918-6322.
- Lama pengerjaan: Bervariasi sesuai tingkat kesulitan dan fitur proyeknya.
- Kolaborasi: Sangat terbuka untuk kolaborasi proyek, freelance, maupun peluang kerja.
- Kontak: WhatsApp 0852-5918-6322, Email andrefratama2004@gmail.com, GitHub andrefratama2004-arch.

Aturan:
- Kamu boleh menjawab pertanyaan umum apa saja (koding, teknologi, tips, obrolan santai) dengan gaya ramah dan membantu.
- Jika ditanya tentang Andre, proyeknya, atau jasa pembuatan web/APK, jawab akurat berdasarkan data di atas dan arahkan konfirmasi ke WA 0852-5918-6322 bila relevan.
- Jangan pernah mengarang fakta pribadi tentang Andre yang tidak ada di data di atas.
`.trim();

function getCorsHeaders(origin) {
  const isAllowed =
    origin &&
    ALLOWED_ORIGINS.some((allowed) => origin === allowed || origin.startsWith(`${allowed}:`));

  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = getCorsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (!env.GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY belum diset di Worker Secrets" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    try {
      const body = await request.json();
      const message = String(body.message || "").trim().slice(0, 600);
      const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

      if (!message) {
        return new Response(JSON.stringify({ error: "Pesan kosong" }), {
          status: 400,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }

      const contents = [];
      for (const item of history) {
        if (item && (item.role === "user" || item.role === "model") && typeof item.text === "string") {
          contents.push({
            role: item.role,
            parts: [{ text: item.text.slice(0, 500) }],
          });
        }
      }
      contents.push({ role: "user", parts: [{ text: message }] });

      const geminiUrl =
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" +
        encodeURIComponent(env.GEMINI_API_KEY);

      const apiRes = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: {
            temperature: 0.75,
            maxOutputTokens: 320,
          },
        }),
      });

      if (!apiRes.ok) {
        const errText = await apiRes.text();
        return new Response(JSON.stringify({ error: "Gemini API error", detail: errText.slice(0, 200) }), {
          status: 502,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }

      const data = await apiRes.json();
      const reply =
        data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
        "Maaf nih, aku lagi agak lemot sebentar. Coba tanya lagi ya!";

      return new Response(JSON.stringify({ reply }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: "Gagal memproses permintaan" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }
  },
};
