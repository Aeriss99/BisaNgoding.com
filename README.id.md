<div align="center">

<img src="public/pwa-512x512.png" alt="Logo BisaNgoding" width="110" />

# BisaNgoding

**Belajar coding interaktif dan gratis, dalam bahasa Indonesia**

[English](README.md) &nbsp;|&nbsp; **Bahasa Indonesia**

[![Buka situs](https://img.shields.io/badge/Buka-Situs-FFD43B?style=flat&logo=googlechrome&logoColor=black)](https://aeriss99.github.io/BisaNgoding.com/)
[![Versi](https://img.shields.io/github/v/tag/Aeriss99/BisaNgoding.com?label=versi&color=7950f2)](https://github.com/Aeriss99/BisaNgoding.com/tags)
![Kelas](https://img.shields.io/badge/kelas-17-2f9e44)
![Materi](https://img.shields.io/badge/materi-1.250%2B-2f9e44)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-bisa%20dipasang-5a0fc8?logo=pwa&logoColor=white)
[![Lisensi](https://img.shields.io/badge/lisensi-MIT-555555)](LICENSE)

[Fitur](#fitur) • [Kelas](#kelas) • [Menjalankan](#menjalankan-di-komputer) • [Menambah materi](#menambah-materi) • [Deploy](#deploy) • [Lisensi](#lisensi)

</div>

---

**BisaNgoding** adalah website belajar coding gaya SoloLearn: materinya pendek-pendek, setiap pelajaran ditutup latihan, dan kode Java, JavaScript, Python, maupun PHP langsung dijalankan di browser tanpa perlu instal apa pun. Gratis, berbahasa Indonesia, dan bisa dipasang di HP.

## Fitur

<table>
<tr>
<td width="50%" valign="top">

### Kode jalan di browser
Java dijalankan dengan [CheerpJ](https://cheerpj.com/), JavaScript dengan Web Worker, TypeScript diperiksa compiler asli, Node.js dengan runtime tiruan, Python dengan Pyodide, dan PHP 8.3 dengan WebAssembly. Tidak perlu server.

</td>
<td width="50%" valign="top">

### Praktik bersama Lingga
Di banyak materi (Java, JavaScript, Python Dasar, PHP Dasar) ada praktik terpandu di editor: Lingga memberi contoh, lalu kamu melanjutkan kodenya langkah demi langkah sambil membangun aplikasi Todolist.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Latihan bertahap
Setiap pelajaran berisi teori, contoh yang bisa dijalankan, cek pemahaman, soal isian, dan tantangan kode. Setiap modul ditutup quiz dengan pilihan jawaban yang diacak.

</td>
<td width="50%" valign="top">

### Progres tersimpan
Masuk dengan Google, lalu XP, streak, dan pelajaran yang selesai tersinkron lewat Supabase. Kalau offline, progres tetap tersimpan di perangkat.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Ramah HP
Tampilan dirancang untuk layar HP dan bisa dipasang sebagai aplikasi (PWA), lengkap dengan pembaruan otomatis.

</td>
<td width="50%" valign="top">

### Materi berupa JSON
Semua materi disimpan sebagai file JSON dan diperiksa test otomatis, termasuk menjalankan ulang setiap contoh kode dan kunci jawaban.

</td>
</tr>
</table>

## Kelas

| Kelas | Isi |
| --- | --- |
| **Java** | Java Dasar, Proyek Todolist, OOP, Collection, Record & Sealed Class, Standard Classes, Generics, Lambda, Stream, Date & Time, Input Output, Proyek Todolist OOP, Maven, Unit Test, Logging, Lombok, JDBC, Proyek Todolist Database, Validation, JSON, CSV, Internationalization, Thread, Reflection & Annotation, Web Servlet, JPA & Hibernate, Resilience4j, Java 21 |
| **JavaScript** | JavaScript Dasar, Proyek Todolist, JavaScript OOP, JavaScript DOM, Standard Library, Async, dan Modules |
| **Python** | Python Dasar (20 materi dengan praktik Todolist Python), Kondisi, Perulangan, Koleksi, Fungsi, Teks dan File, Error dan OOP, dan Proyek Akhir Todolist; kode dijalankan Python asli (Pyodide) di browser |
| **PHP** | PHP Dasar: echo, variabel dan tipe data, string, operator, if/elseif/match, perulangan, array, function, sampai proyek Aplikasi Todolist; kode dijalankan PHP 8.3 asli (WebAssembly) di browser |
| **TypeScript** | Tipe dasar, object dan interface, fungsi, union dan narrowing, generics, class, utility types, async dan module, tooling (tsc, tsconfig, npm) dan proyek Todolist; kode diperiksa compiler TypeScript asli (strict) di browser |
| **Node.js** | Node.js dasar, ESM dan CommonJS, npm, file system, async dan event loop, stream, HTTP server, Express 5, middleware dan validasi Zod, REST API berlapis, autentikasi (bcrypt, JWT), PostgreSQL dengan Prisma, testing (node:test, Supertest), produksi dan deploy, proyek REST API Todolist; kode Node.js jalan di browser |
| **Git & GitHub** | Git di laptop sampai GitHub: tag dan versi rilis, pull request, code review, manajemen proyek, keamanan, CI/CD, memperbaiki riwayat (amend, revert, reset, rebase), dan alur kerja tim |
| **Tailwind CSS** | Tailwind v4: warna, spacing, flexbox, grid, responsif mobile-first, state, group/peer, dark mode, nilai bebas, tema dengan @theme, @apply, dan proyek tampilan Todolist (pratinjau jalan di browser) |
| **React** | React 19: komponen dan JSX, props, render bersyarat, daftar dan key, state dan event, form terkendali, useRef, useEffect, Context, useReducer, custom hook, React Router 7, dan proyek Todolist sampai build dan terbit (kode React jalan di browser) |
| **React Native** | Aplikasi Android dan iPhone dengan Expo: komponen, style, state, daftar, navigasi Expo Router, mengambil data, AsyncStorage/SecureStore/SQLite, kamera, lokasi, notifikasi, Reanimated dan gesture, Context dan Zustand, testing dan debugging, EAS Build/Submit/Update, dan proyek Todolist mobile (teori + praktik di komputer dan HP sendiri) |
| **Laravel** | Aplikasi web dan API dengan Laravel 13: PHP modern, routing, controller, Blade, migration, Query Builder, Eloquent dan relasi, validasi, autentikasi dan middleware, Gate dan Policy, REST API dengan Sanctum, file/email/antrean/penjadwalan, testing dengan PHPUnit dan Pest, deploy dengan Nginx dan Supervisor, dan proyek Todolist (teori + praktik di komputer sendiri) |
| **Struktur Proyek & Penamaan File** | Susunan folder dan cara memberi nama file dan class di setiap bahasa di BisaNgoding (Java, Spring Boot, Microservices, HTML/CSS/Tailwind, JavaScript/TypeScript, Node.js, React, React Native, PHP/Laravel, Python), membaca repo GitHub orang lain, dan proyek merapikan KedaiKu (teori + praktik di terminal tiruan dan di komputer sendiri) |
| **Linux & Terminal** | Mengenal Linux, terminal dan navigasi, file dan folder, membaca dan mencari teks, permission, menginstal program, proses dan service, jaringan dan SSH, bash scripting, cron, mengamankan server, web server Nginx |
| **Microsoft Excel** | Lembar kerja dan rumus (pengaturan Indonesia), SUM sampai referensi absolut, format Rupiah dan tanggal, IF, COUNTIF/SUMIF, fungsi teks dan tanggal, VLOOKUP, INDEX+MATCH, XLOOKUP, sort, filter, PivotTable, grafik, studi kasus dan simulasi tes kerja, dengan praktik di lembar Excel tiruan |
| **RESTful API** | HTTP, prinsip REST, curl dan fetch, desain API, OpenAPI, keamanan (OWASP API Top 10), proyek API toko online |
| **Spring Boot** | Spring Dasar: IoC, bean, dependency injection, component scan, scope dan siklus hidup bean (teori + praktik di komputer sendiri) |
| **DevOps** | Mengenal DevOps, Docker Dasar, Docker Compose, CI/CD Lanjutan, Deploy ke Server, Kubernetes Dasar, Cloud Dasar, Monitoring dan Log, dan Terraform (teori + praktik di komputer sendiri) |
| **English for IT** | Bahasa Inggris dasar sehari-hari sampai bahasa Inggris dunia kerja IT, dengan latihan mendengar dan menyusun kalimat |

## Teknologi

| Bagian | Dipakai |
| --- | --- |
| Tampilan | React 19, TypeScript, Tailwind CSS 4, React Router (HashRouter), CodeMirror |
| Build | Vite, PWA (vite-plugin-pwa) |
| Data dan login | Supabase (Google login, sinkron progres, Edge Functions) |
| Menjalankan kode | CheerpJ (Java 8), Web Worker (JavaScript, Node.js tiruan), compiler TypeScript, Pyodide (Python), @php-wasm (PHP 8.3) |
| Test | Vitest, Playwright |

## Menjalankan di komputer

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`.

Untuk login dan sinkron progres, buat file `.env.local`:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=kunci-anon-dari-supabase
```

Pakai **anon key** saja. Jangan pernah memasukkan `service_role` key ke proyek ini. File `.env.local` tidak ikut di-commit.

### Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | server pengembangan |
| `npm run build` | cek konten, cek tipe, lalu build ke `dist/` |
| `npm run test:unit` | test unit (Vitest) |
| `npm run test:content` | validasi semua file materi |
| `npm run test:java` | kompilasi dan jalankan semua contoh kode Java (butuh JDK) |
| `npm run test:e2e` | test end-to-end (Playwright) |

### Struktur folder

```
content/              materi, satu folder per kelas
  courses.json        daftar kelas
  jalur-karier.json   jalur karier di beranda
  roadmap.json        rencana belajar per peran
  <kelas>/            java, javascript, typescript, nodejs, git, mysql, linux, html-css, tailwind, rest-api, english, excel, python, php
    modules.json      daftar modul kelas itu
    <modul>/          lesson-XX.json + quiz.json
public/               gambar, ilustrasi, audio English, ikon PWA, dan tools.jar untuk CheerpJ
src/
  components/         komponen tampilan (kartu materi, layout, latihan English)
  context/            login dan progres
  data/               data statis (daftar rekaman suara English)
  lib/                logika: konten, quiz, runner Java/JS/Python/PHP, streak, suara
  pages/              halaman
  types/              tipe data konten (schema.ts)
  test/               test unit (beberapa test kecil ada di samping file yang diuji)
scripts/              cek konten, validasi materi, test Java, pengumuman modul baru
supabase/             Edge Functions dan migrasi database (notifikasi email)
e2e/                  test Playwright
.github/workflows/    cek.yml (test + build) dan rilis.yml (deploy dari tag versi)
```

## Menambah materi

Materi hanya berupa file JSON, tanpa perlu mengubah kode:

1. Buat folder modul di `content/<kelas>/`, lalu isi dengan `lesson-01.json`, `lesson-02.json`, dan seterusnya, ditambah `quiz.json`.
2. Daftarkan modulnya di `content/<kelas>/modules.json` (`id`, `title`, `order`, `lessonCount`, `status: "ready"`, `requires`).
3. Jalankan `npm run build && npm run test:content`. Untuk kelas Java, jalankan juga `npm run test:java`.

Jenis kartu dan field-nya ada di `src/types/schema.ts`. Kode Java yang dijalankan di browser harus kompatibel dengan **Java 8**, karena editor memakai CheerpJ 3 (Java 8). Pelajaran yang butuh fitur lebih baru diberi `"javaVersion": 17` atau `21` dan `"runnable": false`: isinya teori dan soal, praktiknya di komputer pelajar.

Library Java untuk editor (JUnit 5, Mockito, Logback, Lombok, H2, Hibernate Validator, Jackson, Commons CSV, Hibernate ORM, Jakarta Servlet, Resilience4j) ada di `public/java-lib` dan dipasang otomatis sesuai `import` di kode, lewat aturan di `src/lib/javaPustaka.json`. Sumber `bisangoding.jar` (penjalan test JUnit, format log, dan `ServerUji` untuk Servlet) ada di `pustaka-java/`, dibangun dengan `pustaka-java/bangun.sh`.

## Deploy

Situs hanya diperbarui saat **tag versi** di-push (contoh `v0.0.1`), lewat `.github/workflows/rilis.yml`: cek tag ada di `main`, test, build, deploy ke GitHub Pages, lalu umumkan modul baru. Nomor versi tampil di aplikasi dan di `version.json`.

Push ke `main`, `kecil/*`, atau `feat/*` hanya menjalankan test dan build (`.github/workflows/cek.yml`), tanpa mengubah situs.

Versi: angka terakhir untuk perbaikan (`v0.0.1` → `v0.0.2`), angka tengah untuk materi, kelas, atau fitur baru (`v0.0.2` → `v0.1.0`). Kembali ke rilis lama: Actions > **Rilis ke GitHub Pages** > **Run workflow** > pilih tag lama.

`VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` diambil dari GitHub Secrets.

## Lisensi

Dirilis dengan lisensi [MIT](LICENSE). Bebas dipakai, diubah, dan dibagikan, asal mencantumkan pemberitahuan hak cipta dan lisensinya.

Dibuat oleh [Lingga Ardyansyah](https://github.com/Aeriss99).
