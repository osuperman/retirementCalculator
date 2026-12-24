import { pairedMarkets } from './pairedMarkets.js';

self.onmessage = ({data:{inputs, source}}) => {
  try {
    const scores = pairedMarkets(inputs, source, 500, 721, done => self.postMessage({done}));
    self.postMessage({scores});
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
