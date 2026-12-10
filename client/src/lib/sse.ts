export interface SseEvent {
  event: string;
  data: unknown;
}

export async function readSseStream(
  response: Response,
  onEvent: (evt: SseEvent) => void
): Promise<void> {
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || `Stream failed with status ${response.status}`);
  }
  const reader = response.body?.getReader();
  if (!reader) return;

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";

    for (const block of blocks) {
      let eventName = "message";
      let dataStr = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataStr += line.slice(5).trim();
        }
      }
      if (dataStr) {
        onEvent({ event: eventName, data: JSON.parse(dataStr) });
      }
    }
  }
}
