import nodemailer, { type Transporter } from 'nodemailer';
import type { EventRegistration } from './db';
import { formatDateTimeWITA, formatEventFullDateWITA, TIMEZONE_WITA } from './date';
import type { Event } from './types';

// Konfigurasi SMTP HANYA dari environment (.env). Tidak ada nilai cadangan di kode.
// Wajib: SMTP_HOST, SMTP_USER, SMTP_PASS. Opsional: SMTP_PORT (default 465), SMTP_FROM.
type Mailer = { transporter: Transporter; from: string };
let cached: Mailer | null | undefined;
let warned = false;

function getMailer(): Mailer | null {
  if (cached !== undefined) return cached;
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    if (!warned) {
      console.error('[EMAIL] SMTP belum dikonfigurasi: isi SMTP_HOST, SMTP_USER, dan SMTP_PASS di .env. Email tidak dikirim.');
      warned = true;
    }
    return null; // tidak di-cache: konfigurasi yang baru diisi langsung terbaca setelah restart
  }
  const port = Number(process.env.SMTP_PORT) || 465;
  cached = {
    transporter: nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } }),
    from: process.env.SMTP_FROM?.trim() || `"ZCTech Community" <${user}>`,
  };
  return cached;
}

/** Info tambahan di e-tiket untuk kegiatan online (menggantikan petunjuk check-in di lokasi). */
export interface OnlineTicketInfo { meetingLink?: string }

/** Rincian kegiatan yang ditampilkan di e-tiket (diambil dari data kegiatan, bukan teks tetap). */
export interface TicketContext {
  event?: Pick<Event, 'eventDate' | 'endDate' | 'location' | 'speaker' | 'topics' | 'price'>;
  online?: OnlineTicketInfo;
}

const hhmm = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { timeZone: TIMEZONE_WITA, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));

