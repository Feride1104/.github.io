# Музыка v2: у каждого ролика свой стиль. python3 synth2.py <style> <dur> <out.wav> "<cues>"
# стили: funk (ролик 1), cozy (2), magic (3), tech (4), quirky (5), soft (аниматик)
import sys, wave, numpy as np
SR = 44100
style, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
cues = [c.split('@') for c in sys.argv[4].split(',')] if len(sys.argv) > 4 and sys.argv[4] else []
rng = np.random.default_rng(abs(hash(style)) % 1000)
N = int(SR * (dur + 3)); L = np.zeros(N); R = np.zeros(N)
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(sig, t, pan=0., gain=1.):
    i = int(t * SR); j = min(N, i + len(sig))
    if i < 0 or i >= N or j <= i: return
    s = sig[:j - i] * gain; L[i:j] += s * (1 - pan) * .7; R[i:j] += s * (1 + pan) * .7
def tt(n): return np.arange(n) / SR
def env(n, a=.005, d=.3): t = tt(n); return np.minimum(1, t / a) * np.exp(-t / d)
def adsr(n, a=.01, r=.1): t = tt(n); L_ = n / SR; return np.minimum(1, t / a) * np.clip((L_ - t) / r, 0, 1)
def lp(x, k): k = max(1, int(k)); return np.convolve(x, np.ones(k) / k, 'same')
def hp(x): return np.diff(x, prepend=0)
def noise(n): return rng.standard_normal(n)
# --- инструменты ---
def pluck(f, d=.35, bright=6):
    n = int(SR * (d * 3)); t = tt(n); s = np.zeros(n)
    for h in range(1, 9): s += np.sin(2 * np.pi * f * h * t) / h * np.exp(-t * (1 / d) * (1 + h / bright * 2))
    return s * np.minimum(1, t / .002)
def marimba(f, d=.5): n = int(SR * d * 2.5); t = tt(n); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * env(n, .001, d * .5)
def bell(f, d=1.2): n = int(SR * d * 1.5); t = tt(n); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .2) + .25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .08)) * env(n, .002, d * .4)
def saw(f, n, det=(-.08, 0, .08)):
    t = tt(n); s = np.zeros(n)
    for dt in det: ph = (f * (1 + dt / 100) * t + rng.random()) % 1; s += 2 * ph - 1
    return s / len(det)
def pad(freqs, d, cut=10): n = int(SR * d); s = sum(lp(saw(f, n, (-.25, 0, .25)), cut) for f in freqs) / len(freqs); return s * adsr(n, .3, .4)
def strings(freqs, d): n = int(SR * d); t = tt(n); s = sum(lp(saw(f, n, (-.3, -.1, .1, .3)), 14) * (1 + .15 * np.sin(2 * np.pi * 5 * t)) for f in freqs) / len(freqs); return s * adsr(n, .45, .5)
def bassn(f, d, kind='sine'):
    n = int(SR * d); t = tt(n)
    if kind == 'sine': s = np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)
    elif kind == 'slap': s = lp(saw(f, n, (0,)), 6) * 1.2 + .5 * np.sin(2 * np.pi * f * t)
    else: s = np.tanh(2 * np.sin(2 * np.pi * f * t))
    return s * adsr(n, .005, .05) * env(n, .003, d * 1.2)
def pizz(f): return pluck(f, .14, 3) * 1.3
def kick(): n = int(SR * .35); t = tt(n); f = 130 * np.exp(-t * 28) + 46; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .13)
def snare(): n = int(SR * .22); return (lp(hp(noise(n)), 2) * .7 + .4 * np.sin(2 * np.pi * 190 * tt(n))) * env(n, .001, .06)
def clap():
    n = int(SR * .2); b = lp(hp(noise(n)), 3)
    return b * (env(n, .001, .05) + .6 * np.roll(env(n, .001, .03), 300)) * .6
