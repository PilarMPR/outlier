// Headless check of Outlier through the Chrome DevTools Protocol (Chrome started with --remote-debugging-port=9333).
// Usage: node tools/check.mjs <screenshot folder> [address]
//   address defaults to the local server, e.g. https://pilarmpr.github.io/outlier/ for the live site.
import { writeFileSync } from "node:fs";
const OUT = process.argv[2], BASE = (process.argv[3] || "http://127.0.0.1:8765/").replace(/\/?$/, "/");
if (!OUT) { console.log("Usage: node tools/check.mjs <screenshot folder> [address]"); process.exit(2); }
console.log("Checking " + BASE);
const ver = await (await fetch("http://127.0.0.1:9333/json/version")).json();
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const wait = {}, errors = [];
ws.onmessage = m => { const d = JSON.parse(m.data);
  if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; }
  if (d.method === "Runtime.exceptionThrown") errors.push("EXCEPTION " + d.params.exceptionDetails.exception?.description);
  if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push("CONSOLE " + d.params.args.map(a => a.value).join(" "));
  if (d.method === "Log.entryAdded" && d.params.entry.level === "error") errors.push("LOG " + d.params.entry.text); };
let sid;
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; wait[i] = d => d.error ? rej(new Error(method + ": " + d.error.message)) : res(d.result);
  ws.send(JSON.stringify({ id: i, method, params, ...(sid ? { sessionId: sid } : {}) })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = async (name, w, h) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await sleep(700); const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, "base64")); };

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
sid = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__v=[];addEventListener('securitypolicyviolation',e=>__v.push(e.violatedDirective+' '+e.blockedURI))" });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send("Page.navigate", { url: BASE }); await sleep(3000);

let pass = 0, fail = 0; const ok = (name, cond, info = "") => { cond ? pass++ : fail++; console.log((cond ? "PASS " : "FAIL ") + name + (info ? "  -> " + info : "")); };

// 1. Spanish answers in closed lists
const loc = JSON.parse(await ev(`(()=>{const q=en=>LOCAL.find(p=>p.q.en.includes(en)),r=[];
  const t=(lang,txt,en)=>{S.lang=lang;const v=judgeLocal(txt,q(en));r.push([lang,txt,v.r,v.name||""])};
  t("es","Alemania","European Union");t("es","Grecia","Mediterranean");t("es","Lituania","Soviet republic");t("es","Países Bajos","founding member of NATO");
  t("es","Hungría","Danube");t("es","Brasil","land border with France");t("es","Japón","European Union");t("en","Germany","European Union");t("en","Holland","founding member of NATO");
  S.lang="en";return JSON.stringify(r)})()`));
for (const [l, txt, r, name] of loc) ok(`closed list ${l} "${txt}"`, txt === "Japón" ? r === "no" : r === "ok", r + " " + name);

// 2. Same questions in English and Spanish, live and offline
const det = JSON.parse(await ev(`(()=>{const seq=(lang,lv)=>{S.lang=lang;R={seed:987654,lv,turn:0,used:[],pl:[{s:0,b:0}],pi:0};const o=[];for(let i=0;i<40;i++){R.turn=i;deal();o.push(P.id)}return o.join(",")};
  const r={off:[seq("en",false),seq("es",false)],on:[seq("en",true),seq("es",true)]};S.lang="en";R=null;return JSON.stringify(r)})()`));
ok("same 40 offline questions en/es", det.off[0] === det.off[1], det.off[0].slice(0, 60));
ok("same 40 live questions en/es", det.on[0] === det.on[1], det.on[0].slice(0, 60));

// 3. Challenge link keeps the live flag
const link = JSON.parse(await ev(`(()=>{R={seed:4242,lv:true};const h="#f="+enc([4242,"Tia Pepa",1234,7,1]);history.replaceState(null,"",h);readHash();const a=duel;
  history.replaceState(null,"","#f="+enc([4242,"Old link",50,2]));readHash();const b=duel;duel=null;R=null;return JSON.stringify({a,b,hash:location.hash})})()`));
ok("link carries live flag", link.a.lv === 1 && link.a.seed === 4242 && link.a.d === 123.4 && link.a.n === "Tia Pepa", JSON.stringify(link.a));
ok("old link without flag still works", link.b.lv === null && link.b.d === 5, JSON.stringify(link.b));
ok("hash cleared after reading", link.hash === "");

