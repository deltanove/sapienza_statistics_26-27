/* Homework 1.2 — Wallet seed → Ethereum address: BIP-39/32/44, secp256k1, Keccak-256, EIP-55
   Page logic. Uses the shared helpers in assets/js/{stats,charts,ui}.js (global H). */
"use strict";
const WORDS = ("abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual adapt add addict address adjust admit adult advance advice aerobic affair afford afraid again age agent agree ahead aim air airport aisle alarm album alcohol alert alien all alley allow almost alone alpha already also alter always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual another answer antenna antique anxiety any apart apology appear apple approve april arch arctic area arena argue arm armed armor army around arrange arrest arrive arrow art artefact artist artwork ask aspect assault asset assist assume asthma athlete atom attack attend attitude attract auction audit august aunt author auto autumn average avocado avoid awake aware away awesome awful awkward axis baby bachelor bacon badge bag balance balcony ball bamboo banana banner bar barely bargain barrel base basic basket battle beach bean beauty because become beef before begin behave behind believe below belt bench benefit best betray better between beyond bicycle bid bike bind biology bird birth bitter black blade blame blanket blast bleak bless blind blood blossom blouse blue blur blush board boat body boil bomb bone bonus book boost border boring borrow boss bottom bounce box boy bracket brain brand brass brave bread breeze brick bridge brief bright bring brisk broccoli broken bronze broom brother brown brush bubble buddy budget buffalo build bulb bulk bullet bundle bunker burden burger burst bus business busy butter buyer buzz cabbage cabin cable cactus cage cake call calm camera camp can canal cancel candy cannon canoe canvas canyon capable capital captain car carbon card cargo carpet carry cart case cash casino castle casual cat catalog catch category cattle caught cause caution cave ceiling celery cement census century cereal certain chair chalk champion change chaos chapter charge chase chat cheap check cheese chef cherry chest chicken chief child chimney choice choose chronic chuckle chunk churn cigar cinnamon circle citizen city civil claim clap clarify claw clay clean clerk clever click client cliff climb clinic clip clock clog close cloth cloud clown club clump cluster clutch coach coast coconut code coffee coil coin collect color column combine come comfort comic common company concert conduct confirm congress connect consider control convince cook cool copper copy coral core corn correct cost cotton couch country couple course cousin cover coyote crack cradle craft cram crane crash crater crawl crazy cream credit creek crew cricket crime crisp critic crop cross crouch crowd crucial cruel cruise crumble crunch crush cry crystal cube culture cup cupboard curious current curtain curve cushion custom cute cycle dad damage damp dance danger daring dash daughter dawn day deal debate debris decade december decide decline decorate decrease deer defense define defy degree delay deliver demand demise denial dentist deny depart depend deposit depth deputy derive describe desert design desk despair destroy detail detect develop device devote diagram dial diamond diary dice diesel diet differ digital dignity dilemma dinner dinosaur direct dirt disagree discover disease dish dismiss disorder display distance divert divide divorce dizzy doctor document dog doll dolphin domain donate donkey donor door dose double dove draft dragon drama drastic draw dream dress drift drill drink drip drive drop drum dry duck dumb dune during dust dutch duty dwarf dynamic eager eagle early earn earth easily east easy echo ecology economy edge edit educate effort egg eight either elbow elder electric elegant element elephant elevator elite else embark embody embrace emerge emotion employ empower empty enable enact end endless endorse enemy energy enforce engage engine enhance enjoy enlist enough enrich enroll ensure enter entire entry envelope episode equal equip era erase erode erosion error erupt escape essay essence estate eternal ethics evidence evil evoke evolve exact example excess exchange excite exclude excuse execute exercise exhaust exhibit exile exist exit exotic expand expect expire explain expose express extend extra eye eyebrow fabric face faculty fade faint faith fall false fame family famous fan fancy fantasy farm fashion fat fatal father fatigue fault favorite feature february federal fee feed feel female fence festival fetch fever few fiber fiction field figure file film filter final find fine finger finish fire firm first fiscal fish fit fitness fix flag flame flash flat flavor flee flight flip float flock floor flower fluid flush fly foam focus fog foil fold follow food foot force forest forget fork fortune forum forward fossil foster found fox fragile frame frequent fresh friend fringe frog front frost frown frozen fruit fuel fun funny furnace fury future gadget gain galaxy gallery game gap garage garbage garden garlic garment gas gasp gate gather gauge gaze general genius genre gentle genuine gesture ghost giant gift giggle ginger giraffe girl give glad glance glare glass glide glimpse globe gloom glory glove glow glue goat goddess gold good goose gorilla gospel gossip govern gown grab grace grain grant grape grass gravity great green grid grief grit grocery group grow grunt guard guess guide guilt guitar gun gym habit hair half hammer hamster hand happy harbor hard harsh harvest hat have hawk hazard head health heart heavy hedgehog height hello helmet help hen hero hidden high hill hint hip hire history hobby hockey hold hole holiday hollow home honey hood hope horn horror horse hospital host hotel hour hover hub huge human humble humor hundred hungry hunt hurdle hurry hurt husband hybrid ice icon idea identify idle ignore ill illegal illness image imitate immense immune impact impose improve impulse inch include income increase index indicate indoor industry infant inflict inform inhale inherit initial inject injury inmate inner innocent input inquiry insane insect inside inspire install intact interest into invest invite involve iron island isolate issue item ivory jacket jaguar jar jazz jealous jeans jelly jewel job join joke journey joy judge juice jump jungle junior junk just kangaroo keen keep ketchup key kick kid kidney kind kingdom kiss kit kitchen kite kitten kiwi knee knife knock know lab label labor ladder lady lake lamp language laptop large later latin laugh laundry lava law lawn lawsuit layer lazy leader leaf learn leave lecture left leg legal legend leisure lemon lend length lens leopard lesson letter level liar liberty library license life lift light like limb limit link lion liquid list little live lizard load loan lobster local lock logic lonely long loop lottery loud lounge love loyal lucky luggage lumber lunar lunch luxury lyrics machine mad magic magnet maid mail main major make mammal man manage mandate mango mansion manual maple marble march margin marine market marriage mask mass master match material math matrix matter maximum maze meadow mean measure meat mechanic medal media melody melt member memory mention menu mercy merge merit merry mesh message metal method middle midnight milk million mimic mind minimum minor minute miracle mirror misery miss mistake mix mixed mixture mobile model modify mom moment monitor monkey monster month moon moral more morning mosquito mother motion motor mountain mouse move movie much muffin mule multiply muscle museum mushroom music must mutual myself mystery myth naive name napkin narrow nasty nation nature near neck need negative neglect neither nephew nerve nest net network neutral never news next nice night noble noise nominee noodle normal north nose notable note nothing notice novel now nuclear number nurse nut oak obey object oblige obscure observe obtain obvious occur ocean october odor off offer office often oil okay old olive olympic omit once one onion online only open opera opinion oppose option orange orbit orchard order ordinary organ orient original orphan ostrich other outdoor outer output outside oval oven over own owner oxygen oyster ozone pact paddle page pair palace palm panda panel panic panther paper parade parent park parrot party pass patch path patient patrol pattern pause pave payment peace peanut pear peasant pelican pen penalty pencil people pepper perfect permit person pet phone photo phrase physical piano picnic picture piece pig pigeon pill pilot pink pioneer pipe pistol pitch pizza place planet plastic plate play please pledge pluck plug plunge poem poet point polar pole police pond pony pool popular portion position possible post potato pottery poverty powder power practice praise predict prefer prepare present pretty prevent price pride primary print priority prison private prize problem process produce profit program project promote proof property prosper protect proud provide public pudding pull pulp pulse pumpkin punch pupil puppy purchase purity purpose purse push put puzzle pyramid quality quantum quarter question quick quit quiz quote rabbit raccoon race rack radar radio rail rain raise rally ramp ranch random range rapid rare rate rather raven raw razor ready real reason rebel rebuild recall receive recipe record recycle reduce reflect reform refuse region regret regular reject relax release relief rely remain remember remind remove render renew rent reopen repair repeat replace report require rescue resemble resist resource response result retire retreat return reunion reveal review reward rhythm rib ribbon rice rich ride ridge rifle right rigid ring riot ripple risk ritual rival river road roast robot robust rocket romance roof rookie room rose rotate rough round route royal rubber rude rug rule run runway rural sad saddle sadness safe sail salad salmon salon salt salute same sample sand satisfy satoshi sauce sausage save say scale scan scare scatter scene scheme school science scissors scorpion scout scrap screen script scrub sea search season seat second secret section security seed seek segment select sell seminar senior sense sentence series service session settle setup seven shadow shaft shallow share shed shell sheriff shield shift shine ship shiver shock shoe shoot shop short shoulder shove shrimp shrug shuffle shy sibling sick side siege sight sign silent silk silly silver similar simple since sing siren sister situate six size skate sketch ski skill skin skirt skull slab slam sleep slender slice slide slight slim slogan slot slow slush small smart smile smoke smooth snack snake snap sniff snow soap soccer social sock soda soft solar soldier solid solution solve someone song soon sorry sort soul sound soup source south space spare spatial spawn speak special speed spell spend sphere spice spider spike spin spirit split spoil sponsor spoon sport spot spray spread spring spy square squeeze squirrel stable stadium staff stage stairs stamp stand start state stay steak steel stem step stereo stick still sting stock stomach stone stool story stove strategy street strike strong struggle student stuff stumble style subject submit subway success such sudden suffer sugar suggest suit summer sun sunny sunset super supply supreme sure surface surge surprise surround survey suspect sustain swallow swamp swap swarm swear sweet swift swim swing switch sword symbol symptom syrup system table tackle tag tail talent talk tank tape target task taste tattoo taxi teach team tell ten tenant tennis tent term test text thank that theme then theory there they thing this thought three thrive throw thumb thunder ticket tide tiger tilt timber time tiny tip tired tissue title toast tobacco today toddler toe together toilet token tomato tomorrow tone tongue tonight tool tooth top topic topple torch tornado tortoise toss total tourist toward tower town toy track trade traffic tragic train transfer trap trash travel tray treat tree trend trial tribe trick trigger trim trip trophy trouble truck true truly trumpet trust truth try tube tuition tumble tuna tunnel turkey turn turtle twelve twenty twice twin twist two type typical ugly umbrella unable unaware uncle uncover under undo unfair unfold unhappy uniform unique unit universe unknown unlock until unusual unveil update upgrade uphold upon upper upset urban urge usage use used useful useless usual utility vacant vacuum vague valid valley valve van vanish vapor various vast vault vehicle velvet vendor venture venue verb verify version very vessel veteran viable vibrant vicious victory video view village vintage violin virtual virus visa visit visual vital vivid vocal voice void volcano volume vote voyage wage wagon wait walk wall walnut want warfare warm warrior wash wasp waste water wave way wealth weapon wear weasel weather web wedding weekend weird welcome west wet whale what wheat wheel when where whip whisper wide width wife wild will win window wine wing wink winner winter wire wisdom wise wish witness wolf woman wonder wood wool word work world worry worth wrap wreck wrestle wrist write wrong yard year yellow you young youth zebra zero zone zoo").split(" ");
const WIDX = new Map(WORDS.map((w, i) => [w, i]));
// ---------------- byte helpers ----------------
const hex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
const unhex = h => Uint8Array.from(h.match(/../g) || [], x => parseInt(x, 16));
const cat = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const utf8 = s => new TextEncoder().encode(s);
const big = b => BigInt("0x" + (hex(b) || "0"));
const be32 = n => Uint8Array.from([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const be256 = x => unhex(x.toString(16).padStart(64, "0"));
const popcnt = b => { let c = 0; for (let x of b) { while (x) { c += x & 1; x >>= 1; } } return c; };
const xorb = (a, b) => a.map((x, i) => x ^ b[i]);
// ---------------- WebCrypto: SHA-256, HMAC-SHA512, PBKDF2 ----------------
const sha256 = async b => new Uint8Array(await crypto.subtle.digest("SHA-256", b));
async function hmac512(key, data) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}
async function pbkdf2(pass, salt, iters, bytes) {
  const k = await crypto.subtle.importKey("raw", pass, "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-512", salt, iterations: iters }, k, bytes * 8));
}

