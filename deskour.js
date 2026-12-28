"use strict";
const one = sel => document.querySelector(sel);
const all = sel => [...document.querySelectorAll(sel)];
const video=one("#movie"), panel=one("#screen"), play=one("#play"), expand=one("#expand");
const roster=[
 ["KITE","#ffdf53","파워 볼트","Power vault","두 발로 힘껏 땅을 밀고, 손으로 장애물을 짚으며 연달아 뛰어넘어요.","KITE pushes off with both feet and plants a hand on each obstacle to vault across a row of ledges."],
 ["LUMA","#ffd0ca","리듬 스텝","Rhythm step","왼쪽, 오른쪽. 박자에 맞춰 발을 모았다가 앞뒤로 가볍게 뛰어요.","LUMA steps from side to side, brings both feet together and jumps forward and back in time."],
 ["PIP","#caf2ed","깡충뛰기와 인사","Hopping hello","팔을 펼치고 두 번 깡충 뛴 다음, 양손을 높이 들어 인사해요.","PIP leaps twice with arms spread wide and waves hello with both hands."],
 ["MOMO","#ffdcba","토끼 귀 인사","Bunny salute","두 손을 머리 위로 쫑긋! 토끼 귀를 만들고 폴짝 뛰어요.","MOMO makes bunny ears with both hands, crouches low and springs up."],
 ["INK","#9de6f1","번개 포즈","Lightning pose","한 손은 허리에, 다른 손은 하늘로. 노란 운동화로 박자를 타요.","INK plants one hand on the hip, points the other to the sky and bounces in yellow sneakers."],
 ["GECKO","#c9f08f","발바닥 인사","Sticky salute","손을 번갈아 올리고, 한쪽 무릎을 옆으로 접어 가볍게 뛰어올라요.","GECKO waves each hand in turn, tucks one knee to the side and hops into the air."],
 ["BOMI","#e2d6ff","볼 콕 인사","Cheeky wave","고개를 갸웃하며 양 볼을 콕 짚고, 손을 흔든 뒤 두 발로 뛰어요.","BOMI tilts the head, taps both cheeks, waves and hops up on both feet."]
];
const clips=[
 ["창틀과 아이콘을 따라 뛰는 카이트의 연속 파쿠르 시연","KITE jumps from icons to the edges of open windows."],
 ["장애물을 짚고 뛰어넘는 카이트의 연속 볼트 시연","KITE uses a variety of vaults to clear obstacles."],
 ["카이트의 공중회전과 백덤블링 시연","KITE performs aerial flips and back handsprings."]
];
const url=new URL(location.href);
let en=url.searchParams.has("lang")?url.searchParams.get("lang")==="en":!navigator.language.toLowerCase().startsWith("ko");
let selected=0, tab=0;
const pageLinks=all("a[href^='board.html'], a[href^='support.html'], a[href^='privacy.html']");
const buttons=all(".tabs button");
const motion=matchMedia("(prefers-reduced-motion: reduce)");
const t=(ko,english)=>en?english:ko;
const namesKo=["카이트","루마","핍","모모","잉크","게코","보미"];
const cards=roster.map(([name,tile],i)=>{
 const card=document.createElement("button");
 card.type="button";card.style.setProperty("--tile",tile);
 card.innerHTML='<img alt="" width="434" height="572" src="'+name.toLowerCase()+'.webp?v=1.12.3"><strong>'+name+'</strong>';
 card.onclick=()=>{selected=i;showCard()};
 one(".roster").append(card);return card;
});
function showCard(){
 cards.forEach((card,i)=>card.setAttribute("aria-pressed",String(i===selected)));
 const [name,_,move,moveEn,bio,bioEn]=roster[selected];
 one("#move").textContent=t(namesKo[selected],name)+"  ·  "+t(move,moveEn);
 one("#bio").textContent=t(bio,bioEn);
}
function updateMedia(){
 const paused=video.paused;
 play.setAttribute("aria-label",paused?t("재생","Play"):t("일시 정지","Pause"));
 play.querySelector("path").setAttribute("d",paused?"M5 3l12 7-12 7z":"M4 3h4v14H4zm8 0h4v14h-4z");
 video.setAttribute("aria-label",t(...clips[tab]));
 expand.setAttribute("aria-label",document.fullscreenElement?t("전체 화면 종료","Exit fullscreen"):t("전체 화면","Fullscreen"));
}
function language(){
 document.documentElement.lang=en?"en":"ko";
 document.title=t("Deskour · 데스쿠르 — 바탕화면 파쿠르","Deskour — Desktop parkour for Windows");
 all("[data-en]").forEach(node=>{node.dataset.ko??=node.textContent;node.textContent=t(node.dataset.ko,node.dataset.en)});
 one("#language span").textContent=t("EN","한국어");
 one("#language").setAttribute("aria-label",t("View in English","한국어로 보기"));
 all("[data-alt-en]").forEach(img=>{img.dataset.altKo??=img.alt;img.alt=t(img.dataset.altKo,img.dataset.altEn)});
 pageLinks.forEach(link=>{
  const destination=new URL(link.href);
  destination.searchParams.set("lang",t("ko","en"));
  link.href=destination.href;
 });
 updateMedia();showCard();
}
one("#language").onclick=()=>{
 en=!en;language();
 const here=new URL(location.href);here.searchParams.set("lang",en?"en":"ko");
 try{history.replaceState(null,"",here)}catch{}
};
function start(){video.play().catch(()=>{updateMedia()})}
play.onclick=()=>{if(video.paused)start();else video.pause()};
video.onplay=video.onpause=updateMedia;
expand.onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(panel.requestFullscreen)await panel.requestFullscreen();
  else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();
  else video.controls=true;
 }catch{video.controls=true}
};
document.onfullscreenchange=updateMedia;
buttons.forEach((button,i)=>button.onclick=()=>{
 const clip=button.dataset.id;
 buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
 tab=i;one("#clipName").textContent="0"+(tab+1);
 video.poster=clip+".webp";video.src=clip+".mp4";updateMedia();start();
});
language();
if(!motion.matches)start();
motion.addEventListener?.("change",e=>{if(e.matches)video.pause()});
