import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";

const viewerCookie = "basera_viewer_key";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origin = request.headers.get("origin");
  if (origin !== request.nextUrl.origin) return new NextResponse(null, { status: 403 });
  const { id } = await params;
  if (!uuidPattern.test(id)) return new NextResponse(null, { status: 400 });

  const config = getSupabasePublicConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!config || !serviceRoleKey) return new NextResponse(null, { status: 503 });

  const storedKey = request.cookies.get(viewerCookie)?.value;
  const viewerKey = storedKey && uuidPattern.test(storedKey) ? storedKey : randomUUID();
  const supabase = createSupabaseClient<Database>(config.url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error } = await supabase.rpc("increment_views", { p_listing_id: id, p_viewer_key: viewerKey });
  if (error) return new NextResponse(null, { status: 503 });

  const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (!storedKey || !uuidPattern.test(storedKey)) response.cookies.set(viewerCookie, viewerKey, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" });
  return response;
}
