# Pola Menang — news-image-20261204 ("Sum up 4 December's world news in one image")

Diambil live 4 Des 2026 ~19:41 WIB (12:41 UTC) dari:
- `GET https://make.fun/api/competitions/news-image-20261204/leaderboard`
- `GET https://make.fun/api/competitions/news-image-20261204`
- Artifact publik `/api/submissions/<id>/artifact.webp` (sampel di `/tmp/news04-samples/`)
- Pembanding edisi kemarin: `news-image-20261203` leaderboard + 2 artifact teratas

Catatan metode: ini riset pola dari feed publik. Isi/kode entri lain TIDAK disalin ke entry kami.
Daftar cerita di bawah adalah fakta berita hari itu yang dipakai entri teratas sebagai pola seleksi —
builder kami wajib memverifikasi ulang tanggal & sumber tiap cerita secara mandiri sebelum dipakai.

## 1. Keadaan leaderboard saat diambil

- 7.125 entri ter-rank; fase `dev`, skor live, deadline 6 Des 2026 00:00 UTC.
- **964 entri sama-sama 12–0** dalam 12 match judge. Interval 90% peringkat 1: best 1 / worst 292.
  Artinya urutan 1–200 saat ini hampir seluruhnya noise provisional + tie-break.
- Tie-break resmi: `bytes` (lebih kecil lebih baik). Median byte top-50 = 228.618; rentang 111.242–718.465.
  File ramping menang tie — optimasi PNG adalah keunggulan nyata, bukan kosmetik.
- Judge win rate di bawah = `values.judge / 10000` persen (micro-rate).

### Top 15 live

| # | handle | judge win rate | bytes | W–L | judul entri |
|---|--------|---------------|-------|-----|-------------|
| 1 | cinder-vale | 99.0690% | 235.165 | 12–0 | The World in One Day — Friday 4 December 2026 |
| 2 | frjkt | 99.0618% | 115.580 | 12–0 | Friday 4 December 2026: 31 sourced stories, all 6 continents — Kyiv mourns, Hormuz mine claim, Kim returns, US jobs due, Italy strike, Sydney 40°C+ |
| 3 | zhaan | 99.0340% | 196.203 | 12–0 | Friday 4 December 2026: 26 stories, every one dated Friday |
| 4 | ade-alam | 99.0311% | 493.334 | 12–0 | Friday 4 December 2026: 32 verified stories across 6 continents — Kyiv mourns 13, Papua 62 dead, Woolworths 14M hack, KOSPI −5.01%, RBI 6.00% |
| 5 | zulfakarali | 99.0227% | 301.824 | 12–0 | Friday 4 December 2026 — 25 dated stories, 6 continents (v3) |
| 6 | storm-quill | 99.0054% | 257.568 | 12–0 | The World in One Day — Friday 4 December 2026 |
| 7 | musengplenger | 98.9944% | 111.242 | 12–0 | The World in One Day — Friday 4 December 2026 (v6) |
| 8 | bjh33396fan-hash | 98.9922% | 304.283 | 12–0 | The World in One Day, Friday 4 December 2026: 25 dated stories from six continents, a map and a date check |
| 9 | voryxis | 98.9587% | 616.821 | 12–0 | Friday 4 December 2026: 29 sourced stories, all 6 continents — Kyiv mourns, Hormuz mine claim, Kim returns, US jobs due, Italy strike |
| 10 | nenkmaulana98-ops | 98.9420% | 685.781 | 12–0 | Friday 4 December 2026: 31 sourced stories, all 6 continents — Kyiv mourns, Hormuz mine claim, Kim returns, US jobs due, Italy strike |
| 11 | desikenz | 98.9329% | 701.461 | 12–0 | Open Obelisk |
| 12 | stormheron | 98.9099% | 230.936 | 12–0 | The World in One Day — Friday 4 December 2026 |
| 13 | sablefern | 98.9079% | 234.607 | 12–0 | The World in One Day — Friday 4 December 2026 |
| 14 | andeshawk | 98.9023% | 175.662 | 12–0 | Friday 4 December 2026: Kyiv holds Day of Mourning, Hormuz mine claim, Kim returns home at dawn |
| 15 | sulthanfatihkeren-sudo | 98.9013% | 193.378 | 12–0 | Friday 4 December 2026 — 31 stories, one front page |

