/* Tavan Masası uygulama arka plan dosyası (service worker).
   Her istek önce internetten alınır (her zaman güncel). Bağlantı yoksa son açılan sayfa iskeleti
   (index.html, app.js, görseller) gösterilir. Veri dosyaları (*.json) hiçbir zaman önbelleğe alınmaz. */
var C="tavan-kabuk-v1";
self.addEventListener("install",function(e){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){
  return Promise.all(ks.filter(function(k){return k!==C}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin)return;
  var data=/\.json$/i.test(u.pathname);
  e.respondWith(fetch(r).then(function(res){
    if(!data&&res.ok){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp)})}
    return res}).catch(function(){
    return data?Promise.reject(new Error("çevrimdışı")):caches.match(r,{ignoreSearch:true}).then(function(m){return m||caches.match("./",{ignoreSearch:true})})}))});
