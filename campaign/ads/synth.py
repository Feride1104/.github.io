# Новогодняя музыка + звуковые эффекты для роликов (синтез на numpy)
# python3 synth.py <dur> <out.wav> <seed> "<cues: type@time,...>"
import sys, wave, numpy as np
SR = 44100
dur, out, seed = float(sys.argv[1]), sys.argv[2], int(sys.argv[3])
cues = [c.split('@') for c in sys.argv[4].split(',')] if len(sys.argv) > 4 and sys.argv[4] else []
rng = np.random.default_rng(seed)
N = int(SR * (dur + .2)); L = np.zeros(N); R = np.zeros(N)
def add(sig, t, pan=0., gain=1.):
    i = int(t * SR); j = min(N, i + len(sig))
    if i >= N or j <= i: return
    s = sig[:j - i] * gain; L[i:j] += s * (1 - pan) * .5 * 2 ** .5 / 1.0; R[i:j] += s * (1 + pan) * .5 * 2 ** .5 / 1.0
def env(n, a=.005, d=.3):
    t = np.arange(n) / SR; e = np.minimum(1, t / a) * np.exp(-t / d); return e
def bell(f, length=1.4, d=.45):
    n = int(SR * length); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .15) + .25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .07)
    return s * env(n, .002, d)
def pad(freqs, length):
    n = int(SR * length); t = np.arange(n) / SR; s = np.zeros(n)
    for f in freqs:
        for dt in (-.6, 0, .6): s += np.sin(2 * np.pi * (f + dt) * t + rng.random() * 6) + .3 * np.sin(2 * np.pi * 2 * (f + dt) * t)
    a = np.minimum(1, t / .35) * np.minimum(1, (length - t) / .35); return s * a / (len(freqs) * 3)
def bass(f, length):
    n = int(SR * length); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + .2 * np.sin(4 * np.pi * f * t)) * env(n, .01, length * .6)
def noise(n): return rng.standard_normal(n)
def hp(x): return np.diff(x, prepend=0)
def lp(x, k=8): return np.convolve(x, np.ones(k) / k, 'same')
def sleigh(length=.09):
    n = int(SR * length); x = hp(hp(noise(n))) * env(n, .001, .03); return x * .5
def kick():
    n = int(SR * .35); t = np.arange(n) / SR; f = 120 * np.exp(-t * 25) + 45; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .12)
def clap():
    n = int(SR * .2); return lp(hp(noise(n)), 3) * env(n, .001, .05) * .6
# --- музыка ---
bpm = 112; beat = 60 / bpm; bar = beat * 4
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
prog = [(62, [62, 66, 69]), (59, [59, 62, 66]), (55, [55, 59, 62]), (57, [57, 61, 64])]  # D Bm G A
mel = [[78, 76, 74, 76, 78, 78, 78, None], [76, 76, 76, None, 78, 81, 81, None], [78, 76, 74, 76, 78, 78, 78, 78], [76, 76, 78, 76, 74, None, None, None]]
end = dur - 2.4
b = 0; t0 = 0
while t0 < end:
    root, ch = prog[b % 4]
    add(pad([NOTE(m - 12) for m in ch], bar + .4), t0, 0, .16)
    for k in range(4):
        tb = t0 + k * beat
        if tb >= end: break
        add(bass(NOTE(root - 24), beat * .95), tb, 0, .35)
        if k % 2 == 0: add(kick(), tb, 0, .5)
        else: add(clap(), tb, .1, .35)
        for e in range(2): add(sleigh(), tb + e * beat / 2, .35, .25 if e == 0 else .15)
    if b >= 1:
        for k, m in enumerate(mel[b % 4]):
            if m and t0 + k * beat / 2 < end: add(bell(NOTE(m)), t0 + k * beat / 2, -.25, .16)
    b += 1; t0 += bar
# финальный аккорд
for m in [62, 66, 69, 74, 78]: add(bell(NOTE(m), 3, 1.1), end, (m - 70) / 20, .14)
add(pad([NOTE(m - 12) for m in [62, 66, 69]], 2.6), end, 0, .2)
add(bass(NOTE(38), 2.4), end, 0, .35)
# --- эффекты ---
def whoosh(length=.55):
    n = int(SR * length); x = noise(n); t = np.arange(n) / SR
    k = (2 + 14 * np.sin(np.pi * t / length)).astype(int); y = np.array([0.])
    y = lp(x, 6) * np.sin(np.pi * t / length) ** 2; return hp(y) * 1.4
def pop():
    n = int(SR * .14); t = np.arange(n) / SR; f = 900 * np.exp(-t * 30) + 300; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .04)
def ding(): return bell(NOTE(93), 1.8, .6) * .8 + bell(NOTE(98), 1.8, .5) * .5
def chime():
    s = np.zeros(int(SR * 2.2))
    for i, m in enumerate([86, 90, 93, 98, 102]):
        b_ = bell(NOTE(m), 1.6, .5); s[int(i * .07 * SR):int(i * .07 * SR) + len(b_)] += b_[:len(s) - int(i * .07 * SR)]
    return s * .6
def crunch():
    n = int(SR * .35); x = lp(noise(n), 4) * (rng.random(n) > .6) * env(n, .001, .08); return x * 2.2
def flip():
    n = int(SR * .18); return hp(noise(n)) * env(n, .002, .05) * .7
def strike():
    n = int(SR * .3); t = np.arange(n) / SR; return hp(noise(n)) * np.sin(np.pi * t / .3) * .9
def rattle():
    n = int(SR * .8); x = np.zeros(n)
    for i in range(10): k = int(i * .08 * SR); c = crunch()[:2000] * .3; x[k:k + len(c)] += c[:n - k]
    return x
FX = {'whoosh': (whoosh, .35), 'pop': (pop, .55), 'ding': (ding, .3), 'chime': (chime, .32), 'crunch': (crunch, .8), 'flip': (flip, .45), 'strike': (strike, .4), 'rattle': (rattle, .6)}
for typ, tt in cues:
    f, gn = FX[typ]; add(f(), float(tt), (rng.random() - .5) * .4, gn)
# мастер
mix = np.stack([L, R], 1)[:int(SR * dur)]
fade = int(SR * .4); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix = np.tanh(mix * 1.3) ; mix /= np.abs(mix).max() / .85
pcm = (mix * 32767).astype(np.int16)
with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok', out, dur)
