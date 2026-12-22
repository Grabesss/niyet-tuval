import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const SCREENSHOT_DIR = path.join(ROOT, 'docs', 'screenshots');
const VIDEO_DIR = path.join(ROOT, 'demo-video');
const PORT = 4173;
const URL = `http://127.0.0.1:${PORT}`;

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Preview server did not start at ${url}`);
}

async function pause(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function typeSlow(page, selector, text, delay = 38) {
  const loc = page.getByTestId(selector);
  await loc.click();
  await loc.fill('');
  await loc.pressSequentially(text, { delay });
}

async function main() {
  const isWin = process.platform === 'win32';
  const server = spawn(
    isWin ? 'cmd.exe' : 'npm',
    isWin ? ['/c', 'npm', 'run', 'preview'] : ['run', 'preview'],
    { cwd: ROOT, stdio: 'pipe' }
  );

  try {
    await waitForServer(URL);
    console.log('Preview server ready at', URL);

    const browser = await chromium.launch({ headless: true });
    const tempVideoDir = path.join(VIDEO_DIR, '_tmp');
    fs.mkdirSync(tempVideoDir, { recursive: true });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: {
        dir: tempVideoDir,
        size: { width: 1280, height: 720 },
      },
    });
    const page = await context.newPage();

    // Tutarlı ve hızlı demo için Open-Meteo engelle (temiz fallback)
    await page.route('https://geocoding-api.open-meteo.com/**', (route) =>
      route.abort('failed')
    );
    await page.route('https://api.open-meteo.com/**', (route) =>
      route.abort('failed')
    );

    // 1. Giriş ekranı & boş tuval
    await page.goto(URL);
    await pause(1800);
    await typeSlow(page, 'login-username', 'cem', 110);
    await pause(700);
    await page.getByTestId('login-submit').click();
    await page.getByTestId('empty-canvas').waitFor({ state: 'visible' });
    await pause(2000);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-empty-canvas.png'),
      fullPage: false,
    });
    console.log('Saved 01-empty-canvas.png');

    // 2. Kutu 1: Final sınavına geri sayım (onayla)
    await typeSlow(page, 'intent-input', 'Final sınavıma geri sayım koy');
    await pause(700);
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('preview-modal').waitFor({ state: 'visible' });
    await pause(2200);
    await page.getByTestId('confirm-save-widget').click();
    await pause(1200);

    // 3. Kutu 2: Bugünkü yapılacaklarım (onayla)
    await typeSlow(
      page,
      'intent-input',
      'Bugünkü yapılacaklarım: Raporu bitir, Sunumu hazırla, Testleri çalıştır'
    );
    await pause(700);
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('preview-modal').waitFor({ state: 'visible' });
    await pause(2000);
    await page.getByTestId('confirm-save-widget').click();
    await pause(1200);

    // 4. Kutu 3: İstanbul hava durumu (onayla)
    await typeSlow(page, 'intent-input', 'İstanbul hava durumu');
    await pause(700);
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('preview-modal').waitFor({ state: 'visible' });
    await pause(2000);
    await page.getByTestId('confirm-save-widget').click();
    await pause(1200);

    // 5. Kutu önerisi REDDET (Hayır, Vazgeç)
    await typeSlow(page, 'intent-input', '25 dakikalık pomodoro sayacı');
    await pause(700);
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('preview-modal').waitFor({ state: 'visible' });
    await pause(2200);
    await page.getByTestId('reject-widget').click();
    await pause(1400);

    // 6. Kutu 4: Su içme takipçisi (onayla) — toplam 4 kutu
    await typeSlow(page, 'intent-input', 'Su içme takipçisi hedef 8 bardak');
    await pause(700);
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('preview-modal').waitFor({ state: 'visible' });
    await pause(2000);
    await page.getByTestId('confirm-save-widget').click();
    await pause(1400);

    // 7. Sürükle-bırak & boyutlandır (Su takipçisi ve hava durumu)
    const trackerCardDrag = await page.getByTestId('widget-drag-tracker').boundingBox();
    if (trackerCardDrag) {
      await page.mouse.move(
        trackerCardDrag.x + trackerCardDrag.width / 2,
        trackerCardDrag.y + trackerCardDrag.height / 2
      );
      await page.mouse.down();
      await page.mouse.move(
        trackerCardDrag.x + trackerCardDrag.width / 2 + 344,
        trackerCardDrag.y + trackerCardDrag.height / 2,
        { steps: 20 }
      );
      await page.mouse.up();
    }
    await pause(1000);

    const weatherResize = await page.getByTestId('widget-resize-weather').boundingBox();
    if (weatherResize) {
      await page.mouse.move(
        weatherResize.x + weatherResize.width / 2,
        weatherResize.y + weatherResize.height / 2
      );
      await page.mouse.down();
      await page.mouse.move(
        weatherResize.x + weatherResize.width / 2 + 64,
        weatherResize.y + weatherResize.height / 2 + 48,
        { steps: 16 }
      );
      await page.mouse.up();
    }
    await pause(1200);

    // Su takipçisine +2 bardak ekle
    const trackerPlus = page.getByTestId('widget-card-tracker').getByRole('button', { name: 'Artır' });
    await trackerPlus.click();
    await pause(450);
    await trackerPlus.click();
    await pause(900);

    // 8. Geri sayımı iyileştir (ilerleme çubuğu ekle)
    await page.getByTestId('widget-improve-countdown').click();
    await pause(500);
    await typeSlow(
      page,
      'widget-improve-input-countdown',
      'geri sayıma ilerleme çubuğu ekle rengini zümrüt yap',
      35
    );
    await pause(800);
    await page.getByTestId('widget-improve-apply-countdown').click();
    await pause(1800);

    // 9. Geçici not ekle ve sil
    await typeSlow(page, 'intent-input', 'Hızlı not: silinecek deneme');
    await pause(600);
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('preview-modal').waitFor({ state: 'visible' });
    await pause(1500);
    await page.getByTestId('confirm-save-widget').click();
    await pause(1400);
    await page.getByTestId('widget-delete-note').click();
    await pause(1600);

    // 10. Sayfayı yenile (kalıcılık kanıtı) + 4 kutulu ekran görüntüsü
    await page.reload();
    await page.getByTestId('countdown-progress-bar').waitFor({ state: 'visible' });
    await pause(2500);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-filled-canvas.png'),
      fullPage: false,
    });
    console.log('Saved 02-filled-canvas.png');

    // 11. Z9 güvenli hata yönetimi gösterimi
    await typeSlow(page, 'intent-input', "<script>alert('xss')</script>", 45);
    await pause(600);
    await page.getByTestId('intent-submit').click();
    await page.getByTestId('error-banner').waitFor({ state: 'visible' });
    await pause(2600);

    const videoPath = await page.video()?.path();
    await context.close();
    await browser.close();

    if (videoPath && fs.existsSync(videoPath)) {
      const targetPath = path.join(VIDEO_DIR, 'niyet-tuval-demo.webm');
      fs.copyFileSync(videoPath, targetPath);
      fs.rmSync(tempVideoDir, { recursive: true, force: true });
      const stats = fs.statSync(targetPath);
      console.log(`Saved demo video: ${targetPath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
    }
  } finally {
    if (isWin && server.pid) {
      spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      server.kill('SIGTERM');
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
