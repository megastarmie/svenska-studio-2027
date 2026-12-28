// Keep this path namespace identical to app.js for project-path deployments.
const APP_SCOPE=encodeURIComponent(new URL('./',self.location.href).pathname);
const STORAGE_PREFIX='svenska-studio:'+APP_SCOPE+':';
const SHELL_PREFIX=STORAGE_PREFIX+'shell-';
const SHELL=SHELL_PREFIX+'v3';
const MEDIA=STORAGE_PREFIX+'assets-v1';
const core=['./','index.html','styles.css','data.js','model.js','app.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll(core)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(SHELL_PREFIX)&&key!==SHELL).map(key=>caches.delete(key))))])));
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  if(request.mode==='navigate'&&(url.pathname.endsWith('/')||url.pathname.endsWith('/index.html'))){
    event.respondWith(fetch(request).then(response=>{
      if(response.ok&&!response.redirected&&(response.headers.get('content-type')||'').includes('text/html')){const copy=response.clone();caches.open(SHELL).then(cache=>cache.put('index.html',copy));}
      return response;
    }).catch(()=>caches.open(SHELL).then(cache=>cache.match('index.html'))));
    return;
  }
  event.respondWith((async()=>{
    const stored=await caches.match(request,{ignoreVary:true});
    if(stored){
      const range=request.headers.get('range');
      if(range&&request.url.endsWith('.mp3')){
        const bytes=await stored.arrayBuffer();
        const match=/^bytes=(\d+)-(\d*)$/.exec(range);
        if(match){
          const start=Number(match[1]),end=match[2]?Math.min(Number(match[2]),bytes.byteLength-1):bytes.byteLength-1;
          if(start>end||start>=bytes.byteLength)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});
          return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength,'Accept-Ranges':'bytes'}});
        }
      }
      return stored;
    }
    const response=await fetch(request);
    if(response.ok&&!response.redirected&&!request.headers.has('range')&&url.pathname.includes('/assets/')){
      const type=response.headers.get('content-type')||'';
      if(type.includes('audio')||type.includes('pdf')){const cache=await caches.open(MEDIA);await cache.put(request,response.clone());}
    }
    return response;
  })());
});
