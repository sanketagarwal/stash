import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export async function generateSummaryAndTags(
  url: string,
  title: string
): Promise<{ summary: string; tags: string[] }> {
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 256,
    messages: [
      {
        role: "user",
        content: `Given this webpage:
URL: ${url}
Title: ${title}

Return a JSON object with:
- "summary": a 2-sentence summary of what this page is about
- "tags": an array of 3-5 lowercase tags relevant to the content

Respond with ONLY the JSON object, no markdown fences or other text.`,
      },
    ],
  });

  const text =
    message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const parsed = JSON.parse(text);
    return {
      summary: parsed.summary ?? "",
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    };
  } catch {
    return { summary: "", tags: [] };
  }
}
