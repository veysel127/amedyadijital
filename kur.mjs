// Amedya site kurucusu: kaynak/ içindeki metinlerden her haber için ayrı sayfa üretir. Kullanım: node kur.mjs
import fs from 'node:fs';import path from 'node:path';
const SITE='https://amedyadijital.com',OUT='yayin',R=f=>fs.readFileSync('kaynak/'+f,'utf8');
const Y=JSON.parse(R('yazilar.json')),P=JSON.parse(R('sayfalar.json')),N=JSON.parse(R('haberler.json'));
const PY=JSON.parse(R('piyasa.json'));
// Dolar ve euro her kurulumda TCMB'den tazelenir, ulaşılamazsa piyasa.json'daki son değer kalır
try{const x=await(await fetch('https://www.tcmb.gov.tr/kurlar/today.xml',{signal:AbortSignal.timeout(15000)})).text(),t=x.match(/Tarih="(\d\d)\.(\d\d)\.(\d{4})"/),al=k=>+x.match(new RegExp('CurrencyCode="'+k+'"[\\s\\S]*?<ForexSelling>([\\d.]+)'))?.[1];const g=t&&`${t[3]}-${t[2]}-${t[1]}`,u=al('USD'),o=al('EUR');if(g&&u>1&&o>1&&g>=PY.dolar.tarih){Object.assign(PY.dolar,{deger:u,tarih:g});Object.assign(PY.euro,{deger:o,tarih:g});console.log('TCMB kuru alındı:',g,u,o)}else console.log('TCMB kuru okunamadı, eski değer kullanılıyor')}catch(h){console.log('TCMB açılmadı, eski değer kullanılıyor')}
for(const o of Object.values(PY))if(!(o.deger>0)||!/^\d{4}-\d\d-\d\d$/.test(o.tarih))throw Error('Bozuk piyasa verisi');
const eksik=P.flatMap(p=>p.govde.filter(b=>b.t==='kv').flatMap(b=>b.x.filter(k=>k[1]==='Eklenecek').map(k=>p.slug+': '+k[0])));
const TASLAK=process.env.TASLAK==='1';
if(eksik.length&&!TASLAK){console.error('YAYIN DURDU. Doldurulmamış alanlar:\n'+eksik.join('\n'));process.exit(1)}
const ID=/^h-[a-z0-9-]+$/;for(const n of N){if(!ID.test(n.id)||!n.baslik||!n.ozet||!Array.isArray(n.govde)||!n.kaynak?.length||isNaN(new Date(n.zaman)))throw Error('Bozuk haber: '+n.id)}
if(new Set(N.map(n=>n.id)).size!==N.length)throw Error('Aynı kimlikte iki haber var');
let sab=R('sablon.html').replace(/<meta name="claude:search"[^>]*>\n/,'');
const J=o=>JSON.stringify(o).replace(/<\//g,'<\\/');
const a0=sab.lastIndexOf('<script>'),kod=sab.slice(a0+8,sab.lastIndexOf('</script>')).trim(),ust=sab.slice(0,a0),alt=sab.slice(sab.lastIndexOf('</script>')+9);
const ort=kod.match(/\/\*ORTAK\*\/([\s\S]*?)\/\*ORTAK-SON\*\//)[1];
const cek=kod.replace(/\/\*ORTAK\*\/[\s\S]*?\/\*ORTAK-SON\*\//,'').replace(/^\{/,'').replace(/\}$/,'').replace('/*YAZILAR*/[]',J(Y)).replace('/*SAYFALAR*/[]',J(P)).replace('/*PIYASA*/null',J(PY));
// tarayıcı yerine geçen basit nesneler
const el={},E=i=>el[i]??={innerHTML:'',value:'',addEventListener(){},focus(){},scrollLeft:0};
const doc={getElementById:E,querySelectorAll:()=>[],addEventListener(){},documentElement:{style:{setProperty(){}}},title:''},loc={hash:'',href:SITE+'/'};
const api=new Function('document','location','addEventListener','scrollTo','fetch','navigator','NN',cek.replace('let N=[];','let N=NN;').replace(/\ngit\(\);yukle\(\)[^\n]*/,'\nreturn{git,nav};'))(doc,loc,()=>{},()=>{},async()=>({}),{},[...N].sort((a,b)=>new Date(b.zaman)-new Date(a.zaman)));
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
const harita=[];
function sayfa(h,o={}){loc.hash='#'+h;loc.href=SITE+yol(h);api.git();
 const y=Y.find(k=>k.slug===h),n=N.find(k=>k.id===h),p=P.find(k=>k.slug===h),bas=h==='ana'?'Amedya Dijital Medya | Diyarbakır haber, belgesel ve kültür':doc.title;
 const ac=(y||n||p)?.ozet||o.ac||"Diyarbakır'dan bağımsız dijital medya: belgeseller, haber, Kürt tarihi ve kültürü, spor ve sokağın sesi.",gor=`${SITE}/i/${y?G[h]:'paylasim'}.jpg`,url=SITE+yol(h);
 const ak=y?'bolum-'+api.nav.find(k=>k[1]===y.kat)[0].slice(6):n?'son-gelismeler':h,zaman=n?n.zaman:'2026-12-28T09:00:00+03:00';
 const ld=y||n?`<script type="application/ld+json">${J({'@context':'https://schema.org','@type':n?'NewsArticle':'Article',headline:(y||n).baslik,description:ac,image:[gor],datePublished:zaman,dateModified:n?.guncel||zaman,inLanguage:'tr',mainEntityOfPage:url,author:{'@type':'Organization',name:'Amedya Dijital Medya',url:SITE},publisher:{'@type':'Organization',name:'Amedya Dijital Medya',logo:{'@type':'ImageObject',url:SITE+'/i/logo.png'}}})}</script>`:'';
 const meta=`<title>${e(bas)}</title>\n<meta name="description" content="${e(ac)}">\n<link rel="canonical" href="${url}">\n${TASLAK||o.gizli?'<meta name="robots" content="noindex">\n':''}<meta property="og:site_name" content="Amedya Dijital Medya"><meta property="og:locale" content="tr_TR"><meta property="og:type" content="${y||n?'article':'website'}"><meta property="og:title" content="${e(bas)}"><meta property="og:description" content="${e(ac)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${gor}"><meta name="twitter:card" content="summary_large_image">\n<link rel="alternate" type="application/rss+xml" title="Amedya" href="/rss.xml">\n${ld}`;
 let s=ust.replace(/<title>[\s\S]*?<\/title>\n/,()=>meta).replace(/<meta name="description" content="Diyarbakır'dan bağımsız[^>]*>\n/,(m,i)=>i<0?m:'');
 // şablondaki eski açıklama etiketi ikinci sırada kalır, onu at
 const d=[...s.matchAll(/<meta name="description"[^>]*>\n?/g)];if(d.length>1)s=s.slice(0,d[1].index)+s.slice(d[1].index+d[1][0].length);
 const koy=(i,x)=>{s=s.replace(new RegExp(`(id="${i}"[^>]*>)(</)`),(_,a,b)=>a+x+b)};
 koy('nv',E('nv').innerHTML.replace(`href="#${ak}"`,m=>m+' aria-current="page"'));koy('fb',E('fb').innerHTML);koy('fk',E('fk').innerHTML);koy('se',E('se').innerHTML);koy('m',E('m').innerHTML);
 const js=o.arama?cek.replace('let N=[];',`let N=${J(N)};`).replace(/let son=null[\s\S]*$/,'')+`\n$('q').value=new URLSearchParams(location.search).get('q')||'';$('m').innerHTML=ara($('q').value).replace(/href="#([^"]+)"/g,(_,h)=>'href="'+(h==='ana'?'/':'/'+h+'/')+'"').replace(/src="i\\//g,'src="/i/').replace(/srcset="[^"]*"/g,m=>m.replace(/i\\//g,'/i/'));document.querySelectorAll('nav a[href^="#"],footer a[href^="#"]').forEach(a=>{const h=a.getAttribute('href').slice(1);a.href=h==='ana'?'/':'/'+h+'/'});`:'';
 yaz(o.dosya||(h==='ana'?'index.html':h+'/index.html'),bag(s)+`<script>\n${js?'{'+js+'}\n':''}${kucuk}\n${ort}\n</script>`+alt);
 if(!o.gizli)harita.push([url,n?.guncel||zaman])}
for(const [h] of api.nav)sayfa(h);for(const y of Y)sayfa(y.slug);for(const p of P)sayfa(p.slug);for(const n of N)sayfa(n.id);
sayfa('arama',{arama:1,gizli:1});
E('m').innerHTML='';{const eski=api.git;sayfa('ana',{gizli:1,dosya:'404.html'});let s=fs.readFileSync(OUT+'/404.html','utf8');s=s.replace(/(<main[^>]*>)[\s\S]*?<\/main>/,'$1<section class="ls"><div class="w"><h1>Bu sayfa bulunamadı</h1><p class="ac">Adres değişmiş ya da yanlış yazılmış olabilir.</p><a class="bt" href="/">Ana sayfaya dön</a></div></section></main>').replace(/<title>[^<]*/,'<title>Sayfa bulunamadı | Amedya').replace(/<link rel="canonical"[^>]*>\n/,'');fs.writeFileSync(OUT+'/404.html',s)}
yaz('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+harita.map(([u,z])=>`<url><loc>${u}</loc><lastmod>${z}</lastmod></url>`).join('\n')+'\n</urlset>');
yaz('rss.xml','<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Amedya Dijital Medya</title><link>'+SITE+'/</link><description>Son gelişmeler</description><language>tr</language>\n'+[...N].sort((a,b)=>new Date(b.zaman)-new Date(a.zaman)).slice(0,30).map(n=>`<item><title>${e(n.baslik)}</title><link>${SITE}/${n.id}/</link><guid>${SITE}/${n.id}/</guid><pubDate>${new Date(n.zaman).toUTCString()}</pubDate><description>${e(n.ozet)}</description></item>`).join('\n')+'\n</channel></rss>');
yaz('robots.txt',TASLAK?'User-agent: *\nDisallow: /\n':`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);yaz('CNAME','amedyadijital.com\n');yaz('.nojekyll','');
for(const d of['i','f'])fs.cpSync(d,OUT+'/'+d,{recursive:true});
console.log(`${harita.length} sayfa kuruldu${TASLAK?' (taslak)':''}. Eksik künye alanı: ${eksik.length}`);