export function generateTravelokaTicketHtml(reg: EventRegistration, ctx: TicketContext = {}): string {
  const { event, online } = ctx;
  const verifyUrl = `https://community.zctech.id/events/verify?ticket=${encodeURIComponent(reg.id)}`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>E-Tiket: ${reg.eventTitle}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #0b0f17;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1f2937;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      width: 100%;
      background-color: #0b0f17;
      padding: 30px 10px;
    }
    .ticket-card {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 20px 40px rgba(0,0,0,0.5);
    }
    .header {
      background: linear-gradient(135deg, #022c22 0%, #064e3b 50%, #047857 100%);
      padding: 28px 24px;
      color: #ffffff;
      text-align: left;
    }
    .badge-status {
      display: inline-block;
      background-color: #10b981;
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1px;
      text-transform: uppercase;
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: 12px;
    }
    .header-title {
      font-size: 22px;
      font-weight: 800;
      margin: 0 0 6px 0;
      color: #ffffff;
      letter-spacing: -0.5px;
    }
    .header-subtitle {
      font-size: 13px;
      color: #a7f3d0;
      margin: 0;
    }
    .booking-box {
      background-color: #f8fafc;
      border-bottom: 2px dashed #cbd5e1;
      padding: 20px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .booking-label {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .booking-code {
      font-size: 24px;
      font-weight: 900;
      color: #047857;
      letter-spacing: 1px;
      font-family: 'Courier New', Courier, monospace;
      margin-top: 4px;
    }
    .qr-container {
      text-align: center;
      padding: 24px;
      background-color: #ffffff;
      border-bottom: 1px solid #f1f5f9;
    }
    .qr-image {
      width: 170px;
      height: 170px;
      border: 6px solid #f8fafc;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
    }
    .qr-hint {
      font-size: 12px;
      color: #64748b;
      margin-top: 10px;
    }
    .details-section {
      padding: 24px;
      background-color: #ffffff;
    }
    .section-title {
      font-size: 13px;
      font-weight: 800;
      color: #047857;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      margin-bottom: 14px;
      border-bottom: 2px solid #10b981;
      padding-bottom: 6px;
    }
    .info-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    .info-table td {
      padding: 8px 0;
      vertical-align: top;
      font-size: 14px;
    }
    .info-label {
      width: 38%;
      color: #64748b;
      font-weight: 500;
    }
    .info-value {
      width: 62%;
      color: #0f172a;
      font-weight: 700;
    }
    .notice-box {
      background-color: #ecfdf5;
      border: 1px solid #a7f3d0;
      border-radius: 12px;
      padding: 16px;
      margin: 16px 24px 24px 24px;
    }
    .notice-title {
      font-size: 13px;
      font-weight: 800;
      color: #065f46;
      margin-bottom: 6px;
    }
    .notice-text {
      font-size: 12px;
      color: #047857;
      line-height: 1.6;
      margin: 0;
    }
    .btn-verify {
      display: inline-block;
      background-color: #10b981;
      color: #ffffff !important;
      text-decoration: none;
      font-size: 13px;
      font-weight: 700;
      padding: 10px 20px;
      border-radius: 8px;
      margin-top: 12px;
    }
    .footer {
      background-color: #f8fafc;
      padding: 20px 24px;
      text-align: center;
      border-top: 1px solid #e2e8f0;
    }
    .footer-text {
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.5;
      margin: 4px 0;
    }
    @media only screen and (max-width: 480px) {
      .header-title { font-size: 19px; }
      .booking-code { font-size: 20px; }
      .qr-image { width: 140px; height: 140px; }
      .info-table td { font-size: 13px; }
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="ticket-card">
      <!-- Header -->
      <div class="header">
        <span class="badge-status">${online ? '💻 KEGIATAN ONLINE &bull; TERKONFIRMASI' : '✓ TERKONFIRMASI / CONFIRMED'}</span>
        <h1 class="header-title">${reg.eventTitle}</h1>
        <p class="header-subtitle">ZCTech Community &bull; ${online ? 'Online Event Registration Confirmation' : 'Official Event Pass & Registration Receipt'}</p>
      </div>

      <!-- Booking / Ticket ID Box -->
      <div class="booking-box">
        <div>
          <div class="booking-label">${online ? 'KODE PENDAFTARAN' : 'KODE PENDAFTARAN / TICKET ID'}</div>
          <div class="booking-code">${reg.id}</div>
        </div>
        <div style="text-align: right;">
          <div class="booking-label">${online ? 'BIAYA' : 'STATUS TIKET'}</div>
          <div style="font-size: 14px; font-weight: 800; color: #10b981; margin-top: 4px;">${event?.price ? esc(event.price) : 'FREE PASS (GRATIS)'}</div>
        </div>
      </div>

      ${
        online
          ? `<!-- Online: akses meeting (tanpa QR tiket; absen lewat QR feedback di akhir kegiatan) -->
      <div class="qr-container">
        <div style="font-size:13px;font-weight:800;letter-spacing:0.5px;color:#0f172a;">LINK MEETING</div>
        <div class="qr-hint">
          ${
            online.meetingLink
              ? 'Klik tombol di bawah pada hari kegiatan untuk bergabung. Simpan email ini agar link mudah ditemukan.'
              : 'Link meeting akan diinformasikan panitia sebelum kegiatan dimulai. Pantau email dan WhatsApp Anda.'
          }
        </div>
        ${
          online.meetingLink
            ? `<div style="margin-top: 14px;">
          <a href="${esc(online.meetingLink)}" target="_blank" class="btn-verify">Gabung Kegiatan Online &rarr;</a>
        </div>
        <div style="margin-top:10px;font-size:11px;color:#64748b;word-break:break-all;">${esc(online.meetingLink)}</div>`
            : ''
        }
      </div>`
          : `<!-- QR Code Section -->
      <div class="qr-container">
        <img src="cid:ticket_qrcode" alt="QR Code Tiket: ${reg.id}" width="170" height="170" class="qr-image" style="display: inline-block; width: 170px; height: 170px; border: 6px solid #f8fafc; border-radius: 12px;" />
        <div class="qr-hint">
          Tunjukkan QR Code ini kepada panitia saat check-in registrasi ulang di lokasi.
        </div>
        <div style="margin-top: 14px;">
          <a href="${verifyUrl}" target="_blank" class="btn-verify">Buka Tiket & QR di Web &rarr;</a>
        </div>
      </div>`
      }

      <!-- Event Details -->
      <div class="details-section">
        <div class="section-title">RINCIAN KEGIATAN</div>
        <table class="info-table">
          ${
            event
              ? `<tr>
            <td class="info-label">🗓️ Hari / Tanggal</td>
            <td class="info-value">${esc(formatEventFullDateWITA(event.eventDate))}</td>
          </tr>
          <tr>
            <td class="info-label">⏰ Waktu Acara</td>
            <td class="info-value">${hhmm(event.eventDate)}${event.endDate ? ` - ${hhmm(event.endDate)}` : ''} WITA</td>
          </tr>
          <tr>
            <td class="info-label">${online ? '💻 Platform' : '📍 Lokasi / Tempat'}</td>
            <td class="info-value">${esc(event.location)}</td>
          </tr>
          ${
            event.speaker
              ? `<tr>
            <td class="info-label">🎙️ Pemateri</td>
            <td class="info-value">${esc(event.speaker)}</td>
          </tr>`
              : ''
          }
          ${
            event.topics && event.topics.length
              ? `<tr>
            <td class="info-label">💡 Topik</td>
            <td class="info-value">${esc(event.topics.join(', '))}</td>
          </tr>`
              : ''
          }`
              : ''
          }
        </table>

        <div class="section-title">DATA PESERTA (ATTENDEE)</div>
        <table class="info-table">
          <tr>
            <td class="info-label">👤 Nama Lengkap</td>
            <td class="info-value">${reg.fullName}</td>
          </tr>
          <tr>
            <td class="info-label">✉️ Email</td>
            <td class="info-value">${reg.email}</td>
          </tr>
          <tr>
            <td class="info-label">📱 No. WhatsApp</td>
            <td class="info-value">${reg.whatsapp}</td>
          </tr>
          <tr>
            <td class="info-label">🏛️ Asal Instansi</td>
            <td class="info-value">${reg.institution}</td>
          </tr>
          <tr>
            <td class="info-label">🎓 Kategori Peserta</td>
            <td class="info-value">${reg.category}</td>
          </tr>
          <tr>
            <td class="info-label">🕒 Waktu Pendaftaran</td>
            <td class="info-value">${formatDateTimeWITA(reg.createdAt)}</td>
          </tr>
          ${
            reg.studentId
              ? `<tr>
            <td class="info-label">🆔 NIM / Identitas</td>
            <td class="info-value">${reg.studentId}</td>
          </tr>`
              : ''
          }
        </table>
      </div>

      <!-- Notice / Traveloka Style Guidelines -->
      <div class="notice-box">
        ${
          online
            ? `<div class="notice-title">📌 KEGIATAN ONLINE: CARA ABSEN</div>
        <p class="notice-text">
          1. Bergabung ke kegiatan lewat link meeting di atas, sebaiknya 10 menit sebelum dimulai.<br>
          2. Di akhir kegiatan, panitia menampilkan <strong>QR Code feedback &amp; absen</strong> di layar.<br>
          3. Scan QR tersebut, isi formulir dengan <strong>email yang sama dengan saat mendaftar</strong>, lalu kirim. Kehadiran Anda otomatis tercatat.<br>
          4. Peserta yang tercatat hadir berhak memperoleh <strong>Free E-Certificate</strong>.
        </p>`
            : `<div class="notice-title">📌 PETUNJUK PENTING KEHADIRAN (CHECK-IN)</div>
        <p class="notice-text">
          1. Mohon hadir 15 menit sebelum acara dimulai untuk registrasi ulang.<br>
          2. Cukup tunjukkan bukti email ini atau QR code langsung dari layar handphone Anda kepada panitia di pintu masuk.<br>
          3. Peserta yang hadir berhak memperoleh <strong>Free E-Certificate</strong> dan akses <strong>Interactive Platform Showcase</strong>.
        </p>`
        }
      </div>

      <!-- Footer -->
      <div class="footer">
        <p class="footer-text"><strong>ZCTech Community</strong> &bull; Pusat Ekosistem Cybersecurity & Tech Talent Indonesia</p>
        <p class="footer-text">Butuh bantuan? Hubungi WhatsApp Panitia: 0823-5327-2920 | Instagram: @zctech.id</p>
        <p class="footer-text">&copy; 2026 ZCTech Community. All rights reserved.</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export async function sendEventTicketEmail(registration: EventRegistration, ctx: TicketContext = {}): Promise<boolean> {
  try {
    const htmlContent = generateTravelokaTicketHtml(registration, ctx);

    // Extract base64 image data to buffer for inline CID attachment (Gmail compliant)
    const qrBase64 = registration.qrCodeDataUrl.includes(',')
      ? registration.qrCodeDataUrl.split(',')[1]
      : registration.qrCodeDataUrl;
    const qrBuffer = Buffer.from(qrBase64, 'base64');

    const mailer = getMailer();
    if (!mailer) return false;

    const mailOptions = {
      from: mailer.from,
      to: registration.email,
      subject: ctx.online
        ? `[Konfirmasi Pendaftaran] ${registration.eventTitle} (Online) - ${registration.id}`
        : `[E-Tiket Resmi] Bukti Pendaftaran ${registration.eventTitle} - ${registration.id}`,
      html: htmlContent,
      // Kegiatan online tidak memakai QR tiket, jadi tidak ada lampiran.
      attachments: ctx.online
        ? []
        : [
            {
              filename: `qrcode-${registration.id}.png`,
              content: qrBuffer,
              cid: 'ticket_qrcode',
              contentType: 'image/png',
            },
          ],
    };

    const info = await mailer.transporter.sendMail(mailOptions);
    console.log(`[EMAIL SENT] Ticket ${registration.id} sent to ${registration.email}. MessageId: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error(`[EMAIL ERROR] Failed to send ticket to ${registration.email}:`, error);
    return false;
  }
}

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
