// Rend une vidéo animée (page HTML qui expose window.rendu(t)) image par image, puis l'assemble avec ffmpeg.
//   node outils/reseaux/motion/rendu.js outils/reseaux/motion/salaire-cee.html 13 [musique.mp3]
// Sortie : outils/reseaux/sortie/<nom>.mp4 (1080 × 1920, 30 images/s).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');

(async () => {
  const [page_html, duree, musique] = process.argv.slice(2);
  const nom = path.basename(page_html, '.html');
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
  const sortie = path.resolve(__dirname, '../sortie', nom + '.mp4');
  const son = musique ? ['-i', musique] : ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo'];
  const fondu = musique ? ['-af', `afade=t=out:st=${Number(duree) - 1.2}:d=1.2`] : [];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(dossier, '%05d.png'), ...son,
    '-map', '0:v', '-map', '1:a', '-t', duree, ...fondu, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', sortie]);
  fs.rmSync(dossier, { recursive: true });
  console.log(sortie);
})();
