import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getEventEffectiveStatus, isEventRegistrationClosed } from '@/lib/content';
import { getEventBySlug } from '@/lib/events-store';
import {
  findRegistrationByEmail,
  saveRegistration,
  getRegistrationCountByEvent,
  type EventRegistration,
} from '@/lib/db';
import { sendEventTicketEmail, type TicketContext } from '@/lib/mail';
import type { Event } from '@/lib/types';
import { formatDateTimeWITA } from '@/lib/date';

function generateTicketId(prefix: string = 'ZCT'): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let rand = '';
  for (let i = 0; i < 5; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-2026-${rand}`;
}

function ticketContext(event: Event): TicketContext {
  return {
    event,
    online:
      event.mode === 'online'
        ? { meetingLink: event.meetingLink }
        : undefined,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      eventSlug,
      fullName,
      email,
      whatsapp,
      institution,
      category,
      studentId,
      motivation,
    } = body;

    // 1. Validasi field wajib
    if (!eventSlug || !fullName?.trim() || !email?.trim() || !whatsapp?.trim() || !institution?.trim() || !category?.trim()) {
      return NextResponse.json(
        { error: 'Mohon lengkapi semua kolom wajib (Nama, Email, WhatsApp, Institusi, Kategori).' },
        { status: 400 }
      );
    }

    // 2. Normalisasi & Validasi WhatsApp
    let cleanWa = whatsapp.trim().replace(/[^0-9+]/g, '');
    if (cleanWa.startsWith('+62')) {
      cleanWa = '0' + cleanWa.slice(3);
    } else if (cleanWa.startsWith('62')) {
      cleanWa = '0' + cleanWa.slice(2);
    }
    if (cleanWa.length < 9 || cleanWa.length > 15) {
      return NextResponse.json(
        { error: 'Nomor WhatsApp tidak valid. Masukkan nomor HP/WA aktif (contoh: 081234567890).' },
        { status: 400 }
      );
    }

    // 3. Validasi format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json(
        { error: 'Format email tidak valid. Periksa kembali alamat email Anda.' },
        { status: 400 }
      );
    }

    // 4. Validasi event
    const event = await getEventBySlug(eventSlug, { includePrivate: true });
    if (!event) {
      return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
    }

    // Cek status acara
    if (getEventEffectiveStatus(event) === 'completed') {
      return NextResponse.json(
        { error: 'Pendaftaran untuk kegiatan ini telah ditutup karena acara sudah selesai.' },
        { status: 400 }
      );
    }

    // 5. Cek apakah sudah pernah terdaftar (peserta lama tetap bisa akses e-tiketnya)
    const existing = await findRegistrationByEmail(eventSlug, email);
    if (existing) {
      // Re-kirim email jika diminta
      sendEventTicketEmail(existing, ticketContext(event)).catch((err) =>
        console.error('Failed to resend existing ticket email:', err)
      );

      return NextResponse.json({
        success: true,
        alreadyRegistered: true,
        message: 'Anda sudah terdaftar sebelumnya! Kami telah menampilkan kembali e-tiket Anda.',
        registration: existing,
      });
    }

    // 6. Validasi jika pendaftaran ditutup (otomatis H-1, kuota penuh, manual, atau acara selesai)
    const currentCount = await getRegistrationCountByEvent(eventSlug);
    if (isEventRegistrationClosed(event, currentCount)) {
      const isQuotaFull = event.maxParticipants !== undefined && currentCount >= event.maxParticipants;
      const closedMsg = isQuotaFull
        ? `Mohon maaf, kuota pendaftaran untuk kegiatan ini telah terpenuhi (maksimal ${event.maxParticipants} peserta). Pendaftaran resmi telah ditutup.`
        : event.registrationClosedMessage ||
          'Masa pendaftaran untuk kegiatan ini telah berakhir atau ditutup oleh panitia.';

      return NextResponse.json(
        { error: closedMsg },
        { status: 400 }
      );
    }

    // 7. Generate Ticket ID & QR Code dengan Error Correction Level M untuk kemudahan scan
    const prefix = eventSlug.toLowerCase().includes('workshop') ? 'ZCT-WS' : 'ZCT-EXP';
    const ticketId = generateTicketId(prefix);
    const verifyUrl = `https://community.zctech.id/events/verify?ticket=${encodeURIComponent(ticketId)}`;
    const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });

    const newRegistration: EventRegistration = {
      id: ticketId,
      eventSlug,
      eventTitle: event.title,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      whatsapp: cleanWa,
      institution: institution.trim(),
      category: category.trim(),
      studentId: studentId?.trim() || undefined,
      motivation: motivation?.trim() || undefined,
      qrCodeDataUrl,
      createdAt: new Date().toISOString(),
      status: 'confirmed',
    };

    // 8. Simpan ke database dengan proteksi kuota atomic
    try {
      await saveRegistration(newRegistration, event.maxParticipants);
    } catch (saveError: any) {
      if (saveError?.message === 'KUOTA_PENUH') {
        return NextResponse.json(
          {
            error: `Mohon maaf, kuota pendaftaran telah terpenuhi (maksimal ${event.maxParticipants} peserta). Pendaftaran resmi telah ditutup.`,
          },
          { status: 400 }
        );
      }
      throw saveError;
    }

    // 9. Kirim email bukti pendaftaran Traveloka-style
    // Menjalankan pengiriman email secara asinkron agar respon cepat
    sendEventTicketEmail(newRegistration, ticketContext(event)).catch((err) =>
      console.error('Background send ticket email error:', err)
    );

    return NextResponse.json({
      success: true,
      alreadyRegistered: false,
      message: 'Pendaftaran berhasil! E-tiket telah dikirim ke email Anda.',
      registration: newRegistration,
    });
  } catch (error) {
    console.error('Registration API error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan sistem saat memproses pendaftaran. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}