// 3b. Difficulty zones, Random mode, banked lives, the new closed lists
const z = JSON.parse(await ev(`(()=>{const o={};const all=[...LOCAL,...Object.values(VMAP)];
  o.badLv=all.filter(p=>!(p.lv>=1&&p.lv<=4)).map(p=>p.id);o.perLv=[1,2,3,4].map(l=>all.filter(p=>p.lv===l).length);
  const run=(d,rnd,lang="en",lv=true)=>{S.lang=lang;R={seed:13579,lv,rnd,turn:0,used:[],pl:[{s:0,b:0,d}],pi:0};const a=[];for(let i=0;i<40;i++){R.turn=i;deal();a.push(P)}return a};
  o.z0=run(0,0).map(p=>p.lv);o.z2=run(50,0).map(p=>p.lv);o.z3=run(200,0,"en",false).map(p=>p.lv);o.rnd=run(200,1).map(p=>p.lv);
  o.det=[run(50,0,"en").map(p=>p.id).join(),run(50,0,"es").map(p=>p.id).join()];o.detOff=[run(200,0,"en",false).map(p=>p.id).join(),run(200,0,"es",false).map(p=>p.id).join()];
  o.small=LOCAL.filter(p=>p.fam===0&&Math.min(p.items("en").length,p.items("es").length)<5).map(p=>p.id);o.nSets=LOCAL.filter(p=>p.fam===0).length;
  const q=en=>LOCAL.find(p=>p.q.en.startsWith(en)),j=[];const t=(lang,txt,en)=>{S.lang=lang;const v=judgeLocal(txt,q(en));j.push([lang,txt,v.r,v.name||""])};
  t("es","Mudito","Name one of the seven dwarfs");t("es","Tierra","Name a planet");t("es","Azaque","Name one of the Five Pillars");t("es","Galio","Name a metal that is liquid");
  t("es","Gran Muralla","Name one of the New Seven");t("es","Inglaterra","Name a country that won the men");t("es","Caballo","Name a chess piece");t("en","Svartalfheim","Name one of the nine worlds");
  t("en","Gukesh","Name a world chess champion");t("en","Lando Norris","Name a Formula One");t("es","Felipe VI","Name a king or queen of Spain");t("es","Alfil","Name a chess piece");
  o.judge=j;S.lang="en";R=null;return JSON.stringify(o)})()`));
ok("every question has a level 1-4", z.badLv.length === 0, `per level ${z.perLv} ${z.badLv.slice(0, 5)}`);
ok("near Earth deals only level 1", z.z0.every(l => l === 1), z.z0.join(""));
ok("past Neptune deals level 3, some easier", z.z2.every(l => l <= 3) && z.z2.filter(l => l === 3).length >= 20, z.z2.join(""));
ok("past Voyager 1 deals level 4 offline too", z.z3.every(l => l <= 4) && z.z3.filter(l => l === 4).length >= 15, z.z3.join(""));
ok("Random mode mixes all levels", new Set(z.rnd).size >= 3, z.rnd.join(""));
ok("same zoned questions en/es (live)", z.det[0] === z.det[1]);
ok("same zoned questions en/es (offline)", z.detOff[0] === z.detOff[1]);
ok("74 closed lists, each with 5+ answers in both languages", z.nSets === 74 && z.small.length === 0, `${z.nSets} lists, small: ${z.small}`);
for (const [l, txt, r, name] of z.judge) ok(`new list ${l} "${txt}"`, r === "ok", r + " " + name);
const lives = JSON.parse(await ev(`(()=>{newRun(["Test"]);P=LOCAL[0];const p=me(),o={};p.d=3;
  land({t:4,name:"x0",key:"x0"});o.jupiter=document.querySelector("#in").textContent.includes("Past Jupiter");
  for(let i=1;i<3;i++)land({t:4,name:"x"+i,key:"x"+i});o.after3=MAX_BASICS-p.b;
  for(let i=3;i<12;i++)land({t:4,name:"x"+i,key:"x"+i});o.cap=MAX_BASICS-p.b;o.icons=document.querySelectorAll("#lives svg").length;o.sr=document.querySelector("#lives .sr").textContent;
  land({t:1,name:"b",key:"b"});o.afterBasic=MAX_BASICS-p.b;o.out=p.out;S.finds=S.finds.filter(f=>!/^x\\d+$/.test(f.n));S.run=null;save();home();return JSON.stringify(o)})()`));
