export { auth as middleware } from "@/lib/auth";

export const config = {
  matcher: [
    "/((?!api|c/|_next/static|_next/image|favicon\\.ico).*)",
  ],
};
