// A pale column with a solid edge. The edge keeps stacked amounts apart in grayscale.
export function PaleBar({x,y,width,height,fill}) {
  return height>0 ? <g><rect {...{x,y,width,height,fill}} fillOpacity={.2}/><rect {...{x,y,width,fill}} height={Math.min(height,2.5)}/></g> : null;
}
