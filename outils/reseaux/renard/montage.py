"""Vidéos du renard (mascotte Fil Roug'Anim) : habillage d'une vidéo Canva au style du site.

    python3 outils/reseaux/renard/montage.py salaire-cee        # une ou plusieurs clés de renard.yml

1. La vidéo brute est générée dans Canva (create-video, modèle h3max, guide « generic », style 3d-render,
   personnage : le renard de référence, voir renard.yml), sans musique ni texte, puis rangée dans brut/<clé>.mp4.
2. Ce script pose dessus : la question en haut (verre), les cartes chiffres (verre dépoli qui floute le décor),
   un fondu vers la fin (dernière image floutée + halos du site + carte logo), la mention « voix générée par IA »,
   et une musique Mixkit basse sous la voix (même cache que motion/video.py).
Sortie : outils/reseaux/sortie/<clé>.mp4 (1080 × 1890) et <clé>.jpg (couverture).
"""
import pathlib
import subprocess
import sys
import tempfile

import yaml
from jinja2 import Template

ICI = pathlib.Path(__file__).resolve().parent
RACINE = ICI.parents[2]
SORTIE = ICI.parent / "sortie"
sys.path.insert(0, str(ICI.parent / "motion"))
from video import musique  # noqa: E402

CAPTURE = r"""
const {chromium} = require('playwright');
(async () => {
  const [html, dossier, n] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1080, height: 1890}});
  await p.goto('file://' + html, {waitUntil: 'networkidle'}); await p.evaluate(() => document.fonts.ready);
  const montre = async (id, m) => p.evaluate(([id, m]) => { document.body.classList.toggle('masque', m);
    document.querySelectorAll('.c').forEach(e => e.style.display = 'none');
    document.getElementById(id).style.display = id == 'f' ? 'flex' : 'block'; }, [id, m]);
  const ids = ['q', ...Array.from({length: Number(n)}, (_, i) => 'c' + i)];
  for (const id of ids) { for (const m of [false, true]) { await montre(id, m);
    await p.screenshot({path: `${dossier}/${m ? 'm' : 'c'}-${id}.png`, omitBackground: true}); } }
  await montre('f', false); await p.screenshot({path: `${dossier}/fin.png`}); await b.close();
})();
"""


def duree(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)],
                                capture_output=True, text=True, check=True).stdout)


def monter(v):
    brut = ICI / "brut" / f"{v['cle']}.mp4"
    d = duree(brut) - 0.03
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="renard-"))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-sseof", "-0.1", "-i", str(brut), "-frames:v", "1",
                    "-vf", "scale=1080:1890", str(tmp / "dernier.png")], check=True)
    html = tmp / "calques.html"
    html.write_text(Template((ICI / "calques.html").read_text()).render(
        racine=RACINE.as_uri(), dernier=(tmp / "dernier.png").as_uri(), **v))
    (tmp / "capture.js").write_text(CAPTURE)
    subprocess.run(["node", str(tmp / "capture.js"), str(html), str(tmp), str(len(v["cartes"]))], check=True,
                   cwd=str(RACINE))
    calques = [("q", v["question"])] + [(f"c{i}", c) for i, c in enumerate(v["cartes"])]
    son, debut = musique(v)
    entrees, filtres = ["-i", str(brut)], []
    for nom, _ in calques:
        entrees += ["-loop", "1", "-i", str(tmp / f"c-{nom}.png"), "-loop", "1", "-i", str(tmp / f"m-{nom}.png")]
    n = len(calques)
    entrees += ["-loop", "1", "-t", "3.2", "-i", str(tmp / "fin.png"), "-ss", str(debut), "-i", str(son)]
    total = round(d + 2.6, 2)
    filtres.append(f"[0:v]scale=1080:1890,setsar=1,fps=30,format=rgba,split={n + 1}[x0]" +
                   "".join(f"[s{i}]" for i in range(n)))
    for i, (nom, c) in enumerate(calques):
        quand = f"between(t,{c['de']},{c['a']})"
        filtres += [f"[s{i}]boxblur=28:2[b{i}]", f"[{2 + 2 * i}:v]format=rgba,alphaextract[k{i}]",
                    f"[b{i}][k{i}]alphamerge[g{i}]",
                    f"[x{2 * i}][g{i}]overlay=shortest=1:enable='{quand}'[x{2 * i + 1}]",
                    f"[x{2 * i + 1}][{1 + 2 * i}:v]overlay=shortest=1:enable='{quand}'[x{2 * i + 2}]"]
    fin, mus = 1 + 2 * n, 2 + 2 * n
    filtres += [f"[x{2 * n}]format=yuv420p,trim=0:{d},setpts=PTS-STARTPTS[vid]",
                f"[{fin}:v]scale=1080:1890,setsar=1,fps=30,format=yuv420p[fin]",
                f"[vid][fin]xfade=transition=fade:duration=0.6:offset={round(d - 0.6, 2)}[v]",
                f"[0:a]aresample=44100,aformat=channel_layouts=stereo,apad=whole_dur={total}[voix]",
                f"[{mus}:a]atrim=0:{total},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=stereo,"
                f"volume='if(lt(t,{round(d - 0.45, 2)}),0.13,0.5)':eval=frame,afade=t=in:d=0.3,"
                f"afade=t=out:st={round(total - 1.45, 2)}:d=1.45[mus]",
                "[voix][mus]amix=inputs=2:duration=first:normalize=0[a]"]
    sortie = SORTIE / f"{v['cle']}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *entrees, "-filter_complex", ";".join(filtres),
                    "-map", "[v]", "-map", "[a]", "-t", str(total), "-c:v", "libx264", "-crf", "19", "-preset", "slow",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(sortie)],
                   check=True)
    q = v["question"]
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str((q["de"] + q["a"]) / 2), "-i", str(sortie),
                    "-frames:v", "1", "-q:v", "2", str(SORTIE / f"{v['cle']}.jpg")], check=True)
    print(sortie)


def main(cles):
    for v in yaml.safe_load((ICI / "renard.yml").read_text())["videos"]:
        if v["cle"] in cles:
            monter(v)


if __name__ == "__main__":
    main(sys.argv[1:])
