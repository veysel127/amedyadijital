# foto.json'da "commons" alanı olan ve dosyası bulunmayan fotoğrafları Wikimedia Commons'tan indirir.
# Yalnız serbest lisansları kabul eder, çekenin adını ve lisansı Commons'tan alıp foto.json'a işler.
import json,os,re,html,io,time,urllib.request,urllib.parse
from PIL import Image
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));os.makedirs('i/foto',exist_ok=True)
UA={'User-Agent':'AmedyaDijital/1.0 (https://amedyadijital.com; fragmandizi21@gmail.com)'}
al=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
duz=lambda s:html.unescape(re.sub(r'<[^>]+>','',s or '')).strip()
J=json.load(open('kaynak/foto.json',encoding='utf-8'))
for ad,f in J.items():
    if not f.get('commons') or(os.path.exists(f'i/foto/{ad}.jpg') and f.get('kisi')):continue
    if not re.fullmatch(r'[a-z0-9-]+',ad):print('Geçersiz ad:',ad);continue
    try:
        q=urllib.parse.urlencode({'action':'query','format':'json','titles':'File:'+f['commons'],'prop':'imageinfo','iiprop':'url|size|extmetadata','iiurlwidth':1920})
        i=next(iter(json.loads(al('https://commons.wikimedia.org/w/api.php?'+q))['query']['pages'].values()))['imageinfo'][0];x=i['extmetadata'];v=lambda k:x.get(k,{}).get('value','')
        l=duz(v('LicenseShortName'))
        if not re.match(r'(CC0|CC BY(-SA)? \d|Public domain|Attribution$|No restrictions$)',l):print('Lisans uygun değil:',ad,l);continue
        if i['width']<1000:print('Fotoğraf küçük:',ad);continue
        m=Image.open(io.BytesIO(al(i.get('thumburl') or i['url']))).convert('RGB');w,h=m.size;o=min(max(float(f.get('odak',.5)),0),1)
        if w*9>h*16:g=h*16//9;m=m.crop(((w-g)//2,0,(w-g)//2+g,h))
        else:g=w*9//16;t=int((h-g)*o);m=m.crop((0,t,w,t+g))
        m=m.resize((1280,720),Image.LANCZOS);m.save(f'i/foto/{ad}.jpg',quality=86)
        for b in(480,800,1280):m.resize((b,b*9//16),Image.LANCZOS).save(f'i/foto/{ad}-{b}.webp',quality=78)
        km=l in('Public domain','No restrictions') or l.startswith('CC0')
        f.update(kisi=duz(v('Artist'))[:60] or 'Wikimedia Commons',lisans='kamu malı' if km else 'Atıf lisansı' if l=='Attribution' else l,lisansUrl='' if km else v('LicenseUrl'),url='https://commons.wikimedia.org/wiki/'+urllib.parse.quote('File:'+f['commons'].replace(' ','_')))
        print('İndirildi:',ad,f['kisi'],f['lisans']);time.sleep(1)
    except Exception as e:print('İndirilemedi:',ad,type(e).__name__,e)
json.dump(J,open('kaynak/foto.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
