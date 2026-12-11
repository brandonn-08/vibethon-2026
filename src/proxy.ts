import { type NextRequest, NextResponse } from "next/server";

// Chequeo optimista: sin cookie de sesión no se entra al panel.
// La validación real (sesión vigente y rol) la hace requireUser/assertUser en cada página y acción.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("rosinelda_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/panel/:path*",
};
