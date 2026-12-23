import { open } from "@/lib/report";

// Opens a report link. It uses no AI budget.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const report = open(body.sealed);
  if (!report) {
    return Response.json({ error: "This report link is broken or has been changed." }, { status: 400 });
  }
  return Response.json(report);
}
