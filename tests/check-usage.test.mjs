import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto=webcrypto;
import { checkEreignis, eingabeHost, messungAktiv, providerMessung, usageSammler, kostenUsd, kostenEur, tarifeLesen, kursUsdJeEur } from '../lib/check-usage.mjs';
import { archivieren } from '../lib/check-archive.mjs';
import { onRequestGet } from '../functions/intern/check-usage.js';
import { interneBlindkopie } from '../lib/aice-mail-kopie.mjs';
import { mailEingerichtet, sendeReport } from '../lib/report-mail.mjs';
const map=new Map(), archivMap=new Map();
let read=0, put=0;
const kv=(map)=>({
  async put(key,value,info) { put++; map.set(key,{key,value,...info}); },
  async get(key) { read++; return map.get(key)?.value ?? null; },
  async list({prefix}) { read++; return {keys:[...map.values()].filter(x=>x.key.startsWith(prefix)).map(x=>({...x,name:x.key})),list_complete:true}; },
  async getWithMetadata(key) {
    read++;
    const e=map.get(key);
    return {metadata:e?.metadata||null,value:e ? new Response(e.value).body : null};
  },
});
const env={CHECK_USAGE_ENABLED:'1', CHECK_USAGE_ADMIN_SECRET:'synthetic-test-password-not-for-production',CHECK_USAGE_KV:kv(map), CHECK_ARCHIVE_KV:kv(archivMap)};
const report={id:'1234abcd5678',erstellt:'2026-12-23T01:34:56Z',domain:'example.com'};
test('disabled by default, minimally logged, 14-day TTL', async () => {
  assert.equal(messungAktiv({...env,CHECK_USAGE_ENABLED:'0'}),false);
  await checkEreignis({...env,CHECK_USAGE_ENABLED:'0'},report,{art:'check'});
  assert.equal(put,0);
  assert.equal(eingabeHost('HTTPS://Example.com/user/42/?secret=123#hi'),'example.com');
  for (const bad of ['https://alice:secret@example.com/','http://127.0.0.1/','user@example.com','not a url']) assert.equal(eingabeHost(bad),'');
  await checkEreignis(env,report,{art:'check',status:'vollstaendig',host:'example.com'});
  assert.equal([...map.values()][0].expirationTtl,14*86400);
});
test('provider usage & estimated price, cache not double billed, unknown rates blank',() => {
  const m=usageSammler();
  m.add(providerMessung('openai','example-model',{usage:{input_tokens:1000,output_tokens:600,input_tokens_details:{cached_tokens:500}},output:[{type:'web_search_call'}]}));
  const [u]=m.result().modelle;
  assert.equal(u.searches,1);
  assert.equal(kostenUsd(u,{}),null);
  assert(Math.abs(kostenUsd(u,{'openai:example-model':{input:2,cached:1,output:5,webSearch:10}})-.0145)<1e-10);
  m.add(providerMessung('openai','example-model',{}));
  assert.equal(m.result().fehlend,1);
});
test('private dashboard: no KV reads before auth, preview with report ID and neutral statuses',async()=>{
  const base='https://example.com/intern/check-usage';
  const cache={art:'ki',phase:'recherche',status:'cache'};
  await checkEreignis(env,report,cache);
  await checkEreignis(env,report,{art:'mail',status:'angenommen',format:'pdf',filename:'AICE-Report-example.com.pdf',renderMs:123});
  assert.equal((await onRequestGet({request:new Request(base),env:{...env,CHECK_USAGE_ENABLED:'0'}})).status,404);
  assert.equal((await onRequestGet({request:new Request(base),env})).status,401);
  assert.equal(read,0);
  const request=new Request(base,{headers:{Authorization:`Basic ${btoa(`aik:${env.CHECK_USAGE_ADMIN_SECRET}`)}`}});
  const res=await onRequestGet({request,env});
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'private, no-store');
  const html=await res.text();
  assert.match(html,/1234abcd5678/); assert.match(html,/AICE-Report-example\.com\.pdf/); assert.match(html,/0 € zusätzliche KI-Kosten/);
  assert(!html.includes(env.CHECK_USAGE_ADMIN_SECRET));

});
test('independent report mail key, PDF or HTML, raw visitor address not attached to envelope',async()=>{
  assert.equal(mailEingerichtet({RESEND_API_KEY:'monitor-fake'}),false);
  const original=globalThis.fetch;
  for(const [renderer, expected] of [['pdf','pdf'],['missing','html'],['error','html']]) {
    const body=[];
    globalThis.fetch=async (url,req)=>{
      if(url.startsWith('https://api.cloudflare.com/')) {
        assert.match(url,/browser-run\/pdf$/);
        return renderer==='pdf'?new Response('%PDF-1.7',{headers:{'Content-Type':'application/pdf'}}):new Response('fake error',{status:503});
      }
      assert.equal(url,'https://api.resend.com/emails');
      assert.equal(req.headers.authorization,'Bearer isolated-fake');
      body.push(JSON.parse(req.body));
      return new Response('{}');
    };
    const bindings={WEBSITE_CHECK_RESEND_API_KEY:'isolated-fake',AICE_SYSTEM_MAIL_COPY_TO:'operations@example.invalid',...(renderer==='missing'?{}:{CF_ACCOUNT_ID:'mock',CF_API_TOKEN:'mock'})};
    const result=await sendeReport({daten:{checks:[{report}]},html:'<html></html>',kunde:'private@example.invalid',sprache:'de',env:bindings});
    assert.equal(result.filename,`AICE-Report-example.com.${expected}`);
    assert.equal(body.length,1);
    assert.deepEqual(body[0].to,['hallo@myaice.de']);
    assert.deepEqual(body[0].bcc,['operations@example.invalid']);
    assert.equal(body[0].attachments[0].filename,result.filename);
    assert.equal(body[0].reply_to,undefined);
    assert(!JSON.stringify(body).includes('private@example.invalid'));
  }
  globalThis.fetch=original;
});