def hat(o=False): n = int(SR * (.25 if o else .06)); return hp(hp(noise(n))) * env(n, .001, .09 if o else .018) * .35
def shaker(): n = int(SR * .08); return hp(hp(noise(n))) * np.sin(np.pi * tt(n) / .08) * .2
def sleigh(): n = int(SR * .09); return hp(hp(noise(n))) * env(n, .001, .03) * .45
# --- стили ---
STY = {
 'funk':  dict(bpm=112, key=62, prog=[[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]]),
 'cozy':  dict(bpm=92, key=65, prog=[[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]]),
 'magic': dict(bpm=76, key=60, prog=[[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]]),
 'tech':  dict(bpm=124, key=57, prog=[[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]]),
 'quirky':dict(bpm=132, key=60, prog=[[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]]),
 'soft':  dict(bpm=84, key=64, prog=[[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]),
}[style]
beat = 60 / STY['bpm']; bar = beat * 4; K = STY['key']; end = dur - 1.6
b = 0; t0 = 0
while t0 < end:
    ch = [K + x for x in STY['prog'][b % 4]]; root = ch[0]
    if style == 'funk':
        add(pad([NOTE(m - 12) for m in ch], bar + .2, 8), t0, 0, .12)
        for s in range(16):
            ts = t0 + s * beat / 4
            if ts >= end: break
            if s in (0, 6, 8, 11): add(kick(), ts, 0, .6)
            if s in (4, 12): add(clap(), ts, .05, .5)
            if s % 2: add(hat(s == 15), ts, .3, .7)
            if s in (0, 3, 6, 8, 10, 14): add(bassn(NOTE(root - 24 + (12 if s in (3, 10) else 0)), beat * .4, 'slap'), ts, 0, .35)
            if s in (2, 7, 10, 15): add(sum(pluck(NOTE(m), .12, 8) for m in ch) / 3, ts, -.3, .14)
        if b % 2: [add(bell(NOTE(K + 24 + x), .5), t0 + i * beat * .5 + bar / 2, .2, .07) for i, x in enumerate([7, 4, 0, 2])]
    elif style == 'cozy':
        add(pad([NOTE(m - 12) for m in ch], bar + .3, 18), t0, 0, .1)
        for s in range(8):
            ts = t0 + s * beat / 2
            if ts >= end: break
            add(marimba(NOTE(ch[[0, 1, 2, 1, 0, 2, 1, 2][s]] + 12)), ts, (s % 2 - .5) * .5, .2)
            add(shaker(), ts + beat / 4, .3, 1)
            if s in (0, 4): add(kick(), ts, 0, .35)
            if s in (2, 6): add(snare() * .5, ts, 0, .3)
        add(bassn(NOTE(root - 24), beat * 1.8), t0, 0, .35); add(bassn(NOTE(root - 24 + 7), beat * 1.8), t0 + 2 * beat, 0, .3)
        if b % 2: add(bell(NOTE(K + 24 + 4), .8), t0 + beat * 3, -.2, .06)
    elif style == 'magic':
        add(strings([NOTE(m - 12) for m in ch] + [NOTE(ch[0] + 12)], bar + .5), t0, 0, .18)
        for s in range(8):
            ts = t0 + s * beat / 2
            if ts >= end: break
            add(bell(NOTE(ch[s % 3] + 24 + (12 if s > 5 else 0)), .9), ts, (s / 7 - .5), .09)
            add(sleigh(), ts, .4, .5)
        add(bassn(NOTE(root - 24), bar * .9), t0, 0, .3)
        if b >= 1: add(kick() * .6, t0, 0, .4); add(kick() * .6, t0 + 2 * beat, 0, .3)
    elif style == 'tech':
        for s in range(16):
            ts = t0 + s * beat / 4
            if ts >= end: break
            duck = 1 - .6 * np.exp(-(s % 4) * 1.2)
            if s % 4 == 0: add(kick(), ts, 0, .7)
            if s in (4, 12): add(clap(), ts, 0, .45)
            if s % 2 == 1: add(hat(), ts, .25, .8)
            add(bassn(NOTE(root - 24 + (12 if s % 4 == 2 else 0)), beat * .22, 'dist'), ts, 0, .2 * duck)
            if s % 3 == 0: add(pluck(NOTE(ch[(s // 3) % 3] + 12), .1, 12), ts, -.35 + (s % 2) * .7, .12)
        add(pad([NOTE(m) for m in ch], bar, 6) * .7, t0, 0, .08)
    elif style == 'quirky':
        for s in range(8):
            ts = t0 + s * beat / 2
            if ts >= end: break
            add(pizz(NOTE(ch[[0, 2, 1, 2, 0, 2, 1, 2][s]] + 12)), ts, (s % 2 - .5) * .6, .22)
            if s % 2 == 0: add(bassn(NOTE(root - 24 + (7 if s == 4 else 0)), beat * .4), ts, 0, .35)
            if s in (2, 6): add(snare() * .5, ts, 0, .25)
            if s in (0, 4): add(kick() * .7, ts, 0, .4)
        mel = [12, 14, 16, 12, 19, 16, 14, 12]
        if b % 2 == 1: [add(marimba(NOTE(K + 12 + m), .3), t0 + i * beat / 2, .2, .12) for i, m in enumerate(mel)]
    else:  # soft
        add(pad([NOTE(m - 12) for m in ch], bar + .3, 20), t0, 0, .12)
        for s in range(4): add(marimba(NOTE(ch[s % 3] + 12), .7), t0 + s * beat, (s % 2 - .5) * .4, .12)
        add(bassn(NOTE(root - 24), bar * .8), t0, 0, .25)
    b += 1; t0 += bar
# финальный «удар» и звон
fin = [K, K + 4, K + 7, K + 12, K + 16]
for m in fin: add(bell(NOTE(m + 12), 2.2), end, (m - K - 8) / 20, .1)
add(pad([NOTE(m - 12) for m in fin[:3]], 1.8, 12), end, 0, .18); add(kick(), end, 0, .6); add(bassn(NOTE(K - 24), 1.5), end, 0, .35)
# --- эффекты ---
def whoosh(d=.45): n = int(SR * d); t = tt(n); return hp(lp(noise(n), 5) * np.sin(np.pi * t / d) ** 2) * 1.5
def pop(): n = int(SR * .12); t = tt(n); f = 950 * np.exp(-t * 32) + 280; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .035)
def cash():
    s = np.zeros(int(SR * 1.2)); b1 = bell(NOTE(96), .7); b2 = bell(NOTE(103), .8); s[:len(b1)] += b1[:len(s)]; k = int(.09 * SR); s[k:k + len(b2)] += b2[:len(s) - k]
    n = int(SR * .25); s[:n] += hp(noise(n)) * env(n, .001, .05) * .5; return s * .7
def riser(d=.9): n = int(SR * d); t = tt(n); return hp(lp(noise(n), 3)) * (t / d) ** 2 * .9 + np.sin(2 * np.pi * np.cumsum(200 + 900 * (t / d) ** 2) / SR) * (t / d) ** 2 * .25
def impact(): n = int(SR * 1.0); t = tt(n); f = 70 * np.exp(-t * 4) + 35; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .35) + lp(noise(n), 12) * env(n, .001, .12) * .6
def crunch(): n = int(SR * .3); return lp(noise(n), 4) * (rng.random(n) > .6) * env(n, .001, .07) * 2.2
def flip(): n = int(SR * .16); return hp(noise(n)) * env(n, .002, .045) * .7
def strike(): n = int(SR * .25); return hp(noise(n)) * np.sin(np.pi * tt(n) / .25) * .9
def chime():
    s = np.zeros(int(SR * 2))
    for i, m in enumerate([86, 90, 93, 98]): b_ = bell(NOTE(m), 1.2); k = int(i * .06 * SR); s[k:k + len(b_)] += b_[:len(s) - k]
    return s * .5
FX = {'whoosh': (whoosh, .35), 'pop': (pop, .5), 'cash': (cash, .55), 'riser': (riser, .3), 'impact': (impact, .7), 'crunch': (crunch, .8), 'flip': (flip, .45), 'strike': (strike, .4), 'chime': (chime, .3)}
for typ, t_ in cues:
    f, gn = FX[typ]; sig = f(); start = float(t_) - (len(sig) / SR if typ == 'riser' else 0); add(sig, start, (rng.random() - .5) * .3, gn)
mix = np.stack([L, R], 1)[:int(SR * dur)]
fade = int(SR * .35); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix = np.tanh(mix * 1.4); mix /= np.abs(mix).max() / .89
with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('ok', style, out)
