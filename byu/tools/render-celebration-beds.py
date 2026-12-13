"""Extend short arena accents with continuous credited crowd, not silence.
Usage: python3 byu/tools/render-celebration-beds.py /path/to/WWS_FootballAustriavs.Sweden.ogg
Only local source files are used. See assets/pressbox/CREDITS.md.
"""
import argparse
from pathlib import Path
import subprocess

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'pressbox'
# output, transient already in the app, original crowd offset, cue length
PROFILES = [
    ('drive-cheer-bed', 'crowd-turn', 128, 9.6),
    ('defense-cheer-bed', 'short-yardage-stop', 73, 9.8),
    ('third-down-bed', 'third-down-roar', 184, 10.4),
    ('touchdown-stadium-bed', 'touchdown-crowd-mix', 55.4, 10.6),
    ('pick-six-bed', 'scoring-boom', 82, 10.5),
    ('big-play-bed', 'end-zone-roar', 59, 10.2),
    ('sack-crowd-bed', 'third-down-roar', 206.5, 9.9),
    ('sack-stadium-bed', 'pads-hit', 207.5, 10.0),
    ('field-crowd-bed', 'uprights-cheer', 47, 10.0),
    ('field-stadium-bed', 'scoring-boom', 47.3, 10.4),
    ('victory-stadium-bed', 'victory-roar', 61.7, 11.6),
]

def render(recording, stem, hit, start, duration):
    fade = round(duration - .95, 3)
    # Preserve the scoring/impact attack; cross into an actual stadium crowd
    # for the remaining beat. No looping, cloned voices or padded silence.
    blend = (
        '[0:a]volume=0.82[accent];'
        '[1:a]highpass=f=145,lowpass=f=6400,'
        'loudnorm=I=-22:LRA=7:TP=-3,aresample=44100,'
        f'afade=t=in:d=0.48,afade=t=out:st={fade}:d=0.95,volume=0.9[crowd];'
        '[accent][crowd]amix=inputs=2:duration=longest:normalize=0,'
        'alimiter=limit=0.89:level=0[out]'
    )
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-i', str(OUT / (hit+'.mp3')),
        '-ss', str(start), '-t', str(duration), '-i', str(recording),
        '-filter_complex', blend, '-map', '[out]', '-t', str(duration),
        '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '80k',
        '-metadata', 'comment=See Horst Family Stadium source and license credits',
        str(OUT / (stem+'.mp3'))
    ], check=True)

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('crowd', type=Path)
    a = p.parse_args()
    for profile in PROFILES:
        render(a.crowd, *profile)
