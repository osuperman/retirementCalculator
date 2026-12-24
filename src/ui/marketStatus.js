// Only report a result for the current inputs. Incomplete runs give bounds,
// never a made-up point estimate or a zero for an unavailable result.
export function marketStatus({blocked, running, stale, error, result, flexible}) {
  if (blocked) return 'blocked';
  if (running) return 'running';
  if (error) return 'error';
  if (stale) return 'stale';
  if (!result) return 'idle';
  if (result.blockers?.length) return 'blocked';
  const range = flexible ? result.flexible : result.fixed;
  if (!result.numSims || result.invalidRunCount >= result.numSims ||
    !Number.isFinite(range?.lower) || !Number.isFinite(range?.upper)) return 'unavailable';
  return 'ready';
}
