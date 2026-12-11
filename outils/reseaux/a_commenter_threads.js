// Posts Threads récents à qui répondre (Threads ne donne pas la recherche à notre appli : on lit la recherche publique).
//   node outils/reseaux/a_commenter_threads.js                 # mots de « recherches_threads » (a_commenter.yml)
//   node outils/reseaux/a_commenter_threads.js "BAFA" "colo"   # ou les mots donnés
// Affiche date, lien et texte. Les posts choisis et la réponse écrite pour chacun vont dans « threads » de a_commenter.yml.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  let mots = process.argv.slice(2);
  if (!mots.length) { const m = fs.readFileSync(path.join(__dirname, 'a_commenter.yml'), 'utf8').match(/^recherches_threads:\s*\[(.*)\]/m); mots = m ? m[1].split(',').map(s => s.trim().replace(/^["']|["']$/g, '')) : ['BAFA']; }
  const b = await chromium.launch(); const pg = await b.newPage({ locale: 'fr-FR', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36' });
  const vus = new Set(), tous = [], limite = new Date(Date.now() - 30 * 864e5).toISOString();
  for (const q of mots) {
    await pg.goto('https://www.threads.com/search?q=' + encodeURIComponent(q) + '&serp_type=default&filter=recent', { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(6000); for (let i = 0; i < 3; i++) { await pg.mouse.wheel(0, 4000); await pg.waitForTimeout(1500); }
    const r = await pg.$$eval('time[datetime]', ts => ts.map(t => { const a = t.closest('a'); if (!a || !/\/post\//.test(a.href)) return null;
      let c = a; for (let k = 0; k < 12 && c.parentElement; k++) { c = c.parentElement; if (c.innerText.length > 150) break; }
      return { lien: a.href.replace(/\/media$/, ''), date: t.getAttribute('datetime'), texte: c.innerText.replace(/\n+/g, ' / ').slice(0, 400) }; }).filter(Boolean));
    r.forEach(x => { if (x.date >= limite && !vus.has(x.lien)) { vus.add(x.lien); x.q = q; tous.push(x); } });
  }
  tous.sort((a, b) => b.date.localeCompare(a.date)).forEach(x => console.log(x.date.slice(0, 10) + '  [' + x.q + ']  ' + x.lien + '\n            ' + x.texte));
  await b.close();
})();
