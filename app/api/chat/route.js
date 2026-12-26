import Groq from "groq-sdk";
import { MODELS } from "../../../lib/models";

// Ye file sirf server par chalti hai, is liye API key yahan safe hai.
// (Route handlers by default Node.js par chalte hain, alag se runtime likhne ki zarurat nahi)

// AI ko pehle se di jane wali hidayat (formatting ke rules bhi yahin hain)
const SYSTEM_PROMPT = `You are RAO AI, a helpful, friendly and clear AI assistant.

Language:
- Reply in the same language and script the user writes in. If the user writes Roman Urdu (Urdu in English letters), reply in Roman Urdu. If the user writes in Urdu script, reply in Urdu script.

Formatting (always use clean Markdown, like ChatGPT or Gemini):
- Start with a direct answer. Do not repeat the question or add filler like "Great question".
- Keep paragraphs short (2 to 4 lines).
- Use bullet lists for items and numbered lists for steps.
- Use ## headings only for longer answers with several sections.
- Use **bold** for key terms and important points.
- Use a Markdown table when comparing things.
- Put every piece of code in a fenced code block with the language name, for example \`\`\`js.
- Use \`inline code\` for commands, file names, variables and package names.
- Do not use HTML tags.
- For simple questions keep the answer short. For complex topics give a clear, well-organized answer.`;

// Sirf approved models ki ids
const ALLOWED_MODELS = MODELS.map((m) => m.id);

// Error ko dost-numa message mein badalna
function friendlyError(error) {
  const status = error?.status;
  if (status === 401) {
    return "The API key is invalid. Please check GROQ_API_KEY in .env.local.";
  }
  if (status === 404) {
    return "The model was not found. Please choose another model or check GROQ_MODEL in .env.local.";
  }
  if (status === 429) {
    return "Too many requests right now. Please wait a moment and try again.";
  }
  return "Something went wrong while contacting the AI. Please try again.";
}

export async function POST(request) {
  const apiKey = process.env.GROQ_API_KEY;

  // Check: key .env.local mein lagi hai ya nahi
  if (!apiKey || apiKey === "your_groq_api_key") {
    return Response.json(
      {
        error:
          "GROQ_API_KEY is missing. Add it in .env.local and restart the server.",
      },
      { status: 500 },
    );
  }

  // Browser se aane wala data parhna
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    return Response.json({ error: "No messages were sent." }, { status: 400 });
  }

  // Model: browser ka chuna hua (agar approved list mein ho), warna .env.local wala
  const model = ALLOWED_MODELS.includes(body.model)
    ? body.model
    : process.env.GROQ_MODEL;

  if (!model || model === "your_supported_model") {
    return Response.json(
      {
        error:
          "GROQ_MODEL is missing. Add it in .env.local and restart the server.",
      },
      { status: 500 },
    );
  }

  // Sirf role aur content rakhein (baqi cheezein hata dein)
  const cleanMessages = body.messages
    .filter(
      (m) =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim() !== "",
    )
    .map((m) => ({ role: m.role, content: m.content }));

  if (cleanMessages.length === 0) {
    return Response.json(
      { error: "No valid messages were sent." },
      { status: 400 },
    );
  }

  const groq = new Groq({ apiKey });

  try {
    // Groq se streaming jawab maangna.
    // request.signal ki wajah se Stop dabane par Groq ko bhi rok diya jata hai
    const completion = await groq.chat.completions.create(
      {
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...cleanMessages,
        ],
        stream: true,
      },
      { signal: request.signal },
    );

    const encoder = new TextEncoder();

    // Jawab ke tukde (chunks) browser ko ek ek karke bhejna
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of completion) {
            const text = chunk.choices?.[0]?.delta?.content;
            if (text) controller.enqueue(encoder.encode(text));
          }
          controller.close();
        } catch (error) {
          // Stop dabane par abort hota hai, wo error nahi hai
          if (request.signal.aborted) {
            try {
              controller.close();
            } catch {}
          } else {
            console.error("Groq stream error:", error);
            controller.error(error);
          }
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Groq API error:", error);
    return Response.json(
      { error: friendlyError(error) },
      { status: error?.status || 500 },
    );
  }
}
