import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL, SESSION_COOKIE } from "../../../business/_lib/server";

type Context = { params: Promise<{ path: string[] }> };

/** ტოკენი ბრაუზერის კოდს არ უჩანს: httpOnly ქუქიდან აქ ემატება მოთხოვნას. */
async function forward(request: NextRequest, context: Context) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ message: "გაიარეთ ავტორიზაცია" }, { status: 401 });

  const { path } = await context.params;
  if (path.some((part) => !/^[a-z0-9-]+$/i.test(part)))
    return NextResponse.json({ message: "არასწორი მისამართი" }, { status: 400 });

  try {
    const response = await fetch(
      `${BACKEND_URL}/fleet/${path.join("/")}${request.nextUrl.search}`,
      {
        method: request.method,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: request.method === "GET" || request.method === "DELETE" ? undefined : await request.text(),
        cache: "no-store",
      },
    );
    return new NextResponse(await response.text(), {
      status: response.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ message: "სერვერთან დაკავშირება ვერ მოხერხდა" }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
