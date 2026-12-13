/*
 OPTIONAL GEMINI BACKEND FOR STUDY NOTES.

 Keep GEMINI_API_KEY in Cloudflare Worker secrets.
 Never put your AI API key in GitHub files.
*/

export default {
  async fetch(request, env) {

    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "";

    const cors = {
      "Access-Control-Allow-Origin":
        origin === allowed ? origin : "null",

      "Access-Control-Allow-Methods": "POST, OPTIONS",

      "Access-Control-Allow-Headers":
        "Content-Type, Authorization",

      "Vary": "Origin"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (origin !== allowed) {
      return json(
        { error: "Origin not allowed" },
        403,
        cors
      );
    }

    if (request.method !== "POST") {
      return json(
        { error: "Use POST" },
        405,
        cors
      );
    }

    if (!env.GEMINI_API_KEY) {
      return json(
        { error: "AI service is not configured" },
        503,
        cors
      );
    }

    /*
      IMPORTANT:
      Firebase ID-token verification has NOT been implemented here.
      Do not deploy this as a public student service until proper
      server-side Firebase token verification is added.
    */

    if (
      !request.headers
        .get("Authorization")
        ?.startsWith("Bearer ")
    ) {
      return json(
        { error: "Please log in first" },
        401,
        cors
      );
    }

    try {

      const {
        subject,
        book,
        classLevel,
        syllabus
      } = await request.json();

      if (
        !subject ||
        !book ||
        !classLevel ||
        !syllabus ||
        syllabus.length > 30000
      ) {
        return json(
          {
            error:
              "Please provide subject, book, class and syllabus (maximum 30,000 characters)."
          },
          400,
          cors
        );
      }

      const prompt = `
Create accurate, student-friendly study notes using the information below.

Class: ${classLevel}
Subject: ${subject}
Book: ${book}

Syllabus:
${syllabus}

Treat the supplied syllabus as the required scope.
Do not invent extra syllabus topics.

Organise the notes with:

1. Chapter introduction
2. Topic-wise explanations in age-appropriate simple language
3. Important definitions
4. Key points
5. Important practice questions
6. Short answers
7. Long answers
8. Quick revision

Clearly say when the syllabus does not provide enough information.

Do not claim questions are guaranteed to appear in an exam.
`;

      const api =
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
        encodeURIComponent(env.GEMINI_API_KEY);

      const r = await fetch(api, {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt }
              ]
            }
          ]
        })
      });

      const data = await r.json();

      if (!r.ok) {
        return json(
          {
            error:
              data.error?.message || "AI provider error"
          },
          502,
          cors
        );
      }

      const notes = data.candidates?.[0]?.content?.parts
        ?.map(p => p.text || "")
        .join("\n")
        .trim();

      if (!notes) {
        return json(
          { error: "AI did not return notes" },
          502,
          cors
        );
      }

      return json({ notes }, 200, cors);

    } catch (e) {

      return json(
        {
          error:
            "Could not generate notes: " + e.message
        },
        500,
        cors
      );

    }
  }
};

function json(value, status, headers = {}) {

  return new Response(
    JSON.stringify(value),

    {
      status,

      headers: {
        ...headers,
        "Content-Type": "application/json"
      }
    }
  );
}
