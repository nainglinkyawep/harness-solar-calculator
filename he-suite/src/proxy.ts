import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { suitePageCookieName } from "@/lib/suite-sms-limit";

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const path = request.nextUrl.pathname;
  if (path === "/" || path === "/suite.html") {
    const secure = request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
    response.cookies.set(suitePageCookieName(), "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 12 * 60 * 60,
      secure,
    });
  }
  return response;
}

export const config = {
  matcher: ["/", "/suite.html"],
};
