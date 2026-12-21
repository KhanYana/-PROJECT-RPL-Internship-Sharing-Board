const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_TIMEOUT_MS = 12000;

const isPlaceholderValue = (value) => {
  if (!value || typeof value !== 'string') return true;
  const normalized = value.trim().toLowerCase();
  return !normalized || normalized.includes('your_') || normalized.includes('example');
};

const escapeHtml = (unsafeText = '') =>
  String(unsafeText)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const textToSafeHtml = ({ subject, body, status }) => {
  const accentColor = status === 'APPROVED' ? '#059669' : '#e11d48';
  const badgeText = status === 'APPROVED' ? 'DITERIMA' : 'DITOLAK';
  const paragraphs = String(body)
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p style="margin:0 0 12px;line-height:1.6;color:#334155;">${escapeHtml(paragraph).replace(/\r?\n/g, '<br />')}</p>`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <div style="background:#2563eb;color:#ffffff;padding:20px 24px;">
      <h1 style="margin:0;font-size:18px;">Internship Sharing Board</h1>
      <p style="margin:4px 0 0;font-size:12px;opacity:0.9;">Notifikasi Hasil Verifikasi Lowongan Magang</p>
    </div>
    <div style="padding:24px;">
      <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:bold;color:#ffffff;background:${accentColor};margin-bottom:16px;">
        STATUS: ${badgeText}
      </span>
      ${paragraphs}
    </div>
    <div style="padding:16px 24px;background:#f1f5f9;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
      Email ini dikirim otomatis oleh sistem Internship Sharing Board. Mohon tidak membalas langsung email ini.
    </div>
  </div>
</body>
</html>`;
};

const buildFallbackEmail = ({ companyName, jobTitle, status, note, adminName }) => {
  const isApproved = status === 'APPROVED';
  const cleanNote = note && note.trim() ? note.trim() : null;
  const statusLabel = isApproved ? 'Diterima' : 'Ditolak';

  const subject = `[Internship Sharing Board] Hasil Verifikasi Lowongan "${jobTitle}" - ${statusLabel}`;
  const noteSection = cleanNote
    ? `\nCatatan Admin (${adminName || 'Admin'}):\n${cleanNote}\n`
    : '';

  const nextStep = isApproved
    ? 'Lowongan Anda telah lolos verifikasi dan menunggu tahap publikasi oleh Admin agar dapat tampil di katalog mahasiswa.'
    : 'Anda dapat meninjau catatan admin di atas, memperbaiki informasi lowongan, lalu mengajukan ulang melalui portal perusahaan.';

  const body = `Halo Tim ${companyName},

Kami menginformasikan hasil verifikasi untuk pengajuan lowongan magang berikut:

- Posisi: ${jobTitle}
- Perusahaan: ${companyName}
- Status Verifikasi: ${statusLabel}
${noteSection}
${nextStep}

Terima kasih telah menggunakan Internship Sharing Board.

Salam hangat,
Tim Admin Internship Sharing Board`;

  return { subject, body };
};

const parseGeminiJson = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return null;
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (
      parsed &&
      typeof parsed.subject === 'string' &&
      parsed.subject.trim() &&
      typeof parsed.body === 'string' &&
      parsed.body.trim()
    ) {
      return {
        subject: parsed.subject.trim().slice(0, 200),
        body: parsed.body.trim().slice(0, 5000),
      };
    }
  } catch {
    return null;
  }
  return null;
};

/**
 * Menyusun pesan email hasil verifikasi lowongan menggunakan Google Gemini API (FR-10 / UC-10).
 * Jika GEMINI_API_KEY belum dikonfigurasi atau panggilan gagal, otomatis memakai template fallback.
 */
const generateVerificationEmail = async ({ companyName, jobTitle, status, note, adminName }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  if (isPlaceholderValue(apiKey)) {
    const fallback = buildFallbackEmail({ companyName, jobTitle, status, note, adminName });
    return {
      subject: fallback.subject,
      text: fallback.body,
      html: textToSafeHtml({ subject: fallback.subject, body: fallback.body, status }),
      source: 'fallback',
      aiWarning: 'GEMINI_API_KEY belum diisi di backend/.env; menggunakan template fallback.',
    };
  }

  const statusLabel = status === 'APPROVED' ? 'DITERIMA' : 'DITOLAK';
  const prompt = `Anda adalah asisten komunikasi resmi untuk platform "Internship Sharing Board".
Buatkan email notifikasi hasil verifikasi lowongan magang dalam bahasa Indonesia yang sopan, profesional, jelas, dan ringkas.

Data pengajuan:
- Nama Perusahaan: ${companyName}
- Posisi Lowongan: ${jobTitle}
- Hasil Verifikasi: ${statusLabel}
- Nama Admin Verifikator: ${adminName || 'Admin'}
- Catatan Admin: ${note && note.trim() ? note.trim() : 'Tidak ada catatan tambahan.'}

Aturan:
1. Untuk status DITERIMA, sampaikan bahwa pengajuan lolos verifikasi dan menunggu publikasi oleh admin agar tampil di katalog mahasiswa.
2. Untuk status DITOLAK, sampaikan alasan berdasarkan catatan admin dengan bahasa yang konstruktif, dan arahkan perusahaan untuk memperbaiki serta mengajukan ulang melalui portal perusahaan.
3. Jangan mengarang fakta tambahan di luar data pengajuan.
4. Keluarkan HANYA objek JSON valid dengan format:
{"subject":"...","body":"..."}`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API merespons HTTP ${response.status}.`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = parseGeminiJson(rawText);

    if (!parsed) {
      throw new Error('Format respons Gemini AI tidak sesuai JSON yang diharapkan.');
    }

    return {
      subject: parsed.subject,
      text: parsed.body,
      html: textToSafeHtml({ subject: parsed.subject, body: parsed.body, status }),
      source: 'ai',
    };
  } catch (error) {
    console.error('[AI Email] Gagal menyusun email dengan Gemini AI, beralih ke template:', error.message);
    const fallback = buildFallbackEmail({ companyName, jobTitle, status, note, adminName });
    return {
      subject: fallback.subject,
      text: fallback.body,
      html: textToSafeHtml({ subject: fallback.subject, body: fallback.body, status }),
      source: 'fallback',
      aiWarning: `Gemini AI tidak tersedia (${error.message}); menggunakan template fallback.`,
    };
  }
};

module.exports = {
  generateVerificationEmail,
  buildFallbackEmail,
  parseGeminiJson,
  escapeHtml,
  textToSafeHtml,
  isPlaceholderValue,
};