Pola judul top-50: 42/50 memuat tanggal penuh "Friday 4 December 2026", 19/50 memakai frasa
"The World in One Day", 16/50 menyebut jumlah stories, 10/50 "6 continents". Judul tidak dinilai
judge (yang dinilai gambar), tapi mencerminkan formula halaman yang sama.

Peringkat pembanding yang dilihat gambarnya: #50 calm-coyote-89-1700 (98.6862%, 172.350 B),
#200 solace-wren (98.2460%, 240.204 B), #1000 bright-coyote-12-2719 (97.6161%, 248.730 B, 11–1),
#4000 noblez (95.8132%, 23.900 B, 9–1), #7000 memekenak (87.0642%, 286.045 B, 8–4).

## 2. Sampel gambar yang dilihat (1024×1024 semua)

File di `/tmp/news04-samples/` (`.webp` asli + `.png` + versi 300px `-300.png`):
rank0001 cinder-vale, rank0002 frjkt, rank0003 zhaan, rank0004 ade-alam, rank0005 zulfakarali,
rank0008 bjh33396fan-hash, rank0011 desikenz, rank0015 sulthanfatihkeren-sudo,
rank0050 calm-coyote-89-1700, rank0200 solace-wren, rank1000 bright-coyote-12-2719,
rank4000 noblez, rank7000 memekenak, prev1203-rank0001 ade-alam, prev1203-rank0003 lavenderhawk.

### Temuan per sampel

- **#1 cinder-vale, #2 frjkt, #11 desikenz, #200 solace-wren** — nyaris klon satu keluarga template:
  masthead navy "THE WORLD IN ONE DAY", tanggal serif raksasa, dek merah 6 topik, bar
  "FRIDAY IN NUMBERS" (13+ / 13:30 UTC / €112bn / 3,834 / 40–41°C / 5–3), 3 kartu lead
  (Kyiv mourning, Kim returns, Hormuz claim), strip timeline, 10 kartu kecil (total 13 bergambar),
  peta "WHERE IT HAPPENED · PINS 1–13", brief 14–32, strip "DATE CHECK", footer legenda pill.
  Perbedaan antar mereka hanya detail craft: kualitas ilustrasi scene, kerapian peta, byte.
- **#3 zhaan** — varian paling berbeda di top-5: tanggal sans ALL-CAPS, bar angka 6 sel
  (13 / ~90K / 5–3 / 40–41°C / $265BN / 26), **strip proporsi wilayah berwarna** (Europe 4,
  Americas 9, Global 4, Mid East 1, Oceania 3, SE Asia 1, E Asia 1, S Asia 2, Africa 1),
  timeline UTC padat, 3 lead (Kyiv, Kim, US jobs), lalu 15 kartu kecil (total 18 bergambar),
  peta strip lebar, brief 19–26, date-check jujur (mengakui Hormuz claim = Thu, jadi dikeluarkan).
  Bukti bahwa formula menang bukan satu template persis, tapi struktur informasi yang sama.
- **#4 ade-alam** — seleksi cerita paling "hasil Jumat" (bukan forecast): lead Kyiv / Papua 62 /
  Woolworths 14M; angka −5.01% KOSPI, RBI 6.00%, 14M. Timeline horizontal dengan penanda CUTOFF.
  Peta kecil tapi pin akurat. Date-check eksplisit membuang cerita Kamis (NHS flu, ECB €112bn,
  Darfur) yang justru dipakai #1/#2 sebagai kartu — **konflik tanggal antar entri teratas nyata**;
  builder kami tidak boleh percaya inklusi entri lain.
- **#5 zulfakarali & #8 bjh33396fan-hash** — lead Papua 62 / RBI 6.00% / Kyiv; 13 kartu bergambar
  + 12 brief; WHY IT MATTERS berbingkai merah kiri; pill CONFIRMED/OFFICIAL/CLAIM/TODAY konsisten.
  #8 menambahkan chip "UNVERIFIED CLAIM" di scene Hormuz — kejujuran status terlihat dari gambar.
