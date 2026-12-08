# Postman CRUD Test - 209 JWT API

## Cara pakai

1. Buka Postman → **Import** → pilih `209-jwt-crud.postman_collection.json`.
2. Jalankan request berurutan sesuai nomor:
   1. `01 Auth / Register User` → status **201**
   2. `01 Auth / Login` → status **200**, test script menyimpan JWT ke variable `token`
   3. `02 CRUD Komik / CREATE` → status **201**, test script menyimpan `id` ke `komikId`
   4. `02 CRUD Komik / READ - Get Semua` → status **200**
   5. `02 CRUD Komik / READ - Get By Id` → status **200**
   6. `02 CRUD Komik / UPDATE` → status **200**
   7. `02 CRUD Komik / DELETE` → status **200**
   8. `02 CRUD Komik / VERIFY` → status **404** (data sudah terhapus)
   9. Folder `03 Negative Tests` → semuanya harus **401**
3. Collection variables otomatis terisi: `baseUrl`, `token`, `komikId`, `testEmail`, `password`.
   - `testEmail` di-set oleh **pre-request script** pada Register (email unik per run), lalu dipakai bersama oleh Register dan Login.
   - `token` di-set oleh test script Login; `komikId` di-set oleh test script CREATE.

## Hasil test terhadap deployment (sebelum perbaikan)

Semua request, termasuk `GET /` yang seharusnya 404, mengembalikan:

```
HTTP 500 Functional invocation failed
x-vercel-error: FUNCTION_INVOCATION_FAILED
```

Artinya function gagal saat **module load**, bukan error route biasa.

## Penyebab & perbaikan

1. **`bcryptjs` tidak ter-install di Vercel** — `userController.js` memakai `require("bcryptjs")`, tapi `package.json` hanya berisi `bcrypt`. Akibatnya `Cannot find module 'bcryptjs'` saat app di-require.
   - Fix: `bcryptjs` ditambahkan ke dependencies, `bcrypt` (tidak dipakai) dihapus.
2. **Env var DB belum ada** — dengan `NODE_ENV=production`, `models/index.js` menjalankan `new URL(process.env.POSTGRES_URL)`; kalau `POSTGRES_URL` kosong, module crash dengan `TypeError: Invalid URL`.
   - Fix: ada fallback ke `DB_*` dan error koneksi ditangani saat request → response JSON 500 yang jelas, bukan crash.
3. **JWT secret tidak konsisten** — `userController.js` memakai fallback `"secret_key_praktikum"`, tetapi `authMiddleware.js` memakai `process.env.JWT_SECRET` tanpa fallback. Kalau env var kosong, token dari login selalu ditolak (401).
   - Fix: keduanya memakai `config/jwt.js`.
4. **`process.exit(1)` di `config/db.js`** membuat serverless function mati saat DB error.
   - Fix: error dilempar ke middleware dan dikembalikan sebagai JSON 500.
5. Typo `error.massage` di `komikController.js` diperbaiki jadi `error.message`.

## Langkah sebelum test ulang di live URL

1. Di Vercel → project **209-api-deployment** → **Settings → Environment Variables**, pastikan ada:
   - `POSTGRES_URL` = connection string Postgres (dari Neon/Supabase/etc.), **atau**
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` + `DB_DIALECT=postgres`
   - Disarankan juga `JWT_SECRET` (string acak). Kalau tidak di-set, kode memakai default `"secret_key_praktikum"`.
2. Commit & push perubahan supaya Vercel redeploy (atau redeploy manual).
3. Ulang test dengan collection ini. Kalau masih 500, lihat badan response: sekarang ada field `hint` yang memberi tahu env var mana yang kurang.
