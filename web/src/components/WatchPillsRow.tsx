import type { CSSProperties } from "react";
import { standoutAspectLabel } from "../constants";
import { sortPillsAlphabetically } from "./WatchEnrichmentFields";
import { WatchFormatBadge } from "./WatchFormatIcon";

type Props = {
  watchFormat?: string | null;
  watchPlatform?: string | null;
  standoutAspects?: readonly string[];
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
  watchPlatform,
  standoutAspects,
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

  const aspectNodes = (standoutAspects ?? []).map((aspect) => (
    <span key={aspect} className="badge aspect-pill" style={pillStyle}>
      ✦ {standoutAspectLabel(aspect)}
    </span>
  ));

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
      {watchPlatform && (
        <span className="badge platform-pill" style={pillStyle}>
          {watchPlatform}
        </span>
      )}
      {aspectNodes}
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