// ---------------- Keccak-f[1600] sponge (32-bit lane halves) ----------------
const KEC = (() => {               // round constants and rotation offsets generated from the spec, not typed by hand
  const RC = new Uint32Array(48); let R = 1;
  const rcBit = () => { const b = R & 1; R = (R << 1) ^ ((R & 0x80) ? 0x71 : 0); R &= 0xff; return b; };
  for (let i = 0; i < 24; i++) for (let j = 0; j < 7; j++) if (rcBit()) { const pos = (1 << j) - 1; if (pos < 32) RC[2 * i] |= 1 << pos; else RC[2 * i + 1] |= 1 << (pos - 32); }
  const ROT = new Array(25).fill(0); let x = 1, y = 0;
  for (let t = 0; t < 24; t++) { ROT[x + 5 * y] = ((t + 1) * (t + 2) / 2) % 64; [x, y] = [y, (2 * x + 3 * y) % 5]; }
  return { RC, ROT };
})();
function keccakF(s) {
  const C = new Uint32Array(10), B = new Uint32Array(50);
  for (let r = 0; r < 24; r++) {
    for (let x = 0; x < 5; x++) for (let h = 0; h < 2; h++) C[2 * x + h] = s[2 * x + h] ^ s[2 * x + 10 + h] ^ s[2 * x + 20 + h] ^ s[2 * x + 30 + h] ^ s[2 * x + 40 + h];
    for (let x = 0; x < 5; x++) {
      const a = (x + 1) % 5, b = (x + 4) % 5, lo = C[2 * a], hi = C[2 * a + 1];
      const dlo = C[2 * b] ^ ((lo << 1) | (hi >>> 31)), dhi = C[2 * b + 1] ^ ((hi << 1) | (lo >>> 31));
      for (let y = 0; y < 5; y++) { s[2 * (x + 5 * y)] ^= dlo; s[2 * (x + 5 * y) + 1] ^= dhi; }
    }
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) {          // rho + pi
      const i = x + 5 * y, n = KEC.ROT[i], lo = s[2 * i], hi = s[2 * i + 1]; let nl, nh;
      if (n === 0) { nl = lo; nh = hi; } else if (n < 32) { nl = (lo << n) | (hi >>> (32 - n)); nh = (hi << n) | (lo >>> (32 - n)); }
      else if (n === 32) { nl = hi; nh = lo; } else { const m = n - 32; nl = (hi << m) | (lo >>> (32 - m)); nh = (lo << m) | (hi >>> (32 - m)); }
      const j = y + 5 * ((2 * x + 3 * y) % 5); B[2 * j] = nl; B[2 * j + 1] = nh;
    }
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) for (let h = 0; h < 2; h++)    // chi
      s[2 * (x + 5 * y) + h] = B[2 * (x + 5 * y) + h] ^ (~B[2 * ((x + 1) % 5 + 5 * y) + h] & B[2 * ((x + 2) % 5 + 5 * y) + h]);
    s[0] ^= KEC.RC[2 * r]; s[1] ^= KEC.RC[2 * r + 1];                  // iota
  }
}
function keccak256(msg, domain = 0x01) {   // domain 0x01: original Keccak (Ethereum); 0x06: FIPS 202 SHA3-256
  const rate = 136, s = new Uint32Array(50);
  const padded = new Uint8Array(Math.floor(msg.length / rate + 1) * rate);
  padded.set(msg); padded[msg.length] ^= domain; padded[padded.length - 1] ^= 0x80;
  for (let off = 0; off < padded.length; off += rate) {
    for (let i = 0; i < rate; i++) s[(i >> 2)] ^= padded[off + i] << (8 * (i & 3));   // little-endian lanes
    keccakF(s);
  }
  const out = new Uint8Array(32); for (let i = 0; i < 32; i++) out[i] = (s[i >> 2] >>> (8 * (i & 3))) & 255;
  return out;
}

