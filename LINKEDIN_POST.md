# LinkedIn Paylaşım Taslağı — NiyetTuval (YZM301 Bonus Ödev)

Dr. Nurettin Şenyer hocamızın **YZM301 – Yazılım Mühendisliği Gerçekleme ve Test** dersinde konuştuğumuz *"Niyet artık doğrudan ürüne dönüşüyor"* fikrinden yola çıkarak **NiyetTuval** adlı AI-native kişisel web tuvalini geliştirdim.

Uygulama bomboş bir tuvalle açılıyor. Türkçe yazarak ya da sesli komutla ne görmek istediğinizi söylüyorsunuz; sistem isteği serbest HTML/JS yerine sıkı **JSON şemasına** dönüştürüp önce **"Saklayayım mı?"** önizlemesinde gösteriyor. Onaylarsanız tuvale sabitleniyor; istemezseniz tek tıkla iptal ediyorsunuz.

Öne çıkan mühendislik detayları:
- **"Decision, not Generate" güvenliği:** 9 hazır kutu bileşeni (geri sayım, yapılacaklar, hava durumu, pomodoro, su/alışkanlık takipçisi, not, saat, bağlantılar, grafik). Ham HTML/JS ve XSS denemeleri doğrulayıcı katmanda reddediliyor.
- **Tam etkileşim ve kalıcılık:** Sürükle-bırak, boyutlandırma, doğal dille mevcut kutuyu iyileştirme (*"geri sayıma ilerleme çubuğu ekle, rengini zümrüt yap"*) ve kullanıcıya özel `localStorage` izolasyonu.
- **Deterministik test ve kalite:** 12 vakalık `golden.json` seti, 17/17 Vitest birim/şema testi ve Playwright ile Z1–Z9 uçtan uca + görsel snapshot testleri.
- **Maliyet ve şeffaflık:** API anahtarı gerektirmeyen yerel deterministik motor (~1 ms, \$0 maliyet) + isteğe bağlı tarayıcı tarafı Gemini Flash / OpenRouter (`temperature: 0`) desteği.

Bağlantılar:
- 🎬 Demo Video (YouTube): `[YouTube linkini buraya ekle]`
- 🌐 Canlı Uygulama: `https://grabesss.github.io/niyet-tuval/`
- 💻 Kaynak Kod (GitHub): `https://github.com/Grabesss/niyet-tuval`

Geri bildirimlerinize açığım!

#YZM301 #YapayZeka #YazılımMühendisliği #React #TypeScript #Playwright #AINative #SoftwareTesting
