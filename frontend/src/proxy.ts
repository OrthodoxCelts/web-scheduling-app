import { NextResponse, type NextRequest } from "next/server";

/**
 * The browser only talks to Next.js, which forwards /api/* to the backend. Without this, the backend
 * would see the page's address in Origin and refuse any it doesn't know, such as this computer's
 * Wi-Fi address opened on a phone. Requests from other sites keep their Origin and are still refused.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const origin = headers.get("origin");
  if (origin && URL.canParse(origin) && new URL(origin).host === headers.get("host")) headers.delete("origin");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: "/api/:path*" };
