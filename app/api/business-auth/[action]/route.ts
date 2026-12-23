import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL, SESSION_COOKIE } from "../../../business/_lib/server";

const post = (path: string, body?: unknown, token?: string) =>
  fetch(`${BACKEND_URL}/auth/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

const fail = (message: string, status: number) => NextResponse.json({ message }, { status });

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ action: string }> },
) {
  const { action } = await context.params;

  if (action === "logout") {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (token) await post("logout", undefined, token).catch(() => undefined);
    const response = NextResponse.json({ success: true });
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    if (action === "start") {
      const response = await post("start", { phone: String(body.phone ?? "") });
      const data = await response.json();
      if (!response.ok)
        return fail(
          data.message === "invalid_phone" ? "ნომერი უნდა შედგებოდეს 9 ციფრისგან" : data.message,
          response.status,
        );
      // კოდი პასუხში მხოლოდ ლოკალურ რეჟიმში ბრუნდება
      return NextResponse.json({
        id: data.id,
        ...(process.env.NODE_ENV === "development" ? { mockCode: data.mockCode } : {}),
      });
    }

    if (action === "verify") {
      const response = await post("verify", {
        otpId: String(body.otpId ?? ""),
        code: String(body.code ?? ""),
      });
      const data = await response.json();
      if (!response.ok || !data.sessionToken)
        return fail("კოდი არასწორია ან ვადა გაუვიდა", 400);
      const result = NextResponse.json({ success: true });
      result.cookies.set(SESSION_COOKIE, data.sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
      });
      return result;
    }
  } catch {
    return fail("სერვერთან დაკავშირება ვერ მოხერხდა", 502);
  }
  return fail("არასწორი მისამართი", 404);
}
