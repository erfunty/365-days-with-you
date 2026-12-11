/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */




interface DailyMessage {
  id: number;
  message_date: string;
  content: string;
  source: "manual" | "ai";
  created_at: string;
  updated_at: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check
    if (url.pathname === "/api/health") {
      try {
        await env.DB.prepare("SELECT 1").first();

        return Response.json({
          status: "ok",
          project: "365 Days With You",
          database: "connected",
        });
      } catch {
        return Response.json(
          { status: "error", database: "disconnected" },
          { status: 500 },
        );
      }
    }

    // Get daily message
    if (url.pathname === "/api/messages" && request.method === "GET") {
      const date = url.searchParams.get("date");

      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return Response.json(
          { error: "A valid date is required (YYYY-MM-DD)." },
          { status: 400 },
        );
      }

      const parsedDate = new Date(`${date}T00:00:00.000Z`);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
      ) {
        return Response.json(
          { error: "Invalid calendar date." },
          { status: 400 },
        );
      }

      try {
        const message = await env.DB.prepare(
          `SELECT * FROM daily_messages WHERE message_date = ?`,
        )
          .bind(date)
          .first<DailyMessage>();

        if (!message) {
          return Response.json(
            { error: "No message found for this date." },
            { status: 404 },
          );
        }

        return Response.json({ message });
      } catch {
        return Response.json(
          { error: "Failed to retrieve the message." },
          { status: 500 },
        );
      }
    }

    return Response.json({ error: "Not Found" }, { status: 404 });
  },
};

