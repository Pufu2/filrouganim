"""Transforme les visuels des posts en vidéos verticales (Reels, Shorts) : 1080 × 1920, 9 secondes.

    python3 outils/reseaux/videos.py 03-ete-des-l-hiver 04-ce-qui-reste-chez-vous

Le visuel (1080 × 1350) est posé sur le fond crème du site, avec un zoom lent, un fondu et le fil rouge
qui se dessine en haut et en bas. Les vidéos arrivent dans outils/reseaux/sortie/<clé>.mp4. Il faut ffmpeg.
"""
import pathlib
import subprocess
import sys

ICI = pathlib.Path(__file__).resolve().parent
SORTIE = ICI / "sortie"
DUREE = 9


def video(cle):
    image = SORTIE / f"{cle}.jpg"
    dest = SORTIE / f"{cle}.mp4"
    images = DUREE * 30
    filtre = (
        f"color=c=0xf6f4ef:s=1080x1920:d={DUREE}:r=30[fond];"
        # zoom très lent sur le visuel (sur une image agrandie, pour un mouvement fluide)
        f"[0:v]scale=2160:-1,zoompan=z='1+0.05*on/{images}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
        f":d={images}:s=1000x1250:fps=30,format=rgba[visuel];"
        "[fond][visuel]overlay=40:335[v1];"
        # le fil rouge se dessine en haut puis en bas
        f"[v1]drawbox=x=0:y=230:w='min(1080,1080*t/1.6)':h=5:color=0xd61f35:t=fill,"
        f"drawbox=x='1080-min(1080,1080*max(0,t-0.8)/1.6)':y=1690:w=1080:h=5:color=0xd61f35:t=fill,"
        f"fade=t=in:st=0:d=0.6,fade=t=out:st={DUREE - 0.6}:d=0.6,format=yuv420p[v]"
    )
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", str(image),
                    "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo",
                    "-filter_complex", filtre, "-map", "[v]", "-map", "1:a", "-t", str(DUREE),
                    "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-c:a", "aac", "-b:a", "96k",
                    "-movflags", "+faststart", str(dest)], check=True)
    print(dest)


if __name__ == "__main__":
    for cle in sys.argv[1:]:
        video(cle)
