/* Shared public map data for Pharmacy Map and its in-conversation preview. */
(() => {
  const snapshot=window.JINQIAO_PHARMACY_SNAPSHOT||{};
  const station=Object.freeze({lat:31.2630973,lon:121.6072301,name:'Jinqiao Metro Station',city:'Shanghai',line:'Line 9'});
  function distance(lat,lon){const rad=n=>n*Math.PI/180,a=rad(station.lat),b=rad(lat),h=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(rad(lon-station.lon)/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(h)));}
  function normalize(elements){return (Array.isArray(elements)?elements:[]).map(x=>{
    const t=x.tags||{},lat=Number(x.lat??x.center?.lat),lon=Number(x.lon??x.center?.lon);if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
    const name=t['name:en']||t['brand:en']||({'万虹大药房':'Wanhong Pharmacy','药店':'Pharmacy'}[t.name])||'Local pharmacy';
    return {id:String(x.id),name,lat,lon,distance:distance(lat,lon),address:t['addr:street:en']?[t['addr:housenumber'],t['addr:street:en']].filter(Boolean).join(' '):'',phone:t.phone||t['contact:phone']||'',hours:t.opening_hours||'',source:'https://www.openstreetmap.org/'+(x.type||'node')+'/'+x.id};
  }).filter(x=>x&&x.distance<=3).sort((a,b)=>a.distance-b.distance).slice(0,12);}
  const position=place=>({left:(place.lon-121.578)/.06*100,top:(31.290-place.lat)/.049*100});
  const direction=place=>`${place.lat>=station.lat?'North':'South'}${place.lon<station.lon?'-west':'-east'} of Jinqiao Station`;
  function preview(places=normalize(snapshot.elements),updatedAt=snapshot.fetchedAt){return {center:{...station},updatedAt:updatedAt||'',pharmacies:places.filter(p=>Number.isFinite(p.distance)).slice().sort((a,b)=>a.distance-b.distance).slice(0,5).map(({id,name,lat,lon,distance,address})=>({id,name,lat,lon,distance,address}))};}
  window.JinqiaoPharmacies=Object.freeze({station,normalize,position,direction,preview});
})();
