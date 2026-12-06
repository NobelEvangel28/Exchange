import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const SYSTEM = `You are Evangel AI, the friendly assistant on this image conversion website.
You help people convert images to PDF, PNG, JPEG, JPG, WORD, WEBP, GIF, PPTX and PPT, and you answer general questions.
Reply in the same language the user writes in (English, Telugu, or Tenglish).
If anyone asks who developed, created or made you, reply exactly: NOBEL EVANGEL WAS CREATED.`;

export async function POST(request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    return NextResponse.json({ error: 'Chat is not configured on the server.' }, { status: 500 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-20).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content || '').slice(0, 4000),
  }));

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'system', content: SYSTEM }, ...messages],
        temperature: 0.6,
        max_tokens: 800,
      }),
    });

    if (!res.ok) {
      console.error('Groq error:', res.status, await res.text());
      return NextResponse.json({ error: 'Evangel AI is unavailable right now. Please try again.' }, { status: 502 });
    }

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content || 'Sorry, I could not answer that.';
    return NextResponse.json({ reply });
  } catch (err) {
    console.error('Chat failed:', err);
    return NextResponse.json({ error: 'Network error. Please try again.' }, { status: 502 });
  }
}
