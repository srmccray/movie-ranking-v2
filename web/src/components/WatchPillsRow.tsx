import type { CSSProperties } from "react";
import { sortPillsAlphabetically } from "./WatchEnrichmentFields";
import { WatchFormatBadge } from "./WatchFormatIcon";

type Props = {
  watchFormat?: string | null;
  wouldNotRewatch?: boolean;
  tags?: readonly string[];
  watchedWith?: readonly string[];
  showFormat?: boolean;
  showTags?: boolean;
  showCompanions?: boolean;
  companionsFirst?: boolean;
  inlineMargin?: boolean;
};

export function WatchPillsRow({
  watchFormat,
  wouldNotRewatch = false,
  tags,
  watchedWith,
  showFormat = true,
  showTags = true,
  showCompanions = true,
  companionsFirst = false,
  inlineMargin = false,
}: Props) {
  const sortedTags = showTags ? sortPillsAlphabetically(tags) : [];
  const sortedCompanions = showCompanions ? sortPillsAlphabetically(watchedWith) : [];
  const pillStyle: CSSProperties | undefined = inlineMargin ? { marginLeft: 6 } : undefined;
  const formatStyle: CSSProperties | undefined = inlineMargin ? { marginLeft: 8 } : undefined;

  const tagNodes = sortedTags.map((t) => (
    <span key={t} className="badge tag-pill" style={pillStyle}>
      #{t}
    </span>
  ));
  const companionNodes = sortedCompanions.map((person) => (
    <span key={person} className="badge companion-pill" style={pillStyle}>
      👤 {person}
    </span>
  ));

  return (
    <>
      {showFormat && <WatchFormatBadge format={watchFormat} style={formatStyle} />}
      {wouldNotRewatch && (
        <span className="badge one-done-pill" style={pillStyle}>
          One &amp; Done
        </span>
      )}
      {companionsFirst ? (
        <>
          {companionNodes}
          {tagNodes}
        </>
      ) : (
        <>
          {tagNodes}
          {companionNodes}
        </>
      )}
    </>
  );
}
