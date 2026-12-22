# NiyetTuval — AI-Native Kişisel Tuval

YZM301 — Yazılım Mühendisliği Gerçekleme ve Test **Bonus Ödev (AI-Native Tuval)** kapsamında geliştirilmiş, kullanıcının doğal dildeki (yazılı veya sesli) niyetini güvenli JSON şemasıyla etkileşimli kutulara dönüştüren web uygulaması.

- **Canlı Uygulama (GitHub Pages):** `https://grabesss.github.io/niyet-tuval/` *(yayınlandıktan sonra aktif)*
- **GitHub Repo:** `https://github.com/Grabesss/niyet-tuval`
- **Demo Video (YouTube, 1–3 dk):** `[YouTube Demo Video — Yüklenince Güncellenecek]` *(yerel kayıt: `demo-video/niyet-tuval-demo.webm`)*

---

## Temel Prensip: "Decision, not Generate"

Model veya karar motoru **asla serbest HTML/JS üretmez** ve `eval` / `dangerouslySetInnerHTML` kullanılmaz. Her niyet, yalnızca önceden tanımlanmış 9 bileşenden birini ve tip güvenli parametrelerini tarif eden **JSON şemasına** dönüştürülür; çalışma zamanında `validateWidgetSpec()` doğrulamasından geçmeyen hiçbir çıktı ekrana çizilmez (XSS ve bozuk çıktı koruması).

```mermaid
flowchart LR
    U["Kullanıcı Niyeti<br/>(Yazılı / Sesli)"] --> E["Karar Motoru<br/>(Yerel Motor / Gemini / OpenRouter)"]
    E --> V["Deterministik Şema Doğrulayıcı<br/>(validateWidgetSpec + XSS Kontrolü)"]
    V -->|"Geçerli JSON"| P["Önizleme Modalı<br/>(Saklayayım mı?)"]
    V -->|"Geçersiz / Güvenlik İhlali"| ERR["Güvenli Hata Bandı (Z9)<br/>Uygulama Çökmez"]
    P -->|"Evet, Tuvale Sabitle"| C["React Kutu Bileşeni<br/>(Sürükle, Boyutlandır, İyileştir, Sil)"]
    P -->|"Hayır, Vazgeç"| D["İptal (Tuval Değişmez)"]
    C --> S["Kullanıcıya Özel localStorage<br/>(Kalıcılık & İzolasyon)"]
```

---

## Ekran Görüntüleri

### 1. Boş Tuval (İlk Giriş — Z2)
![Boş tuval görünümü](docs/screenshots/01-empty-canvas.png)

### 2. 4 Kutulu Dolu Tuval (Sürükleme, Boyutlandırma, İyileştirme ve Yenileme Sonrası — Z3–Z7)
![4 kutulu dolu tuval görünümü](docs/screenshots/02-filled-canvas.png)

---

## Zorunlu Özellikler (Z1–Z9)

| Kod | Özellik | Uygulama |
| :--- | :--- | :--- |
| **Z1** | Giriş (login) | Kullanıcı adı ile kişisel oturum (`@cem` vb.); her kullanıcının tuvali `niyet_tuval_v1_user_<ad>` anahtarıyla izole edilir. |
| **Z2** | Boş tuval | Yeni giren her kullanıcı **0 kutu** ve bomboş nokta-ızgaralı tuvalle karşılaşır. |
| **Z3** | Niyetten kutu | Türkçe/İngilizce yazılı veya Web Speech API sesli girişle 9 kutu türü (`countdown`, `todo`, `note`, `weather`, `pomodoro`, `clock`, `links`, `tracker`, `chart`) oluşturulur. |
| **Z4** | Onay (`Saklayayım mı?`) | Önerilen kutu önce canlı önizleme modalında gösterilir; **"Evet, Tuvale Sabitle"** ile kaydedilir, **"Hayır, Vazgeç"** ile reddedilir. |
| **Z5** | Pin, taşı, boyutlandır | Kutular başlık çubuğundan sürüklenip 16px ızgaraya oturtularak taşınır; sağ alt köşe tutamacıyla boyutlandırılır. |
| **Z6** | Düzenle ve sil | **İyileştir** butonuyla doğal dilde düzenleme (`"geri sayıma ilerleme çubuğu ekle rengini zümrüt yap"`, `"hedefi 12 yap"`, `"büyüt"`) ve **Sil** butonuyla kaldırma. |
| **Z7** | Kalıcılık | Sayfa yenilendiğinde veya tekrar giriş yapıldığında tüm kutular, içerikleri, konum ve boyutlarıyla korunur. |
| **Z8** | Canlı yayın | GitHub Actions (`actions/deploy-pages@v4`) ile GitHub Pages'e otomatik deploy (`base: './'`). |
| **Z9** | Güvenli hata yönetimi | Boş girdi, anlaşılmayan niyet, XSS payload (`<script>`, `javascript:`), bozuk JSON veya API hatasında uygulama çökmez; anlaşılır Türkçe uyarı gösterilir. Ayarlar panelinde **"Hata Senaryosu Test Et (Z9)"** butonu bulunur. |

