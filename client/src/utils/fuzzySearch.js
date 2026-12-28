const normalize = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const levenshtein = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 4;

  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
};

/**
 * Ranks a list of items against a search query, returning exact matches first
 * and related/fuzzy matches if no exact match exists.
 */
export const smartFilter = (items, query, getFields) => {
  const clean = normalize(query);
  if (!clean) return { results: items, showingRelated: false };

  const tokens = clean.split(' ').filter((t) => t.length >= 2);
  const scored = items
    .map((item) => {
      const fields = getFields(item).map(normalize).filter(Boolean);
      const full = fields.join(' ');
      const words = full.split(' ').filter(Boolean);
      const primary = fields[0] || '';

      let score = 0;
      let exact = false;

      if (primary === clean) {
        score += 100;
        exact = true;
      } else if (primary.includes(clean)) {
        score += 70;
        exact = true;
      } else if (full.includes(clean)) {
        score += 50;
        exact = true;
      }

      tokens.forEach((tok) => {
        if (full.includes(tok)) {
          score += 20;
        } else {
          let best = 4;
          for (const w of words) {
            if (w.length < 3) continue;
            const d = levenshtein(tok, w);
            if (d < best) best = d;
          }
          const maxDist = tok.length >= 6 ? 2 : 1;
          if (best <= maxDist) score += 10;
        }
      });

      return { item, score, exact };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const hasExact = scored.some((x) => x.exact);
  return {
    results: scored.map((x) => x.item),
    showingRelated: !hasExact && scored.length > 0
  };
};
