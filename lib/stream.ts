export interface StreamResult {
  content: string;
  tokenCount?: number;
}

/**
 * Consumes a `text/event-stream` response body and calls `onDelta` with the
 * accumulated text after every chunk.
 *
 * Tolerates the shapes seen in the wild: `data:` lines split across chunks,
 * keep-alive comments, empty payloads, a trailing `[DONE]` marker, malformed
 * JSON and a final chunk that only carries usage.
 */
export async function consumeStream(
  response: Response,
  onDelta?: (text: string) => void
): Promise<StreamResult> {
  const body = response.body;
  if (!body) return { content: "" };

  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let tokenCount: number | undefined;

  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(":")) return;
    if (!trimmed.startsWith("data:")) return;

    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") return;

    let json: any;
    try {
      json = JSON.parse(payload);
    } catch {
      return;
    }

    const delta =
      json?.choices?.[0]?.delta?.content ??
      json?.choices?.[0]?.delta?.reasoning_content ??
      json?.choices?.[0]?.text ??
      json?.response ??
      "";

    if (typeof delta === "string" && delta.length > 0) {
      content += delta;
      onDelta?.(content);
    }

    const usageTokens = json?.usage?.total_tokens;
    if (typeof usageTokens === "number") tokenCount = usageTokens;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) handleLine(line);
    }

    buffer += decoder.decode();
    if (buffer) handleLine(buffer);
  } finally {
    reader.releaseLock();
  }

  return { content, tokenCount };
}
