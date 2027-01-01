// Use one set of destinations in the global list, section warnings and results.
export function ReviewActions({item, onSetting, onYear, descriptionId, owner}) {
  if (item.year && onYear) return <button type="button" className="text-action" aria-describedby={descriptionId}
    onClick={()=>onYear(item.year)}>{item.action}</button>;
  if (!onSetting) return null;
  // One window handles every field the item names.
  if (item.tool) return <button type="button" className="text-action" aria-describedby={descriptionId}
    onClick={()=>onSetting({tool:item.tool})}>{item.action}</button>;
  return item.targets.filter(target=>!owner || target.owner===owner).map(target=>{
    const links = target.links || [{action:item.action}];
    return links.map(({field,action})=><button type="button" className="text-action"
      key={target.owner+'-'+(field || target.fields[0])} aria-describedby={descriptionId}
      onClick={event=>onSetting(field ? {...target,fields:[field]} : target, event.currentTarget)}>
      {action}{target.name && ': '+target.name}
    </button>);
  });
}
