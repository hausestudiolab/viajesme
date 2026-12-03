/* La ubicación se usa únicamente en este mapa; no se guarda ni sincroniza. */
(()=>{
 const button=document.getElementById('locateMe'),status=document.getElementById('locationStatus');
 let watch=null,point=null,accuracy=null,last=null,following=false,centerNext=false;
 const label=()=>{button.textContent=watch===null?'Mi ubicación':'Detener ubicación';button.setAttribute('aria-pressed',String(watch!==null));};
 function stop(message){if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;following=false;centerNext=false;if(point&&map)map.removeLayer(point);if(accuracy&&map)map.removeLayer(accuracy);point=null;accuracy=null;last=null;label();status.textContent=message;window.dispatchEvent(new CustomEvent('guide-location-stopped'));}
 function draw(){
  if(!last||!map)return;
  const position=[last.latitude,last.longitude];
  if(!accuracy)accuracy=L.circle(position,{radius:last.accuracy,color:'#2879d0',weight:1,fillColor:'#2879d0',fillOpacity:0.10,interactive:false}).addTo(map);
  else accuracy.setLatLng(position).setRadius(last.accuracy);
  if(!point)point=L.circleMarker(position,{radius:8,color:'#fff',weight:3,fillColor:'#1674de',fillOpacity:1}).addTo(map).bindPopup('Tu ubicación actual');
  else point.setLatLng(position);
  if(centerNext){map.setView(position,16);centerNext=false;}else if(following)map.panTo(position,{animate:false});
 }
 button.addEventListener('click',()=>{
  if(watch!==null){stop('Ubicación detenida.');return;}
  if(!window.isSecureContext||!navigator.geolocation){status.textContent='La ubicación requiere HTTPS y un navegador compatible.';return;}
  initMap();if(!map){status.textContent='Primero carga el mapa y vuelve a intentarlo.';return;}
  following=true;centerNext=true;status.textContent='Buscando tu ubicación… Autoriza el acceso si el celular lo solicita.';
  try{watch=navigator.geolocation.watchPosition(position=>{
   const c=position.coords;if(!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude)||!Number.isFinite(c.accuracy))return;
   last={latitude:c.latitude,longitude:c.longitude,accuracy:c.accuracy,timestamp:position.timestamp||Date.now()};draw();window.dispatchEvent(new CustomEvent('guide-location-update'));status.textContent='Ubicación en vivo · precisión aproximada '+Math.round(c.accuracy)+' m. Arrastra el mapa para explorar.';
  },error=>{
   if(error.code===1){stop('Acceso denegado. Permite la ubicación para este sitio en los ajustes del navegador y vuelve a pulsar Mi ubicación.');return;}
   status.textContent=error.code===3?'La ubicación está tardando. Seguimos intentando; busca un lugar con mejor señal.':'No se obtiene señal de ubicación. Seguimos intentando.';
  },{enableHighAccuracy:true,maximumAge:5000,timeout:20000});label();}
  catch{stop('No se pudo iniciar la ubicación. Revisa los permisos del navegador.');}
 });
 // Conservar el punto aunque se cambien los filtros del recorrido.
 const previousRender=renderMap;
 renderMap=function(){previousRender();draw();};
 const previousInit=initMap;let boundMap=null;
 initMap=function(){previousInit();if(map&&boundMap!==map){boundMap=map;map.on('dragstart',()=>{following=false;if(last)status.textContent='Ubicación en vivo. Toca el punto azul para identificarte; se sigue actualizando.';});}draw();};
 window.addEventListener('pagehide',()=>stop('Ubicación detenida. Pulsa Mi ubicación para volver a activarla.'));
 window.guideLocation={getPosition:()=>last?{...last}:null,start:()=>{if(watch===null)button.click();},pauseFollowing:()=>{following=false;centerNext=false;}};
 label();
})();
