/* Las coordenadas se envían al servicio de rutas solo al solicitar una ruta a pie. */
(()=>{
 const controls=document.getElementById('walkingControls'),status=document.getElementById('walkingStatus');
 let destination=null,line=null,request=null,generation=0,lastOrigin=null,lastRequested=0;
 function clear(){generation++;if(request)request.abort();request=null;destination=null;lastOrigin=null;lastRequested=0;if(line&&map)map.removeLayer(line);line=null;controls.hidden=true;}
 function distance(a,b){const r=Math.PI/180,dy=(b.latitude-a.latitude)*r,dx=(b.longitude-a.longitude)*r;const h=Math.sin(dy/2)**2+Math.cos(a.latitude*r)*Math.cos(b.latitude*r)*Math.sin(dx/2)**2;return 6371000*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)));}
 async function route(fit){
  if(!destination)return;
  const origin=window.guideLocation?.getPosition();
  if(!origin){status.textContent='Esperando tu ubicación. Permite el acceso; la ruta aparecerá al obtener señal.';return;}
  if(origin.accuracy>150){status.textContent='La ubicación todavía es imprecisa. Esperando una señal mejor para calcular la ruta…';return;}
  if(request)request.abort();
  const current=++generation,controller=new AbortController();request=controller;lastRequested=Date.now();lastOrigin=origin;
  const target=destination;status.textContent='Calculando ruta a pie a '+target[1]+'…';
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
   const coordinates=origin.longitude+','+origin.latitude+';'+target[7]+','+target[6];
   const response=await fetch('https://routing.openstreetmap.de/routed-foot/route/v1/foot/'+coordinates+'?overview=full&geometries=geojson&steps=false',{signal:controller.signal});
   if(!response.ok)throw Error();const data=await response.json(),r=data.routes?.[0];
   if(data.code!=='Ok'||!r||!Number.isFinite(r.distance)||!Number.isFinite(r.duration)||r.distance<0||r.duration<0||!Array.isArray(r.geometry?.coordinates)||r.geometry.coordinates.length<2)throw Error();
   const points=r.geometry.coordinates.map(p=>{if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>180||Math.abs(p[1])>90)throw Error();return [p[1],p[0]];});
   if(current!==generation||!destination)return;
   if(line)map.removeLayer(line);line=L.polyline(points,{color:'#176dcc',weight:6,opacity:.85}).addTo(map);
   window.guideLocation.pauseFollowing();
   if(fit)map.fitBounds(line.getBounds(),{padding:[30,30],maxZoom:17});
   const length=r.distance<1000?Math.round(r.distance)+' m':(r.distance/1000).toFixed(1).replace('.',',')+' km';
   status.textContent=target[1]+' · '+length+' · '+Math.max(1,Math.round(r.duration/60))+' min a pie aprox. La ruta se actualiza al avanzar.';
  }catch(error){if(current===generation&&destination)status.textContent='No se pudo calcular la ruta. Revisa la conexión y vuelve a tocar Ruta a pie en el lugar.';}
  finally{clearTimeout(timer);if(current===generation)request=null;}
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-walk-place]');if(!button)return;
  const place=P.find(p=>p[9]===button.dataset.walkPlace);if(!place||!Number.isFinite(place[6])||!Number.isFinite(place[7]))return;
  clear();destination=place.slice();controls.hidden=false;map.closePopup();
  if(window.guideLocation.getPosition())route(true);else{status.textContent='Buscando tu ubicación para calcular la ruta…';window.guideLocation.start();}
 });
 window.addEventListener('guide-location-update',()=>{
  if(!destination)return;const origin=window.guideLocation.getPosition();
  if(!line&&!request){if(!lastRequested||Date.now()-lastRequested>=30000)route(true);return;}
  if(origin&&lastOrigin&&!request&&Date.now()-lastRequested>=30000&&distance(lastOrigin,origin)>=35)route(false);
 });
 window.addEventListener('guide-location-stopped',()=>{if(destination){clear();}});
 document.getElementById('clearWalkingRoute').addEventListener('click',clear);
 window.addEventListener('pagehide',clear);
})();
