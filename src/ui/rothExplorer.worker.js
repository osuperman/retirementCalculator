import { spendingSearch } from '../finance/engine.js';
import { exploreRoth } from './rothAnalysis.js';

self.onmessage = ({data}) => {
  try {
    if (data.limits) {
      // Different target schedules can produce the same deterministic path.
      // Keep each schedule fixed while testing alternate spending.
      for (const {name,plan} of data.limits) self.postMessage({name,limit:spendingSearch(plan)});
      self.postMessage({complete:true});
    } else self.postMessage({choices:exploreRoth(data.inputs,data.options)});
  } catch (error) { self.postMessage({error:error.message}); }
};
