// Rend une page HTML animée (qui expose window.rendu(t)) image par image, puis l'assemble avec ffmpeg.
//   node rendu.js page.html duree musique.mp3 debut_musique sortie.mp4
// Utilisé par video.py ; 1080 × 1920, 30 images/s, musique avec fondu de sortie.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');

(async () => {
  const [page_html, duree, musique, debut, sortie, voix] = process.argv.slice(2);
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-'));
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.resolve(page_html), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const images = Math.round(Number(duree) * 30);
  for (let i = 0; i < images; i++) {
    await page.evaluate(t => window.rendu(t), i / 30);
    await page.screenshot({ path: path.join(dossier, `${String(i).padStart(5, '0')}.png`) });
  }
  await navigateur.close();
  const fondu = `afade=t=in:st=0:d=0.3,afade=t=out:st=${Number(duree) - 1.2}:d=1.2`;
  // avec une voix : musique très en dessous (16 %), voix devant
  const audio = voix
    ? ['-i', voix, '-filter_complex', `[1:a]${fondu},volume=0.16[m];[2:a]volume=1.0[v];[m][v]amix=inputs=2:duration=first:normalize=0[a]`, '-map', '0:v', '-map', '[a]']
    : ['-map', '0:v', '-map', '1:a', '-af', `${fondu},volume=0.8`];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(dossier, '%05d.png'),
    '-ss', String(debut), '-i', musique, ...audio, '-t', duree,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
    '-movflags', '+faststart', path.resolve(sortie)]);
  fs.rmSync(dossier, { recursive: true });
  console.log(path.resolve(sortie));
})();
