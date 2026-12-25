export function apportionWholePercentages(weights: readonly number[]): number[] {
  const cleaned = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  if (cleaned.length === 0) return [];
  const total = cleaned.reduce((acc, w) => acc + w, 0);
  if (total <= 0) return cleaned.map(() => 0);

  const allIntegers = cleaned.every((w) => Number.isInteger(w));
  const floors = cleaned.map((w) =>
    allIntegers ? Math.floor((w * 100) / total) : Math.floor((w * 100) / total),
  );
  const remainders = cleaned.map((w, idx) =>
    allIntegers ? (w * 100) % total : (w * 100) / total - floors[idx],
  );

  const nonzeroCount = cleaned.filter((w) => w > 0).length;
  if (nonzeroCount <= 100) {
    for (let idx = 0; idx < cleaned.length; idx += 1) {
      if (cleaned[idx] > 0 && floors[idx] === 0) {
        floors[idx] = 1;
        remainders[idx] = -1;
      }
    }
  }

  const diff = 100 - floors.reduce((acc, v) => acc + v, 0);
  if (diff > 0) {
    const order = cleaned
      .map((_, idx) => idx)
      .sort((a, b) => remainders[b] - remainders[a] || cleaned[b] - cleaned[a] || a - b);
    for (let k = 0; k < diff && k < order.length; k += 1) {
      floors[order[k]] += 1;
    }
  } else if (diff < 0) {
    const order = cleaned
      .map((_, idx) => idx)
      .filter((idx) => floors[idx] > 1)
      .sort((a, b) => remainders[a] - remainders[b] || cleaned[a] - cleaned[b] || b - a);
    let need = -diff;
    for (const idx of order) {
      const take = Math.min(need, floors[idx] - 1);
      floors[idx] -= take;
      need -= take;
      if (need === 0) break;
    }
  }

  return floors;
}

export function apportionSliceWholePercentages(
  items: readonly { count: number; sharePct: number }[],
): number[] {
  if (items.length === 0) return [];
  const shownCount = items.reduce((acc, it) => acc + Math.max(0, it.count), 0);
  const shownPct = items.reduce((acc, it) => acc + Math.max(0, it.sharePct), 0);
  if (shownCount <= 0) return items.map(() => 0);
  if (shownPct >= 99.95) {
    return apportionWholePercentages(items.map((it) => it.count));
  }
  const hiddenCount = Math.max(1, Math.round((shownCount * (100 - shownPct)) / shownPct));
  return apportionWholePercentages([...items.map((it) => it.count), hiddenCount]).slice(
    0,
    items.length,
  );
}

export function apportionCalibrationPercentages(
  comparedCount: number,
  higherPct: number,
  alignedPct: number,
  lowerPct: number,
): [number, number, number] {
  if (comparedCount <= 0) return [0, 0, 0];
  const recovered = [higherPct, alignedPct, lowerPct].map((p) =>
    Math.round((p / 100) * comparedCount),
  );
  if (recovered[0] + recovered[1] + recovered[2] === comparedCount) {
    const [h, a, l] = apportionWholePercentages(recovered);
    return [h, a, l];
  }
  const [h, a, l] = apportionWholePercentages([higherPct, alignedPct, lowerPct]);
  return [h, a, l];
}
