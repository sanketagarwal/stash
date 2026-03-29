export function summaryAndTagsPrompt(url: string, title: string): string {
  return `Given this webpage:
URL: ${url}
Title: ${title}

Return a JSON object with:
- "summary": a 2-sentence summary of what this page is about
- "tags": an array of 3-5 lowercase tags relevant to the content
- "readingTime": estimated reading time in minutes (integer, minimum 1) based on typical page content length for this type of page

Respond with ONLY the JSON object, no markdown fences or other text.`;
}
