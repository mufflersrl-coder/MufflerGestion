export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ state: null, persistent: false });
}

export async function PUT(request: Request) {
  try {
    const body = await request.json() as { state?: unknown };
    if (!body.state || typeof body.state !== "object") return Response.json({ error: "Estado invalido" }, { status: 400 });
    const payload = JSON.stringify(body.state);
    if (payload.length > 2_000_000) return Response.json({ error: "El estado supera el limite permitido" }, { status: 413 });
    return Response.json({ ok: true, persistent: false });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo guardar el estado" }, { status: 500 });
  }
}
