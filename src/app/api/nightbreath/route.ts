import { getNightbreathDataset } from "@/lib/nightbreath/build-dataset";

export const runtime = "nodejs";

export async function GET() {
  const payload = await getNightbreathDataset();
  return Response.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=21600",
    },
  });
}
