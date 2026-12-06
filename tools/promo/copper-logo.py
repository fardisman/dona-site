# The owner's DONA logo as polished copper on black, shaded like the HIGH-END copper title in choco.js
# (bevelled from the logo's own outline, light moving over it). Still PNG + a looping video.
# usage: python3 copper-logo.py <logo.webp> <width fraction> <out prefix> [seconds]
import sys, subprocess, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter
src, frac, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
SEC = float(sys.argv[4]) if len(sys.argv) > 4 else 6
import os; BOX = os.environ.get('BOX') == '1'   # darker copper, as on the black box
N, V = 2160, 1080                                   # still size, video size
lg = Image.open(src).convert('RGBA'); w = int(N * frac); h = round(lg.height * w / lg.width)
a = np.zeros((N, N)); a[(N - h)//2:(N - h)//2 + h, (N - w)//2:(N - w)//2 + w] = np.array(lg.resize((w, h), Image.LANCZOS))[..., 3] / 255
inside = distance_transform_edt(a > .5); R = max(2., np.percentile(inside[inside > 0], 97) * .9)
u = np.clip(inside / R, 0, 1); H = np.sqrt(1 - (1 - u)**2) * a
H = gaussian_filter(H, max(1.5, R * .35)) * gaussian_filter(a, .8)   # smooth the EDT ridges, keep the outline crisp
gy, gx = np.gradient(H * R * .9)
Nn = np.dstack([-gx, gy, np.ones_like(H)]); Nn /= np.linalg.norm(Nn, axis=2, keepdims=True)   # y up, as in the shader
glow0 = gaussian_filter(a, N * .028); glow1 = gaussian_filter(a, N * .008)
def sm(e0, e1, x): x = np.clip((x - e0) / (e1 - e0), 0, 1); return x * x * (3 - 2 * x)
def frame(ang, pulse):
    L = np.array([np.cos(ang) * .62, np.sin(ang) * .62, .7]); L /= np.linalg.norm(L); Hh = L + [0, 0, 1]; Hh /= np.linalg.norm(Hh)
    nl = Nn @ L; nh = np.clip(Nn @ Hh, 0, 1); dft = np.clip(nl, 0, 1); spt = nh ** 48
    env = sm(-.5, .75, (Nn[..., 0] * L[0] + Nn[..., 1] * L[1]) / .62 * .94 + (Nn[..., 2] - .8) * 1.2)
    m0, m1 = np.array([.22, .09, .04]), np.array([1., .7, .48])
    if BOX: m0, m1 = np.array([.83, .61, .42]) * .28, np.array([.83, .61, .42]) * 1.02   # the copper foil of the black box lid (#D49C6B)
    k = (.3 + .7 * env * (.55 + .45 * dft))[..., None]
    tc = m0 + (m1 - m0) * k + np.array([1., .88, .76]) * ((.55 if BOX else 1.35) * spt + (.1 if BOX else .22) * nh ** 10)[..., None]
    g = np.array([1., .5, .24])
    bg = g * (.16 * pulse * glow0 + .1 * pulse * glow1)[..., None]       # warm light around the metal
    img = bg * (1 - a[..., None]) + tc * a[..., None]
    return (np.clip(img, 0, 1) * 255).astype(np.uint8)
Image.fromarray(frame(np.radians(125), 1.)).save(out + '.png')
if SEC > 0:
    fps = 30; n = int(SEC * fps)
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{V}x{V}', '-r', str(fps), '-i', '-',
                           '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '.mp4'], stdin=subprocess.PIPE)
    for i in range(n):
        p = i / n
        ang = np.radians(125) + .9 * np.sin(2 * np.pi * p)              # the light swings across and back: loops seamlessly
        pulse = 1 + .25 * np.sin(2 * np.pi * p * 2)
        ff.stdin.write(np.array(Image.fromarray(frame(ang, pulse)).resize((V, V), Image.LANCZOS)).tobytes())
    ff.stdin.close(); ff.wait()
print('ok', out)
