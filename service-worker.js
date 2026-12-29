const CACHE_NAME = "chagok-v8";

const FILES = [

  "./",

  "./index.html",

  "./manifest.json",

  "./icons/icon-192.png",

  "./icons/icon-512.png"

];

self.addEventListener("install", event => {

  event.waitUntil(

    (async()=>{

      const cache=await caches.open(CACHE_NAME);

      await Promise.allSettled(
        FILES.map(file=>cache.add(file))
      );

      await self.skipWaiting();

    })()

  );

});

self.addEventListener("activate", event => {

  event.waitUntil(

    (async()=>{

      const keys=await caches.keys();

      await Promise.all(
        keys
          .filter(key=>
  key.startsWith("chagok-") &&
  key!==CACHE_NAME
)
          .map(key=>caches.delete(key))
      );

      await self.clients.claim();

    })()

  );

});

self.addEventListener("fetch", event => {

  if(event.request.method!=="GET") return;

  const url=new URL(event.request.url);

  if(url.origin!==self.location.origin) return;

  if(event.request.mode==="navigate") {

    event.respondWith(

      fetch(event.request)
        .then(async response=>{

  if(response.ok) {

    const cache=await caches.open(CACHE_NAME);

    await cache.put(
      "./index.html",
      response.clone()
    );

  }

  return response;

})
        .catch(async()=>{

          return await caches.match("./index.html") ||
            await caches.match("./");

        })

    );

    return;

  }

  event.respondWith(

    caches.match(event.request).then(cached=>{

      if(cached) return cached;

      return fetch(event.request).then(response=>{

        if(response.ok) {

          const copy=response.clone();

          caches.open(CACHE_NAME)
            .then(cache=>cache.put(event.request,copy));

        }

        return response;

      });

    })

  );

});