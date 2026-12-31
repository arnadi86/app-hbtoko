const CACHE_NAME = "hitung-barang-v1.0.53";
const CACHE_BACKUP = "hb-toko-backup";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",//s
  "./pengumuman.js",
  "./manifest.json",
  "./og-hbtoko.png",
  "./icons/icon-48.png",
  "./icons/icon-96.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./fonts/css/all.min.css",
  "./fonts/webfonts/fa-brands-400.woff2",
  "./fonts/webfonts/fa-regular-400.woff2",
  "./fonts/webfonts/fa-solid-900.woff2",
  "./fonts/webfonts/fa-v4compatibility.woff2",
  "./images/panduan/tampilan-aplikasi.jpg"
];

// ===================================
// INSTALL
// ===================================

self.addEventListener("install", event => {

  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(FILES_TO_CACHE);
    })
  );

  // Tidak menggunakan skipWaiting otomatis.
  // Menunggu persetujuan pengguna.

});


// ===================================
// ACTIVATE
// ===================================

self.addEventListener("activate", event => {

  event.waitUntil(

    (async () => {

      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("hitung-barang-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();

    })()

  );

});


// ===================================
// PESAN DARI HALAMAN APLIKASI
// ===================================

self.addEventListener("message", event => {

  // Mengirim versi aplikasi
  if (event.data?.type === "GET_VERSION") {

    event.ports[0]?.postMessage({
      type: "VERSI_APP",
      versi: CACHE_NAME.replace("hitung-barang-v", "")
    });

  }

  // Aktivasi hanya setelah pengguna menyetujui
  if (event.data?.type === "AKTIFKAN_UPDATE") {

    self.skipWaiting();

  }

});


// ===================================
// FETCH
// ===================================

self.addEventListener("fetch", event => {

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  // ===================================
  // MENERIMA FILE BACKUP
  // ===================================

  if (
    event.request.method === "POST" &&
    url.searchParams.has("terimaBackup")
  ) {

    event.respondWith(
      (async () => {

        try {

          const formData = await event.request.formData();

          const file = formData.getAll("file").find(item =>
            item instanceof File && item.name
          );

          if (!file) {
            throw new Error("File tidak ditemukan!");
          }

          const namaFile = file.name.toLowerCase();

          if (!/\.(txt|json|bin)$/i.test(namaFile)) {
            throw new Error("Format file tidak didukung!");
          }

          const cache = await caches.open(CACHE_BACKUP);

          const alamatFile = new URL(
            "./file-backup-masuk",
            self.registration.scope
          );

          await cache.put(
            alamatFile,
            new Response(file, {
              headers: {
                "Content-Type": file.type || "application/octet-stream",
                "X-File-Name": file.name
              }
            })
          );

          const alamatHalaman = new URL(
            "./index.html?backupMasuk=1",
            self.registration.scope
          );

          return Response.redirect(
            alamatHalaman.href,
            303
          );

        } catch (error) {

          console.error("Gagal menerima backup:", error);

          const alamatGagal = new URL(
            "./index.html?backupGagal=1",
            self.registration.scope
          );

          return Response.redirect(
            alamatGagal.href,
            303
          );

        }

      })()
    );

    return;

  }

  // ===================================
  // PERMINTAAN SELAIN GET
  // ===================================

  if (event.request.method !== "GET") return;

  // ===================================
  // MENGAMBIL FILE CACHE
  // ===================================

  event.respondWith(

    (async () => {
      
      const cache = await caches.open(CACHE_NAME);
      
      const cachedResponse = await cache.match(event.request);
      
      if (cachedResponse) {
        return cachedResponse;
      }
      
      try {
        
        return await fetch(event.request);
        
      } catch (error) {
        
        if (event.request.mode === "navigate") {
          return cache.match("./index.html");
        }
        
        throw error;
        
      }
      
    })()

  );

});
