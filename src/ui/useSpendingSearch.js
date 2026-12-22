import { useEffect, useState } from 'react';
const percent = p => (p*100).toFixed(1)+'%';

export function useSpendingSearch(inputs, ready) {
  const [last,setLast] = useState(null);
  useEffect(()=>{
    if (!ready) return;
    let worker;
    const timer = setTimeout(()=>{
      worker = new Worker(new URL('../finance/summary.worker.js', import.meta.url), {type:'module'});
      const finish = data => {setLast({inputs,data}); worker.terminate();};
      worker.onmessage = ({data})=>finish(data);
      worker.onerror = ()=>finish({error:'Calculation unavailable.'});
      worker.postMessage({kind:'spending', inputs});
    },350);
    return ()=>{clearTimeout(timer);worker?.terminate();};
  },[inputs,ready]);
  return ready ? last?.inputs===inputs ? last.data : null : {status:'missing'};
}

export function rateLabel(bounds) {
  return !bounds ? 'Unavailable' : bounds.lower===bounds.upper ? percent(bounds.lower) : percent(bounds.lower)+'–'+percent(bounds.upper);
}
