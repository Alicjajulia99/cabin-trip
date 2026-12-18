import type { ReactNode } from "react";

// [the recipe](https://example.com)  |  https://example.com  |  www.example.com
const TOKENS = String.raw`\[([^\]\n]{1,200})\]\(((?:https?:\/\/|www\.)[^\s)]+)\)|((?:https?:\/\/|www\.)[^\s<]*[^\s<.,;:!?)\]'"])`;

const prettyUrl = (url: string) => {
  const short = url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  return short.length > 42 ? short.slice(0, 40) + "…" : short;
};
const withProtocol = (url: string) => (/^https?:\/\//i.test(url) ? url : "https://" + url);

/**
 * Shows text with clickable links. Supports plain web addresses and
 * [word](address) links made with the "Add link" button.
 * Only http(s) links are created, and nothing is rendered as HTML.
 */
export function RichText({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  const re = new RegExp(TOKENS, "gi");
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const raw = m[2] || m[3];
    out.push(
      <a key={m.index} href={withProtocol(raw)} target="_blank" rel="noopener noreferrer">
        {m[1] || prettyUrl(raw)}
      </a>,
    );
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
