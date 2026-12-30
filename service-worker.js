const CACHE_NAME = "chagok-v10";

const CORE_FILES = [

  "./",
  "./index.html",
  "./manifest.json"

];

const OPTIONAL_FILES = [

  "./icons/icon-192.png",
  "./icons/icon-512.png"

];


// INSTALL

self.addEventListener("install",event=>{

  event.waitUntil(

    (async()=>{

      const cache=await caches.open(CACHE_NAME);

      // 필수 파일은 모두 캐싱 성공해야 설치
      await Promise.all(
        CORE_FILES.map(file=>cache.add(file))
      );

      // 아이콘은 선택 파일
      await Promise.allSettled(
        OPTIONAL_FILES.map(file=>cache.add(file))
      );

      await self.skipWaiting();

    })()

  );

});


// ACTIVATE

self.addEventListener("activate",event=>{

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


// FETCH

self.addEventListener("fetch",event=>{

  if(event.request.method!=="GET") return;

  const url=new URL(event.request.url);

  if(url.origin!==self.location.origin) return;


  // 페이지는 네트워크 우선

  if(event.request.mode==="navigate"){

    event.respondWith(

      (async()=>{

        try{

          const response=await fetch(event.request);

          if(response.ok){

            const cache=await caches.open(CACHE_NAME);

            await cache.put(
              "./index.html",
              response.clone()
            );

          }

          return response;

        }catch(error){

          return await caches.match("./index.html") ||
            await caches.match("./");

        }

      })()

    );

    return;

  }


  // 기타 파일은 캐시 우선

  event.respondWith(

    (async()=>{

      const cached=await caches.match(event.request);

      if(cached) return cached;

      const response=await fetch(event.request);

      if(response.ok){

        const cache=await caches.open(CACHE_NAME);

        await cache.put(
          event.request,
          response.clone()
        );

      }

      return response;

    })()

  );

});