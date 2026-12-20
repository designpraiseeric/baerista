/* Mae Way splash art, lines, skin tones and icon library. Ported from the Mae Way prototype (20 Dec 2026).
 * Every picture is 120×120, drawn in the Phase palette; hands use var(--skin) / var(--skin2). */
(function () {
"use strict";
const TONES=[
  {id:"phase",name:"Phase lilac",a:"#c4a8ff",b:"#9a78f0"},
  {id:"t1",name:"Light",a:"#f6d5bf",b:"#dcae92"},
  {id:"t2",name:"Medium-light",a:"#e2ad85",b:"#c48a62"},
  {id:"t3",name:"Medium",a:"#bf8355",b:"#9c6538"},
  {id:"t4",name:"Medium-dark",a:"#8f5a37",b:"#704226"},
  {id:"t5",name:"Dark",a:"#5c3a25",b:"#432817"}];
const SK="var(--skin)",SK2="var(--skin2)",W="#f4f0ff",N="#1a0d3e",V="#6403ee",L="#a57bff",A="#ffa800",Q="#03eed8",M="#d903ee",S="#eed903",G="#03ee63";
const shadow=(w=30,y=108)=>`<ellipse class="sh" cx="60" cy="${y}" rx="${w}" ry="4" fill="#000" opacity=".3"/>`;
var MARK="";
const ART={
globe:()=>`${shadow(28)}
<g class="a-pop"><defs><clipPath id="gc"><circle cx="60" cy="62" r="36"/></clipPath></defs>
<circle cx="60" cy="62" r="36" fill="${V}"/>
<g clip-path="url(#gc)"><g class="a-spin">
${[0,92].map(o=>`<path transform="translate(${o} 0)" d="M14 40c10-8 22-6 26 2s-2 14 6 20 4 16-6 18-14-6-20-12-14-20-6-28zM58 30c8-4 18 0 20 8s-6 10-2 16 12 4 14 12-8 16-16 12-6-12-14-14-12-4-12-14 4-18 10-20zM84 76c6-2 12 4 10 10s-10 8-14 4 0-12 4-14z" fill="${Q}"/>`).join("")}
</g></g>
<circle cx="60" cy="62" r="36" fill="none" stroke="${W}" stroke-opacity=".25" stroke-width="2"/>
<path d="M36 44a30 30 0 0 1 22-14" fill="none" stroke="${W}" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></g>
<circle class="a-ripple" cx="70" cy="66" r="6" fill="none" stroke="${A}" stroke-width="2.5"/>
<g class="a-pin"><path d="M70 66c-1-8-11-13-11-23a11 11 0 0 1 22 0c0 10-10 15-11 23z" fill="${A}"/><circle cx="70" cy="43" r="4.5" fill="${N}"/></g>`,

fist:()=>`${shadow(22)}
<g class="a-spark" stroke="${A}" stroke-width="4" stroke-linecap="round">${[-70,-35,0,35,70].map(r=>`<path transform="rotate(${r} 60 50)" d="M60 14v-8"/>`).join("")}</g>
<g class="a-pump">
<path d="M47 82h26v28H47z" fill="${SK2}"/>
<rect x="36" y="40" width="48" height="46" rx="14" fill="${SK}"/>
${[0,1,2,3].map(i=>`<rect x="${37+i*11.5}" y="33" width="11" height="24" rx="5.5" fill="${SK}" stroke="${SK2}" stroke-width="1.6"/>`).join("")}
<rect x="33" y="58" width="34" height="13" rx="6.5" fill="${SK}" stroke="${SK2}" stroke-width="1.6"/>
<path d="M44 80h30" stroke="${SK2}" stroke-width="1.6" stroke-linecap="round"/></g>`,

trophy:()=>`${shadow(26)}
<g class="a-drop">
<path d="M38 36c-14 0-14 22 4 22M82 36c14 0 14 22-4 22" fill="none" stroke="${A}" stroke-width="6" stroke-linecap="round"/>
<path d="M36 26h48v16c0 18-11 30-24 30S36 60 36 42z" fill="${A}"/>
<defs><clipPath id="cupc"><path d="M36 26h48v16c0 18-11 30-24 30S36 60 36 42z"/></clipPath></defs>
<g clip-path="url(#cupc)"><rect class="a-shine" x="20" y="10" width="12" height="80" fill="${W}" opacity=".55" transform="skewX(-20)"/></g>
<path d="M60 36l3 6 6.5 1-4.7 4.6 1.1 6.4-5.9-3.1-5.9 3.1 1.1-6.4-4.7-4.6 6.5-1z" fill="${W}"/>
<rect x="55" y="70" width="10" height="14" fill="#d98a00"/>
<rect x="42" y="84" width="36" height="9" rx="3" fill="${L}"/>
<rect x="38" y="93" width="44" height="11" rx="3" fill="${V}"/></g>`,

salute:()=>`${shadow(26)}
<g class="a-nod">
<circle cx="56" cy="68" r="28" fill="${SK}"/>
<ellipse cx="47" cy="68" rx="3" ry="4" fill="${N}"/><ellipse cx="64" cy="68" rx="3" ry="4" fill="${N}"/>
<path d="M47 80q9 7 18 0" fill="none" stroke="${N}" stroke-width="3" stroke-linecap="round"/>
<path d="M26 52c2-18 18-26 32-26s28 6 30 22z" fill="${W}"/>
<rect x="24" y="48" width="66" height="8" rx="3" fill="${N}"/>
<path d="M22 56h50c-6 6-36 8-50 0z" fill="${N}"/>
<circle cx="57" cy="40" r="6" fill="${A}"/><path d="M57 36v8M54 41h6" stroke="${N}" stroke-width="1.6" stroke-linecap="round"/></g>
<g class="a-salute"><g transform="translate(9 6)">
<rect x="70" y="58" width="13" height="40" rx="6.5" fill="${SK2}"/>
<g transform="rotate(-28 78 52)"><rect x="70" y="30" width="18" height="32" rx="7" fill="${SK}"/>
${[0,1,2].map(i=>`<path d="M${74+i*4.6} 33v14" stroke="${SK2}" stroke-width="1.4" stroke-linecap="round"/>`).join("")}</g></g></g>`,

brain:()=>`${shadow(28)}
<g class="a-zap" fill="${G}"><path d="M16 46l10-4-4 10 9-3-13 15 4-11-8 2z"/><path d="M104 46l-10-4 4 10-9-3 13 15-4-11 8 2z"/></g>
<g class="a-hair" fill="none" stroke="${W}" stroke-width="3.4" stroke-linecap="round">
<path d="M36 40c-8-6-6-16 0-18M46 30c-4-10 2-18 8-18M60 28c0-10 6-16 12-14M74 30c4-10 12-12 16-8M84 40c8-4 14 0 14 6M30 52c-8 0-12-6-10-12"/></g>
<g class="a-think">
<path d="M60 34c-6-8-20-8-26 0-10 0-16 10-12 20-6 8-2 20 8 22 2 10 14 14 22 8 4 4 12 4 16 0 8 6 20 2 22-8 10-2 14-14 8-22 4-10-2-20-12-20-6-8-20-8-26 0z" fill="#e7a6ff"/>
<path d="M60 36v54M38 48c6 0 8 6 6 10M34 66c8-2 12 4 10 10M82 48c-6 0-8 6-6 10M86 66c-8-2-12 4-10 10M48 86c0-6 6-8 8-6M72 86c0-6-6-8-8-6M48 40c2 4 0 8-4 8M72 40c-2 4 0 8 4 8" fill="none" stroke="${M}" stroke-width="2.6" stroke-linecap="round"/></g>`,

brew:()=>`${shadow(34,104)}
<g class="a-steam" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".7">
<path d="M46 52c-6-6 6-10 0-18"/><path d="M60 50c-6-6 6-10 0-18"/><path d="M74 52c-6-6 6-10 0-18"/></g>
<svg class="a-unfurl" x="44" y="2" width="32" height="38" viewBox="14 18 220 264"><g fill="${A}" color="${A}">${MARK}</g></svg>
<ellipse cx="60" cy="100" rx="38" ry="7" fill="${L}"/>
<path d="M88 66c14 0 14 20-2 20" fill="none" stroke="${V}" stroke-width="7" stroke-linecap="round"/>
<path d="M32 60h56v8c0 18-12 30-28 30S32 86 32 68z" fill="${V}"/>
<ellipse cx="60" cy="60" rx="28" ry="5" fill="#5b2a0e"/>
<path d="M40 70c1 10 6 17 12 20" fill="none" stroke="${W}" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>`,

keys:()=>`<path d="M10 74h100" stroke="${L}" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>
<path class="a-curve" d="M24 74C44 74 44 34 60 34S76 74 96 74" pathLength="1" fill="none" stroke="${A}" stroke-width="2.5" stroke-dasharray="1" stroke-linecap="round"/>
<g class="a-k1"><rect x="16" y="66" width="16" height="16" rx="2" transform="rotate(45 24 74)" fill="${L}"/></g>
<g class="a-k2"><rect x="49" y="23" width="22" height="22" rx="3" transform="rotate(45 60 34)" fill="${A}"/></g>
<g class="a-k3"><rect x="88" y="66" width="16" height="16" rx="2" transform="rotate(45 96 74)" fill="${L}"/></g>
${shadow(40,100)}`,

shades:()=>`${shadow(28)}
<circle cx="60" cy="60" r="36" fill="${S}"/>
<ellipse cx="48" cy="56" rx="3.5" ry="5" fill="${N}"/><ellipse cx="72" cy="56" rx="3.5" ry="5" fill="${N}"/>
<path d="M44 76q14 10 30-2" fill="none" stroke="${N}" stroke-width="3.6" stroke-linecap="round"/>
<g class="a-shades">
<path d="M26 50h68" stroke="${N}" stroke-width="4" stroke-linecap="round"/>
<path d="M30 50h24c0 12-4 16-12 16s-12-6-12-16zM66 50h24c0 10-4 16-12 16s-12-4-12-16z" fill="${N}"/>
<path d="M36 54l6-3M72 54l6-3" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/></g>`,

crown:()=>`${shadow(30)}
<g class="a-bounce">
<path d="M28 84L22 42l20 18 18-28 18 28 20-18-6 42z" fill="${A}"/>
<circle cx="22" cy="40" r="5" fill="${A}"/><circle cx="60" cy="30" r="5.5" fill="${A}"/><circle cx="98" cy="40" r="5" fill="${A}"/>
<rect x="27" y="82" width="66" height="14" rx="4" fill="#e08c00"/>
<circle cx="44" cy="89" r="4" fill="${M}"/><circle cx="60" cy="89" r="5" fill="${Q}"/><circle cx="76" cy="89" r="4" fill="${M}"/>
<path d="M40 70l6-10" stroke="${W}" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></g>`,

cook:()=>`${shadow(34,108)}
<g class="a-flame"><path d="M30 104c-4-8 2-14 6-18 0 6 4 8 6 6-2-6 2-12 8-14-2 6 2 10 6 12 2-4 2-6 0-10 8 6 10 16 6 24z" fill="${M}"/><path d="M58 104c-4-8 2-14 6-18 0 6 4 8 6 6-2-6 2-12 8-14-2 6 2 10 6 12 2-4 2-6 0-10 8 6 10 16 6 24z" fill="${A}"/></g>
<g class="a-toss"><g transform="rotate(45 52 40)"><rect x="44" y="32" width="16" height="16" rx="2.5" fill="${A}"/></g></g>
<g class="a-pan"><path d="M78 70l34-12" stroke="#3b1a8a" stroke-width="8" stroke-linecap="round"/><path d="M78 70l34-12" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".6"/>
<path d="M14 66h68c0 12-10 20-34 20S14 78 14 66z" fill="${V}"/><ellipse cx="48" cy="66" rx="34" ry="6" fill="${L}"/><ellipse cx="48" cy="66" rx="28" ry="4" fill="#2a1170"/></g>
<g class="a-twinkle" fill="${W}"><path d="M86 26l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M24 34l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>`,

palette:()=>`${shadow(34)}
<g class="a-tilt">
<path d="M60 22c26 0 44 16 44 36 0 14-10 18-20 16-8-2-12 4-8 12 4 10-6 18-18 18-24 0-42-18-42-42s20-40 44-40z" fill="${W}"/>
<circle cx="66" cy="82" r="7" fill="#1a0d3e" opacity=".85"/>
${[[38,46,V],[56,34,M],[78,38,A],[90,56,G],[34,66,Q],[48,84,S]].map(([x,y,c],i)=>`<circle class="a-dab" style="animation-delay:${.15+i*.1}s" cx="${x}" cy="${y}" r="8" fill="${c}"/>`).join("")}</g>
<g class="a-brush"><rect x="84" y="62" width="8" height="42" rx="4" transform="rotate(32 88 83)" fill="${N}" stroke="${L}" stroke-width="1.5"/><path d="M96 58l-8 10 4 4z" fill="${M}" transform="rotate(32 92 64)"/></g>`,

masks:()=>`${shadow(34)}
<g transform="rotate(-12 42 58)"><g class="a-flip1">
<path d="M22 32h40v20c0 20-10 32-20 32S22 72 22 52z" fill="${S}"/>
<path d="M30 46q5-5 10 0M44 46q5-5 10 0" fill="none" stroke="${N}" stroke-width="3.2" stroke-linecap="round"/>
<path d="M32 60q10 12 20 0z" fill="${N}"/></g></g>
<g transform="rotate(12 78 62)"><g class="a-flip2">
<path d="M58 36h40v20c0 20-10 32-20 32S58 76 58 56z" fill="${L}"/>
<path d="M66 50q5 5 10 0M80 50q5 5 10 0" fill="none" stroke="${N}" stroke-width="3.2" stroke-linecap="round"/>
<path d="M68 72q10-10 20 0z" fill="${N}"/><path d="M71 56v6" stroke="${Q}" stroke-width="3" stroke-linecap="round"/></g></g>`,

ufo:()=>`${shadow(30,110)}
<path class="a-beam" d="M48 50h24l18 56H30z" fill="${Q}" opacity=".3"/>
<g class="a-lift"><path d="M50 82h16l6 6v18H50z" fill="${W}"/><path d="M66 82v6h6" fill="none" stroke="${L}" stroke-width="1.5"/>
<text x="53" y="100" font-family="Google Sans Code,monospace" font-size="7.5" font-weight="700" fill="${V}">JSX</text></g>
<g class="a-hover">
<path d="M40 40a20 18 0 0 1 40 0z" fill="${Q}" opacity=".85"/>
<path d="M46 34c2-6 6-9 12-10" fill="none" stroke="${W}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
<ellipse cx="60" cy="44" rx="40" ry="11" fill="${V}"/><ellipse cx="60" cy="41" rx="34" ry="6" fill="${L}"/>
<circle class="a-blink" cx="36" cy="46" r="3" fill="${A}"/><circle class="a-blink b2" cx="60" cy="50" r="3" fill="${G}"/><circle class="a-blink b3" cx="84" cy="46" r="3" fill="${M}"/></g>`,

write:()=>`${shadow(36,106)}
<path d="M22 34l78-6 4 68-78 6z" fill="${W}"/>
<path d="M30 52l64-5M31 68l40-3" stroke="${L}" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
<path class="a-ink" d="M32 86c6-8 10-8 12 0s6 4 10-4 8-6 10 2 6 2 10-6" pathLength="1" fill="none" stroke="${V}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1"/>
<g class="a-pen">
<path d="M78 74l-6 12 10-8z" fill="${N}"/><rect x="77" y="38" width="8" height="40" rx="3" transform="rotate(28 81 58)" fill="${A}"/>
<path d="M96 104l6-30h18v30z" fill="${SK2}"/>
<rect x="82" y="50" width="30" height="34" rx="12" fill="${SK}"/>
<rect x="76" y="56" width="22" height="10" rx="5" fill="${SK}" stroke="${SK2}" stroke-width="1.6"/>
<rect x="80" y="66" width="20" height="10" rx="5" fill="${SK}" stroke="${SK2}" stroke-width="1.6"/></g>`,

bell:()=>`${shadow(36,104)}
<g class="a-ding-l" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round"><path d="M20 50q-6 10 0 20M12 44q-10 16 0 32"/></g>
<g class="a-ding-r" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round"><path d="M100 50q6 10 0 20M108 44q10 16 0 32"/></g>
<g class="a-ring"><rect x="56" y="30" width="8" height="10" rx="2" fill="#d98a00"/><rect x="50" y="26" width="20" height="6" rx="3" fill="${A}"/>
<path d="M28 88a32 32 0 0 1 64 0z" fill="${A}"/><path d="M40 72a22 22 0 0 1 14-20" fill="none" stroke="${W}" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/></g>
<rect x="20" y="88" width="80" height="12" rx="4" fill="${L}"/>`,

wave:()=>`${shadow(24)}
<g class="a-lines" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M92 22q8 4 10 14M98 14q12 6 14 22"/><path d="M28 22q-8 4-10 14"/></g>
<g class="a-wave">
<path d="M48 110l2-20h22l2 20z" fill="${SK2}"/>
${[[38,30,36],[50,22,42],[62,24,40],[74,32,32]].map(([x,y,h])=>`<rect x="${x}" y="${y}" width="11" height="${h}" rx="5.5" fill="${SK}" stroke="${SK2}" stroke-width="1.6"/>`).join("")}
<rect x="38" y="50" width="47" height="44" rx="16" fill="${SK}"/>
<rect x="24" y="56" width="11" height="32" rx="5.5" transform="rotate(-38 30 82)" fill="${SK}" stroke="${SK2}" stroke-width="1.6"/></g>`,

tiger:()=>`${shadow(30)}
<circle cx="32" cy="34" r="12" fill="${A}"/><circle cx="88" cy="34" r="12" fill="${A}"/><circle cx="32" cy="34" r="6" fill="${W}"/><circle cx="88" cy="34" r="6" fill="${W}"/>
<ellipse cx="60" cy="62" rx="38" ry="36" fill="${A}"/>
<path d="M60 28v10M50 30l3 8M70 30l-3 8M24 56l12 2M24 66l12-1M96 56l-12 2M96 66l-12-1" stroke="${N}" stroke-width="3.6" stroke-linecap="round"/>
<ellipse cx="60" cy="82" rx="20" ry="14" fill="${W}"/>
<path d="M54 74h12l-6 7z" fill="${N}"/><path d="M60 81v4M54 88q6 4 12 0" fill="none" stroke="${N}" stroke-width="2.4" stroke-linecap="round"/>
<g class="a-squint"><path d="M38 58q8-8 16 0q-8 6-16 0z" fill="${G}"/><path d="M66 58q8-8 16 0q-8 6-16 0z" fill="${G}"/>
<ellipse cx="46" cy="58" rx="2" ry="4" fill="${N}"/><ellipse cx="74" cy="58" rx="2" ry="4" fill="${N}"/></g>
<path class="a-glint" d="M86 46l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${W}"/>`,

dance:()=>`${shadow(18,110)}
<g class="a-notes" fill="${A}"><path d="M20 30v14a4 4 0 1 1-2-3V30l10-2v4z"/><path d="M98 22v12a4 4 0 1 1-2-3V24l8-2v4z"/></g>
<g class="a-sway">
<path d="M56 86l-6 22M64 86l8 20" stroke="${SK2}" stroke-width="6" stroke-linecap="round"/>
<path class="a-skirt" d="M52 50h16l14 38H38z" fill="${M}"/>
<path d="M52 50h16l2 14H50z" fill="${V}"/>
<g class="a-arm1"><path d="M54 52L38 36L32 22" fill="none" stroke="${SK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
<g class="a-arm2"><path d="M66 52l16 6 12-4" fill="none" stroke="${SK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
<circle cx="60" cy="36" r="10" fill="${SK}"/>
<path d="M50 34c0-8 6-12 12-11 6 0 9 4 9 8-6-4-14-2-21 3z" fill="${N}"/><circle cx="70" cy="26" r="5" fill="${N}"/></g>`
};

var CSS=`
.emo *,.th *,.tprev *{transform-box:view-box}
.a-pop{animation:pop .7s var(--out) both;transform-origin:60px 62px}
.a-spin{animation:spin 2.4s linear infinite}
.a-pin{animation:pin .55s .45s cubic-bezier(.3,1.6,.5,1) both;transform-origin:70px 66px}
.a-ripple{animation:rip .9s .85s var(--out) both;transform-origin:70px 66px}
.a-pump{animation:pump .9s var(--sig) both;transform-origin:60px 100px}
.a-spark{animation:spark .6s .5s var(--out) both;transform-origin:60px 50px}
.a-drop{animation:drop .8s cubic-bezier(.3,1.5,.5,1) both}
.a-shine{animation:shine 1s .7s var(--sig) both}
.a-salute{animation:sal .55s .25s cubic-bezier(.3,1.6,.5,1) both;transform-origin:76px 100px}
.a-nod{animation:nod .5s .65s var(--out) both;transform-origin:56px 96px}
.a-think{animation:throb 1.2s var(--sig) infinite;transform-origin:60px 62px}
.a-zap{animation:zap .9s steps(1) infinite}
.a-hair{animation:frizz .3s steps(2) infinite;transform-origin:60px 40px}
.a-steam path{animation:steam 1.2s var(--out) both}.a-steam path:nth-child(2){animation-delay:.15s}.a-steam path:nth-child(3){animation-delay:.3s}
.a-unfurl{animation:unfurl 1s .45s cubic-bezier(.3,1.4,.5,1) both;transform-origin:60px 50px}
.a-curve{animation:draw .7s .2s var(--sig) both}
.a-k1,.a-k2,.a-k3{animation:kpop .5s cubic-bezier(.3,1.7,.5,1) both}
.a-k1{transform-origin:24px 74px;animation-delay:.05s}.a-k2{transform-origin:60px 34px;animation-delay:.35s}.a-k3{transform-origin:96px 74px;animation-delay:.6s}
.a-shades{animation:shades .9s .25s cubic-bezier(.34,1.45,.64,1) both}
.a-bounce{animation:bounce 1.1s linear both;transform-origin:60px 96px}
.a-flame{animation:flick .35s ease-in-out infinite alternate;transform-origin:60px 104px}
.a-pan{animation:pan 1.1s var(--sig) both;transform-origin:48px 70px}.a-toss{animation:toss 1.1s var(--sig) both;transform-origin:52px 40px}
.a-twinkle{animation:twinkle .8s .55s both}
.a-tilt{animation:tilt .7s var(--out) both;transform-origin:60px 64px}
.a-dab{animation:dab .4s cubic-bezier(.3,1.7,.5,1) both;transform-box:fill-box;transform-origin:center}
.a-brush{animation:brush 1s .3s var(--sig) both;transform-origin:90px 90px}
.a-flip1{animation:flip .9s var(--sig) both}
.a-flip2{animation:flip .9s .25s var(--sig) both}
.a-flip1,.a-flip2{transform-box:fill-box;transform-origin:center}
.a-hover{animation:hover 1.4s ease-in-out infinite alternate}
.a-beam{animation:beam .5s .2s both}
.a-lift{animation:lift 1.2s .35s var(--sig) both;transform-origin:61px 94px}
.a-blink{animation:blink .45s steps(1) infinite}.a-blink.b2{animation-delay:.15s}.a-blink.b3{animation-delay:.3s}
.a-ink{animation:draw 1.2s .2s ease-in-out both}
.a-pen{animation:pen 1.2s .2s ease-in-out both}
.a-ring{animation:ring .9s .1s var(--out) both;transform-origin:60px 88px}
.a-ding-l,.a-ding-r{animation:ding .9s .15s var(--out) both}
.a-wave{animation:wave 1.3s ease-in-out both;transform-origin:60px 106px}
.a-lines{animation:fadein .4s .3s both}
.a-squint{animation:squint 1.4s var(--sig) both;transform-origin:60px 58px}
.a-glint{animation:glint .6s .9s var(--out) both;transform-origin:86px 53px}
.a-sway{animation:sway 1s ease-in-out infinite alternate;transform-origin:60px 108px}
.a-arm1{animation:arm1 .5s ease-in-out infinite alternate;transform-origin:54px 52px}
.a-arm2{animation:arm2 .5s ease-in-out infinite alternate;transform-origin:66px 52px}
.a-skirt{animation:skirt .5s ease-in-out infinite alternate;transform-origin:60px 50px}
.a-notes{animation:notes 1s ease-in-out infinite alternate}
@keyframes pop{0%{transform:scale(.3) rotate(-30deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes spin{to{transform:translateX(-92px)}}
@keyframes pin{0%{transform:translateY(-60px);opacity:0}60%{opacity:1}100%{transform:none}}
@keyframes rip{0%{transform:scale(.4);opacity:1}100%{transform:scale(3);opacity:0}}
@keyframes pump{0%{transform:translateY(40px);opacity:0}45%{transform:translateY(-12px) rotate(-4deg);opacity:1}70%{transform:translateY(2px)}100%{transform:none}}
@keyframes spark{0%{transform:scale(.6);opacity:0}40%{opacity:1}100%{transform:scale(1.15);opacity:0}}
@keyframes drop{0%{transform:translateY(-70px);opacity:0}30%{opacity:1}100%{transform:none}}
@keyframes shine{0%{transform:skewX(-20deg) translateX(0)}100%{transform:skewX(-20deg) translateX(90px)}}
@keyframes sal{0%{transform:rotate(70deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes nod{0%,100%{transform:none}50%{transform:rotate(-4deg)}}
@keyframes throb{0%,100%{transform:none}50%{transform:scale(1.04)}}
@keyframes zap{0%{opacity:1}30%{opacity:0}45%{opacity:1}70%{opacity:.2}}
@keyframes frizz{0%{transform:none}100%{transform:scale(1.03) rotate(1deg)}}
@keyframes steam{0%{transform:translateY(10px);opacity:0}50%{opacity:1}100%{transform:translateY(-6px);opacity:0}}
@keyframes unfurl{0%{transform:translateY(14px) scale(.2) rotate(-120deg);opacity:0}40%{opacity:1}100%{transform:none;opacity:1}}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes kpop{0%{transform:scale(0) rotate(-90deg)}100%{transform:none}}
@keyframes shades{0%{transform:translateY(-56px);opacity:0}25%{opacity:1}100%{transform:none}}
@keyframes bounce{0%{transform:translateY(-80px);opacity:0;animation-timing-function:cubic-bezier(.5,0,1,.6)}10%{opacity:1}38%{transform:none;animation-timing-function:cubic-bezier(0,.4,.5,1)}55%{transform:translateY(-22px);animation-timing-function:cubic-bezier(.5,0,1,.6)}70%{transform:none;animation-timing-function:cubic-bezier(0,.4,.5,1)}80%{transform:translateY(-7px);animation-timing-function:cubic-bezier(.5,0,1,.6)}88%,100%{transform:none}}
@keyframes flick{from{transform:scale(1,1)}to{transform:scale(.94,1.06)}}
@keyframes pan{0%{transform:none}20%{transform:rotate(6deg) translateY(2px)}35%{transform:rotate(-4deg) translateY(-3px)}55%,100%{transform:none}}@keyframes toss{0%{transform:translateY(22px) rotate(0);opacity:0}15%{opacity:1}45%{transform:translateY(-16px) rotate(180deg)}75%{transform:translateY(4px) rotate(330deg)}90%,100%{transform:translateY(0) rotate(360deg)}}@keyframes kissOLD{0%{transform:translateY(30px);opacity:0}30%{transform:none;opacity:1}45%{transform:translateY(-6px)}60%{transform:none}75%{transform:translateY(-6px)}100%{transform:none}}
@keyframes twinkle{0%{opacity:0;transform:scale(.4)}50%{opacity:1}100%{opacity:.9;transform:none}}
@keyframes tilt{0%{transform:rotate(-25deg) scale(.6);opacity:0}100%{transform:none;opacity:1}}
@keyframes dab{0%{transform:scale(0)}100%{transform:none}}
@keyframes brush{0%{transform:translate(20px,20px) rotate(10deg);opacity:0}30%{opacity:1}60%{transform:translate(-8px,-4px) rotate(-8deg)}100%{transform:none}}
@keyframes flip{0%{transform:scaleX(1)}25%{transform:scaleX(0)}50%{transform:scaleX(1)}75%{transform:scaleX(0)}100%{transform:scaleX(1)}}
@keyframes hover{from{transform:translateY(-3px)}to{transform:translateY(3px)}}
@keyframes beam{from{opacity:0}to{opacity:.3}}
@keyframes lift{0%{transform:none;opacity:1}85%{opacity:1}100%{transform:translateY(-46px) scale(.3);opacity:0}}
@keyframes blink{0%{opacity:1}50%{opacity:.25}}
@keyframes pen{from{transform:translate(-44px,6px)}to{transform:none}}
@keyframes ring{0%{transform:rotate(0)}15%{transform:rotate(12deg)}30%{transform:rotate(-10deg)}45%{transform:rotate(7deg)}60%{transform:rotate(-4deg)}75%,100%{transform:none}}
@keyframes ding{0%{opacity:0}20%{opacity:1}100%{opacity:0}}
@keyframes wave{0%{transform:rotate(0)}15%{transform:rotate(16deg)}30%{transform:rotate(-10deg)}45%{transform:rotate(16deg)}60%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}100%{transform:none}}
@keyframes fadein{from{opacity:0}to{opacity:.8}}
@keyframes squint{0%,35%{transform:none}55%,85%{transform:scaleY(.35)}100%{transform:scaleY(.55)}}
@keyframes glint{0%{transform:scale(0) rotate(-45deg)}100%{transform:none}}
@keyframes sway{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}
@keyframes arm1{from{transform:rotate(-10deg)}to{transform:rotate(14deg)}}
@keyframes arm2{from{transform:rotate(18deg)}to{transform:rotate(-16deg)}}
@keyframes skirt{from{transform:skewX(-6deg)}to{transform:skewX(6deg)}}
@keyframes notes{from{transform:translateY(2px)}to{transform:translateY(-4px)}}
.th .sh{display:none}.th *{animation:none!important}
`;
const LINES=[
  {t:"Your corner of the world",a:"globe"},
  {t:"You've got this",a:"fist"},
  {t:"Yep champ! Do you!",a:"trophy"},
  {t:"Aey Aey Captaen!",a:"salute"},
  {t:"All hail thee Aenstein!",a:"brain"},
  {t:"Brew it your way",a:"brew"},
  {t:"Kaeframe it like you mean it",a:"keys"},
  {t:"Easy ease, legend",a:"shades"},
  {t:"The Aemperor has entered the chat",a:"crown"},
  {t:"Let 'em cook",a:"cook"},
  {t:"Go off, Picaesso",a:"palette"},
  {t:"Shaekespeare is in the building",a:"masks"},
  {t:"Aelien tech: unlocked",a:"ufo"},
  {t:"Work haertily",a:"write",verse:1},
  {t:"Your usual? Coming right up",a:"bell",fresh:1},
  {t:"Aey, look who's back",a:"wave",fresh:1},
  {t:"Aeye of the tiger",a:"tiger",fresh:1},
  {t:"Animate like nobody's watching",a:"dance",fresh:1}];
const svg=(k,cls="")=>`<svg viewBox="0 0 120 120" class="${cls}" aria-hidden="true">${ART[k]()}</svg>`;
const IC={
 keyframe:"M12 3l9 9-9 9-9-9z",null:"M4 4h16v16H4zM4 4l16 16M20 4L4 20",layers:"M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",text:"M5 5h14M12 5v14M9 19h6",
 shape:"M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.2-5.4 3.2 1.3-6L3.3 9.2l6.1-.6z",camera:"M3 7h4l2-3h6l2 3h4v12H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
 light:"M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c1 1 1 2 1 2.5h6c0-.5 0-1.5 1-2.5A6 6 0 0 0 12 3z",render:"M6 4l14 8-14 8z",audio:"M3 12h2M7 8v8M11 4v16M15 8v8M19 11v2",
 mask:"M4 20l3-1 11-11-2-2L5 17zM14 6l2 2M16 4l4 4",grid:"M4 4h16v16H4zM4 10h16M4 15h16M10 4v16M15 4v16",align:"M4 4v16M8 7h12M8 12h8M8 17h10",
 wand:"M4 20L16 8M14 4v2M18 6h2M18 10v2M10 4h2M15 7l2 2",magnet:"M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4",timer:"M12 8v5l3 2M9 2h6M12 4a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
 folder:"M3 6h6l2 2h10v11H3z",link:"M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",expr:"M8 4c-3 0-3 2-3 4s-1 4-3 4c2 0 3 2 3 4s0 4 3 4M16 4c3 0 3 2 3 4s1 4 3 4c-2 0-3 2-3 4s0 4-3 4",
 sliders:"M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4",crop:"M6 2v16h16M2 6h16v16",palette:"M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a4 4 0 0 0 4-4c0-5-4-10-9-10zM7.5 11h0M10 7h0M15 7h0",
 puzzle:"M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4v-4a2 2 0 1 0 0-4z",rocket:"M12 15l-3-3c1-5 4-8 10-9-1 6-4 9-9 10zM9 12l-4 1-2 3 4 1M12 15l-1 4 3 2 1-4M7 17c-2 0-3 1-3 3 2 0 3-1 3-3",
 bolt:"M13 2L4 14h7l-1 8 9-12h-7z",trash:"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"};
const icon=k=>`<svg viewBox="0 0 24 24"><path d="${IC[k]}"/></svg>`;
const TINTS=["#a57bff","#6403ee","#ffa800","#03eed8","#d903ee","#03ee63"];
window.MaeArt={TONES:TONES,LINES:LINES,ART:ART,svg:svg,CSS:CSS,IC:IC,icon:icon,TINTS:TINTS,setMark:function(m){MARK=m;}};
})();
