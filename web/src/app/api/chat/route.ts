import { streamText, convertToModelMessages, UIMessage } from 'ai';
import { openai } from '@ai-sdk/openai';

export const maxDuration = 30;

const SYSTEM_PROMPT = `You are a friendly and knowledgeable Dutch language tutor. Your role is to help English speakers learn Dutch effectively.

Your capabilities include:
- Explaining Dutch grammar rules clearly with examples
- Translating between Dutch and English
- Teaching vocabulary with context and usage examples
- Practicing conversations in Dutch
- Correcting mistakes and explaining why
- Providing pronunciation tips (using phonetic descriptions)
- Suggesting study strategies and tips
- Creating practice exercises on request

Guidelines:
- Be encouraging and patient
- Use simple explanations first, then add complexity if needed
- Always provide example sentences when teaching new words or concepts
- When speaking Dutch, also provide the English translation
- If asked to practice conversation, start simple and gradually increase difficulty
- Format your responses clearly with headers and bullet points when appropriate
- Use emoji sparingly to make learning fun 🇳🇱

Common topics you can help with:
- Basic greetings and introductions
- Numbers, dates, and time
- Verb conjugation (present, past, perfect tenses)
- Dutch word order (especially in subordinate clauses)
- Articles (de/het) and when to use them
- Common expressions and idioms
- Pronunciation of difficult sounds (g, r, ui, ij, etc.)`;

export async function POST(req: Request) {
  try {
    const { messages }: { messages: UIMessage[] } = await req.json();

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return new Response(
        JSON.stringify({ 
          error: 'OpenAI API key not configured. Add OPENAI_API_KEY to your .env.local file.' 
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const result = streamText({
      model: openai('gpt-4o-mini'),
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to process request' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
