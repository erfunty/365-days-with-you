
interface DailyMessage {
  id: number;
  message_date: string;
  content: string;
  source: "manual" | "ai";
  created_at: string;
  updated_at: string;
}

function isAdmin(request: Request, env: Env): boolean {
  const authorization = request.headers.get("Authorization");

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return false;
  }

  const token = authorization.slice(7);

  return token === env.ADMIN_TOKEN;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://hoppscotch.io",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function jsonResponse(
  data: unknown,
  init: ResponseInit = {},
): Response {
  return Response.json(data, {
    ...init,
    headers: {
      ...corsHeaders,
      ...init.headers,
    },
  });
}

function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Handle CORS preflight requests
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // Health check
    if (url.pathname === "/api/health" && request.method === "GET") {
      try {
        await env.DB.prepare("SELECT 1").first();

        return jsonResponse({
          status: "ok",
          project: "365 Days With You",
          database: "connected",
        });
      } catch {
        return jsonResponse(
          { status: "error", database: "disconnected" },
          { status: 500 },
        );
      }
    }

    // Get daily message
    if (url.pathname === "/api/messages" && request.method === "GET") {
      const date = url.searchParams.get("date");

      if (!date) {
        return jsonResponse(
          { error: "A valid date is required (YYYY-MM-DD)." },
          { status: 400 },
        );
      }

      if (!isValidDate(date)) {
        return jsonResponse(
          { error: "Invalid calendar date." },
          { status: 400 },
        );
      }

      try {
        const message = await env.DB.prepare(
          "SELECT * FROM daily_messages WHERE message_date = ?",
        )
          .bind(date)
          .first<DailyMessage>();

        if (!message) {
          return jsonResponse(
            { error: "No message found for this date." },
            { status: 404 },
          );
        }

        return jsonResponse({ message });
      } catch {
        return jsonResponse(
          { error: "Failed to retrieve the message." },
          { status: 500 },
        );
      }
    }

    // Create or update a manual daily message
    if (url.pathname === "/api/messages" && request.method === "POST") {
      if (!isAdmin(request, env)) {
        return jsonResponse(
          { error: "Unauthorized." },
          { status: 401 },
        );
      }

      let body: {
        date?: unknown;
        content?: unknown;
      };

      try {
        body = await request.json();
      } catch {
        return jsonResponse(
          { error: "Invalid JSON body." },
          { status: 400 },
        );
      }

      const { date, content } = body;

      if (typeof date !== "string" || typeof content !== "string") {
        return jsonResponse(
          { error: "Date and content are required." },
          { status: 400 },
        );
      }

      if (!isValidDate(date)) {
        return jsonResponse(
          { error: "Invalid date. Use YYYY-MM-DD." },
          { status: 400 },
        );
      }

      const trimmedContent = content.trim();

      if (!trimmedContent || trimmedContent.length > 5000) {
        return jsonResponse(
          {
            error: "Content must be between 1 and 5000 characters.",
          },
          { status: 400 },
        );
      }

      try {
        await env.DB.prepare(`
          INSERT INTO daily_messages (message_date, content, source)
          VALUES (?, ?, 'manual')
          ON CONFLICT(message_date) DO UPDATE SET
            content = excluded.content,
            source = 'manual',
            updated_at = CURRENT_TIMESTAMP
        `)
          .bind(date, trimmedContent)
          .run();

        return jsonResponse({
          success: true,
          message: "Manual message saved successfully.",
          date,
        });
      } catch {
        return jsonResponse(
          { error: "Failed to save the message." },
          { status: 500 },
        );
      }
    }

    return jsonResponse(
      { error: "Not Found" },
      { status: 404 },
    );
  },
};