test('private persistent archive, history and safe download', async()=>{
  const cfg={...env,CHECK_ARCHIVE_ENABLED:'1'};
  const data={checks:[{report}],ki:{}};
  const n=put;
  assert.deepEqual(await archivieren(env,data,'pdf',new Uint8Array([37,80,68,70])),{status:'aus'});
  assert.deepEqual(await archivieren({...cfg,CHECK_ARCHIVE_KV:undefined},data,'pdf',new Uint8Array([37,80,68,70])),{status:'aus'});
  assert.equal(put,n);
  const pdf=await archivieren(cfg,data,'pdf',new TextEncoder().encode('%PDF-fixture'));
  const html=await archivieren(cfg,data,'html','<!doctype html><html><head></head><body>Beispiel</body></html>');
  assert.equal(pdf.status,'gespeichert'); assert.equal(html.status,'gespeichert');
  assert.equal(map.has(pdf.key),false);
  assert(!('expirationTtl' in archivMap.get(pdf.key)));
  assert(!('expirationTtl' in archivMap.get(html.key)));
  assert.match(new TextDecoder().decode(archivMap.get(html.key).value),/Content-Security-Policy/);
  assert.equal((await archivieren(cfg,data,'pdf',new Uint8Array([37,80,68,70]))).key,pdf.key);
  assert.equal(put,n+2);
  await checkEreignis(cfg,report,{art:'druck',status:'deep_dive',archiv:pdf});
  await checkEreignis(cfg,report,{art:'druck',status:'deep_dive',archiv:html});
  await cfg.CHECK_USAGE_KV.put('history:8233765488123:synthetic-record','1',{metadata:{zeit:'2026-12-20T19:51:23Z',host:'example.org',art:'bericht_mail'}});
  const root='https://example.com/intern/check-usage';
  const headers={Authorization:`Basic ${btoa(`aik:${cfg.CHECK_USAGE_ADMIN_SECRET}`)}`};
  const url=`${root}?datei=${encodeURIComponent(pdf.key)}`;
  const before=read;
  assert.equal((await onRequestGet({request:new Request(url),env:cfg})).status,401);
  assert.equal(read,before);
  assert.equal((await onRequestGet({request:new Request(`${root}?datei=history:8233765488123:synthetic-record`,{headers}),env:cfg})).status,404);
  assert.equal(read,before);
  const download=await onRequestGet({request:new Request(url,{headers}),env:cfg});
  assert.equal(download.status,200);
  assert.match(download.headers.get('content-disposition'),/^attachment;.*1234abcd5678-deep_dive\.pdf/);
  assert.equal(await download.text(),'%PDF-fixture');
  const page=await onRequestGet({request:new Request(root,{headers}),env:cfg});
  const view=await page.text();
  assert.match(view,/PDF herunterladen/); assert.match(view,/HTML herunterladen/); assert.match(view,/Historische Mailereignisse/);
  assert.match(view,/example\.org/); assert.match(view,/Report-fertig-Mail/);
  if(process.env.AICE_PREVIEW_PATH) await (await import('node:fs/promises')).writeFile(process.env.AICE_PREVIEW_PATH,view);
});


