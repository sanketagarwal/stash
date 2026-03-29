import Anthropic from "@anthropic-ai/sdk";
import { summaryAndTagsPrompt } from "./prompts";

const client = new Anthropic();

export async function generateSummaryAndTags(
  url: string,
  title: string
): Promise<{ summary: string; tags: string[]; readingTime: number | null }> {
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 256,
    messages: [
      {
        role: "user",
        content: summaryAndTagsPrompt(url, title),
      },
    ],
  });

  const text =
    message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const parsed = JSON.parse(text);
    const readingTime = typeof parsed.readingTime === "number" && parsed.readingTime >= 1
      ? Math.round(parsed.readingTime)
      : null;
    return {
      summary: parsed.summary ?? "",
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      readingTime,
    };
  } catch {
    return { summary: "", tags: [], readingTime: null };
  }
}
