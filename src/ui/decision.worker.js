import { searchDecisions } from '../finance/decisionSearch.js';

self.onmessage=({data:{inputs,options}})=>{
  try {
    const report=searchDecisions(inputs,options,(tested,total)=>self.postMessage({tested,total}));
    self.postMessage({report});
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
