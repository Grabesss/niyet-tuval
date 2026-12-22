import { expect, test } from '@playwright/test';

test.describe('NiyetTuval E2E (Z1–Z9 ve Kalıcılık)', () => {
  test('tam kullanıcı akışı: boş tuval, 4 kutu oluşturma, reddetme, sürükle/boyutlandır, iyileştir, sil, yenile, izolasyon, hata yönetimi', async ({
    page,
  }) => {
    // Open-Meteo isteklerini deterministik tut (çevrimdışı/hızlı test için)
    await page.route('https://geocoding-api.open-meteo.com/**', (route) =>
      route.abort('failed')
    );
    await page.route('https://api.open-meteo.com/**', (route) =>
      route.abort('failed')
    );

    await page.goto('/');

    // Z1 + Z2: Giriş ve bomboş tuval
    await page.getByTestId('login-username').fill('cem_test');
    await page.getByTestId('login-submit').click();

    await expect(page.getByTestId('active-user')).toContainText('@cem_test');
    await expect(page.getByTestId('empty-canvas')).toBeVisible();
    await expect(page.getByTestId('widget-count')).toContainText('0 kutu');

    // Z3 + Z4: 4 kutuyu onaylayarak oluştur
    const intents = [
      'Final sınavıma geri sayım koy',
      'Bugünkü yapılacaklarım: Raporu bitir, Sunumu hazırla, Testleri çalıştır',
      'İstanbul hava durumu',
      'Su içme takipçisi hedef 8 bardak',
    ];
    for (const intent of intents) {
      await page.getByTestId('intent-input').fill(intent);
      await page.getByTestId('intent-submit').click();
      await expect(page.getByTestId('preview-modal')).toBeVisible();
      await expect(page.getByTestId('preview-modal')).toContainText('Saklayayım mı?');
      await page.getByTestId('confirm-save-widget').click();
      await expect(page.getByTestId('preview-modal')).toBeHidden();
    }
    await expect(page.getByTestId('widget-count')).toContainText('4 kutu');

    // Z4: Reddetme ("Hayır, Vazgeç") — kutu sayısı 4 kalmalı
    await page.getByTestId('intent-input').fill('25 dakikalık pomodoro sayacı');
    await page.getByTestId('intent-submit').click();
    await expect(page.getByTestId('preview-modal')).toBeVisible();
    await page.getByTestId('reject-widget').click();
    await expect(page.getByTestId('preview-modal')).toBeHidden();
    await expect(page.getByTestId('widget-count')).toContainText('4 kutu');

    // Z5: Sürükle-bırak ve boyutlandır
    const weatherCard = page.getByTestId('widget-card-weather');
    const beforeBox = await weatherCard.boundingBox();
    expect(beforeBox).not.toBeNull();

    const dragHandle = page.getByTestId('widget-drag-weather');
    const dragBox = await dragHandle.boundingBox();
    expect(dragBox).not.toBeNull();
    await page.mouse.move(dragBox!.x + dragBox!.width / 2, dragBox!.y + dragBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      dragBox!.x + dragBox!.width / 2 + 128,
      dragBox!.y + dragBox!.height / 2 + 48,
      { steps: 8 }
    );
    await page.mouse.up();

    const resizeHandle = page.getByTestId('widget-resize-weather');
    const resizeBox = await resizeHandle.boundingBox();
    expect(resizeBox).not.toBeNull();
    await page.mouse.move(resizeBox!.x + resizeBox!.width / 2, resizeBox!.y + resizeBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      resizeBox!.x + resizeBox!.width / 2 + 80,
      resizeBox!.y + resizeBox!.height / 2 + 64,
      { steps: 8 }
    );
    await page.mouse.up();

    const afterBox = await weatherCard.boundingBox();
    expect(afterBox).not.toBeNull();
    expect(afterBox!.x).toBeGreaterThan(beforeBox!.x + 60);
    expect(afterBox!.width).toBeGreaterThan(beforeBox!.width + 40);

    // Z6: Mevcut kutuyu iyileştir (geri sayıma ilerleme çubuğu ekle)
    await page.getByTestId('widget-improve-countdown').click();
    await page
      .getByTestId('widget-improve-input-countdown')
      .fill('geri sayıma ilerleme çubuğu ekle');
    await page.getByTestId('widget-improve-apply-countdown').click();
    await expect(page.getByTestId('countdown-progress-bar')).toBeVisible();

    // Z6: Geçici kutu ekle ve sil
    await page.getByTestId('intent-input').fill('Hızlı not: silinecek deneme');
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('confirm-save-widget').click();
    await expect(page.getByTestId('widget-count')).toContainText('5 kutu');

    await page.getByTestId('widget-delete-note').click();
    await expect(page.getByTestId('widget-count')).toContainText('4 kutu');

    // Z7: Sayfa yenilendiğinde tüm değişiklikler kalıcı olmalı
    await page.reload();
    await expect(page.getByTestId('widget-count')).toContainText('4 kutu');
    await expect(page.getByTestId('countdown-progress-bar')).toBeVisible();
    const reloadedWeather = await page.getByTestId('widget-card-weather').boundingBox();
    expect(reloadedWeather).not.toBeNull();
    expect(Math.round(reloadedWeather!.x)).toBe(Math.round(afterBox!.x));
    expect(Math.round(reloadedWeather!.width)).toBe(Math.round(afterBox!.width));

    // Z9: Hatalı / XSS girişi sayfayı çökertmeden güvenli uyarı göstermeli
    await page.getByTestId('intent-input').fill("<script>alert('xss')</script>");
    await page.getByTestId('intent-submit').click();
    await expect(page.getByTestId('error-banner')).toBeVisible();
    await expect(page.getByTestId('widget-count')).toContainText('4 kutu');

    // Z1: Farklı kullanıcı girişi → tamamen boş, izole tuval
    await page.getByTestId('logout-btn').click();
    await page.getByTestId('login-username').fill('misafir_test');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('empty-canvas')).toBeVisible();
    await expect(page.getByTestId('widget-count')).toContainText('0 kutu');
  });

  test('görsel snapshot: sabit boş tuval görünümü', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('login-username').fill('snapshot_user');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('empty-canvas')).toBeVisible();
    await expect(page).toHaveScreenshot('empty-canvas.png', {
      maxDiffPixelRatio: 0.03,
    });
  });
});
