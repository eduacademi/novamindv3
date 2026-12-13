# NovaMind

Kişisel bilgi kütüphanesi: linkleri, videoları ve notları tek yerde toplayın, AI ile kategorize edin, bilgi haritasında bağlantıları görün ve kütüphanenizden yeni fikirler üretin.

**Stack:** React 19 · Vite 6 · Tailwind CSS v4 · Express 4 · Firebase (Auth + Firestore) · Google Gemini · Shopier · (opsiyonel) Neo4j

## Özellikler

- **Kütüphane** — link/video/not kartları, platform algılama, etiket ve kategoriler, projeler, arama (⌘K)
- **Bugün** — günlük tekrar (aralıklı tekrar sezgisi), hatırlatıcılar, haftalık özet
- **Bilgi haritası** — kartlar arası ilişkiler, AI ile haritalama
- **Fikir üretici** — kütüphanedeki kartları birleştirerek proje/içerik fikirleri
- **Abonelik** — Free / Pro / Premium, sunucu tarafında kota (günlük/aylık), Shopier ödeme
- **Tarayıcı eklentisi** — tek tıkla kaydetme, kişisel bağlantı anahtarı ile
- **PWA** — kurulabilir, paylaşım hedefi (share target), açık/koyu tema

## Yerel geliştirme

Gereksinim: Node.js 20+

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır (Express + Vite middleware). Geliştirme ortamında token gönderilmeyen istekler `dev-local-user` olarak çalışır; gerçek token zorunluluğu için `STRICT_AUTH=1` verin.

### Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | İstemci (`dist/`) + sunucu paketi (`dist/server.cjs`) |
| `npm start` | Production sunucusu |
| `npm run typecheck` | TypeScript kontrolü |
| `npm run lint` | ESLint |
| `npm test` | Vitest (sunucu güvenliği, ödeme, API, digest) |
| `npm run check` | typecheck + lint + test |

## Yapılandırma

Tüm değişkenler `.env.example` dosyasında açıklamalı olarak listelenir. Production için en az:

| Değişken | Neden |
| --- | --- |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | ID token doğrulama, abonelik, kota ve eklenti anahtarları (tek satır JSON) |
| `GEMINI_API_KEY` | Sunucu tarafı AI (kullanıcılar kendi anahtarlarını da girebilir) |
| `APP_URL` | CORS ve ödeme dönüş adresi |
| `ADMIN_EMAILS` | Yönetici paneline erişebilecek e-postalar |
| `SHOPIER_API_KEY`, `SHOPIER_API_SECRET`, `SHOPIER_*_PRODUCT_ID` | Ödeme; ayarlanmazsa production'da ödeme kapalıdır |

Firestore güvenlik kurallarını yayınlayın:

```bash
npx firebase-tools deploy --only firestore:rules
```

## Dağıtım

- **Vercel** — `vercel.json` hazır. Statik istemci `dist/`, API `api/index.ts` (serverless). Ortam değişkenlerini Vercel panelinden girin. Not: yönetici panelinden eklenen Gemini anahtar havuzu bellekte tutulur; serverless ortamda kalıcı değildir, `GEMINI_API_KEY` kullanın.
- **Render** — `render.yaml` hazır: `npm run build` ve `npm start`, sağlık kontrolü `/api/health`.

## Tarayıcı eklentisi

1. `chrome://extensions` → Geliştirici modu → **Paketlenmemiş öğe yükle** → `extension/` klasörü.
2. NovaMind'da **Ayarlar → Tarayıcı eklentisi** bölümünden anahtar oluşturun.
3. Eklenti ayarlarına uygulama adresini ve anahtarı girin.

Kaydedilen sayfalar uygulama açıkken kütüphanenize eklenir.

## Proje yapısı

```
server/            Express API (app.ts = uygulama, index.ts = dinleyici)
  config/          env, firebase, neo4j
  middleware/      auth, cors, kota, hata yönetimi
  routes/          gemini, subscription, extension, admin, metadata, graph, me
  services/        gemini, ödeme, kota, scraper, anahtar havuzu
api/index.ts       Vercel serverless giriş noktası
src/               React uygulaması
  components/      görünümler ve modallar (layout/ = uygulama kabuğu)
  hooks/ lib/      tema, abonelik, API istemcisi, Firebase, depolama
extension/         Chrome eklentisi (MV3)
tests/             Vitest testleri
```
