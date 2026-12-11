/* BIST Tavan Momentum Masası v2 — sayfa mantığı.
   Veri: data.json (günün adayları), kap.json (KAP haberleri), karne.json (Canlı Sistem Karnesi),
         archive.json (2023–2026 arşivi), xray.json (Hisse Röntgeni, ilk aramada yüklenir).
   Kurallar: BIST_Tavan_Sistemi_Tam_Uygulama_Rehberi (2.2 karar matrisi, 2.3 rozetler). */
(function(){
"use strict";
var D=null,KAP=null,K=null,AR=null,XD=null,XP=null,IN={},J=[];
var KI="tavan-v2-in",KJ="tavan-v2-j",KB="tavan-v2-bps";
try{IN=JSON.parse(localStorage.getItem(KI)||"{}")}catch(e){}
try{J=JSON.parse(localStorage.getItem(KJ)||"[]")}catch(e){}
// Onerilen #1 ve #2 en ustte; brut takas / tek fiyat gibi girilemeyenler onlarin altina iner, gerisi skor sirasinda.
function topFirst(rows){return rows.map(function(r,i){return [r,i]}).sort(function(a,b){
  var ka=a[0].rank&&a[0].rank<=2?a[0].rank:9,kb=b[0].rank&&b[0].rank<=2?b[0].rank:9;return ka-kb||a[1]-b[1]}).map(function(x){return x[0]})}
function sv(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var $=function(i){return document.getElementById(i)};
var f2=function(x){return Number(x).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2})};
var f1=function(x){return Number(x).toLocaleString("tr-TR",{minimumFractionDigits:1,maximumFractionDigits:1})};
var f0=function(x){return Math.round(Number(x)).toLocaleString("tr-TR")};
function pc(x){return x>=0?"+%"+f2(x):"%-"+f2(-x)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function tick(p){return p<20?0.01:p<50?0.02:p<100?0.05:p<250?0.1:p<500?0.25:p<1000?0.5:p<2500?1:2.5}
function rt(p){var t=tick(p);return Math.round(Math.round(p/t)*t*100)/100}
function fl(p){var t=tick(p);return Math.round(Math.floor(p/t+1e-9)*t*100)/100}
function pn(v){return parseFloat(String(v==null?"":v).replace(/\./g,function(m,i,s){return s.indexOf(",")>=0?"":m}).replace(",","."))}
function dm(s){return s?s.slice(8,10)+"."+s.slice(5,7)+" "+s.slice(11,16):""}
function dd(iso){var a=iso.split("-");return a[2]+"."+a[1]+"."+a[0].slice(2)}
function sg(x){return (x>0?"+":"")+f2(x)}
function txt(h){var d=document.createElement("div");d.innerHTML=h;return (d.textContent||"").replace(/\s+/g," ").trim()}
// ---------------------------------------------------------------- giriş (site_lock.py ile eşleşir)
// Yayındaki sitede *.json dosyaları şifrelidir; auth.json kullanıcı başına sarılmış ana anahtarı tutar.
// Yerelde auth.json yoktur: giriş istenmez, veriler düz okunur.
var DK=null,AUTH=null,AK="tavan-v2-auth",TE=new TextEncoder(),TD=new TextDecoder();
function ub(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function bu(buf){var u=new Uint8Array(buf),s="";for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
function aes(raw){return crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"])}
function dec(key,o,ct){return crypto.subtle.decrypt({name:"AES-GCM",iv:ub(o.iv)},key,ub(ct))}
function uid(n){return crypto.subtle.digest("SHA-256",TE.encode("tavan-v2:"+n.trim().toLowerCase())).then(function(h){
  return Array.prototype.map.call(new Uint8Array(h),function(x){return("0"+x.toString(16)).slice(-2)}).join("")})}
function derive(pw,salt){return crypto.subtle.importKey("raw",TE.encode(pw),"PBKDF2",false,["deriveBits"]).then(function(k){
  return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:ub(salt),iterations:AUTH.iter},k,256)})}
function unwrap(id,uk){var e=AUTH.users[id];if(!e)return Promise.reject(new Error("kullanıcı yok"));
  return aes(uk).then(function(k){return dec(k,e,e.wk)}).then(aes).then(function(k){DK=k})}
function saved(){try{return JSON.parse(localStorage.getItem(AK)||sessionStorage.getItem(AK)||"null")}catch(e){return null}}
function forget(){try{localStorage.removeItem(AK);sessionStorage.removeItem(AK)}catch(e){}}
function getJSON(u){return fetch(u+"?"+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(o){
  if(!o||!o.enc)return o;if(!DK)throw new Error("giriş gerekli");
  return dec(DK,o,o.ct).then(function(b){return JSON.parse(TD.decode(b))})})}

var REG={green:["Alıcılı / Sağlıklı","gr","green","Sağlıklı trend: tam tutar kullanılabilir","🟢"],
 yellow:["Kararsız","am","yellow","Dikkat! Yarım pozisyon + mutlaka −%5 sıkı SL","🟡"],
 red:["Satıcılı / Zayıf","rd","red","Yüksek dikkat! Yarım pozisyon + mutlaka −%5 sıkı SL; sadece en yüksek skorlu liderler","🔴"],
 unknown:["Bilinmiyor","mu","gray","XU100 rejimi hesaplanamadı","⚪"]};
var MEAS={BRUT:["🔴 BRÜT TAKAS","rd","Brüt takas: aynı gün al-sat yapılamaz. KESİNLİKLE GİRME."],
 TEK:["🔴 TEK FİYAT","rd","Tek fiyat: aynı gün al-sat yapılamaz. KESİNLİKLE GİRME."],
 EMIR:["🟠 EMİR PAKETİ","or","Emir paketi: piyasa emri ve emir iptali kısıtlı; yalnızca limit emirle, dikkatli."],
 KREDI:["ℹ️ KREDİLİ YASAK","bl","Kredili alım ve açığa satış yasak; nakitle al-sat engeli yoktur."]};
var MK=["BRUT","TEK","EMIR","KREDI"];
var MPLAIN={BRUT:"Brüt takas",TEK:"Tek fiyat",EMIR:"Emir paketi",KREDI:"Kredili yasak"};
function weak(){return D.regime==="yellow"||D.regime==="red"}

// ---------------------------------------------------------------- 09:55 karar planı
function plan(r,m,prof,each){
  var g=(m/r.close-1)*100,wk=weak(),o={g:g,entry:null,tp:null,sl:null,lot:null,pr:null};
  function slp(p,pr){return rt(p*(pr==="A"?0.95:0.92))}
  function ch(pr){return pr==="A"?"12:30":"15:30"}
  var wn=wk?" <span class=\"am\">Rejim zayıf: yarım tutar, −%5 SL zorunlu.</span>":"";
  if(D.tenha){o.k="PAS GEÇ";o.c="rd";o.t="Tenha gün: toplam tavan 5 veya altında, bugün işlem açma.";return o}
  if(g>=9.5){o.k="PAS GEÇ";o.c="rd";o.t="Doğrudan tavan açıyor, sıradaki temiz yedeğe geç.";return o}
  if(r.lock&&g<5){o.k="PAS GEÇ";o.c="rd";o.t="Açılış kilidi +%5 altında açılışla kırılmış, yedeğe geç.";return o}
  if(g<5){
    var pr=wk?"A":prof,tpp=g<2?4:3;
    o.k="EŞLEŞMEDEN GİR";o.c="gr";o.pr=pr;o.entry=rt(m);o.tp=rt(m*(1+tpp/100));o.sl=slp(m,pr);
    o.lot=each>0?Math.floor(each/m):null;
    o.t="Kâr al +%"+tpp+(g<2?" (garanti +%3: "+f2(rt(m*1.03))+")":" (üstünü bekleme)")+". Alış limiti en fazla <b>"+f2(rt(m+2*tick(m)))+"</b> (eşleşme +2 kademe, piyasa emri değil). SL −%"+(pr==="A"?5:8)+", zaman çıkışı "+ch(pr)+"."+wn;
    return o}
  // +%5..+%9,5: silkelenme bekle; rehber bu grupta −%8 / 15:30 ister, zayıf rejimde −%5 zorunlu.
  var a=rt(m*0.97),b=rt(m*0.96),pr2=wk?"A":"B";
  o.k="EŞLEŞMEDEN GİRME";o.c="am";o.pr=pr2;o.entry=a;o.tp=rt(a*1.04);o.sl=slp(a,pr2);o.lot=each>0?Math.floor(each/a):null;
  o.t="10:00–11:00 limit alış: <b>"+f2(a)+"</b> (−%3, kâr al "+f2(rt(a*1.04))+") veya <b>"+f2(b)+"</b> (−%4, kâr al "+f2(rt(b*1.05))+"). 11:00’de dolmazsa iptal. "+
    (wk?"<span class=\"am\">Rejim zayıf: −%5 / 12:30 zorunlu ve bu grupta kârı keser; pas geçip +%5 altında açan yedeğe geçmek daha güvenli.</span>":"SL bu grupta her zaman −%8, zaman çıkışı 15:30 (dar −%5 kârı keser). Alternatif: pas geçip +%5 altında açan yedeğe geç.");
  return o}

function sizing(r){
  var cap=pn($("cap").value)||0,mode=$("split").value,base=weak()?cap/2:cap;
  if(!r.rank)return 0;return mode==="2"?(r.rank<=2?base/2:0):(r.rank===1?base:0)}

// ---------------------------------------------------------------- hücre parçaları
function newsOf(t){return (KAP&&KAP.items&&KAP.items[t])||[]}
function badges(r,withKap){
  var ms=r.measures||{},b1="",b2="";
  if(r.rank&&r.rank<=2)b1+='<span class="badge star s'+r.rank+'">⭐ ÖNERİLEN #'+r.rank+'</span>';
  if(withKap&&newsOf(r.ticker).length)b1+='<button class="badge gr" data-kap="'+esc(r.ticker)+'" title="KAP haberlerini göster">● KAP</button>';
  MK.forEach(function(k){if(ms[k])b2+='<span class="badge vb '+MEAS[k][1]+'" title="'+esc(MEAS[k][2]+(ms[k]!=="elle"?" Bitiş: "+dd(ms[k]):" (elle eklendi)"))+'">'+MEAS[k][0]+'</span>'});
  if(r.lock)b2+='<span class="badge vb rd" title="Dün açılışta tavan yapıp gün boyu bozmadı. +%5 altında açarsa kilit kırılmıştır: pas geç.">🔴 AÇILIŞ KİLİDİ</span>';
  if(r.flagged)b2+='<div class="warn">Aynı gün satılamaz</div>';
  return {top:b1,low:b2}}
function seri(r){return r.streak>=3?'<span class="pill vi">'+r.streak+'. Tavan ⚡</span>':r.streak===2?'<span class="pill am">2. Tavan 🔥</span>':'<span class="mu">1g</span>'}
function y1(r){var s=r.stats,w=s&&s.w365;if(!w)return "-";
  return w.win+'/'+w.tot+' (%'+(w.tot?Math.round(w.win/w.tot*100):"-")+')<span class="sub2 mu">60g: '+s.w60.win+'/'+s.w60.tot+' · 6A: '+s.w180.win+'/'+s.w180.tot+'</span>'}
function sym(r,b){return '<button class="tkb" data-x="'+esc(r.ticker)+'" title="Skor röntgeni ve geçmiş tavan karnesi">'+esc(r.ticker)+' <span class="ic">🔍</span></button> '+b.top+(b.low?'<br>'+b.low:'')}

// ---------------------------------------------------------------- üst bölüm
function renderChips(){
  var rg=REG[D.regime]||REG.unknown;
  $("chips").innerHTML='<span class="chip cy">📅 T Günü: '+esc(D.data_date)+'</span><span class="chip gr">✅ Likit: '+D.liquid_count+'</span><span class="chip am">⚠️ Sığ: '+(D.total_tavan-D.liquid_count)+'</span><span class="chip '+rg[1]+'">'+rg[4]+' '+rg[0]+'</span><span class="chip rd" title="Yarınki seansta VBTS tedbiri yürürlükte olan hisse sayısı (KAP)">🛡️ VBTS: '+(D.vbts_count==null?"-":D.vbts_count)+'</span><span class="chip vi"><i class="dot"></i>⏰ Oto: 18:12 TRT</span>';
  $("meta").textContent=(/matriks/.test(D.source||"")?"Matriks anlık kapanış + Yahoo geçmiş verisi":"Yahoo Finance günlük verisi")+" · "+(D.scanned||"?")+" hisse tarandı · üretildi "+D.generated+" (TSİ)"+(D.trade_day?" · işlem günü "+dd(D.trade_day):"");
  if(D.scanned)$("xn").textContent=D.scanned+" BIST"}

function renderRegime(){
  var rg=REG[D.regime]||REG.unknown,ri=D.regime_info,st=ri&&ri.stats&&ri.stats[D.regime];
  var l1='📊 <b>BIST100 Piyasa Rejimi ('+esc(ri?ri.date:D.data_date)+'):</b> <span class="pill '+rg[1]+'">'+rg[4]+' '+rg[0]+'</span>'+
    (ri?' &nbsp;<b>'+f2(ri.close)+'</b> ('+pc(ri.chg)+') · EMA20: <b>'+f2(ri.ema20)+'</b> ('+pc(ri.d20)+') · EMA50: <b>'+f2(ri.ema50)+'</b> ('+pc(ri.d50)+')':'');
  var l2='💡 '+rg[3]+(st?' <span title="Son 4 yılda bu rejimde likit tavanların ertesi gün kurallara göre yaklaşık net getirisi (günlük veriyle, %0,20 maliyet düşülmüş; '+st.n+' işlem). Kâr/zarar çarpanı: PF.">(4Y likit net '+pc(st.net)+(st.pf!=null?', PF '+f2(st.pf):'')+')</span>':'')+'.';
  $("regime").innerHTML='<div class="banner '+rg[2]+'"><div>'+l1+'</div><div style="margin-top:6px">'+l2+'</div></div>';
  $("demo").hidden=!D.demo;$("tenha").hidden=!D.tenha}

function renderStats(){
  var top=D.rows.filter(function(r){return r.rank}).slice(0,2);
  function box(r,n){return r?'<div class="card stat"><small>⭐ #'+n+' TEMİZ ADAY</small><div class="v '+(n===1?"gd":"sv")+'">'+esc(r.ticker)+'</div><div class="s">Skor %'+f2(r.score)+' · '+f0(r.turnover_m)+'M TL</div></div>':'<div class="card stat"><small>⭐ #'+n+' TEMİZ ADAY</small><div class="v mu">-</div><div class="s">Aday yok</div></div>'}
  $("stats").innerHTML='<div class="card stat"><small>TARAMA T GÜNÜ</small><div class="v">'+esc(D.data_date)+'</div><div class="s">Canlı (Otomatik 18:12)</div></div>'+
   '<div class="card stat"><small>TOPLAM TAVAN / LİKİT</small><div class="v">'+D.total_tavan+' / <span class="gr">'+D.liquid_count+'</span></div><div class="s">Min ≥ 50M TL · VBTS Engel: '+(D.blocked_count||0)+'</div></div>'+
   box(top[0],1)+box(top[1],2)+
   '<div class="card stat"><small>1Y PİYASA BAZ ORANI</small><div class="v">%'+f2(D.base_rate)+'</div><div class="s">Üstel Ağırlıklı HL=75g</div></div>'}

function renderKap(){
  var mode=$("split").value,k=KAP;
  var h=k?'📰 <b>KAP ('+dm(k.since)+' – '+dm(k.until)+' TRT):</b> <button class="lnk" id="kapTog" title="Haberleri göster / gizle">'+k.count+' haber</button>':'📰 <b>KAP:</b> veri yok';
  h+=' <button class="btn sec sm" id="kapRef" title="En son çekilen KAP verisini yeniden yükle">📰 KAP Yenile</button>';
  h+=' <span class="chip gr">Öneri: '+(mode==="2"?"İlk 2 temiz likit hisseye %50–%50":"İlk temiz likit hisseye %100")+'</span>';
  if(k&&k.updated)h+=' <span title="KAP verisi akşam taramada ve sabah 09:00 / 09:35’te yenilenir">Son çekim: '+esc(dm(k.updated))+'</span>';
  if(k&&k.ok===false)h+=' <span class="rd">KAP’a ulaşılamadı</span>';
  $("kapbar").innerHTML=h;
  var l=$("kapl"),items=[];
  if(k&&k.items)Object.keys(k.items).forEach(function(t){k.items[t].forEach(function(n){items.push([t,n])})});
  items.sort(function(a,b){return a[1].ts<b[1].ts?1:-1});
  l.innerHTML=items.length?items.map(function(x){var n=x[1];return '<div><b>'+esc(x[0])+'</b> · <span class="mu">'+esc(n.time)+'</span> · '+esc(n.subject||n.title)+(n.summary?' — <span class="mu">'+esc(n.summary)+'</span>':'')+' · <a href="'+esc(n.url)+'" target="_blank" rel="noopener">KAP’ta aç</a></div>'}).join(""):'<div class="mu">Bu aralıkta aday hisselere ait KAP haberi yok.</div>'}
function showKap(t){var l=$("kapl");l.hidden=false;if(t){var el=[].slice.call(l.children).filter(function(d){return d.textContent.indexOf(t+" ·")===0})[0];if(el)el.scrollIntoView({block:"nearest"})}l.scrollIntoView({block:"nearest",behavior:"smooth"})}

// ---------------------------------------------------------------- aday tabloları
function render(){
  var prof=$("prof").value,tb=$("rows"),sh=$("shRows");tb.innerHTML="";sh.innerHTML="";
  renderKap();
  var liquid=topFirst(D.rows.filter(function(r){return r.liquid&&!r.flagged})),brut=topFirst(D.rows.filter(function(r){return r.liquid&&r.flagged}));
  if(!liquid.length)tb.innerHTML='<tr><td colspan="15" class="mu" style="padding:18px">Bugün likit tavan adayı yok.</td></tr>';
  liquid.forEach(function(r,idx){
    var m=pn(IN[r.ticker]),pl=(m>0&&!r.flagged)?plan(r,m,prof,sizing(r)):null,b=badges(r,true);
    var tr=document.createElement("tr");
    tr.className=r.flagged?"bad":(r.rank&&r.rank<=2?"pick p"+r.rank:"");
    var gapTxt=pl?'<span class="'+(pl.g>=9.5?"rd":pl.g>=5?"am":"gr")+'">'+(pl.g>=0?"+":"")+f2(pl.g)+"%</span>":"-";
    var sl="-";
    if(pl&&pl.entry){var sa=rt(pl.entry*0.95),sb=rt(pl.entry*0.92);sl='<span class="'+(pl.pr==="A"?"rd b":"mu")+'">'+f2(sa)+'</span> / <span class="'+(pl.pr==="B"?"rd b":"mu")+'">'+f2(sb)+'</span>'}
    var gir=(pl&&pl.entry)?'<button class="btn" data-gir="'+esc(r.ticker)+'">➕ Gir</button>':'<button class="btn" disabled title="Önce 09:55 eşleşme fiyatını yazın">➕ Gir</button>';
    var planTxt=r.flagged?'<span class="rd">⛔ Brüt Takas/Tek Fiyat — Aynı gün satılamaz</span>':(pl?'<span class="tag '+pl.c+'">'+pl.k+'</span><br>'+pl.t:'<span class="mu">09:55 fiyatını yazın</span>');
    tr.innerHTML='<td class="num">'+(idx+1)+'</td><td>'+sym(r,b)+'</td>'+
     '<td class="num"><b>'+f2(r.close)+' ₺</b></td><td>'+seri(r)+'</td><td class="num">'+f1(r.turnover_m)+'M</td>'+
     '<td class="num">'+y1(r)+'</td><td class="num"><b class="scg">%'+f2(r.score)+'</b></td>'+
     '<td class="num mu">'+f2(fl(r.close*1.095))+'</td>'+
     '<td><input class="m" data-t="'+esc(r.ticker)+'"'+(r.flagged?' disabled':'')+' inputmode="decimal" placeholder="'+f2(Math.round(r.close*102)/100)+'" value="'+esc(IN[r.ticker]||"")+'" aria-label="'+esc(r.ticker)+' 09:55 eşleşme fiyatı"></td>'+
     '<td class="num">'+gapTxt+'</td><td class="plan">'+planTxt+'</td>'+
     '<td class="num">'+(pl&&pl.entry?f2(pl.entry)+' → <span class="gr">'+f2(pl.tp)+'</span>':"-")+'</td>'+
     '<td class="num">'+sl+'</td><td class="num">'+(pl&&pl.lot!=null?pl.lot.toLocaleString("tr-TR"):"-")+'</td><td>'+gir+'</td>';
    tb.appendChild(tr)});
  // Brüt takas / tek fiyat olan likit hisseler ana listede gösterilmez, ayrı bölümde listelenir
  var bt=$("btRows");bt.innerHTML="";
  if(!brut.length)bt.innerHTML='<tr><td colspan="7" class="mu" style="padding:14px">Brüt takas / tek fiyat hissesi yok.</td></tr>';
  brut.forEach(function(r){
    var tr=document.createElement("tr");tr.className="bad";
    tr.innerHTML='<td>'+sym(r,badges(r,true))+'</td><td class="num">'+f2(r.close)+' ₺</td><td>'+seri(r)+'</td><td class="num">'+f1(r.turnover_m)+'M</td><td class="num">'+y1(r)+'</td><td class="num scg">%'+f2(r.score)+'</td><td class="rd">Brüt takas / tek fiyat: aynı gün satılamaz</td>';
    bt.appendChild(tr)});
  $("btTog").textContent="Göster / Gizle ("+brut.length+" hisse)";
  var shallow=D.rows.filter(function(r){return !r.liquid});
  if(!shallow.length)sh.innerHTML='<tr><td colspan="7" class="mu" style="padding:14px">Sığ aday yok.</td></tr>';
  shallow.forEach(function(r){
    var tr=document.createElement("tr");if(r.flagged)tr.className="bad";
    tr.innerHTML='<td>'+sym(r,badges(r,true))+'</td><td class="num">'+f2(r.close)+' ₺</td><td>'+seri(r)+'</td><td class="num">'+f1(r.turnover_m)+'M</td><td class="num">'+y1(r)+'</td><td class="num scg">%'+f2(r.score)+'</td><td class="'+(r.flagged?"rd":"am")+'">'+(r.flagged?"Brüt takas / tek fiyat: aynı gün satılamaz":"Sığ, yüksek kayma riski")+'</td>';
    sh.appendChild(tr)});
  $("shTog").textContent="Göster / Gizle ("+shallow.length+" hisse)"}

// ---------------------------------------------------------------- Excel (CSV, Türkçe Excel uyumlu)
function csvCell(v){v=v==null?"":String(v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function download(name,rows){
  var s="﻿"+rows.map(function(r){return r.map(csvCell).join(";")}).join("\r\n");
  var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"text/csv;charset=utf-8"}));a.download=name;
  document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)}
function planExcel(){
  if(!D)return;var all=$("pk").value==="all",prof=$("prof").value;
  var list=topFirst(D.rows.filter(function(r){return all||r.liquid}));
  var out=[["T Günü",D.data_date,"Rejim",(REG[D.regime]||REG.unknown)[0],"Sermaye",$("cap").value,"Bölüşüm",$("split").selectedOptions[0].text,"Profil",$("prof").selectedOptions[0].text],[],
   ["Sıra","Hisse","Öneri","Tedbir","Kapanış","Seri","20G Hacim (M TL)","1Y +%3 / Alın.","60g","6A","Skor %","Max Açılış","09:55 Eşleşme","Gap %","Karar","Plan","Giriş","TP","SL","Lot","Likit","KAP haberi"]];
  list.forEach(function(r,i){
    var m=pn(IN[r.ticker]),pl=(m>0&&!r.flagged)?plan(r,m,prof,sizing(r)):null,s=r.stats||{},w=s.w365||{},ms=r.measures||{};
    out.push([i+1,r.ticker,r.rank&&r.rank<=2?"Önerilen #"+r.rank:"",MK.filter(function(k){return ms[k]}).map(function(k){return MPLAIN[k]}).concat(r.lock?["Açılış kilidi"]:[]).join(", "),
      f2(r.close),r.streak+". gün",f1(r.turnover_m),(w.tot!=null?w.win+"/"+w.tot:""),s.w60?s.w60.win+"/"+s.w60.tot:"",s.w180?s.w180.win+"/"+s.w180.tot:"",
      f2(r.score),f2(fl(r.close*1.095)),m>0?f2(m):"",pl?f2(pl.g):"",r.flagged?"İŞLEM YAPMA":(pl?pl.k:""),r.flagged?"Brüt takas / tek fiyat: aynı gün satılamaz":(pl?txt(pl.t):""),
      pl&&pl.entry?f2(pl.entry):"",pl&&pl.tp?f2(pl.tp):"",pl&&pl.sl?f2(pl.sl):"",pl&&pl.lot!=null?pl.lot:"",r.liquid?"Evet":"Sığ",newsOf(r.ticker).length])});
  download("tavan-plan-"+D.data_date+(all?"-tum":"")+".csv",out)}

// ---------------------------------------------------------------- İşlem Günlüğü
function renderJ(){
  var tb=$("jrows");tb.innerHTML="";var bps=pn($("bps").value)||0,n=0,w=0,sum=0,pnl=0;
  if(!J.length)tb.innerHTML='<tr><td colspan="11" class="mu" style="padding:18px">Henüz kayıt yok. Yukarıdaki formdan elle ekleyebilir ya da Adaylar sekmesinde 09:55 fiyatını yazıp “➕ Gir” düğmesine basabilirsin.</td></tr>';
  // En yeni tarih en üstte; aynı gün içinde son eklenen üstte
  J.slice().sort(function(a,b){return (b.date||"").localeCompare(a.date||"")||b.id-a.id}).forEach(function(x){
    var ex=pn(x.exit),net=null,tl=null,amt=x.entry*(x.lot||0);
    if(ex>0&&x.entry>0){net=(ex/x.entry-1)*100-bps/100;tl=amt*net/100;n++;if(net>0)w++;sum+=net;pnl+=tl}
    function inp(k,v,lbl,c){return '<input class="m'+(c?" "+c:"")+'" data-jf="'+k+'" data-jid="'+x.id+'" inputmode="decimal" value="'+esc(v==null?"":v)+'" aria-label="'+esc(x.t+" "+lbl)+'">'}
    var tr=document.createElement("tr");
    tr.innerHTML='<td class="num">'+esc(x.date)+'</td><td><b>'+esc(x.t)+'</b>'+(x.manual?' <span class="mu" style="font-size:10px">elle</span>':'')+'</td>'+
     '<td>'+inp("entry",f2(x.entry),"alış fiyatı")+'</td><td>'+inp("lot",x.lot==null?"":x.lot,"lot","lt")+'</td>'+
     '<td class="num">'+(amt?f2(amt)+" ₺":"-")+'</td><td class="num gr">'+(x.tp?f2(x.tp):"-")+'</td><td class="num rd">'+(x.sl?f2(x.sl):"-")+'</td>'+
     '<td>'+inp("exit",x.exit||"","satış fiyatı")+'</td>'+
     '<td class="num jnet '+(net==null?"mu":net>0?"gr":"rd")+'">'+(net==null?"-":(net>0?"+":"")+f2(net)+"%")+'</td><td class="num jnet '+(tl==null?"mu":tl>0?"gr":"rd")+'">'+(tl==null?"-":f2(tl)+" ₺")+'</td><td><button class="btn dg" data-jd="'+x.id+'">Sil</button></td>';
    tb.appendChild(tr)});
  $("jstats").innerHTML='<div class="card stat"><small>KAPANAN İŞLEM</small><div class="v">'+n+'</div><div class="s">Açık: '+(J.length-n)+'</div></div>'+
   '<div class="card stat"><small>NET BAŞARI ORANI</small><div class="v">'+(n?"%"+Math.round(w/n*100):"-")+'</div><div class="s">Komisyon sonrası</div></div>'+
   '<div class="card stat"><small>İŞLEM BAŞI NET ORT.</small><div class="v '+(n&&sum/n>0?"gr":"rd")+'">'+(n?(sum/n>0?"+":"")+f2(sum/n)+"%":"-")+'</div><div class="s">Hedef: +%0,50 ve üzeri</div></div>'+
   '<div class="card stat"><small>TOPLAM NET (TL)</small><div class="v '+(pnl>0?"gr":pnl<0?"rd":"")+'">'+(n?f2(pnl)+" ₺":"-")+'</div><div class="s">Kapananlar toplamı</div></div>';
  renderKasa(bps)}
// ---------------------------------------------------------------- Kasa durumu
// Başlangıç kasası + kapanan işlemlerin net TL'si (tarih sırasıyla). Bileşik getiri: her gün kasanın
// tamamı o günün işlemlerine (eşit bölüşüm) girseydi: Π(1 + günün ortalama net %'si).
var KK="tavan-v2-kasa",KX=null;
function kasaExcel(){
  if(!KX)return;var t=todayTR();
  var out=[["Kasa Durumu",t],[],
    ["Başlangıç kasası (TL)",f2(KX.k0)],["Güncel kasa (TL)",f2(KX.kasa)],["Net kâr / zarar (TL)",f2(KX.pl)],
    ["Kasa büyümesi (%)",f2(KX.gr)],["Bileşik getiri (%)",f2(KX.cg)],["En büyük düşüş (%)",f2(KX.dd)],
    ["Kapanan işlem",KX.n],["İşlem günü",KX.days],["Komisyon + kayma (bps)",KX.bps],[],
    ["Tarih","Hisse","Alış","Satış","Lot","Tutar (TL)","Net %","Net TL","Kasa (TL)"]].concat(KX.tr);
  download("kasa-durumu-"+t+".csv",out)}
function renderKasa(bps){
  var k0=pn($("kasa0").value);if(!(k0>0))k0=pn($("cap").value)||0;
  var cl=J.filter(function(x){return pn(x.exit)>0&&x.entry>0&&x.lot>0})
    .sort(function(a,b){return (a.date||"").localeCompare(b.date||"")||a.id-b.id});
  var days=[],by={},run=k0,tr=[];
  cl.forEach(function(x){var net=(pn(x.exit)/x.entry-1)*100-bps/100,tl=x.entry*x.lot*net/100;run+=tl;
    tr.push([x.date,x.t,f2(x.entry),f2(pn(x.exit)),x.lot,f2(x.entry*x.lot),f2(net),f2(tl),f2(run)]);
    if(!by[x.date]){by[x.date]={d:x.date,tl:0,nets:[]};days.push(by[x.date])}
    by[x.date].tl+=tl;by[x.date].nets.push(net)});
  var kasa=k0,comp=1,peak=k0,dd=0,pts=[{d:"Başlangıç",k:k0}];
  days.forEach(function(g){kasa+=g.tl;var avg=g.nets.reduce(function(a,b){return a+b},0)/g.nets.length;comp*=1+avg/100;
    if(kasa>peak)peak=kasa;if(peak>0)dd=Math.min(dd,(kasa/peak-1)*100);pts.push({d:g.d,k:kasa})});
  var gr=k0>0?(kasa/k0-1)*100:0,cg=(comp-1)*100,pl=kasa-k0;
  KX={k0:k0,kasa:kasa,pl:pl,gr:gr,cg:cg,dd:dd,n:cl.length,days:days.length,bps:bps,tr:tr};
  var c=function(v){return v>0?"gr":v<0?"rd":""},sg=function(v){return (v>0?"+":"")+f2(v)};
  $("kasaStats").innerHTML=
   '<div class="mb"><small>BAŞLANGIÇ KASASI</small><div class="v">'+f2(k0)+' ₺</div><div class="s">'+(cl.length?"İlk işlem: "+esc(days[0].d):"Henüz kapanan işlem yok")+'</div></div>'+
   '<div class="mb hi"><small>GÜNCEL KASA</small><div class="v '+c(pl)+'">'+f2(kasa)+' ₺</div><div class="s">'+cl.length+' kapanan işlem, '+days.length+' işlem günü</div></div>'+
   '<div class="mb"><small>NET KÂR / ZARAR</small><div class="v '+c(pl)+'">'+sg(pl)+' ₺</div><div class="s">Komisyon ve kayma düşülmüş</div></div>'+
   '<div class="mb"><small>KASA BÜYÜMESİ</small><div class="v '+c(gr)+'">'+sg(gr)+'%</div><div class="s">Güncel kasa ÷ başlangıç</div></div>'+
   '<div class="mb"><small>BİLEŞİK GETİRİ</small><div class="v '+c(cg)+'">'+sg(cg)+'%</div><div class="s">Her gün kasanın tamamıyla girilseydi</div></div>'+
   '<div class="mb"><small>EN BÜYÜK DÜŞÜŞ</small><div class="v '+(dd<0?"rd":"")+'">'+(dd<0?f2(dd)+"%":"0,00%")+'</div><div class="s">Zirve kasadan en derin geri çekilme</div></div>';
  // Kasa eğrisi
  var W=900,H=150,P=34,ks=pts.map(function(p){return p.k}),lo=Math.min.apply(null,ks),hi=Math.max.apply(null,ks);
  if(hi-lo<1){hi+=1;lo-=1}
  var X=function(i){return P+(pts.length>1?i*(W-2*P)/(pts.length-1):0)},Y=function(v){return 12+(hi-v)*(H-34)/(hi-lo)};
  var line=pts.map(function(p,i){return (i?"L":"M")+X(i).toFixed(1)+" "+Y(p.k).toFixed(1)}).join("");
  $("kasaChart").innerHTML=pts.length<2?'<div class="mu" style="padding:10px 2px;font-size:12.5px">Kasa eğrisi ilk kapanan işlemden sonra çizilir.</div>':
   '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Kasa eğrisi" style="width:100%;height:auto;display:block">'+
   '<line x1="'+P+'" x2="'+(W-P)+'" y1="'+Y(k0).toFixed(1)+'" y2="'+Y(k0).toFixed(1)+'" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 4"/>'+
   '<text x="'+(W-P)+'" y="'+(Y(k0)-5).toFixed(1)+'" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".7">başlangıç '+f0(k0)+' ₺</text>'+
   '<path d="'+line+'" fill="none" stroke="'+(kasa>=k0?"var(--gr)":"var(--rd)")+'" stroke-width="2.2" stroke-linejoin="round"/>'+
   pts.map(function(p,i){return '<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(p.k).toFixed(1)+'" r="3" fill="'+(kasa>=k0?"var(--gr)":"var(--rd)")+'"><title>'+esc(p.d)+': '+f2(p.k)+' ₺</title></circle>'}).join("")+
   '<text x="'+P+'" y="'+(H-4)+'" font-size="11" fill="currentColor" fill-opacity=".7">'+esc(pts.length>1?pts[1].d:"")+'</text>'+
   '<text x="'+(W-P)+'" y="'+(H-4)+'" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".7">'+esc(pts[pts.length-1].d)+' · '+f2(kasa)+' ₺</text></svg>'}
// Elle işlem ekleme: TP +%3, SL −%5 (sistemin varsayılan planı) referans olarak hesaplanır
function todayTR(){var d=new Date(Date.now()+3*3600e3);return d.toISOString().slice(0,10)}
$("jd").value=todayTR();
$("jadd").onsubmit=function(ev){ev.preventDefault();var err=$("jerr");err.textContent="";
  var t=($("jt").value||"").trim().toUpperCase().replace(/\.IS$/,""),e=pn($("je").value),xs=($("jx").value||"").trim(),x=xs?pn(xs):null,l=pn($("jl").value),d=$("jd").value;
  if(!d){err.textContent="Tarih seç.";return}
  if(!/^[A-Z0-9]{2,8}$/.test(t)){err.textContent="Hisse kodunu yaz (örn. KTLEV).";return}
  if(!(e>0)){err.textContent="Alış fiyatını yaz (örn. 12,40).";return}
  if(xs&&!(x>0)){err.textContent="Satış fiyatı geçersiz; boş bırakırsan işlem açık kalır.";return}
  if(!(l>0)||Math.round(l)!==l){err.textContent="Lot tam sayı olmalı (örn. 1000).";return}
  J.push({id:Date.now(),date:d,t:t,entry:e,lot:l,tp:rt(e*1.03),sl:rt(e*0.95),exit:xs?xs:"",manual:true});sv(KJ,J);renderJ();
  $("jt").value="";$("je").value="";$("jx").value="";$("jl").value="";$("jt").focus()};
// ---------------------------------------------------------------- Canlı Sistem Karnesi
var RES={ok:["✓ +%3 tuttu","gr"],no:["✗ Tutmadı","rd"],tavan:["Tavan açtı (pas)","am"],kilit:["Kilit kırık (pas)","am"],tenha:["Tenha gün (pas)","mu"],wait:["Bekleniyor","cy"]};
function renderK(){
  var tb=$("krows");
  if(!K){tb.innerHTML='<tr><td colspan="9" class="mu" style="padding:18px">Karne verisi henüz yok; ilk akşam taramasından sonra oluşur.</td></tr>';$("kstats").innerHTML="";return}
  var s=K.summary;
  function box(lbl,w){var c=w.pct==null?"mu":w.pct>=70?"gr":w.pct>=55?"am":"rd";
    return '<div class="card stat"><small>'+lbl+'</small><div class="v '+c+'">'+(w.pct==null?"-":"%"+f1(w.pct))+'</div><div class="s">'+w.win+' / '+w.tot+' işlem +%3 tuttu</div></div>'}
  $("kstats").innerHTML=box("SON 20 İŞLEM",s.last20)+box("SON 40 İŞLEM",s.last40)+box("SON 60 İŞLEM",s.last60)+box("TÜM KAYIT ("+K.days.length+" GÜN)",s.all);
  $("kalarm").innerHTML=s.alarm?'<div class="banner red"><b>⚠ Durdurma alarmı:</b> son 40 işlemde +%3 başarı oranı %55’in altında. Rehbere göre sistemi durdurup inceleyin.</div>':'<div class="banner green"><b>Karne sağlıklı:</b> son 40 işlemde başarı oranı %55 alarm eşiğinin üzerinde.</div>';
  var h="";
  K.days.forEach(function(d){
    if(!d.picks.length){h+='<tr><td class="num"><b>'+dd(d.d)+'</b></td><td colspan="8" class="mu">'+(d.total?"Likit aday yok ("+d.total+" tavan)":"Tavan yok")+'</td></tr>';return}
    d.picks.forEach(function(p,i){
      var rs=RES[p.res]||["-","mu"];
      h+='<tr'+(p.res==="ok"?' class="top"':'')+'><td class="num">'+(i===0?'<b>'+dd(d.d)+'</b>'+(p.n?' → '+dd(p.n):'')+'<span class="sub2 mu">'+d.total+' tavan'+(d.tenha?" · tenha":"")+'</span>':'')+'</td>'+
        '<td class="num">#'+p.rank+'</td><td><button class="tkb" data-x="'+esc(p.t)+'">'+esc(p.t)+' <span class="ic">🔍</span></button>'+(p.lock?' <span class="badge rd">KİLİT</span>':'')+'</td>'+
        '<td class="num scg">%'+f2(p.score)+'</td><td class="num">'+f2(p.close)+' ₺</td>'+
        '<td class="num '+(p.gap==null?"mu":p.gap>=5?"am":"gr")+'">'+(p.gap==null?"-":sg(p.gap)+"%")+'</td>'+
        '<td class="num '+(p.hp>=3?"gr":"mu")+'">'+(p.hp==null?"-":sg(p.hp)+"%")+'</td>'+
        '<td class="num '+(p.cp==null?"mu":p.cp>=0?"gr":"rd")+'">'+(p.cp==null?"-":sg(p.cp)+"%")+'</td>'+
        '<td><span class="res '+rs[1]+'">'+rs[0]+'</span></td></tr>'})});
  tb.innerHTML=h}

// ---------------------------------------------------------------- 2023–2026 arşivi
var AC=[["t","HİSSE"],["tavan","TAVAN (4Y)"],["tot","ALINABİLİR"],["win","+%3 TUTTU"],["wr","BAŞARI %"],["acan","TAVAN AÇAN"],["avgmax","ORT. GÜN İÇİ MAX"],["last","SON TAVAN"],["y1","1Y ALIN."],["score","1Y SKOR"],["turnover_m","20G HACİM"]];
var AS={k:"tavan",d:-1};
function archRows(){var q=($("aq").value||"").trim().toUpperCase();
  var r=AR.rows.filter(function(a){return !q||a.t.indexOf(q)>=0});
  r.sort(function(a,b){var x=a[AS.k],y=b[AS.k];if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return (x<y?-1:x>y?1:0)*AS.d||a.t.localeCompare(b.t)});
  return r}
function renderA(){
  if(!AR){$("arows").innerHTML='<tr><td colspan="11" class="mu" style="padding:18px">Arşiv verisi henüz yok; ilk akşam taramasından sonra oluşur.</td></tr>';return}
  $("ahead").innerHTML='<tr>'+AC.map(function(c){return '<th><button class="srt" data-s="'+c[0]+'">'+c[1]+(AS.k===c[0]?(AS.d<0?" ▼":" ▲"):"")+'</button></th>'}).join("")+'</tr>';
  var r=archRows();$("acount").textContent=r.length+" / "+AR.rows.length+" hisse";
  $("arows").innerHTML=r.map(function(a){return '<tr><td><button class="tkb" data-x="'+esc(a.t)+'">'+esc(a.t)+' <span class="ic">🔍</span></button></td>'+
    '<td class="num"><b>'+a.tavan+'</b></td><td class="num">'+a.tot+'</td><td class="num">'+a.win+'</td>'+
    '<td class="num '+(a.wr==null?"mu":a.wr>=70?"gr":a.wr>=55?"am":"rd")+'">'+(a.wr==null?"-":"%"+f1(a.wr))+'</td><td class="num">'+a.acan+'</td>'+
    '<td class="num">'+(a.avgmax==null?"-":"%"+f1(a.avgmax))+'</td><td class="num">'+(a.last?dd(a.last):"-")+'</td><td class="num">'+a.y1win+'/'+a.y1+'</td>'+
    '<td class="num scg">%'+f2(a.score)+'</td><td class="num">'+f1(a.turnover_m)+'M</td></tr>'}).join("")||'<tr><td colspan="11" class="mu" style="padding:14px">Eşleşen hisse yok.</td></tr>'}
function archExcel(){if(!AR)return;
  var out=[["Hisse","Tavan (4Y)","Alınabilir","+%3 tuttu","Başarı %","Tavan açan","Ort. gün içi max %","Son tavan","1Y alınabilir","1Y tuttu","1Y skor %","20G hacim (M TL)","Kapanış"]];
  archRows().forEach(function(a){out.push([a.t,a.tavan,a.tot,a.win,a.wr==null?"":f1(a.wr),a.acan,a.avgmax==null?"":f1(a.avgmax),a.last||"",a.y1,a.y1win,f2(a.score),f1(a.turnover_m),f2(a.close)])});
  download("tavan-arsiv-"+AR.data_date+".csv",out)}

// ---------------------------------------------------------------- Hisse Röntgeni
var XF="all",XR=null;
function loadX(){if(!XP)XP=getJSON("xray.json").then(function(d){XD=d.rows||{};return XD}).catch(function(e){XP=null;throw e});return XP}
function findRow(t){return D?D.rows.filter(function(r){return r.ticker===t})[0]:null}
function openT(t){
  t=String(t||"").trim().toUpperCase().replace(/\.IS$/,"");if(!t)return;
  var r=findRow(t);if(r){openX(r);return}
  var m=$("mod");m.innerHTML='<div class="mh"><div><h2 id="mt">🔍 '+esc(t)+'</h2><div class="msub">Röntgen verisi yükleniyor…</div></div><button class="btn sec" id="xc">✕ Kapat</button></div>';showOv();
  loadX().then(function(x){var e=x[t];
    if(e){var ms=e.measures||{};openX({ticker:t,close:e.close,turnover_m:e.turnover_m,score:e.score,streak:e.streak,hist:e.hist,stats:e.stats,measures:ms,
      flagged:!!(ms.BRUT||ms.TEK),date:e.date});return}
    var known=AR&&AR.rows.some(function(a){return a.t===t});
    m.innerHTML='<div class="mh"><div><h2 id="mt">🔍 '+esc(t)+'</h2></div><button class="btn sec" id="xc">✕ Kapat</button></div><p class="mu">'+(known?"Bu hissede son 4 yılda tavan yok.":"Bu kod taranan hisseler arasında bulunamadı. Kodu kontrol edin (örn. THYAO).")+'</p>'})
  .catch(function(){m.innerHTML='<div class="mh"><div><h2 id="mt">🔍 '+esc(t)+'</h2></div><button class="btn sec" id="xc">✕ Kapat</button></div><p class="rd">Röntgen verisi okunamadı (xray.json). İlk akşam taramasından sonra oluşur.</p>'})}
function showOv(){$("ov").hidden=false;document.body.style.overflow="hidden";var c=$("xc");if(c)c.focus()}
function openX(r){XR=r;XF="all";drawX();showOv()}
function closeX(){$("ov").hidden=true;document.body.style.overflow=""}
function drawX(){
  var r=XR,h=r.hist||[],st=r.stats,m=$("mod"),b=badges(r,false);
  var head='<div class="mh"><div><h2 id="mt">🔍 '+esc(r.ticker)+' · Skor Röntgeni &amp; Geçmiş Tavan Karnesi</h2>'+
    '<div class="msub">'+(r.date&&D&&r.date!==D.data_date?'Son veri: <b>'+esc(r.date)+'</b>':'T Günü: <b>'+esc(D?D.data_date:"")+'</b>')+' · Kapanış: <b>'+f2(r.close)+' ₺</b> · Seri: <b>'+(r.streak?r.streak+'. tavan':'-')+'</b> ·20G Hacim: <b>'+f1(r.turnover_m)+'M TL</b> '+b.low+'</div></div>'+
    '<button class="btn sec" id="xc">✕ Kapat</button></div>';
  if(!st){m.innerHTML=head+'<p class="mu">Bu hisse için geçmiş tavan verisi henüz yok.</p>';return}
  function bx(lbl,w){var p=w.tot?Math.round(w.win/w.tot*100):0;
    return '<div class="mb"><small>'+lbl+'</small><div class="v '+(w.tot&&p>=70?"gr":w.tot&&p>=55?"am":"rd")+'">'+w.win+' / '+w.tot+' <span style="font-size:13px">(%'+(w.tot?p:"-")+')</span></div><div class="s">Tavan açan: '+w.acan+' · Ort. max: '+(w.avgmax==null?"-":"%"+f1(w.avgmax))+'</div></div>'}
  var c=st.calc,num=(c.ss+c.m*c.base/100),den=(c.sw+c.m),t4=st.t4;
  var boxes='<div class="mbx">'+bx("DÜZ SON 2 AY (60G)",st.w60)+bx("DÜZ SON 6 AY (180G)",st.w180)+bx("DÜZ SON 1 YIL (365G)",st.w365)+
    '<div class="mb hi"><small>★ ÜSTEL AĞIRLIKLI (HL=75G) · ANA SKOR</small><div class="v cy">%'+f2(r.score)+'</div><div class="s">Ağır. '+f2(c.ss)+' / '+f2(c.sw)+' · HL60: %'+f1(c.hl60)+' · HL120: %'+f1(c.hl120)+'</div></div>'+
    (t4&&t4.tavan?'<div class="mb"><small>SON 4 YIL TOPLAM</small><div class="v '+(t4.tot&&t4.win/t4.tot>=.7?"gr":t4.tot&&t4.win/t4.tot>=.55?"am":"rd")+'">'+t4.win+' / '+t4.tot+' <span style="font-size:13px">(%'+(t4.tot?f1(t4.win/t4.tot*100):"-")+')</span></div><div class="s">Tavan: '+t4.tavan+' · Tavan açan: '+t4.acan+' · Ort. max: '+(t4.avgmax==null?"-":"%"+f1(t4.avgmax))+'</div></div>':'')+'</div>';
  var how='<div class="how"><b>Skor nasıl hesaplandı?</b> Son 1 yıldaki alınabilir tavanlarda yakın günlere daha yüksek ağırlık verilir (75 günde yarılanır). Az verili hisseleri dengelemek için '+c.m+' adet piyasa baz puanı (%'+f1(c.base)+') eklenir:'+
    '<code>('+f2(c.ss)+' ağırlıklı başarı + '+f2(c.m*c.base/100)+' baz puan) ÷ ('+f2(c.sw)+' ağırlıklı gün + '+c.m+') = '+f2(num)+' ÷ '+f2(den)+' = %'+f2(num/den*100)+'</code></div>';
  if(!h.length){m.innerHTML=head+boxes+how+'<p class="mu">Son 1 yılda tavan yok.</p>';return}
  var nOk=h.filter(function(e){return !e.skip&&e.ok}).length,nNo=h.filter(function(e){return !e.skip&&!e.ok}).length,nSk=h.filter(function(e){return e.skip}).length;
  function chip(k,l,n){return '<button class="fc" data-f="'+k+'" aria-pressed="'+(XF===k)+'">'+l+' ('+n+')</button>'}
  var fh='<div class="fl"><b>Son 1 yıldaki tüm tavanlar ('+h.length+' olay), en yeniden eskiye</b><div class="fch">'+chip("all","Tümü",h.length)+chip("ok","✓ Tuttu",nOk)+chip("no","✗ Tutmadı",nNo)+(nSk?chip("sk","Tavan açtı (pas)",nSk):"")+'</div></div>'+
    '<div class="msub" style="margin:0 0 8px">Not: <b>Açılış %</b> dünkü tavan kapanışına göredir; <b>gün içi max %</b> ve <b>gün sonu %</b> açılışa göredir. Açılış, 09:55 eşleşme fiyatının günlük veriden yaklaşığıdır. “Tuttu”: gün içinde açılıştan en az +%3 görüldü.</div>';
  var rows=h.filter(function(e){return XF==="all"||(XF==="ok"&&!e.skip&&e.ok)||(XF==="no"&&!e.skip&&!e.ok)||(XF==="sk"&&e.skip)}).map(function(e){
    var res=e.skip?'<span class="res am">Tavan açtı (pas)</span>':e.ok?'<span class="res gr">✓ Tuttu</span>':'<span class="res rd">✗ Tutmadı</span>';
    return '<tr><td class="num"><b>'+dd(e.d)+'</b> → '+dd(e.n)+'<span class="sub2 mu">'+e.age+' gün önce</span></td>'+
      '<td class="num"><b>'+f2(e.tc)+'</b></td>'+
      '<td class="num"><b>'+f2(e.o)+'</b><span class="sub2 '+(e.gap>=0?"gr":"rd")+'">'+sg(e.gap)+'%</span></td>'+
      '<td class="num"><span class="'+(e.ok?"gr":"")+'"><b>'+f2(e.h)+'</b></span><span class="sub2 '+(e.hp>=3?"gr":"mu")+'">'+sg(e.hp)+'%</span></td>'+
      '<td class="num"><b>'+f2(e.c)+'</b><span class="sub2 '+(e.cp>=0?"gr":"rd")+'">'+sg(e.cp)+'%</span></td>'+
      '<td>'+res+'</td><td class="num"><span class="wbar"><i style="width:'+e.w+'%"></i></span>%'+e.w+'</td></tr>'}).join("");
  var tbl='<div class="hs"><table><thead><tr><th>TAVAN → ERTESİ</th><th>T KAPANIŞ (TL)</th><th>AÇILIŞ (TL / %)</th><th>GÜN İÇİ MAX (TL / %)</th><th>GÜN SONU (TL / %)</th><th>SONUÇ (+%3)</th><th>AĞIRLIK</th></tr></thead><tbody>'+(rows||'<tr><td colspan="7" class="mu" style="padding:14px">Bu filtrede olay yok.</td></tr>')+'</tbody></table></div>';
  var tl='<div class="tl"><span class="tlt">Sonuç dizisi (eskiden yeniye)</span>'+h.slice().reverse().map(function(e){return '<i class="'+(e.skip?"sk":e.ok?"ok":"no")+'" title="'+dd(e.n)+'"></i>'}).join("")+'</div>';
  m.innerHTML=head+boxes+how+tl+fh+tbl}

// ---------------------------------------------------------------- olaylar
document.addEventListener("click",function(e){
  var el=e.target.closest?e.target.closest("[data-x],[data-kap],[data-s]"):null;
  if(el&&el.hasAttribute("data-x")){openT(el.getAttribute("data-x"));return}
  if(el&&el.hasAttribute("data-kap")){showKap(el.getAttribute("data-kap"));return}
  if(el&&el.hasAttribute("data-s")){var k=el.getAttribute("data-s");AS.d=AS.k===k?-AS.d:(k==="t"||k==="last"?1:-1);if(k==="last")AS.d=-1;AS.k=k;renderA();return}
  if(e.target.id==="xc"||e.target.id==="ov"){closeX();return}
  if(e.target.id==="kapTog"){var l=$("kapl");l.hidden=!l.hidden;return}
  if(e.target.id==="kapRef"){e.target.disabled=true;e.target.textContent="Yükleniyor…";
    getJSON("kap.json").then(function(k){KAP=k}).catch(function(){}).then(function(){render()});return}
  var f=e.target.getAttribute&&e.target.getAttribute("data-f");if(f){XF=f;drawX()}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!$("ov").hidden)closeX()});
$("xgo").onclick=function(){openT($("xq").value)};
$("xq").addEventListener("keydown",function(e){if(e.key==="Enter")openT($("xq").value)});
$("pxl").onclick=planExcel;$("axl").onclick=archExcel;
$("aq").addEventListener("input",function(){if(AR)renderA()});
$("cap").oninput=function(){if(D)render()};$("split").onchange=function(){if(D)render()};$("prof").onchange=function(){if(D)render()};
try{var bp=localStorage.getItem(KB);if(bp!=null)$("bps").value=JSON.parse(bp)}catch(e){}
$("bps").oninput=function(){sv(KB,$("bps").value);renderJ()};
try{var kv=localStorage.getItem(KK);if(kv!=null)$("kasa0").value=JSON.parse(kv)}catch(e){}
$("kasa0").oninput=function(){sv(KK,$("kasa0").value);renderJ()};
$("kxl").onclick=kasaExcel;
$("rows").addEventListener("change",function(e){var t=e.target.getAttribute("data-t");if(!t)return;IN[t]=e.target.value;sv(KI,IN);render()});
$("rows").addEventListener("click",function(e){
  var b=e.target.closest?e.target.closest("[data-gir]"):null;if(!b)return;
  var t=b.getAttribute("data-gir"),r=findRow(t),pl=plan(r,pn(IN[t]),$("prof").value,sizing(r));if(!pl.entry)return;
  J.push({id:Date.now(),date:D.data_date,t:t,entry:pl.entry,lot:pl.lot,tp:pl.tp,sl:pl.sl,exit:""});sv(KJ,J);renderJ();
  b.textContent="Kaydedildi";b.disabled=true});
// Tablodaki alış / lot / satış düzeltmeleri. Alış değişirse TP ve SL aynı oranla güncellenir.
$("jrows").addEventListener("change",function(e){var id=e.target.getAttribute("data-jid"),f=e.target.getAttribute("data-jf");if(!id||!f)return;
  var v=(e.target.value||"").trim();
  J.forEach(function(x){if(String(x.id)!==id)return;
    if(f==="exit"){if(v===""||pn(v)>0)x.exit=v}
    else if(f==="lot"){var l=pn(v);if(v==="")x.lot=null;else if(l>0&&Math.round(l)===l)x.lot=l}
    else if(f==="entry"){var ne=pn(v);if(ne>0&&ne!==x.entry){if(x.tp)x.tp=rt(x.tp/x.entry*ne);if(x.sl)x.sl=rt(x.sl/x.entry*ne);x.entry=ne}}});
  sv(KJ,J);renderJ()});
$("jrows").addEventListener("click",function(e){var id=e.target.getAttribute("data-jd");if(!id)return;J=J.filter(function(x){return String(x.id)!==id});sv(KJ,J);renderJ()});
$("shTog").onclick=function(){var w=$("shWrap");w.hidden=!w.hidden};
$("btTog").onclick=function(){var w=$("btWrap");w.hidden=!w.hidden};
document.querySelectorAll(".tab").forEach(function(b){b.onclick=function(){
  document.querySelectorAll(".tab").forEach(function(x){x.setAttribute("aria-selected",x===b?"true":"false")});
  ["cand","jour","karne","arch","rule"].forEach(function(p){$("p-"+p).hidden=(p!==b.getAttribute("data-p"))})}});
try{if(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches){var fa=$("fan");if(fa&&fa.parentNode)fa.parentNode.removeChild(fa)}}catch(e){}


// ---------------------------------------------------------------- gün içi tavan (yan panel)
// live.json: seans içinde 15 dk'da bir (intraday.py). Ana listeden (data.json) bağımsızdır.
var LV=null,LVK="tavan-v2-lv",LVS="";
function trtNow(){var d=new Date(Date.now()+3*3600e3);return {day:d.toISOString().slice(0,10),wd:d.getUTCDay(),hm:d.getUTCHours()*60+d.getUTCMinutes()}}
function lvSig(o){return o?(o.date+"|"+o.rows.map(function(r){return r.ticker+r.status+(r.rank||"")}).join(",")):""}
// Satırlar ana listedeki hücre fonksiyonlarıyla (sym, badges, seri, y1) çizilir: görünüm birebir aynı.
function lvRow(r,no){var down=r.status!=="tavan";
  var cls=down?"dw":r.flagged?"bad":(r.rank&&r.rank<=2?"pick p"+r.rank:"");
  return '<tr'+(cls?' class="'+cls+'"':'')+'><td class="num">'+(no||"–")+'</td><td>'+sym(r,badges(r,false))+
    (r.open_ceiling&&!down?'<div class="mu" style="font-size:9.5px">açılıştan tavan</div>':'')+'</td>'+
    '<td class="num"><b>'+f2(r.price)+' ₺</b><br><span class="'+(r.pct>=0?"gr":"rd")+'" style="font-size:10.5px">'+pc(r.pct)+'</span>'+
    (down?'<br><span class="mu" style="font-size:10px">tavan '+f2(r.ceiling)+'</span>':'')+'</td>'+
    '<td>'+seri(r)+'</td><td class="num">'+f1(r.turnover_m)+'M</td><td class="num">'+y1(r)+'</td>'+
    '<td class="num"><b class="scg">%'+f2(r.score)+'</b></td></tr>'}
function lvTable(rows,numbered){return '<div class="tw"><table><thead><tr><th>SIRA</th><th>SEMBOL &amp; VBTS TEDBİRİ</th><th title="Seans içinde son fiyat">KAPANIŞ</th><th>SERİ</th><th>20G HACİM</th><th>1Y +%3 / ALIN.</th><th>SKOR</th></tr></thead><tbody>'+
  rows.map(function(r,i){return lvRow(r,numbered?i+1:0)}).join("")+'</tbody></table></div>'}
function renderLive(){
  var n=$("lvN"),m=$("lvMeta"),b=$("lvBody");$("lvTab").hidden=false;
  if(!LV){n.textContent="–";m.textContent="Henüz gün içi tarama yok.";b.innerHTML='<div class="lvn">Seans içinde (10:00–18:00) ilk kontrolden sonra dolacak.</div>';return}
  var t=trtNow(),today=LV.date===t.day,up=LV.rows.filter(function(r){return r.status==="tavan"}),dn=LV.rows.filter(function(r){return r.status!=="tavan"});
  n.textContent=today?up.length:"–";
  var ck=(LV.checked||LV.updated).slice(11);
  m.innerHTML=(today?'Bugün · son kontrol <b>'+esc(ck)+'</b> · son değişiklik '+esc(LV.updated.slice(11)):'<span class="am">Önceki seans ('+dd(LV.date)+')</span> · son kontrol '+esc(ck))+
    ' · '+up.length+' tavanda, '+LV.liquid+' likit'+(dn.length?', '+dn.length+' tavandan düştü':'');
  // Ana listeyle aynı düzen: likit tavanlar numaralı (#1/#2 en üstte), sığlar ayrı, tavandan düşenler en altta
  var liq=topFirst(up.filter(function(r){return r.liquid})),sh=up.filter(function(r){return !r.liquid});
  b.innerHTML=(liq.length?'<h3>⭐ Likit tavanlar</h3>'+lvTable(liq,true):'<div class="lvn">Şu an tavanda likit hisse yok.</div>')+
    (sh.length?'<h3>⚠️ Sığ tavanlar (hacim filtresi dışı)</h3>'+lvTable(sh):'')+
    (dn.length?'<h3>Tavana değip düşenler</h3>'+lvTable(dn):'')}
function lvOpen(o){$("lv").hidden=!o;$("lvTab").setAttribute("aria-expanded",o?"true":"false");if(o)$("lvTab").classList.remove("new");try{localStorage.setItem(LVK,o?"1":"0")}catch(e){}}
$("lvTab").onclick=function(){lvOpen($("lv").hidden)};$("lvX").onclick=function(){lvOpen(false)};
function loadLive(){return getJSON("live.json").then(function(d){
  var sg=lvSig(d);if(LVS&&sg!==LVS&&$("lv").hidden)$("lvTab").classList.add("new");LVS=sg;LV=d;renderLive()},function(){renderLive()})}
// Sayfa açıkken seans saatlerinde 3 dk'da bir yeni yayını kontrol eder. Her yayında şifreleme anahtarı
// değiştiği için önce auth.json yeniden okunur; anahtar, girişte saklanan kullanıcı anahtarıyla açılır.
function refreshLive(){var t=trtNow();if(document.hidden||t.wd===0||t.wd===6||t.hm<600||t.hm>1100)return;
  if(!AUTH){loadLive();return}
  var s=saved();if(!s||!s.id||!s.k)return;
  fetch("auth.json?"+Date.now()).then(function(r){return r.ok?r.json():null}).then(function(a){if(!a)return;
    var old=AUTH;AUTH=a;return unwrap(s.id,ub(s.k)).then(loadLive,function(){AUTH=old})}).catch(function(){})}
setInterval(refreshLive,180e3);
// Tema seçici: yalnızca renkler; seçim bu tarayıcıda saklanır
(function(){var sel=$("thm");if(!sel)return;var cur=document.documentElement.getAttribute("data-theme")||"";sel.value=cur;
  sel.onchange=function(){var v=sel.value;if(v)document.documentElement.setAttribute("data-theme",v);else document.documentElement.removeAttribute("data-theme");
    try{if(v)localStorage.setItem("tavan-v2-thm",v);else localStorage.removeItem("tavan-v2-thm")}catch(e){}}})();
// Android'de "Uygulamayı yükle" için arka plan dosyası (yalnızca https'te; yerelde de çalışır)
try{if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(function(){})}catch(e){}
// ---------------------------------------------------------------- yükleme
renderJ();
function showUser(n){$("uname").textContent="👤 "+n;$("usr").hidden=false}
$("logout").onclick=function(){forget();location.reload()};
function showLogin(){$("login").hidden=false;$("meta").textContent="Giriş bekleniyor…";setTimeout(function(){$("lu").focus()},0)}
$("lform").onsubmit=function(ev){ev.preventDefault();
  var n=$("lu").value.trim(),pw=$("lp").value,err=$("lerr"),b=$("lgo");if(!n||!pw)return;
  err.textContent="";b.disabled=true;b.textContent="Kontrol ediliyor…";var id,uk;
  uid(n).then(function(h){id=h;var e=AUTH.users[id];
    // kullanıcı yoksa da anahtar türetilir: yanıt süresi kullanıcının var olup olmadığını ele vermesin
    return derive(pw,e?e.salt:"AAAAAAAAAAAAAAAAAAAAAA==")}).then(function(k){uk=k;return unwrap(id,uk)}).then(function(){
    var s=JSON.stringify({u:n,id:id,k:bu(uk)});forget();
    try{($("lr").checked?localStorage:sessionStorage).setItem(AK,s)}catch(e){}
    $("lp").value="";$("login").hidden=true;showUser(n);boot()
  }).catch(function(){err.textContent="Kullanıcı adı veya şifre hatalı.";$("lp").value="";$("lp").focus()
  }).then(function(){b.disabled=false;b.textContent="Giriş"})};
fetch("auth.json?"+Date.now()).then(function(r){return r.ok?r.json():null}).catch(function(){return null}).then(function(a){
  if(!a){boot();return}
  AUTH=a;
  if(!window.crypto||!crypto.subtle){$("meta").textContent="Bu tarayıcı güvenli girişi desteklemiyor. Siteyi https ile, güncel bir tarayıcıda açın.";return}
  var s=saved();
  if(s&&s.id&&s.k)unwrap(s.id,ub(s.k)).then(function(){showUser(s.u);boot()},function(){forget();showLogin()});
  else showLogin()});
function boot(){
getJSON("data.json").then(function(d){D=d;renderChips();renderRegime();renderStats();render()}).catch(function(){
  $("meta").textContent="data.json okunamadı. Önce taramayı çalıştırın."});
getJSON("kap.json").then(function(k){KAP=k;if(D)render()}).catch(function(){if(D)render()});
getJSON("karne.json").then(function(k){K=k}).catch(function(){}).then(renderK);
loadLive().then(function(){try{if(localStorage.getItem(LVK)==="1")lvOpen(true)}catch(e){}});
getJSON("archive.json").then(function(a){AR=a;
  $("archTab").textContent="📊 2023–2026 ("+a.rows.length+" Hisse)";
  $("xlist").innerHTML=a.rows.map(function(x){return '<option value="'+esc(x.t)+'">'}).join("")}).catch(function(){}).then(renderA);
}
})();