// ---------------- secp256k1 with BigInt, Jacobian coordinates ----------------
const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;
const GX = 0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798n, GY = 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8n;
const md = a => { const r = a % P; return r >= 0n ? r : r + P; };
function invP(a) { let [r0, r1] = [md(a), P], [s0, s1] = [1n, 0n]; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return md(s0); }
function jDouble([X, Y, Z]) {                         // dbl-2009-l, a = 0
  if (Y === 0n || Z === 0n) return [0n, 1n, 0n];
  const A = md(X * X), B = md(Y * Y), C = md(B * B), D = md(2n * (md((X + B) * (X + B)) - A - C)), E = md(3n * A), F = md(E * E);
  const X3 = md(F - 2n * D); return [X3, md(E * (D - X3) - 8n * C), md(2n * Y * Z)];
}
function jAddAffine(Pj, [x2, y2]) {                   // madd-2007-bl
  const [X1, Y1, Z1] = Pj; if (Z1 === 0n) return [x2, y2, 1n];
  const Z1Z1 = md(Z1 * Z1), U2 = md(x2 * Z1Z1), S2 = md(y2 * Z1 * Z1Z1), Hh = md(U2 - X1), r = md(2n * (S2 - Y1));
  if (Hh === 0n) return r === 0n ? jDouble(Pj) : [0n, 1n, 0n];
  const HH = md(Hh * Hh), I = md(4n * HH), J = md(Hh * I), V = md(X1 * I), X3 = md(r * r - J - 2n * V);
  return [X3, md(r * (V - X3) - 2n * Y1 * J), md(md((Z1 + Hh) * (Z1 + Hh)) - Z1Z1 - HH)];
}
function mulG(k) {                                    // double-and-add, one inversion at the end
  let R = [0n, 1n, 0n];
  for (const bit of k.toString(2)) { R = jDouble(R); if (bit === "1") R = jAddAffine(R, [GX, GY]); }
  const zi = invP(R[2]), zi2 = md(zi * zi); return [md(R[0] * zi2), md(R[1] * zi2 * zi)];
}
const serP = Q => cat(Uint8Array.of(Q[1] & 1n ? 3 : 2), be256(Q[0]));   // compressed public key

