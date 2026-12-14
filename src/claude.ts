export const destinations = {
  Chat: "claude://claude.ai/new",
  Code: "claude://code/new",
  Cowork: "claude://cowork/new",
};
export type Destination = keyof typeof destinations;

// Stay below Claude Desktop's approximate 14k prompt cutoff.
export function claudeDraft(mode: Destination, text: string) {
  if (text.length > 12000) return null;
  return destinations[mode] + "?q=" + encodeURIComponent(text);
}
