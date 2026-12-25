import { makeScenarioId } from './scenarioStore.js';

// Metadata is optional on v1 records. No plan becomes a base implicitly.
export function scenarioSnapshot(name, inputs, fromSample=false) {
  return {id:makeScenarioId(), name:name.trim(), inputs:structuredClone(inputs), savedAt:Date.now(), ...(fromSample ? {fromSample:true} : {})};
}

export function changeScenario(plans, id, action, details = {}) {
  const item = plans.find(p => p.id === id);
  if (!item) throw Error('Choose an existing plan.');
  switch (action) {
    case 'base':
      if (item.archived) throw Error('Restore the plan before making it the base.');
      return plans.map(p => ({...p, isBase:p.id === id && !item.isBase}));
    case 'details': {
      const name = details.name.trim();
      if (!name || name.length > 100 || details.notes.length > 2000) throw Error('Check the plan name and notes.');
      return plans.map(p => p === item ? {...p,name,notes:details.notes.trim()} : p);
    }
    case 'archive':
      if (item.isBase) throw Error('Release the base plan before archiving it.');
      return plans.map(p => p === item ? {...p, archived:!p.archived} : p);
    default: throw Error('Unknown plan action.');
  }
}

export function visiblePlans(plans) {
  return plans.filter(p => !p.archived).sort((a,b) => Number(!!b.isBase) - Number(!!a.isBase));
}