// ---------------- BIP-39 ----------------
async function entropyToMnemonic(ent) {
  const cs = (await sha256(ent))[0], ENT = ent.length * 8, CS = ENT / 32;
  let bits = Array.from(ent, b => b.toString(2).padStart(8, "0")).join("") + cs.toString(2).padStart(8, "0").slice(0, CS);
  const idx = []; for (let i = 0; i < bits.length; i += 11) idx.push(parseInt(bits.slice(i, i + 11), 2));
  return idx.map(i => WORDS[i]).join(" ");
}
async function mnemonicCheck(words) {                // returns {ok, entropy, csGiven, csExpected, idx}
  const idx = words.map(w => WIDX.get(w)); if (idx.some(i => i === undefined)) return { ok: false, unknown: words.filter(w => !WIDX.has(w)) };
  const bits = idx.map(i => i.toString(2).padStart(11, "0")).join(""), CS = bits.length / 33, ENT = bits.length - CS;
  if (![12, 15, 18, 21, 24].includes(words.length)) return { ok: false, idx, bad: "length" };
  const ent = Uint8Array.from(bits.slice(0, ENT).match(/.{8}/g), b => parseInt(b, 2));
  const exp = (await sha256(ent))[0].toString(2).padStart(8, "0").slice(0, CS);
  return { ok: exp === bits.slice(ENT), entropy: ent, csGiven: bits.slice(ENT), csExpected: exp, idx, ENT, CS };
}
const mnemonicToSeed = (m, pw) => pbkdf2(utf8(m.normalize("NFKD")), utf8(("mnemonic" + pw).normalize("NFKD")), 2048, 64);
// ---------------- BIP-32 ----------------
async function masterKey(seed) { const I = await hmac512(utf8("Bitcoin seed"), seed); return { k: big(I.slice(0, 32)), c: I.slice(32) }; }
async function ckdPriv(node, i) {
  const data = i >= 0x80000000 ? cat(Uint8Array.of(0), be256(node.k), be32(i)) : cat(serP(mulG(node.k)), be32(i));
  const I = await hmac512(node.c, data), IL = big(I.slice(0, 32));
  if (IL >= N) throw new Error("IL >= n (probability ~2^-127): skip to next index");
  return { k: (IL + node.k) % N, c: I.slice(32), IL };
}
const parsePath = path => path.trim().split("/").slice(1).map(s => (parseInt(s, 10) + (/['h]$/.test(s) ? 0x80000000 : 0)) >>> 0);
// ---------------- address + EIP-55 ----------------
const pubToAddr = Q => hex(keccak256(cat(be256(Q[0]), be256(Q[1]))).slice(12));
function eip55(addrLower) {
  const h = hex(keccak256(utf8(addrLower)));
  return "0x" + Array.from(addrLower, (ch, i) => /[a-f]/.test(ch) && parseInt(h[i], 16) >= 8 ? ch.toUpperCase() : ch).join("");
}

// ---------------- §2 pipeline UI ----------------
const KNOWN = { "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about|m/44'/60'/0'/0/0|": "0x9858EfFD232B4033E47d90003D41EC34EcaEda94",
                "test test test test test test test test test test test junk|m/44'/60'/0'/0/0|": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" };
const stage = (cls, title, rows, extra = "") => `<div class="stage" style="--c:var(--c-${cls})"><h4>${title}</h4><div class="kv">${rows.map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join("")}</div>${extra}</div>`;
async function run() {
  const t0 = performance.now(), out = H.$("#stages");
  const m = H.$("#mn").value.trim().toLowerCase().split(/\s+/).join(" "), pw = H.$("#pw").value, path = H.$("#path").value.trim();
  const chk = await mnemonicCheck(m.split(" "));
  let html = "";
  if (chk.unknown) { out.innerHTML = `<p class="fail">Unknown word(s): ${H.esc(chk.unknown.join(", "))}</p>`; return; }
  html += stage("gen", "1 · Entropy (key generation) and BIP-39 checksum", [
    ["ENT / CS", `${chk.ENT} bits / ${chk.CS} bits`], ["entropy (hex)", hex(chk.entropy)],
    ["checksum in words", chk.csGiven], ["SHA-256(entropy) bits", chk.csExpected + (chk.ok ? ' <span class="pass">✓ valid</span>' : ' <span class="fail">✗ checksum mismatch: not a valid BIP-39 mnemonic</span>')]]);
  html += stage("enc", "2 · Encoding: 11-bit groups → words", [["words", `${chk.idx.length} × 11 bits = ${chk.idx.length * 11} bits`]],
    `<div class="words">${m.split(" ").map((w, i) => `<span><i>${i + 1}.</i> ${w} <i>#${chk.idx[i]}</i></span>`).join("")}</div>`);
  const seed = await mnemonicToSeed(m, pw);
  html += stage("der", "3 · Seed = PBKDF2-HMAC-SHA512(mnemonic, \"mnemonic\"‖passphrase, 2048)", [["seed (512 bits)", hex(seed)]]);
  let node = await masterKey(seed); const lv = [["m (master k)", node.k.toString(16).padStart(64, "0")], ["m chain code", hex(node.c)]];
  const idxs = parsePath(path); let pathSoFar = "m";
  for (const i of idxs) {
    node = await ckdPriv(node, i); pathSoFar += "/" + (i >= 0x80000000 ? (i - 0x80000000) + "'" : i);
    lv.push([pathSoFar, `${node.k.toString(16).padStart(64, "0")} <span class="muted">(${i >= 0x80000000 ? "hardened" : "normal"})</span>`]);
  }
  html += stage("der", "4 · BIP-32 / BIP-44 derivation (HMAC-SHA512 tree)", lv);
  const Q = mulG(node.k), xy = cat(be256(Q[0]), be256(Q[1]));
  html += stage("pk", "5 · secp256k1: public key Q = kG", [["private key", node.k.toString(16).padStart(64, "0")], ["Q uncompressed", "04" + hex(xy)], ["Q compressed", hex(serP(Q))]]);
  const kh = keccak256(xy), al = hex(kh.slice(12));
  html += stage("hash", "6 · Keccak-256(x‖y) → last 20 bytes", [["Keccak-256", `<span class="muted">${hex(kh.slice(0, 12))}</span>${hex(kh.slice(12))}`], ["address (lower)", "0x" + al]]);
  const cs = eip55(al), kn = KNOWN[`${m}|${path}|${pw}`];
  html += stage("chk", "7 · EIP-55 checksum address", [["Keccak-256(addr ASCII)", hex(keccak256(utf8(al)))], ["checksummed", `<b style="font-family:var(--mono);color:var(--text-primary);font-size:.95rem">${cs}</b>`],
    ...(kn ? [["published vector", kn + (kn === cs ? ' <span class="pass">✓ match</span>' : ' <span class="fail">✗ mismatch</span>')]] : [])]);
  out.innerHTML = html;
  // first addresses along m/44'/60'/0'/0/i
  const base = await ckdPriv(await ckdPriv(await ckdPriv(await ckdPriv(await masterKey(seed), 0x8000002c), 0x8000003c), 0x80000000), 0);
  const rows = [];
  for (let i = 0; i < 5; i++) { const ch = await ckdPriv(base, i); rows.push([`m/44'/60'/0'/0/${i}`, eip55(pubToAddr(mulG(ch.k)))]); }
  H.table("#accts", ["path", "address"], rows, { leftCols: [0, 1] });
  H.$("#runInfo").textContent = `done in ${H.fmt(performance.now() - t0, 0)} ms`;
}
async function randomMnemonic(words) { return entropyToMnemonic(crypto.getRandomValues(new Uint8Array(words === 12 ? 16 : 32))); }
H.$("#run").onclick = run;
H.$("#tv1").onclick = () => { H.$("#mn").value = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"; H.$("#pw").value = ""; run(); };
H.$("#tv2").onclick = () => { H.$("#mn").value = "test test test test test test test test test test test junk"; H.$("#pw").value = ""; run(); };
H.$("#rnd12").onclick = async () => { H.$("#mn").value = await randomMnemonic(12); run(); };
H.$("#rnd24").onclick = async () => { H.$("#mn").value = await randomMnemonic(24); run(); };

// ---------------- §5 Keccak vs SHA-3 vectors ----------------
async function selfTest() {
  const rows = [], T = (name, got, exp) => rows.push([name, got, got === exp ? '<span class="pass">✓ official vector</span>' : '<span class="fail">✗ expected ' + exp + "</span>"]);
  T('Keccak-256("")  domain 0x01', hex(keccak256(new Uint8Array(0), 0x01)), "c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470");
  T('SHA3-256("")    domain 0x06', hex(keccak256(new Uint8Array(0), 0x06)), "a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a");
  T('Keccak-256("abc")', hex(keccak256(utf8("abc"), 0x01)), "4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45");
  T('SHA3-256("abc")', hex(keccak256(utf8("abc"), 0x06)), "3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532");
  T("SHA-256(\"abc\")  (WebCrypto)", hex(await sha256(utf8("abc"))), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  T("BIP-39 seed (abandon…about, TREZOR)", hex(await mnemonicToSeed("abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about", "TREZOR")).slice(0, 32) + "…", "c55257c360c07c72029aebc1b53c05ed…");
  T("EIP-55 (EIP test vector)", eip55("5aaeb6053f3e94c9b9a09f33669435e7ef1beaed"), "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed");
  T("EIP-55 (EIP test vector)", eip55("fb6916095ca1df60bb79ce92ce3ea74c37c5d359"), "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359");
  T("secp256k1 2G, x", mulG(2n)[0].toString(16), "c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5");
  H.table("#kvs", ["computation", "output", "check"], rows, { leftCols: [0] });
}

// ---------------- §6 experiments ----------------
async function experiments() {
  const info = H.$("#expInfo"), t0 = performance.now(), say = s => { info.textContent = s; return new Promise(r => setTimeout(r, 0)); };
  // E1: word positions
  await say("E1: generating mnemonics…");
  const M = 2000, pos = Array.from({ length: 12 }, () => new Array(32).fill(0));
  for (let t = 0; t < M; t++) { const ws = (await randomMnemonic(12)).split(" "); ws.forEach((w, i) => pos[i][WIDX.get(w) >> 6]++); }
  const chis = pos.map(c => H.chi2test(c, new Array(32).fill(M / 32)));
  H.chart("#e1", { title: `χ² uniformity p-value of the word index, by position (${M} random 12-word mnemonics, 32 bins of 64 words)`, height: 240, categories: chis.map((_, i) => i === 11 ? "12 (checksum)" : String(i + 1)),
    series: [{ name: "p-value", type: "bar", data: chis.map(c => c.p), color: "var(--c-gen)" }], y: { label: "p-value", min: 0, max: 1 }, hlines: [{ v: 0.05, label: "α = 0.05" }] });
  H.$("#e1t").innerHTML = `Positions 1–11 encode only entropy. Position 12 mixes 7 entropy bits with 4 SHA-256 checksum bits. Under uniformity p-values are themselves uniform on [0,1], so about 1 in 20 falls below 0.05 by chance. Smallest p-value: ${H.p(Math.min(...chis.map(c => c.p)))}. The checksum word is marginally as uniform as the others, because the SHA-256 bits are indistinguishable from random. The checksum constrains the last word <em>conditionally</em> on the other 11 words: only 128 of the 2048 words are valid there. That is a constraint on the joint distribution, which a marginal test cannot see.`;
  // E2: checksum detection
  await say("E2: checksum detection…");
  const tests = [];
  for (const L of [12, 24]) {
    const T = L === 12 ? 16000 : 40000; let validRandom = 0, subst = 0, substValid = 0;
    for (let t = 0; t < T; t++) {
      const ws = Array.from({ length: L }, () => WORDS[crypto.getRandomValues(new Uint16Array(1))[0] & 2047]);
      if ((await mnemonicCheck(ws)).ok) validRandom++;
    }
    for (let t = 0; t < 4000; t++) {
      const ws = (await randomMnemonic(L)).split(" "), j = Math.floor(Math.random() * L); let w; do { w = WORDS[crypto.getRandomValues(new Uint16Array(1))[0] & 2047]; } while (w === ws[j]);
      ws[j] = w; subst++; if ((await mnemonicCheck(ws)).ok) substValid++;
    }
    const CS = L / 3, pr = validRandom / T, se = Math.sqrt(pr * (1 - pr) / T);
    tests.push([`${L} words (CS = ${CS} bits)`, `${validRandom}/${T} = ${H.fmt(pr * 100, 3)}% ± ${H.fmt(196 * se, 2)}%`, `${H.fmt(100 / 2 ** CS, 3)}%`, `${substValid}/${subst} = ${H.fmt(100 * substValid / subst, 3)}%`]);
  }
  H.table("#e2", ["mnemonic length", "random word sequences that pass (95% CI)", "theory 2^−CS", "single-word substitutions undetected"], tests, { leftCols: [0] });
  H.$("#e2t").innerHTML = `The checksum behaves exactly like a random \\(\\mathrm{CS}\\)-bit tag. A random corruption passes with probability \\(2^{-\\mathrm{CS}}\\), whether it is a completely random sequence or a single substituted word. The 12-word checksum misses about 1 in 16 single-word typos. Detection is probabilistic and weak, which is acceptable because the checksum guards against accidents, not attackers.`;
  // E3: BIP-32 siblings
  await say("E3: deriving 256 sibling keys…");
  const seed = await mnemonicToSeed("abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about", "");
  const base = await ckdPriv(await ckdPriv(await ckdPriv(await ckdPriv(await masterKey(seed), 0x8000002c), 0x8000003c), 0x80000000), 0);
  const parentPub = serP(mulG(base.k)), kids = [];
  for (let i = 0; i < 256; i++) { const I = await hmac512(base.c, cat(parentPub, be32(i))); kids.push(be256((big(I.slice(0, 32)) + base.k) % N)); }
  const ones = new Array(256).fill(0); kids.forEach(k => { for (let b = 0; b < 256; b++) ones[b] += (k[b >> 3] >> (7 - (b & 7))) & 1; });
  H.chart("#e3a", { title: "Fraction of 1-bits per bit position (256 sibling private keys)", height: 240, series: [{ name: "P(bit=1)", type: "line", data: ones.map((c, b) => [b, c / 256]), color: "var(--c-der)", width: 1.5 }],
    x: { label: "bit position (0 = MSB)", min: 0, max: 255 }, y: { label: "fraction of ones", min: 0.2, max: 0.8 }, hlines: [{ v: 0.5 }, { v: 0.5 + 1.96 * Math.sqrt(0.25 / 256), label: "95% band" }, { v: 0.5 - 1.96 * Math.sqrt(0.25 / 256) }] });
  const hd = []; for (let i = 1; i < 256; i++) hd.push(popcnt(xorb(kids[i], kids[i - 1])));
  const hh = H.hist(hd, 32, 96, 160), binom = d => Math.exp(H.logFact(256) - H.logFact(d) - H.logFact(256 - d) - 256 * Math.LN2);
  H.chart("#e3b", { title: "Hamming distance between consecutive siblings k_i, k_{i+1}", height: 240, series: [{ name: "observed", type: "hist", data: hh.bins.map(b => [b[0], b[1], b[2] / hd.length / hh.w]), color: "var(--c-der)" },
    { name: "Binomial(256, ½)", type: "line", data: Array.from({ length: 65 }, (_, j) => [96 + j, binom(96 + j)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "bits differing" }, y: { label: "density" } });
  const out = ones.filter(c => Math.abs(c / 256 - 0.5) > 1.96 * Math.sqrt(0.25 / 256)).length;
  const msbOnes = ones[0] / 256;
  H.$("#e3t").innerHTML = `Bit positions outside the 95% band: ${out}/256 (about 13 expected by chance). Mean Hamming distance between consecutive siblings: ${H.fmt(H.mean(hd), 2)} (theory 128, SD 8); KS test against the normal approximation N(128, 8²): p = ${H.p(H.ks(hd, x => H.normCdf((x + 0.5 - 128) / 8)).p)}. Consecutive indices \\(i, i+1\\) differ in one input bit, yet the keys look independent. This is the PRF property of HMAC-SHA512. The most significant bit (fraction ${H.fmt(msbOnes, 3)}) is not biased in any measurable way, because \\(n\\) is within \\(2^{-127}\\) of \\(2^{256}\\). Compare the toy curve of HW 1.1, where \\(p = 17\\) produced a strong top-bit bias.`;
  // E4: avalanche
  await say("E4: avalanche of three hash functions…");
  const A = 300, dK = [], dS3 = [], dS2 = [];
  for (let t = 0; t < A; t++) {
    const msg = crypto.getRandomValues(new Uint8Array(32)), b = Math.floor(Math.random() * 256), m2 = msg.slice(); m2[b >> 3] ^= 1 << (b & 7);
    dK.push(popcnt(xorb(keccak256(msg), keccak256(m2)))); dS3.push(popcnt(xorb(keccak256(msg, 6), keccak256(m2, 6)))); dS2.push(popcnt(xorb(await sha256(msg), await sha256(m2))));
  }
  const hk = (arr) => H.hist(arr, 20, 98, 158).bins.map(b => [(b[0] + b[1]) / 2, b[2] / arr.length / 3]);
  H.chart("#e4", { title: `Output bits flipped by a 1-bit input change (${A} random 32-byte messages per function)`, height: 260,
    series: [{ name: "Keccak-256", type: "line", data: hk(dK), color: "var(--c-hash)" }, { name: "SHA3-256", type: "line", data: hk(dS3), color: "var(--c-pk)" }, { name: "SHA-256", type: "line", data: hk(dS2), color: "var(--c-gen)" },
      { name: "Binomial(256, ½)", type: "line", data: Array.from({ length: 61 }, (_, j) => [98 + j, binom(98 + j)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }],
    x: { label: "bits flipped (of 256)" }, y: { label: "density" } });
  H.$("#e4t").innerHTML = `Means: Keccak-256 ${H.fmt(H.mean(dK), 2)}, SHA3-256 ${H.fmt(H.mean(dS3), 2)}, SHA-256 ${H.fmt(H.mean(dS2), 2)}; standard deviations ${H.fmt(H.sd(dK), 2)}, ${H.fmt(H.sd(dS3), 2)}, ${H.fmt(H.sd(dS2), 2)} (theory 128 and 8). All three are statistically indistinguishable from an ideal random function on this test. The test cannot tell Merkle–Damgård from a sponge, or Keccak from SHA-3: their differences (length extension, domain separation) are structural and invisible to output statistics.`;
  // E5: prefix balance + EIP-55 letters + typo detection
  await say("E5: addresses and EIP-55…");
  const R = 3000; let prefix3 = 0; const Ls = [];
  for (let t = 0; t < 200; t++) { const k = big(crypto.getRandomValues(new Uint8Array(32))) % (N - 1n) + 1n; if (mulG(k)[1] & 1n) prefix3++; }
  let undetected = 0, trials = 0;
  for (let t = 0; t < R; t++) {
    const a = hex(crypto.getRandomValues(new Uint8Array(20))), c = eip55(a); Ls.push((a.match(/[a-f]/g) || []).length);
    const j = 2 + Math.floor(Math.random() * 40); let ch; do { ch = "0123456789abcdef"[Math.floor(Math.random() * 16)]; } while (ch === c[j].toLowerCase());
    if (/[a-f]/.test(ch) && Math.random() < 0.5) ch = ch.toUpperCase();
    const typo = c.slice(0, j) + ch + c.slice(j + 1); trials++;
    if (eip55(typo.slice(2).toLowerCase()) === typo) undetected++;
  }
  const lh = Array.from({ length: 41 }, (_, l) => [l - 0.5, l + 0.5, Ls.filter(v => v === l).length / R]);
  const bl = l => Math.exp(H.logFact(40) - H.logFact(l) - H.logFact(40 - l) + l * Math.log(6 / 16) + (40 - l) * Math.log(10 / 16));
  H.chart("#e5a", { title: `Check bits per address (letters a–f among 40 hex digits), ${R} random addresses`, height: 240, series: [{ name: "observed", type: "hist", data: lh, color: "var(--c-chk)" }, { name: "Binomial(40, 3/8)", type: "line", data: Array.from({ length: 41 }, (_, l) => [l, bl(l)]), color: "var(--text-primary)", dash: "5 4", width: 1.5 }], x: { label: "number of letters L", min: 0, max: 32 }, y: { label: "relative frequency" } });
  const pass = l => 2 ** -l;
  H.chart("#e5b", { title: "Probability that a corrupted address passes EIP-55, by number of letters", height: 240, series: [{ name: "2^−L", type: "line", data: Array.from({ length: 31 }, (_, l) => [l, pass(l)]), color: "var(--c-chk)" }], x: { label: "number of letters L" }, y: { label: "pass probability", min: 0, max: 1 } });
  const theo = (1 - 3 / 16) ** 40;
  H.$("#e5t").innerHTML = `Compressed-key prefix 03 (odd \\(y\\)) in ${prefix3}/200 random keys (theory 50%). Mean number of letters ${H.fmt(H.mean(Ls), 2)} (theory 15). Single-character typos that still passed EIP-55: ${undetected}/${trials}. Theory: \\(\\mathbb{E}[2^{-L}] = (13/16)^{40} = ${H.fmt(theo * 100, 4)}\\%\\), i.e. about ${H.fmt(theo * trials, 2)} expected among ${trials} trials. Simulation can only bound such a small probability (a 95% upper bound with 0 events is about \\(3/${trials}\\)), so the exact formula is the reliable answer here. The right panel shows the weakness: an address with only 5 letters lets a typo through with probability 1/32.`;
  // E6: xpub leak
  await say("E6: parent-key recovery…");
  const leakI = 7, Ih = await hmac512(base.c, cat(parentPub, be32(leakI))), IL = big(Ih.slice(0, 32)), kChild = (IL + base.k) % N;
  const recovered = ((kChild - IL) % N + N) % N;
  H.$("#e6").innerHTML = `<p>Attacker knows the <b>xpub</b> of node m/44'/60'/0'/0 (public key <code>${hex(parentPub).slice(0, 20)}…</code> and chain code <code>${hex(base.c).slice(0, 20)}…</code>), which watch-only wallets routinely share, plus <b>one leaked child private key</b> at index ${leakI}.</p>
  <div class="kv"><b>I_L = HMAC(c, P‖i)_L</b><span>${IL.toString(16).padStart(64, "0")} <span class="muted">(computable from public data)</span></span>
  <b>leaked k_child</b><span>${kChild.toString(16).padStart(64, "0")}</span>
  <b>k_parent = k_child − I_L mod n</b><span>${recovered.toString(16).padStart(64, "0")}</span>
  <b>true k_parent</b><span>${base.k.toString(16).padStart(64, "0")} ${recovered === base.k ? '<span class="fail">recovered</span>' : ""}</span></div>
  <p>With the parent key the attacker derives <em>every</em> sibling, i.e. every address of the account. Hardened derivation feeds the <em>private</em> parent key into the HMAC, so \\(I_L\\) cannot be computed from public data. This is why BIP-44 hardens the purpose, coin and account levels.</p>`;
  await say(`done in ${H.fmt((performance.now() - t0) / 1000, 1)} s`);
  if (window.__mathOK) for (const id of ["e1t", "e2t", "e3t", "e4t", "e5t", "e6"]) renderMathInElement(document.getElementById(id), { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
}
H.$("#expBtn").onclick = experiments;
H.themeToggle();
selfTest().then(run).then(experiments);
