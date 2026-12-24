import {matchedStress,stressSweep} from './stressAnalysis.js';

self.onmessage=({data:{inputs,trial,range}})=>{
  try {
    const report=range ? stressSweep(inputs,range)
      : matchedStress(inputs,trial,500,done=>self.postMessage({done}));
    self.postMessage({report});
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
