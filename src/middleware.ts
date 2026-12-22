import { NextRequest, NextResponse } from "next/server";

const preferredHost = "wyedesign.co.uk";
const alternateHost = `www.${preferredHost}`;

export function middleware(request: NextRequest) {
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "")
    .split(":")[0]
    .toLowerCase();
  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const isHttp = forwardedProtocol ? forwardedProtocol === "http" : request.nextUrl.protocol === "http:";

  // Only canonicalize the site's own hosts: local previews must stay local.
  if (host === alternateHost || (host === preferredHost && isHttp)) {
    const destination = `https://${preferredHost}${request.nextUrl.pathname}${request.nextUrl.search}`;

    return NextResponse.redirect(destination, 301);
  }

  // Page cache headers are set in worker.mjs.
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
