import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Rutas que NO requieren autenticación
const PUBLIC_ROUTES = ['/login', '/register', '/'];

// Rutas que requieren autenticación
const PROTECTED_ROUTES = ['/menu_principal', '/dashboard', '/asistencia'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Verificar si el usuario está autenticado (revisar cookie o localStorage)
  // En Next.js middleware no podemos acceder a localStorage directamente.
  // Usamos una cookie o un token en la cabecera.
  // Como estamos en desarrollo, usamos una cookie simulada.
  const token = request.cookies.get('session')?.value;

  // Verificar si la ruta actual es pública
  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname === route);
  
  // Verificar si la ruta actual es protegida
  const isProtectedRoute = PROTECTED_ROUTES.some((route) => 
    pathname.startsWith(route)
  );

  // Si es una ruta pública y el usuario está autenticado, redirigir al dashboard
  if (isPublicRoute && token) {
    return NextResponse.redirect(new URL('/menu_principal', request.url));
  }

  // Si es una ruta protegida y el usuario NO está autenticado, redirigir al login
  if (isProtectedRoute && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|images|icons).*)',
  ],
};