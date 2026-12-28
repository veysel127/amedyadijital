# Her haber için 1200x630 paylaşım kapağı üretir: fotoğraf + bölüm + başlık + logo. Çıktı: i/h/<haber-id>.jpg
import json,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(K);os.makedirs('i/h',exist_ok=True)
def font(b,w):
    f=ImageFont.truetype('arac/Archivo.ttf',b)
    ax=f.get_variation_axes();f.set_variation_by_axes([w if a.get('maximum')==900 else 100 for a in ax]);return f
F=json.load(open('kaynak/foto.json',encoding='utf-8'));W,H=1200,630
lg=Image.open('i/logo.png').convert('RGBA');lg=lg.resize((190,round(lg.height*190/lg.width)),Image.LANCZOS)
golge=Image.new('L',(1,H));[golge.putpixel((0,y),int(max(110*(1-y/150),0)+(238*min(max((y-150)/330,0),1)**1.1))) for y in range(H)];golge=golge.resize((W,H))
def sar(d,t,f,en):
    s,c=[],''
    for k in t.split():
        y=(c+' '+k).strip()
        if d.textlength(y,f)<=en:c=y
        else:s.append(c);c=k
    return s+[c]
for n in json.load(open('kaynak/haberler.json',encoding='utf-8')):
    if n.get('foto') not in F:continue
    if not os.path.exists(f"i/foto/{n['foto']}.jpg"):continue
    p=F[n['foto']];af=p.get('afis');m=Image.open(f"i/foto/{n['foto']}.jpg").convert('RGB').resize((W,675),Image.LANCZOS).crop((0,22,W,22+H))
    if af:
        a=Image.open(f'i/foto/{af}.jpg').convert('RGB');m=ImageEnhance.Brightness(a.resize((W,W*a.height//a.width)).crop((0,300,W,300+H)).filter(ImageFilter.GaussianBlur(45))).enhance(.35)
        a=a.resize((H*a.width//a.height,H),Image.LANCZOS);m.paste(a,(W-a.width,0))
    else:
        if sum(m.crop((30,20,260,130)).convert('L').resize((1,1)).getdata())>135:m=ImageEnhance.Brightness(m).enhance(.5)
        m.paste((8,8,10),(0,0),golge)
    d=ImageDraw.Draw(m);m.paste(lg,(48,34),lg);en=W-a.width-90 if af else 1100;mx=5 if af else 2
    for b in(66,60,55,50,46,42):
        f=font(b,800);s=sar(d,n['baslik'],f,en)
        if len(s)<=mx:break
    y=H-66-len(s)*round(b*1.1);kf=font(25,750);g=d.textlength(n['kat'],kf)
    d.rectangle((48,y-64,48+g+36,y-18),fill=(215,20,28));d.text((66,y-41),n['kat'],font=kf,fill='white',anchor='lm')
    for t in s:d.text((48,y),t,font=f,fill='white');y+=round(b*1.1)
    et='Arşiv' if 'Arşiv' in p['yazi'] else 'Temsilî' if 'Temsilî' in p['yazi'] else ''
    if et:ef=font(20,650);u=d.textlength(et,ef);d.rectangle((W-48-u-24,40,W-48,76),fill=(12,12,14));d.text((W-60-u,58),et,font=ef,fill='white',anchor='lm')
    if not af:d.text((W-48,H-24),f"Fotoğraf: {p['kisi']}, {p['lisans']}",font=font(16,450),fill=(200,200,205),anchor='rm')
    d.text((48,H-24),'amedyadijital.com',font=font(18,600),fill='white',anchor='lm')
    m.save(f"i/h/{n['id']}.jpg",quality=86,optimize=True)
print('Kapaklar hazır')