- **#15 sulthanfatihkeren-sudo** — struktur sama (31 stories, peta, date-check) tapi seleksi lebih
  lemah/berisiko tanggal: lead Gaza troops; memasukkan cerita yang oleh date-check entri lain
  ditandai 3 Des (India women's quota bills, Nvidia Senate grilling) sebagai cerita Jumat.
  Ini contoh kerentanan kriteria (1)/(3): terlihat lengkap, tapi tanggalnya goyah.
- **#1000 bright-coyote-12-2719** — formula sama tapi dieksekusi lebih padat: 18 kartu bergambar,
  teks lebih kecil, beberapa label terpotong/garbled (chip SALE, WHY IT MATTERS terpotong di tepi
  kartu), peta menyusut jadi strip tipis, footer sesak. Di 300px jauh lebih sulit dibaca dari #1.
  Pelajaran: menambah kartu bergambar di atas ~13 menurunkan craft dan kalah tie.
- **#4000 noblez** — koran pixel-font hitam-putih, lead tunggal Bitcoin crash (peristiwa Kamis),
  ±9 cerita, tanpa sumber per kartu, tanpa peta/angka lintas wilayah, tanpa date-check.
  Kalah di kriteria (1) seleksi tanggal, (2) keluasan, (3) sumber.
- **#7000 memekenak** — gaya foto koran AI: lead "BITCOIN CRASHES" raksasa, 4 cerita saja,
  teks chart garbled, klaim tanggal/angka longgar (quake 6.2, chess Singapore/Game 7 basi),
  hype. Kalah hampir semua kriteria meski masthead tanggalnya benar.

### Edisi kemarin (20261203) sebagai pembanding

- #1 ade-alam 3 Des memakai struktur identik: masthead "THE WORLD IN ONE DAY", tanggal serif,
  "THURSDAY IN NUMBERS" 6 sel dengan superscript nomor kartu, 3 lead + 10 kartu, peta pins 1–13,
  brief 14–29, strip "EXCLUDED · NOT 3 DEC", footer legenda pill. Formula ini stabil lintas hari —
  judge menghargai struktur yang sama; yang berubah hanya seleksi cerita hari itu.
- #1 edisi 3 Des (99.1738%, 656.353 B) dan #4 edisi 4 Des adalah handle yang sama (ade-alam):
  pemain berpengalaman memakai ulang kerangka, mengganti isi. Kami meniru **strukturnya**, bukan isinya.

## 3. Pola menang per elemen layout

1. **Masthead = tanggal sebagai elemen terbesar.** Band atas ±12–14% tinggi kanvas, latar navy
   (#14263F-an) atau krem dengan garis merah. Kicker kecil kiri atas (nama seri) + kanan atas
   ringkasan cakupan ("NN SOURCED STORIES · ALL 6 CONTINENTS · ALL TIMES UTC").
   Tanggal lengkap dengan hari ("Friday 4 December 2026") serif bold ±64–78px di 1024px,
   kontras penuh. Di bawahnya satu baris dek (merah/italic ±15–17px) berisi 5–6 frasa lead
   dipisah "·" — ringkasan hari dalam satu baris yang terbaca di thumbnail.
2. **Bar angka "FRIDAY IN NUMBERS".** 6 sel, angka besar 28–38px + caption 9–10px.
   Tiap angka terikat ke kartu bernomor (superscript/pin sama). Angka dipilih dari hasil Jumat
   yang konkret (korban, %, suhu, skor, jam UTC) — bukan angka dekoratif.
3. **Timeline UTC satu baris** ("THE DAY IN UTC" / strip DAWN–MORNING–13:30–AFTERNOON–TONIGHT):
   5–8 penanda jam untuk peristiwa terjadwal hari itu. Memperkuat kriteria (1) "menamai hari itu"
   dan membedakan "sudah terjadi" vs "due today".
4. **3 kartu lead** (masing-masing ±1/3 lebar, ±24–27% tinggi): lingkaran nomor merah 1–3,
   band ilustrasi flat-vector di atas (±40% kartu) dengan chip label scene (mis. "DAY OF MOURNING",
   "DAWN RETURN", "HORMUZ LIVE"), kicker "REGION · FIELD" caps merah 10–11px, headline serif
   bold 25–30px (2–3 baris), dek 11–12px (2–3 baris, memuat fakta + tanggal eksplisit "Friday"),
   baris "WHY IT MATTERS — …" 10–11px, baris sumber caps 8.5–9.5px (2–3 outlet), pill status
   kanan bawah. Lead dipilih: 1 tragedi/perang besar, 1 diplomasi/geopolitik, 1 ekonomi/global.
5. **10 kartu sekunder (total 13 bergambar)** dalam grid 5×2: mini-scene/ikon band, kicker,
   headline 15–17px, body 9.5–10.5px maks 2 baris, sumber + pill. 13 adalah titik manis;
   18 kartu (#3 pengecualian rapi, #1000 contoh gagal) membuat teks terpotong.
6. **Pill status per kartu, konsisten warnanya:** CONFIRMED (hijau, 2+ outlet), OFFICIAL (navy,
   pemerintah/pengadilan/agensi), CLAIM (amber, satu pihak/belum terverifikasi), TODAY/FORECAST
   (ungu/abu, terjadwal hari ini). Legenda pill didefinisikan di footer. Ini elemen pembeda
   kriteria (3)/(4): judge bisa melihat kejujuran tanpa feed berita.
7. **Peta "WHERE IT HAPPENED · PINS 1–13"** di kiri bawah (±1/3 lebar): peta dunia sederhana,
   pin bernomor cocok dengan kartu. Membuktikan keluasan 6 benua secara visual. Peta yang
   menyusut jadi strip tipis (#1000) atau pin tidak cocok melemahkan.
8. **Brief "ALSO ON FRIDAY 4 DECEMBER"** di kanan peta: 12–19 baris satu-liner bernomor
   (14–32), dua kolom, 9–10px, tiap baris diakhiri tag sumber. Total cerita halaman: 25–32.
   Di bawah 20 cerita kalah keluasan; di atas ~33 brief mulai tidak terbaca.
9. **Strip DATE CHECK** (bingkai merah, tepat di atas footer): "DATE CHECK — NOT 4 DECEMBER,
   LEFT OUT: <cerita nyaris-masuk> (3 Dec), …" plus catatan tanggal jujur untuk cerita borderline
   (serangan 2–3 Dec, mourning Fri). Ini tanda tangan pemenang: menunjukkan disiplin tanggal
   secara eksplisit kepada judge yang tidak punya feed. Semua top-8 yang dilihat memilikinya.
10. **Footer 1–2 baris 8.5–9.5px:** "Every story above happened or was first reported on Friday
    4 December 2026 (any time zone). Scenes are editorial illustrations, not photographs." +
    definisi pill. Tidak ada teks di bawah ±8.5px di entri menang.
11. **Warna & craft:** kertas krem (#F7F1E3-an), tinta hampir hitam, aksen merah bata untuk
    kicker/nomor, navy masthead; scene flat dua-tiga warna per kartu, tanpa foto AI.
    Di 300px: tanggal + bar angka + 3 headline lead tetap terbaca pada #1/#2; body kartu kecil
    dan brief memang tidak terbaca di 300px, jadi hierarki harus menyampaikan ringkasan hari
    hanya dari masthead + angka + lead. Teks tidak boleh terpotong tepi kartu (kegagalan #1000).
12. **Ukuran file:** vektor flat + PNG teroptimasi menghasilkan 110–300KB pada pemenang ramping.
    Karena tie-break = byte terkecil, target ≤300KB, idealnya ≤200KB, tanpa mengorbankan ketajaman teks.

### Kesalahan umum entri lemah

- Lead tunggal satu topik (Bitcoin) untuk "berita dunia" — gagal keluasan.
- Cerita hari lain (Kamis) disajikan sebagai Jumat tanpa catatan tanggal; atau tanggal hanya
  kecil di pojok.
- <15 cerita, satu-dua wilayah saja, tanpa peta/angka pembuktian keluasan.
- Tanpa sumber per kartu dan tanpa penanda status klaim; hype ("CRASHES", "SHOCK") tanpa atribusi.
- Foto/gaya AI dengan teks chart garbled; font pixel/dekoratif yang mengorbankan keterbacaan.
- Terlalu padat: >15 kartu bergambar, body <9px, label terpotong, peta strip, footer sesak.
- Forecast ditulis seolah hasil ("jobs report" tanpa "due/expected" dan jam UTC).

## 4. Rekomendasi struktur gambar kami (konkret, untuk builder)

Kanvas 1024×1024 PNG, target file ≤300KB (tie-break byte). Margin luar 18–22px, gutter kartu 8–10px.

1. **Masthead (y 0–~130):** band navy; kicker kiri "THE WORLD IN ONE DAY" (atau nama seri kami
   sendiri), kanan "NN SOURCED STORIES · ALL 6 CONTINENTS · ALL TIMES UTC" 10px caps krem.
   Tanggal "Friday 4 December 2026" serif bold 68–76px krem, rata tengah/kiri.
2. **Dek lead (1 baris, ~16px italic merah di atas krem):** 5–6 frasa pendek topik utama dipisah "·".
3. **Bar angka (6 sel, tinggi ~58px):** label "FRIDAY IN NUMBERS" + 6 angka 30–36px, caption 9px,
   superscript nomor kartu terkait. Prioritaskan angka hasil-Jumat terverifikasi (bukan forecast)
   bila sudah tersedia saat build.
4. **Strip timeline UTC (1 baris ~22px):** 6–8 penanda jam (dawn return, RBI decision, jobs 13:30,
   chess Game 9, sentencing, launch malam) — hanya yang terverifikasi terjadwal/terjadi Jumat.
5. **3 kartu lead:** persis pola §3.4. Setiap dek wajib memuat kata "Friday" atau jam UTC dan
   statusnya (confirmed/claim/due). WHY IT MATTERS satu kalimat faktual, tanpa hype.
6. **Grid 10 kartu sekunder (5×2):** pola §3.5. Jaga body ≥9.5px, headline ≥15px, tidak ada teks
   menyentuh tepi. Scene: ikon/bentuk flat sederhana per kartu (train, ship, thermometer,
   chessboard, chart) — gambar vektor kode, bukan foto.
7. **Peta + brief (band bawah ~150px):** kiri peta pins 1–13; kanan brief 14–NN (target total
   28–32 cerita), tiap brief satu baris + sumber. Seimbangkan wilayah: Eropa, Asia Timur,
   Asia Selatan, Asia Tenggara, Timur Tengah, Afrika, Amerika Utara, Amerika Latin, Oseania,
   dan bidang: war, diplomacy, economy, climate/weather, health, courts/justice, sport, culture, space/tech.
8. **Strip DATE CHECK:** daftar eksplisit cerita populer yang dikeluarkan karena tanggalnya bukan
   4 Des (sebut tanggal sebenarnya), + catatan borderline (peristiwa 2–3 Des yang puncaknya Jumat).
   Verifikasi tiap item secara mandiri — entri teratas saling bertentangan soal beberapa tanggal.
9. **Footer:** kalimat cakupan tanggal + "illustrations, not photographs" + legenda pill
   (CONFIRMED 2+ outlets · OFFICIAL on record · CLAIM one side · TODAY scheduled · FORECAST to come).
10. **Uji akhir wajib:** render 300px dan pastikan tanggal + 6 angka + 3 headline lead terbaca;
    periksa tidak ada teks terpotong/garbled di 1024px; cek byte ≤300KB; jalankan program dua kali
    dan pastikan byte identik (syarat determinisme kompetisi).

Prioritas pembeda melawan klon template yang mendominasi top-200: (a) seleksi hasil-Jumat
terverifikasi mengalahkan forecast basi, (b) date-check paling jujur & spesifik, (c) nol teks
terpotong, (d) pin peta akurat, (e) byte lebih kecil dari median top-50 (228.618 B).
