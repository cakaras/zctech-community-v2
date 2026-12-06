import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Pengecekan cepat saja: kalau tidak ada cookie sesi, arahkan ke login.
// Verifikasi tanda tangan yang sebenarnya dilakukan di server (requireAdmin).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/admin/login') return NextResponse.next();
  if (!request.cookies.get('zct_admin')) {
    return NextResponse.redirect(new URL('/admin/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: '/admin/:path*',
};
