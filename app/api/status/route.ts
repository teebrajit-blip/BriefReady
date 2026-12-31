import { connection } from "next/server";

/**
 * Reports whether live AI is configured on this server, so the UI can show an
 * honest status chip. Never returns the key or any request data.
 */
export async function GET() {
  await connection();
  const live = Boolean(process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_MODEL?.trim());
  return Response.json({ live }, { headers: { "Cache-Control": "no-store" } });
}

