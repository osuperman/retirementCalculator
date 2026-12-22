// Price coverage and fund it together. Each probe starts with unchanged balances.
// At a cliff there may be two solutions, or none under the selected draw order.
export function solveCoverage({ evaluate, surcharge, credit, ceiling }) {
  const candidates = [];
  let fallback;
  const seen = new Set();
  const probe = (premiumCredit, extra) => {
    const key = premiumCredit + '/' + extra;
    if (seen.has(key)) return null;
    seen.add(key);
    const result = evaluate(premiumCredit, extra);
    const irmaa = surcharge(result);
    const aca = credit(result);
    const row = { ...result, irmaaSurcharge: extra, acaSubsidy: premiumCredit,
      irmaaConverged: Math.abs(irmaa-extra)<.005, acaConverged: Math.abs(aca-premiumCredit)<.005 };
    if (!premiumCredit && (!fallback || row.irmaaConverged)) fallback = row;
    if (row.irmaaConverged && row.acaConverged && result.solve.converged) candidates.push(row);
    return {aca, irmaa, row};
  };
  // Preserve a reconciled full-price scenario even if no subsidy solution exists.
  let extra = 0;
  for (let i=0;i<10;i++) {
    const p = probe(0, extra);
    if (!p || p.row.irmaaConverged) break;
    extra = p.irmaa;
  }
  if (ceiling > 0) {
    // Probe from both sides. Intermediate starts catch an eligible interval
    // between the lower eligibility floor and the upper income cliff.
    const starts = [credit(fallback), ceiling, ceiling/2];
    if (!starts[0]) starts.push(ceiling/4, ceiling*.75);
    for (const start of starts) {
      let amount = start, irmaa = fallback.irmaaSurcharge;
      for (let i=0;i<32;i++) {
        const p = probe(amount, irmaa);
        if (!p || (p.row.irmaaConverged && p.row.acaConverged)) break;
        amount = p.aca;
        irmaa = p.irmaa;
      }
    }
  }
  candidates.sort((a,b)=>b.acaSubsidy-a.acaSubsidy);
  const best = candidates[0] ?? fallback;
  return {...best, multiple: candidates.some(c=>Math.abs(c.acaSubsidy-best.acaSubsidy)>1)};
}