---

## Kurulum ve Çalıştırma (3 Komut)

```bash
npm install
npm run dev
npm test
```

Ek komutlar:
- `npm run build` — TypeScript kontrolü ve üretim derlemesi (`dist/`)
- `npm run test:e2e` — Playwright uçtan uca (Z1–Z9) ve görsel snapshot testleri
- `npm run record:demo` — Demo videosu (`demo-video/niyet-tuval-demo.webm`) ve ekran görüntülerini yeniden üretir

---

## Deterministik Test & Doğrulama

- **Golden Set (`tests/golden.json`):** 9 kutu türünün tamamı + parametreli tarih/ilerleme çubuğu + XSS reddi + boş girdi reddi olmak üzere **12 deterministik vaka**.
- **Birim & Şema Testleri (`Vitest`):** `17/17` geçti (`tests/intentEngine.test.ts`).
  - İlk koşuda yakalanan gerçek hata: `"Bugünkü yapılacaklarım: Raporu bitir, Sunumu hazırla, Testleri çalıştır"` cümlesindeki `"Sunumu"` kelimesi kelime sınırı (`\b`) olmadığı için `su` (tracker) kuralına takılıyordu. Kelime sınırları eklenip `todo` önceliği düzeltildi.
- **Uçtan Uca & Görsel Snapshot Testleri (`Playwright`):** `2/2` geçti (`tests/e2e/canvas.spec.ts`):
  - Z1–Z9 tam kullanıcı akışı + sayfa yenileme kalıcılığı + kullanıcı izolasyonu + XSS koruması.
  - Boş tuval görsel regresyon snapshot testi (`empty-canvas-chromium-win32.png`).
- **Maliyet Notu:** Varsayılan **Yerel Akıllı Motor** ile sorgu başına maliyet **\$0,00** (~1 ms gecikme). Ayarlar panelinden isteğe bağlı olarak ücretsiz katman **Gemini Flash** veya **OpenRouter** (`temperature: 0`) API anahtarı girilebilir; anahtar yalnızca tarayıcı `localStorage` alanında tutulur, asla repoya commit edilmez.

---

## AI Ajan Beyanı

- Bu proje geliştirilirken kodlama ajanı (**Antigravity**) mimari iskelet, 9 React kutu bileşeni, Vitest/Playwright testleri ve demo kayıt betiğinin hazırlanmasında kullanıldı.
- İlk test koşusunda regex kelime sınırı hatası (`"Sunumu"` → `"su"` eşleşmesi) Golden Set testiyle yakalanarak düzeltildi.
- `vite preview` varsayılan host bağlanması (`localhost` vs `127.0.0.1`) Playwright `webServer` zaman aşımına yol açtığı için `--host 127.0.0.1` eklenerek çözüldü.
- Üretilen ekran görüntüleri görsel olarak incelenip `+ +1` buton etiketi ve kart alt boşluğu iyileştirildi.
