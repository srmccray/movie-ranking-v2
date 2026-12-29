import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnalyticsCompanionsAndScale } from "../components/analytics/AnalyticsCompanionsAndScale";
import { AnalyticsDeepDiveCards } from "../components/analytics/AnalyticsDeepDiveCards";
import {
  apportionCalibrationPercentages,
  apportionSliceWholePercentages,
  apportionWholePercentages,
} from "../utils/percentages";
import { makeDashboardPayload } from "./testHelpers";

describe("Largest-Remainder 100% Percentage Apportionment (US-0131)", () => {
  it("apportions whole percentages strictly to 100% without 99% or 101% drift", () => {
    expect(apportionWholePercentages([])).toEqual([]);
    expect(apportionWholePercentages([0, 0])).toEqual([0, 0]);
    expect(apportionWholePercentages([65, 1])).toEqual([98, 2]);
    expect(apportionWholePercentages([1, 1, 1])).toEqual([34, 33, 33]);
    expect(apportionWholePercentages([199, 1])).toEqual([99, 1]);

    // Truncated top-6 language slice (<100% total) preserves unshown remainder
    const sliced = apportionSliceWholePercentages([
      { count: 50, sharePct: 74.6 },
      { count: 5, sharePct: 7.5 },
      { count: 4, sharePct: 6.0 },
      { count: 3, sharePct: 4.5 },
      { count: 2, sharePct: 3.0 },
      { count: 1, sharePct: 1.5 },
    ]);
    expect(sliced.reduce((a, b) => a + b, 0)).toBeLessThan(100);

    // Complete 2-language partition ([65, 1]) sums strictly to 100%
    expect(
      apportionSliceWholePercentages([
        { count: 65, sharePct: 98.5 },
        { count: 1, sharePct: 1.5 },
      ]),
    ).toEqual([98, 2]);

    expect(apportionCalibrationPercentages(66, 98.5, 1.5, 0)).toEqual([98, 2, 0]);
  });

  it("renders 98% and 2% (never 99% and 2%) for 65/66 vs 1/66 in Venue Formats, World Cinema, and Companions", () => {
    const dashboard = makeDashboardPayload({
      formats: [
        { watch_format: "home", watches: 65, share_pct: 98.5, average_rating: 3.2 },
        { watch_format: "theater", watches: 1, share_pct: 1.5, average_rating: 4.0 },
      ],
      languages: [
        { language: "en", watches: 65, share_pct: 98.5, average_rating: 3.2 },
        { language: "ja", watches: 1, share_pct: 1.5, average_rating: 4.0 },
      ],
      critic_calibration: {
        mean_delta: 0.1,
        compared_count: 66,
        higher_pct: 98.5,
        aligned_pct: 1.5,
        lower_pct: 0,
        underrated_gem: null,
        hot_take: null,
        consensus_favorite: null,
      },
      companions: {
        solo_watches: 1,
        crew_watches: 65,
        solo_pct: 1.5,
        crew_pct: 98.5,
        solo_avg_rating: 3.0,
        crew_avg_rating: 3.2,
        companions: [],
      },
    });

    render(
      <>
        <AnalyticsDeepDiveCards
          dashboard={dashboard}
          section="left"
          onInspectMovie={vi.fn()}
          onDrilldown={vi.fn()}
        />
        <AnalyticsDeepDiveCards
          dashboard={dashboard}
          section="right"
          onInspectMovie={vi.fn()}
          onDrilldown={vi.fn()}
        />
        <AnalyticsCompanionsAndScale
          dashboard={dashboard}
          onInspectMovie={vi.fn()}
          onDrilldown={vi.fn()}
        />
      </>,
    );

    expect(screen.getAllByText("98% · 3.2 ★")).toHaveLength(2);
    expect(screen.getAllByText("2% · 4.0 ★")).toHaveLength(2);
    expect(screen.getByText("Higher 98%")).toBeInTheDocument();
    expect(screen.getByText("Aligned 2%")).toBeInTheDocument();
    expect(screen.getByText("98% Crew · 2% Solo")).toBeInTheDocument();
    expect(screen.queryByText(/99%/)).not.toBeInTheDocument();
  });
});
