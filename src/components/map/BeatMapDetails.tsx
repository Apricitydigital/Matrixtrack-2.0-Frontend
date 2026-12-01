import type {MapAsset} from '../../services/operationsMap';
import {beatDetails} from '../../services/beatMap';
import {statusTone} from '../../services/presentation';

export function BeatMapDetails({asset}:{asset:MapAsset}){
  if(asset.module!=='sweeping')return null;
  const detail=beatDetails(asset),coordinate=(p?:[number,number])=>p?p.map(n=>n.toFixed(6)).join(', '):'Unavailable';
  return <div className="beat-map-details" style={{borderColor:{red:'#cd626b',yellow:'#c9a04c',green:'#4e9c7e',neutral:'#91a0ad'}[statusTone(asset.state)]}}>
    <dl><div><dt>Beat length</dt><dd>{detail.length}</dd></div>
      <div><dt>Start point</dt><dd>{coordinate(detail.start)}</dd></div>
      <div><dt>End point</dt><dd>{coordinate(detail.end)}</dd></div></dl>
    <small>Length follows the uploaded route. Start and end follow its coordinate order.</small>
    <h3>Beat points ({detail.displayPoints.length})</h3>
    <small>{detail.registeredPoints.length} registered / {detail.reportedPoints.length} reported / {detail.referencePoints.length} route reference</small>
    {!!detail.points.length&&<p>{detail.points.filter(p=>p.imageReceived).length} / {detail.points.length} points with images received for the selected date. ✓ marks an image received.</p>}
    {!detail.registeredPoints.length&&<p>No registered inspection point coordinates are available for this beat.</p>}
    {!!detail.reportedPoints.length&&<><h3>Reported image locations ({detail.reportedPoints.length})</h3><p>Showing saved report locations where registered coordinates are unavailable.</p></>}
    {!!detail.referencePoints.length&&<p>Missing locations are shown as evenly spaced route reference points. These are display positions, not registered inspection locations.</p>}
    {!!detail.displayPoints.length&&<ol className="beat-coordinate-list">{detail.displayPoints.map((p,i)=><li key={i} className={p.imageReceived?'point-image-received':''}><strong>{p.label}{p.imageReceived?' ✓':''}</strong><span>{coordinate(p.coordinate)}{p.source!=='registered'&&<small>{p.source==='route reference'?'Route reference (display only)':p.source==='reported target'?'Saved report point':'Photo capture location'}</small>}<small>{p.source==='route reference'?'No saved location':p.imageReceived?`${p.photoCount} image(s) received`:'No image received'}</small></span></li>)}</ol>}
  </div>;
}