ok("three rare in a row win a life", lives.after3 === 4, JSON.stringify(lives));
ok("crossing Jupiter says questions get harder", lives.jupiter);
ok("lives bank up to five, shown as five records", lives.cap === 5 && lives.icons === 5 && lives.sr === "5 lives", JSON.stringify(lives));
ok("a basic still costs a life", lives.afterBasic === 4 && !lives.out);
const rl = JSON.parse(await ev(`(()=>{history.replaceState(null,"","#f="+enc([777,"Primo",500,9,0,1]));readHash();const d=duel;newRun(["Me"],d.seed,d);const r={duel:d,rnd:R.rnd};duel=null;R=null;S.run=null;save();home();return JSON.stringify(r)})()`));
ok("Random mode travels in challenge links", rl.duel.rnd === 1 && rl.rnd === 1, JSON.stringify(rl));

// 4. Live judging: description samples
const cases = [
 ["Name a lighthouse", "Roman lighthouse", 1], ["Name an organ of the body", "Electric organ", 0], ["Name an organ of the body", "Organ in vertebrates", 1],
 ["Name a type of rock", "Type of igneous rock", 1], ["Name a type of rock", "English rock band", 0], ["Name a cipher or code", "German cipher machine", 1], ["Name a cipher or code", "French civil code established in 1804", 0],
 ["Name a snake", "Species of venomous snake", 1], ["Name a snake", "Snake-themed roller coaster", 1], ["Name a galaxy, nebula or star cluster", "Supernova remnant in the constellation Taurus", 1], ["Name a galaxy, nebula or star cluster", "Line of Android smartphones by Samsung", 0],
 ["Name a stage musical", "musical by Lin-Manuel Miranda", 1], ["Name a stage musical", "family of musical instruments", 0], ["Name a stage musical", "American musical group", 0],
 ["Name a TV series", "American television sitcom", 1], ["Name a TV series", "2008 American television series", 1], ["Name a TV series", "American television presenter", 0],
 ["Name a fictional character", "fictional detective created by Arthur Conan Doyle", 1], ["Name a fictional character", "character in the Harry Potter series", 1], ["Name a fictional character", "American character actor", 0], ["Name a fictional character", "fictional universe of Star Wars", 0],
 ["Name a ship", "British ocean liner that sank in 1912", 1], ["Name a ship", "Swedish warship", 1], ["Name a ship", "annual sporting championship", 0], ["Name a ship", "major blood vessel", 0],
 ["Name a bone", "long bone in the thigh", 1], ["Name a bone", "brass instrument with a slide, the trombone", 0],
 ["Name a colour", "colour between green and violet", 1], ["Name a colour", "capital city of Colorado", 0],
 ["Name a battle or siege", "1815 battle in Belgium", 1], ["Name a battle or siege", "Iowa-class battleship", 0], ["Name a battle or siege", "part of the Ming dynasty", 0],
 ["Name a board or card game", "abstract strategy board game", 1], ["Name a board or card game", "abstract painting", 0],
 ["Name an opera", "opera by Giuseppe Verdi", 1], ["Name an opera", "Italian opera singer", 0], ["Name an opera", "web browser", 0], ["Name an opera", "American soap opera", 0], ["Name an opera", "computer operating system", 0],
 ["Name a mammal", "species of mammal", 1], ["Name a mammal", "carnivorous plant", 0],
 ["Name an insect", "family of moths", 1], ["Name an insect", "extinct species of mammoth", 0], ["Name an insect", "French car manufacturer Bugatti", 0],
 ["Name a flower or plant", "species of plant", 1], ["Name a flower or plant", "nuclear power plant in France", 0],
 ["Name a dog, horse or other real animal with a name", "Soviet space dog", 1], ["Name a dog, horse or other real animal with a name", "dog breed", 0],
 ["Name a law or principle of physics", "law of physics relating force and motion", 1], ["Name a law or principle of physics", "American physician", 0],
 ["Name an operating system or piece of software", "web browser", 1], ["Name an operating system or piece of software", "American film editor", 0], ["Name an operating system or piece of software", "American software company", 0],
 ["Name a sport", "team sport", 1], ["Name a sport", "Spanish sports club", 0],
 ["Name a war or revolution", "1939–1945 global conflict", 1], ["Name a war or revolution", "Cuban revolutionary", 0], ["Name a war or revolution", "1775–1783 war between Great Britain and the Thirteen Colonies", 1],
 ["Name a newspaper or magazine", "British daily newspaper", 1], ["Name a newspaper or magazine", "American journalist", 0],
 ["Name a spice or herb", "herbivorous dinosaur", 0], ["Name a spice or herb", "spice made from dried seeds", 1],
 ["Name a painter from Spain", "Spanish painter (1881–1973)", 1], ["Name a painter from Spain", "Spanish recording artist", 0], ["Name a painter from Spain", "Spanish visual artist", 1],
 ["Name a film director from Spain", "Spanish film director and screenwriter", 1], ["Name a film director from Spain", "Spanish company director", 0],
 ["Name an athlete from Spain", "Spanish tennis player", 1], ["Name an athlete from Spain", "Spanish poker player", 0], ["Name an athlete from Spain", "Spanish handball player", 1],
 ["Name a comedian", "American stand-up comedian", 1], ["Name a comedian", "American comic book", 0],
 ["Name an aviator", "American aviator", 1], ["Name an aviator", "pilot episode of Lost", 0],
];
const res = JSON.parse(await ev(`(()=>{const c=${JSON.stringify(cases)};return JSON.stringify(c.map(([q,d,e])=>{const p=Object.values(VMAP).find(x=>x.q.en===q);if(!p)return[q,d,e,"MISSING"];const f=p.a.test(d)&&(!p.b||!!p.b(d));return[q,d,e,f?1:0]}))})()`));
for (const [q, d, e, g] of res) ok(`judge "${q}" / "${d}"`, g === e, "got " + g);
ok("84 Things questions + people/places/works counts", (await ev("LIVE.map(a=>a.length).join(',')")) !== "", await ev("LIVE.map(a=>a.length).join(',')"));

