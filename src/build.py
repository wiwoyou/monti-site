#!/usr/bin/env python3
"""Собирает index.html из папки src: python3 src/build.py. Нужны ffmpeg и Pillow 11.3+ (умеет AVIF).
Картинка каждого ролика берётся из самого ролика на секунде из reels.json и кладётся в src/stills."""
import base64,io,json,re,subprocess,sys
from pathlib import Path
from PIL import Image
S=Path(__file__).resolve().parent;R=S.parent;M=R/'m';T=S/'stills';T.mkdir(exist_ok=True)
AT=json.loads((S/'reels.json').read_text())
REELS=re.findall(r'\{\{film:([\w-]+):auto',(S/'index.html').read_text())
b64=lambda b:base64.b64encode(b).decode()
def avif(im,q=45):
    b=io.BytesIO();im.save(b,'AVIF',quality=q,speed=3);return b.getvalue()
def probe(f):
    o=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height,duration','-of','json',f],capture_output=True,check=True).stdout
    return json.loads(o)['streams'][0]
def still(n):
    """кадр ролика n: avif для страницы, webp для старых телефонов (iOS 15 и раньше)"""
    src=M/f'{n}.mp4';t=AT[n]
    if n not in REELS and (M/'l'/src.name).exists(): src=M/'l'/src.name
    key=f'{n}@{round(t*1000)}-{src.stat().st_size}';a=T/f'{key}.avif'
    if not a.exists():
        for old in T.glob(f'{n}@*'): old.unlink()
        png=subprocess.run(['ffmpeg','-v','error','-ss',f'{max(0,t-.016):.4f}','-i',src,'-frames:v','1','-vf','scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=accurate_rnd+full_chroma_int+bicubic,format=rgb24','-f','image2pipe','-c:v','png','-'],capture_output=True,check=True).stdout
        im=Image.open(io.BytesIO(png)).convert('RGB');w=540 if n in REELS else 480
        im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
        a.write_bytes(avif(im));im.save(M/f'still-{n}.webp',quality=78,method=6)
    return b64(a.read_bytes())
def inline(n,w):
    a=T/f'_{n}-{w or "full"}.avif';src=M/f'{n}.webp'
    if not a.exists() or a.stat().st_mtime<src.stat().st_mtime:
        im=Image.open(src);im=im.convert('RGBA' if im.mode=='RGBA' and im.getextrema()[3][0]<255 else 'RGB')
        if w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
        a.write_bytes(avif(im,50))
    return b64(a.read_bytes())
back=lambda n:f"""onerror="this.onerror=null;this.src='m/{n}.webp'\""""
clock=lambda d:f'{int(d//60)}:{int(d%60):02d}'
def video(n):
    d=float(probe(M/f'{n}.mp4')['duration']);light=' data-light' if (M/'l'/f'{n}.mp4').exists() else ''
    if not light: print('  без лёгкой копии для телефона:',n,(M/f'{n}.mp4').stat().st_size//1024,'КБ')
    return f'<img class="vstill" alt="" decoding="sync" src="data:image/avif;base64,{still(n)}" {back("still-"+n)}><video muted loop playsinline preload="none" data-file="{n}" data-at="{AT[n]}" data-dur="{d:.2f}"{light}></video>',d
svg=lambda p,f='none':f'<svg viewBox="0 0 24 24" fill="{f}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="{p}"/></svg>'
def film(m):
    v,d=video(m[1])
    return f'''<div class="film waiting"{' data-auto' if m[2] else ''}>{v}<div class="deck"><input type="range" min="0" max="1000" value="0" style="--pos:0%" aria-label="Перемотка"><div><button data-key="play" aria-label="Воспроизвести">{svg('M7 4L20 12 7 20Z','currentColor')}</button><output>{clock(d)}</output><button data-key="mute" aria-label="Включить звук">{svg('M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15')}</button><button aria-label="На весь экран">{svg('M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15')}</button></div></div></div>'''
def img(m):
    n,how,cls,alt=m.groups();c=f' class="{cls}"' if cls else '';w,h=Image.open(M/f'{n}.webp').size
    size=f' width="{w}" height="{h}"' if n.startswith('g-') else ''
    if how=='later': return f'<img loading="lazy" decoding="async"{c}{size} alt="{alt}" src="m/{n}.webp">'
    return f'<img decoding="sync"{c}{size} alt="{alt}" src="data:image/avif;base64,{inline(n,0 if how=="in" else int(how))}" {back(n)}>'
css=(S/'site.css').read_text()
font=lambda m:f"url(data:font/woff2;base64,{b64((S/'fonts'/m[1]).read_bytes())})"
css=re.sub(r'url\(fonts/([\w-]+)\.woff2\)',lambda m:font([0,m[1].replace('-lat-2','-lat')+'.woff2']),css)
css=re.sub(r'url\(m/([\w-]+)\.webp\)',lambda m:f"url(data:image/webp;base64,{b64((M/(m[1]+'.webp')).read_bytes())})",css)
h=(S/'index.html').read_text()
h=re.sub(r'\{\{film:([\w-]+)(:auto)?\}\}',film,h)
h=re.sub(r'\{\{clip:([\w-]+)\}\}',lambda m:'<div class="autoClip">'+video(m[1])[0]+'</div>',h)
h=re.sub(r'\{\{img:([\w-]+):(\w+):(\w*):([^}]*)\}\}',img,h)
h=re.sub(r'\{\{js:([\w.]+)\}\}',lambda m:(S/m[1]).read_text().replace('</script','<\\/script'),h)
h=h.replace('{{css}}',css).replace('<html lang="ru">','<html lang="ru"><!-- Собрано из папки src: python3 src/build.py. Здесь руками не править, сотрётся -->',1)
if '{{' in h: sys.exit('осталась метка: '+h[h.index('{{'):][:60])
(R/'index.html').write_text(h)
import gzip
print('index.html',len(h)//1024,'КБ, по сети',len(gzip.compress(h.encode()))//1024,'КБ')
