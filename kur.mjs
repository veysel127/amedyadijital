// Amedya site kurucusu: kaynak/ içindeki metinlerden her haber için ayrı sayfa üretir. Kullanım: node kur.mjs
import fs from 'node:fs';import path from 'node:path';
const SITE='https://amedyadijital.com',OUT='yayin',R=f=>fs.readFileSync('kaynak/'+f,'utf8');
const Y=JSON.parse(R('yazilar.json')),P=JSON.parse(R('sayfalar.json')),N=JSON.parse(R('haberler.json'));
const PY=JSON.parse(R('piyasa.json'));
// Videolar sekmesi. Her kayıt: {id:YouTube kimliği, tur:belgesel|video|roportaj|kisa, b:başlık, a:açıklama, s:süre, g:i/ altındaki kapak adı, yazi:ilgili yazının slug'ı (isteğe bağlı)}
const VI=JSON.parse(R('videolar.json'));for(const v of VI)if(!/^[\w-]{11}$/.test(v.id)||!['belgesel','video','roportaj','kisa'].includes(v.tur)||!v.b||!fs.existsSync(`i/${v.g}-800.webp`))throw Error('Bozuk video kaydı: '+v.id);
// Dolar ve euro her kurulumda TCMB'den tazelenir, ulaşılamazsa piyasa.json'daki son değer kalır
try{const x=await(await fetch('https://www.tcmb.gov.tr/kurlar/today.xml',{signal:AbortSignal.timeout(15000)})).text(),t=x.match(/Tarih="(\d\d)\.(\d\d)\.(\d{4})"/),al=k=>+x.match(new RegExp('CurrencyCode="'+k+'"[\\s\\S]*?<ForexSelling>([\\d.]+)'))?.[1];const g=t&&`${t[3]}-${t[2]}-${t[1]}`,u=al('USD'),o=al('EUR');if(g&&u>1&&o>1&&g>=PY.dolar.tarih){Object.assign(PY.dolar,{deger:u,tarih:g});Object.assign(PY.euro,{deger:o,tarih:g});console.log('TCMB kuru alındı:',g,u,o)}else console.log('TCMB kuru okunamadı, eski değer kullanılıyor')}catch(h){console.log('TCMB açılmadı, eski değer kullanılıyor')}
const FO=JSON.parse(R('foto.json'));for(const n of N)if(n.foto&&!FO[n.foto])throw Error('Bilinmeyen fotoğraf: '+n.foto);
for(const n of N)if(n.foto&&!(fs.existsSync(`i/foto/${n.foto}.jpg`)&&FO[n.foto].kisi)){console.log('Fotoğraf hazır değil, haber kapaksız: '+n.id+' ('+n.foto+')');delete n.foto}
for(const o of Object.values(PY))if(!(o.deger>0)||!/^\d{4}-\d\d-\d\d$/.test(o.tarih))throw Error('Bozuk piyasa verisi');
const eksik=P.flatMap(p=>p.govde.filter(b=>b.t==='kv').flatMap(b=>b.x.filter(k=>k[1]==='Eklenecek').map(k=>p.slug+': '+k[0])));
const TASLAK=process.env.TASLAK==='1';
// Cloudflare Web Analytics ziyaret sayacı (belirteç herkese açıktır, gizli değildir)
const SAYAC=TASLAK?'':`\n<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "7a5f0b6347244b04bc0ac8084e59d73b"}'></script>`;
if(eksik.length&&!TASLAK){console.error('YAYIN DURDU. Doldurulmamış alanlar:\n'+eksik.join('\n'));process.exit(1)}
const ID=/^h-[a-z0-9-]+$/;for(const n of N){if(!ID.test(n.id)||!n.baslik||!n.ozet||!Array.isArray(n.govde)||!n.kaynak?.length||isNaN(new Date(n.zaman)))throw Error('Bozuk haber: '+n.id)}
for(const k of[...N,...Y])if(!(new Date(k.guncel||k.zaman)<=Date.now()+6e4))throw Error('Eksik ya da ileri tarihli zaman: '+(k.id||k.slug));
if(new Set(N.map(n=>n.id)).size!==N.length)throw Error('Aynı kimlikte iki haber var');
let sab=R('sablon.html').replace(/<meta name="claude:search"[^>]*>\n/,'');
const J=o=>JSON.stringify(o).replace(/<\//g,'<\\/');
const a0=sab.lastIndexOf('<script>'),kod=sab.slice(a0+8,sab.lastIndexOf('</script>')).trim(),ust=sab.slice(0,a0),alt=sab.slice(sab.lastIndexOf('</script>')+9);
const ort=kod.match(/\/\*ORTAK\*\/([\s\S]*?)\/\*ORTAK-SON\*\//)[1];
const cek=kod.replace(/\/\*ORTAK\*\/[\s\S]*?\/\*ORTAK-SON\*\//,'').replace(/^\{/,'').replace(/\}$/,'').replace('/*YAZILAR*/[]',J(Y)).replace('/*SAYFALAR*/[]',J(P)).replace('/*PIYASA*/null',J(PY)).replace('/*FOTO*/{}',J(FO)).replace('/*VIDEO*/[]',J(VI));
// tarayıcı yerine geçen basit nesneler
const el={},E=i=>el[i]??={innerHTML:'',value:'',addEventListener(){},focus(){},scrollLeft:0};
const doc={getElementById:E,querySelectorAll:()=>[],addEventListener(){},documentElement:{style:{setProperty(){}}},title:''},loc={hash:'',href:SITE+'/'};
const api=new Function('document','location','addEventListener','scrollTo','fetch','navigator','NN',cek.replace('let N=[];','let N=NN;').replace(/\ngit\(\);yukle\(\)[^\n]*/,'\nreturn{git,nav,sl};'))(doc,loc,()=>{},()=>{},async()=>({}),{},[...N].sort((a,b)=>new Date(b.zaman)-new Date(a.zaman)));
const yol=h=>h==='ana'?'/':`/${h}/`;
const bag=s=>s.replace(/href="#(?!m")([^"]+)"/g,(_,h)=>`href="${yol(h)}"`).replace(/(src|href)="i\//g,'$1="/i/').replace(/srcset="[^"]*"/g,m=>m.replace(/i\//g,'/i/')).replace(/url\(f\//g,'url(/f/');
const e=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
const G=Object.fromEntries([...cek.matchAll(/'([a-z0-9-]+)':\['([a-z0-9-]+)','/g)].map(m=>[m[1],m[2]]));
const kucuk=`{const $=i=>document.getElementById(i);let fs=19;
const c=document.querySelector('#nv [aria-current]');if(c)$('nv').scrollLeft=c.offsetLeft-60;
$('af').addEventListener('submit',v=>{v.preventDefault();location.href='/arama/?q='+encodeURIComponent($('q').value)});
document.addEventListener('click',async v=>{const b=v.target.closest('button');if(!b)return;
if(b.dataset.f){fs=Math.min(27,Math.max(16,fs+2*b.dataset.f));document.documentElement.style.setProperty('--fs',fs+'px')}
if(b.dataset.kop){const o=b.textContent;try{await navigator.clipboard.writeText(b.dataset.kop==='@url'?location.href:b.dataset.kop);b.textContent='Kopyalandı'}catch{b.textContent='Kopyalanamadı'}setTimeout(()=>b.textContent=o,1800)}})}`;
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT);
const yaz=(f,s)=>{f=path.join(OUT,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)};
const harita=[],enYeni=f=>[...N,...Y].filter(f).map(k=>k.guncel||k.zaman).sort((a,b)=>new Date(b)-new Date(a))[0];
function sayfa(h,o={}){loc.hash='#'+h;loc.href=SITE+yol(h);api.git();
 const y=Y.find(k=>k.slug===h),n=N.find(k=>k.id===h),p=P.find(k=>k.slug===h),bas=h==='ana'?'Amedya Dijital Medya | Diyarbakır haber, belgesel ve kültür':doc.title;
 const ac=(y||n||p)?.ozet||o.ac||"Diyarbakır'dan bağımsız dijital medya: belgeseller, haber, Kürt tarihi ve kültürü, spor ve sokağın sesi.",gor=`${SITE}/i/${y?G[h]:n&&fs.existsSync(`i/h/${n.id}.jpg`)?'h/'+n.id:'paylasim'}.jpg`,url=SITE+yol(h);
 const ak=y?'bolum-'+api.nav.find(k=>k[1]===y.kat)[0].slice(6):n?'son-gelismeler':h,zaman=(n||y)?.zaman;
 const org={'@type':'NewsMediaOrganization','@id':SITE+'/#org',name:'Amedya Dijital Medya',alternateName:'Amedya',url:SITE+'/',logo:{'@type':'ImageObject',url:SITE+'/i/ikon-512.png',width:512,height:512},sameAs:['https://www.youtube.com/@amedyadijital'],publishingPrinciples:SITE+'/yayin-ilkeleri/',correctionsPolicy:SITE+'/duzeltme-ve-cevap/'};
 const bolum=y?[ak,y.kat]:n?['son-gelismeler','Son gelişmeler']:null,iz=[['ana','Ana sayfa'],...(bolum?[bolum]:[]),[h,(y||n||p)?.baslik||bas.replace(/ \| Amedya$/,'')]];
 const gr=h==='ana'?[org,{'@type':'WebSite','@id':SITE+'/#site',url:SITE+'/',name:'Amedya Dijital Medya',alternateName:['Amedya','amedyadijital.com'],inLanguage:'tr',publisher:{'@id':SITE+'/#org'}}]
  :[...(y||n?[{'@type':n?'NewsArticle':'Article',headline:(y||n).baslik,description:ac,image:[gor],datePublished:zaman,dateModified:(n||y).guncel||zaman,articleSection:(y||n).kat,inLanguage:'tr',mainEntityOfPage:url,author:{'@type':'Organization',name:'Amedya Dijital Medya',url:SITE+'/hakkimizda/'},publisher:org}]:[]),...(h==='videolar'?VI.filter(v=>v.t).map(v=>({'@type':'VideoObject',name:v.b,description:v.a||v.b,thumbnailUrl:[`${SITE}/i/${v.g}-1280.webp`],uploadDate:v.t,...(/^\d+:\d\d$/.test(v.s||'')?{duration:'PT'+v.s.replace(':','M')+'S'}:{}),embedUrl:'https://www.youtube.com/embed/'+v.id,contentUrl:'https://www.youtube.com/watch?v='+v.id,publisher:org})):[]),{'@type':'BreadcrumbList',itemListElement:iz.map(([s,ad],i)=>({'@type':'ListItem',position:i+1,name:ad,item:SITE+yol(s)}))}];
 const ld=o.gizli?'':`<script type="application/ld+json">${J({'@context':'https://schema.org','@graph':gr})}</script>`;
 const meta=`<title>${e(bas)}</title>\n<meta name="description" content="${e(ac)}">\n<link rel="canonical" href="${url}">\n${TASLAK||o.gizli?'<meta name="robots" content="noindex">\n':'<meta name="robots" content="max-image-preview:large">\n'}<meta property="og:site_name" content="Amedya Dijital Medya"><meta property="og:locale" content="tr_TR"><meta property="og:type" content="${y||n?'article':'website'}"><meta property="og:title" content="${e(bas)}"><meta property="og:description" content="${e(ac)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${gor}"><meta property="og:image:width" content="${y?1280:1200}"><meta property="og:image:height" content="${y?720:630}">${y||n?`<meta property="article:published_time" content="${zaman}"><meta property="article:modified_time" content="${(n||y).guncel||zaman}"><meta property="article:section" content="${e((y||n).kat)}">`:''}<meta name="twitter:card" content="summary_large_image">\n<link rel="apple-touch-icon" href="/i/ikon-180.png"><link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#0c0c0e">\n<link rel="alternate" type="application/rss+xml" title="Amedya" href="/rss.xml">\n<link rel="preload" href="/f/a.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/f/ax.woff2" as="font" type="font/woff2" crossorigin>\n${ld}`;
 let s=ust.replace(/<title>[\s\S]*?<\/title>\n/,()=>meta).replace(/<meta name="description" content="Diyarbakır'dan bağımsız[^>]*>\n/,(m,i)=>i<0?m:'');
 // şablondaki eski açıklama etiketi ikinci sırada kalır, onu at
 const d=[...s.matchAll(/<meta name="description"[^>]*>\n?/g)];if(d.length>1)s=s.slice(0,d[1].index)+s.slice(d[1].index+d[1][0].length);
 const koy=(i,x)=>{s=s.replace(new RegExp(`(id="${i}"[^>]*>)(</)`),(_,a,b)=>a+x+b)};
 koy('nv',E('nv').innerHTML.replace(`href="#${ak}"`,m=>m+' aria-current="page"'));koy('fb',E('fb').innerHTML);koy('fk',E('fk').innerHTML);koy('se',E('se').innerHTML);koy('m',E('m').innerHTML);
 const js=o.arama?cek.replace('let N=[];',`let N=${J(N)};`).replace(/let son=null[\s\S]*$/,'')+`\n$('q').value=new URLSearchParams(location.search).get('q')||'';$('m').innerHTML=ara($('q').value).replace(/href="#([^"]+)"/g,(_,h)=>'href="'+(h==='ana'?'/':'/'+h+'/')+'"').replace(/src="i\\//g,'src="/i/').replace(/srcset="[^"]*"/g,m=>m.replace(/i\\//g,'/i/'));document.querySelectorAll('nav a[href^="#"],footer a[href^="#"]').forEach(a=>{const h=a.getAttribute('href').slice(1);a.href=h==='ana'?'/':'/'+h+'/'});`:'';
 yaz(o.dosya||(h==='ana'?'index.html':h+'/index.html'),bag(s)+`<script>\n${js?'{'+js+'}\n':''}${kucuk}\n${ort}\n</script>`+SAYAC+alt);
 if(!o.gizli)harita.push([url,h==='ana'||h==='son-gelismeler'?enYeni(()=>1):h.startsWith('bolum-')?enYeni(k=>'bolum-'+api.sl(k.kat)===h):(n||y)?.guncel||zaman,y||n])}
for(const [h] of api.nav)sayfa(h);for(const y of Y)sayfa(y.slug);for(const p of P)sayfa(p.slug);for(const n of N)sayfa(n.id);
sayfa('arama',{arama:1,gizli:1});
E('m').innerHTML='';{const eski=api.git;sayfa('ana',{gizli:1,dosya:'404.html'});let s=fs.readFileSync(OUT+'/404.html','utf8');s=s.replace(/<aside id="se"[\s\S]*?<\/aside>/,'');s=s.replace(/(<main[^>]*>)[\s\S]*?<\/main>/,'$1<section class="ls"><div class="w"><h1>Bu sayfa bulunamadı</h1><p class="ac">Adres değişmiş ya da yanlış yazılmış olabilir.</p><a class="bt" href="/">Ana sayfaya dön</a></div></section></main>').replace(/<title>[^<]*/,'<title>Sayfa bulunamadı | Amedya').replace(/<link rel="canonical"[^>]*>\n/,'');fs.writeFileSync(OUT+'/404.html',s)}
yaz('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+harita.map(([u,z])=>`<url><loc>${u}</loc>${z?`<lastmod>${z}</lastmod>`:''}</url>`).join('\n')+'\n</urlset>');
yaz('haber-sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n'+harita.filter(([,,k])=>k&&Date.now()-new Date(k.zaman)<1728e5).map(([u,,k])=>`<url><loc>${u}</loc><news:news><news:publication><news:name>Amedya Dijital Medya</news:name><news:language>tr</news:language></news:publication><news:publication_date>${k.zaman}</news:publication_date><news:title>${e(k.baslik)}</news:title></news:news></url>`).join('\n')+'\n</urlset>');
yaz('site.webmanifest',JSON.stringify({name:'Amedya Dijital Medya',short_name:'Amedya',lang:'tr',start_url:'/',display:'browser',background_color:'#0c0c0e',theme_color:'#0c0c0e',icons:[192,512].map(b=>({src:`/i/ikon-${b}.png`,sizes:`${b}x${b}`,type:'image/png'}))}));
yaz('rss.xml','<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Amedya Dijital Medya</title><link>'+SITE+'/</link><description>Son gelişmeler</description><language>tr</language><atom:link href="'+SITE+'/rss.xml" rel="self" type="application/rss+xml"/>\n'+[...N,...Y.map(y=>({...y,id:y.slug}))].sort((a,b)=>new Date(b.zaman)-new Date(a.zaman)).slice(0,30).map(n=>`<item><title>${e(n.baslik)}</title><link>${SITE}/${n.id}/</link><guid>${SITE}/${n.id}/</guid><category>${e(n.kat)}</category><pubDate>${new Date(n.zaman).toUTCString()}</pubDate><description>${e(n.ozet)}</description></item>`).join('\n')+'\n</channel></rss>');
// Eski adresler yeni sekmeye yönlenir
for(const [h,y,t] of [['belgeseller','videolar','Videolar'],['sokak-roportajlari','videolar','Videolar'],['roboski-15-yil','bolum-hafiza','Hafıza'],['roboski-34-isim','bolum-hafiza','Hafıza'],['roboski-dosyasi','bolum-hafiza','Hafıza'],['ben-u-sen-efsanesi','bolum-kultur','Kültür']])yaz(h+'/index.html',`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${t} | Amedya</title><link rel="canonical" href="${SITE}/${y}/"><meta http-equiv="refresh" content="0;url=/${y}/"></head><body><a href="/${y}/">${t}</a></body></html>`);
yaz('robots.txt',TASLAK?'User-agent: *\nDisallow: /\n':`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\nSitemap: ${SITE}/haber-sitemap.xml\n`);yaz('CNAME','amedyadijital.com\n');yaz('.nojekyll','');
// Google Search Console sahiplik dosyası, silinmemeli
yaz('google5fe8fce8abf66f55.html','google-site-verification: google5fe8fce8abf66f55.html');
for(const d of['i','f'])fs.cpSync(d,OUT+'/'+d,{recursive:true});
console.log(`${harita.length} sayfa kuruldu${TASLAK?' (taslak)':''}. Eksik künye alanı: ${eksik.length}`);
