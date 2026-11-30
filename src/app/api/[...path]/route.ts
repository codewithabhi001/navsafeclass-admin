import { NextRequest, NextResponse } from "next/server";

const INTERNAL_API_URL = (
  process.env.INTERNAL_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetUrl = `${INTERNAL_API_URL}/${path.join("/")}${req.nextUrl.search}`;

  const forwardHeaders = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) forwardHeaders.set("content-type", contentType);

  const cookieHeader = req.headers.get("cookie");
  if (cookieHeader) forwardHeaders.set("cookie", cookieHeader);

  const authHeader = req.headers.get("authorization");
  if (authHeader) forwardHeaders.set("authorization", authHeader);

  const xff = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip");
  if (xff) forwardHeaders.set("x-forwarded-for", xff);

  const xfProto = req.headers.get("x-forwarded-proto");
  if (xfProto) forwardHeaders.set("x-forwarded-proto", xfProto);

  const hasBody = !["GET", "HEAD"].includes(req.method);
  const body = hasBody ? await req.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      {
        statusCode: 503,
        message: "Registry backend service is temporarily unavailable.",
      },
      { status: 503, headers: { "cache-control": "no-store, private" } }
    );
  }

  const resHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) resHeaders.set("content-type", upstreamType);
  resHeaders.set("cache-control", "no-store, no-cache, must-revalidate, private");
  resHeaders.set("pragma", "no-cache");

  const setCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : [];
  if (setCookies.length > 0) {
    for (const cookie of setCookies) {
      resHeaders.append("set-cookie", cookie);
    }
  } else {
    const singleCookie = upstream.headers.get("set-cookie");
    if (singleCookie) resHeaders.append("set-cookie", singleCookie);
  }

  const payload = await upstream.arrayBuffer();
  return new NextResponse(payload, {
    status: upstream.status,
    headers: resHeaders,
  });
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