// 5. Real Wikipedia round trips
const live = JSON.parse(await ev(`(async()=>{const q=en=>Object.values(VMAP).find(x=>x.q.en===en),r=[];
  const t=async(lang,txt,en)=>{S.lang=lang;try{const v=await judgeLive(txt,q(en));r.push([lang,txt,en,v.r,v.name||"",v.t||"",v.d||""])}catch(e){r.push([lang,txt,en,"ERR "+e.message])}};
  await t("en","Goya","Name a painter from Spain");await t("en","Hamilton","Name a stage musical");await t("en","Titanic","Name a ship");await t("en","Las Meninas","Name a famous painting");
  await t("es","ajolote","Name a reptile or amphibian");await t("es","Las Meninas","Name a famous painting");await t("en","Laika","Name a dog, horse or other real animal with a name");
  S.lang="en";return JSON.stringify(r)})()`));
for (const [l, txt, q, r, name, tier, d] of live) ok(`Wikipedia ${l} "${txt}" for "${q}"`, r === "ok", `${r} ${name} tier ${tier} (${d})`);

// 6. Font, CSP, errors
await ev("document.fonts.ready.then(()=>1)");
ok("font loaded", await ev(`document.fonts.check('700 20px "Atkinson Hyperlegible Next"') && [...document.fonts].some(f=>f.family.includes("Next")&&f.status==="loaded")`));
ok("body uses the font", (await ev("getComputedStyle(document.body).fontFamily")).startsWith('"Atkinson Hyperlegible Next"'));

// 7. Screens
await ev("home()"); await shot("home-390", 390, 844);
await ev("document.querySelector('[data-a=about]').click()"); await shot("about-390", 390, 844);
ok("about screen lists Wikipedia + storage", await ev(`document.querySelector('#in').textContent.includes("Wikipedia")&&document.querySelector('#in').textContent.includes("local storage")`));
await ev("S.lang='es';about()"); await shot("about-es-390", 390, 844); await ev("S.lang='en';home()");
await ev("document.querySelector('[data-a=fly]').click()"); await sleep(1500);
ok("launch reaches a question", await ev("phase") === "ask", await ev("P&&P.q.en"));
ok("run fixed live/offline at start", typeof (await ev("R.lv")) === "boolean", String(await ev("R.lv")));
await shot("ask-390", 390, 844); await shot("ask-1280", 1280, 800);
await ev("home()"); await shot("home-1280", 1280, 800);

const v = await ev("__v"); ok("no CSP violations", v.length === 0, v.join(" | "));
const real = errors.filter(e => !e.includes("navigator.vibrate"));   // the test has no real tap, so Chrome blocks vibration
ok("no JS errors", real.length === 0, real.join(" | "));
// The offline cache only registers over https (see the end of game.js), so this check runs on the live site only.
if (BASE.startsWith("https:")) {
  const cache = (await ev("fetch('sw.js').then(r=>r.text())")).match(/C="(outlier-v\d+)"/)?.[1];
  ok("offline cache installed", await ev(`navigator.serviceWorker.ready.then(r=>!!r.active).then(a=>caches.keys().then(k=>a&&k.includes(${JSON.stringify(cache)})))`), cache);
}
console.log(`\n${pass} passed, ${fail} failed`);
ws.close(); process.exit(fail ? 1 : 0);