test('history can be imported via the private KV console without metadata', async()=>{
  const key='history:8233765488123:0123456789abcdef00000000';
  const metadata={zeit:'2026-12-22T03:48:48Z',host:'console.example.org',art:'freischaltung_mail'};
  const invalid={key:'history:8233765488122:0123456789abcdef00000000',metadata:{...metadata,host:'console.example.org/private'}};
  const onlyImport={key:'history:8233765488121:0123456789abcdef00000000',metadata:{...metadata,host:'import.example.org'}};
  await env.CHECK_USAGE_KV.put('import:formsubmit:v1',JSON.stringify([{key,metadata},invalid,onlyImport]));
  await env.CHECK_USAGE_KV.put(key,'1',{metadata});
  const base='https://example.com/intern/check-usage';
  const n=read;
  assert.equal((await onRequestGet({request:new Request(base),env})).status,401);
  assert.equal(read,n);
  const headers={Authorization:`Basic ${btoa(`aik:${env.CHECK_USAGE_ADMIN_SECRET}`)}`};
  const page=await onRequestGet({request:new Request(base,{headers}),env});
  const html=await page.text();
  assert.equal((html.match(/console\.example\.org/g)||[]).length,1);
  assert.match(html,/import\.example\.org/);
  assert(!html.includes('/private'));
});

test('system mail copy stays optional and skips an identical recipient', ()=>{
  const primary='operations@example.invalid';
  assert.deepEqual(interneBlindkopie({},primary),{});
  assert.deepEqual(interneBlindkopie({AICE_SYSTEM_MAIL_COPY_TO:' OPERATIONS@example.invalid '},primary),{});
  assert.deepEqual(interneBlindkopie({AICE_SYSTEM_MAIL_COPY_TO:' second@example.invalid '},primary),{bcc:['second@example.invalid']});
});

test('standard rates from the price lists, euro conversion, own rates win', () => {
  const t=tarifeLesen({});
  const opus={provider:'claude',model:'claude-opus-5-5',input:1e6,output:0,cached:0,cacheWrite:0,searches:0,unklar:false};
  assert.equal(kostenUsd(opus,t),4);                                  // 1 Mio. Input zu 4 USD
  assert.equal(kostenUsd({...opus,model:'claude-haiku-5-5'},t),0.1);
  const sol={provider:'openai',model:'gpt-6.2-sol',input:1e6,output:1e6,cached:0,cacheWrite:0,searches:0,unklar:false};
  assert.equal(kostenUsd(sol,t),12);                                  // 2 + 10 USD
  assert.equal(kostenUsd({provider:'openai',model:'gpt-6-luna',input:0,output:0,cached:0,cacheWrite:0,searches:1000,unklar:false},t),10); // 1.000 Suchen
  assert.equal(kostenUsd({...opus,model:'unbekannt'},t),null);
  assert.equal(kostenUsd(opus,tarifeLesen({CHECK_USAGE_RATES_JSON:'{"claude:claude-opus-5-5":{"input":1,"output":1}}'})),1);
  assert(Math.abs(kostenEur(opus,t,1.0695)-4/1.0695)<1e-12);
  assert.equal(kostenEur({...opus,unklar:true},t,1.0695),null);
  assert.equal(kursUsdJeEur({}),1.0695);
  assert.equal(kursUsdJeEur({CHECK_USAGE_USD_PER_EUR:'1.2'}),1.2);
  assert.equal(kursUsdJeEur({CHECK_USAGE_USD_PER_EUR:'0'}),1.0695);
});

test('dashboard shows euro per check and a sum', async () => {
  const map2=new Map();
  const env2={...env,CHECK_USAGE_KV:kv(map2)};
  const r={id:'aaaabbbbcccc',erstellt:'2026-12-23T01:34:56Z'};
  await checkEreignis(env2,r,{art:'check',status:'vollstaendig',host:'example.com'});
  await checkEreignis(env2,r,{art:'ki',phase:'auswertung',status:'fertig',fehlend:0,
    modelle:[{provider:'claude',model:'claude-opus-5-5',input:1000,output:500,cached:0,cacheWrite:0,searches:0,calls:1,unklar:false}]});
  const request=new Request('https://example.com/intern/check-usage',{headers:{Authorization:`Basic ${btoa(`aik:${env.CHECK_USAGE_ADMIN_SECRET}`)}`}});
  const html=await (await onRequestGet({request,env:env2})).text();
  assert.match(html,/Schätzung €[\s\u00a0]0,013/);          // 1000*4/1e6 + 500*20/1e6 = 0.014 USD
  assert.match(html,/Summe aus 1 von 1 Checks: <b>€[\s\u00a0]0,013/);
  assert.match(html,/EZB-Referenzkurs 24\.12\.2026/);
});
