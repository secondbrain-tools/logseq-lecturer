// For one fixed sum, each independent throw either hits it or misses it.
// Start at zero hits and walk the binomial mass function up to both quantiles.
// Here p <= 1/6 and n <= 300, so the initial probability stays representable.
export function predictionRange(n,p) {
  let mass = (1-p)**n;
  let cumulative = mass;
  let k = 0;
  return [.025,.975].map(tail => {
    while (cumulative < tail && k < n) {
      mass *= (n-k)/(k+1) * p/(1-p);
      cumulative += mass;
      k++;
    }
    return k;
  });
}

export function compareRolls(state,n) {
  const counts = state.expectedShares.map(() => 0);
  for (const faces of state.rolls.slice(0,n)) {
    const sum = faces.reduce((a,b) => a+b);
    counts[sum-state.minSum]++;
  }
  const bins = state.expectedShares.map((p,i) => ({
    sum: state.minSum+i, count: counts[i], share: n ? counts[i]/n : 0,
    p, expected: p*n, range: predictionRange(n,p),
  }));
  const high = Math.max(...counts);
  const best = Math.max(...state.expectedShares);
  return {
    bins, high,
    leaders: n ? bins.filter(b=>b.count === high).map(b=>b.sum) : [],
    favorites: bins.filter(b=>best-b.p < 1e-12).map(b=>b.sum),
  };
}
