import { fetchEonetEvents } from "@/lib/nightbreath/api";

export const runtime = "nodejs";

export async function GET() {
  const result = await fetchEonetEvents(20);

  return Response.json(
    {
      events: result.data,
      fetchedAt: new Date().toISOString(),
      status: result.status,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
      },
    },
  );
}
