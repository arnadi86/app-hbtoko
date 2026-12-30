const CACHE_NAME = "hitung-barang-v1.0.28";
const CACHE_BACKUP = "hb-toko-backup";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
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

  self.skipWaiting();

});

// ===================================
// ACTIVATE
// ===================================

self.addEventListener("activate", event => {

  event.waitUntil(
    caches.keys().then(keys => {

      return Promise.all(
        keys
          .filter(key =>
            key !== CACHE_NAME &&
            key !== CACHE_BACKUP
          )
          .map(key => caches.delete(key))
      );

    })
  );

  self.clients.claim();

});

// ===================================
// FETCH
// ===================================

self.addEventListener("fetch", event => {

  const url = new URL(event.request.url);

  // Hanya menangani file dari website aplikasi ini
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

          // Ambil file yang dikirim
          const file = formData.getAll("file").find(item =>
            item instanceof File && item.name
          );

          if (!file) {
            throw new Error("File tidak ditemukan!");
          }

          // Periksa ekstensi file
          const namaFile = file.name.toLowerCase();

          if (!/\.(txt|json|bin)$/i.test(namaFile)) {
            throw new Error("Format file tidak didukung!");
          }

          // Simpan file sementara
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

          // Buka halaman HB Toko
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

    caches.match(event.request).then(cachedResponse => {

      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).catch(() => {

        if (event.request.mode === "navigate") {
          return caches.match("./index.html");
        }

      });

    })

  );

});
