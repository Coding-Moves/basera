import { NextResponse, type NextRequest } from "next/server";
import { getPostAuthDestination, getSessionUser, safeNextPath } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", safeNextPath(request.nextUrl.searchParams.get("next")));
    return NextResponse.redirect(loginUrl);
  }

  const destination = await getPostAuthDestination(user.id, request.nextUrl.searchParams.get("next"));
  return NextResponse.redirect(new URL(destination, request.url));
}
