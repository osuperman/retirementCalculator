import { guardrailMarkets } from './guardrailModel.js';

self.onmessage=({data})=>{
  try {
    const report=guardrailMarkets(data,500,()=>self.postMessage({halfway:true}));
    self.postMessage({report});
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
