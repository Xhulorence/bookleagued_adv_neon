import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/login" });

export const config = {
  matcher: ["/profile/:path*", "/saved/:path*", "/books/new", "/posts/new"],
};
