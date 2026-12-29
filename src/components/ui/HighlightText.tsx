import { buildHighlightSegments } from '../../utils/format.ts';

interface HighlightTextProps {
  text: string;
  matchedTokens: readonly string[];
}

/**
 * Safely renders matched keyword highlights using plain React text nodes and <mark> elements.
 * Never uses dangerouslySetInnerHTML.
 */
export function HighlightText({ text, matchedTokens }: HighlightTextProps) {
  const segments = buildHighlightSegments(text, matchedTokens);

  if (segments.length === 1 && !segments[0]?.highlighted) {
    return <>{text}</>;
  }

  return (
    <>
      {segments.map((seg, idx) =>
        seg.highlighted ? (
          <mark
            key={`${idx}-${seg.text}`}
            className="rounded-[3px] bg-teal-100/90 px-0.5 text-slate-950"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={`${idx}-${seg.text}`}>{seg.text}</span>
        ),
      )}
    </>
  );
}
