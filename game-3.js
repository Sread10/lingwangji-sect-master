
/* ================================================================
   v2 升级：弟子立绘职业 / 宗主系统 / 正魔路线 / 大比战斗演出
   建筑可视化 / 新手目标 / 事件扩容 / 存档迁移（v1 存档码兼容）
   ================================================================ */
var PROFS=[
 {id:"sword",name:"剑修",female:false,desc:"战力 +15%",power:1.15,skills:["青锋剑气","御剑穿心","剑光分化","万剑诀"]},
 {id:"pill",name:"丹修",female:true,desc:"炼丹产量 +35%",pill:1.35,skills:["丹火焚天","百草灵光","炉火纯青","九转丹气"]},
 {id:"body",name:"体修",female:false,desc:"战力 +10%，不易受伤",power:1.1,tough:1,skills:["金刚拳","崩山靠","铁布衫","龙象般若掌"]},
 {id:"talisman",name:"符修",female:true,desc:"修炼 +8%",cult:1.08,skills:["五雷符","镇魂符","天火符","万符朝宗"]},
 {id:"music",name:"音修",female:true,desc:"全宗心情 +1/月",aura:1,skills:["高山流水","破阵乐","广陵散","天音镇魂"]},
 {id:"beast",name:"御兽",female:false,desc:"历练收益 +35%",roam:1.35,skills:["灵狐扑击","万兽咆哮","御兽合击","麒麟踏云"]}
];
function profDef(id){return PROFS.filter(function(p){return p.id===id})[0]||PROFS[0]}
function profOf(d){if(!d.prof)assignProf(d,true);return profDef(d.prof)}
function profName(d){return profOf(d).name}
function profDesc(d){return profOf(d).name+" · "+profOf(d).desc}
function profMul(d,key){var p=profOf(d);return p[key]||1}
function assignProf(d,deterministic){
  var pool=PROFS.filter(function(p){return p.female===!!d.female});
  var forced=null;
  if(d.traits){
    if(d.traits.indexOf("剑心通明")>=0&&!d.female)forced="sword";
    if(d.traits.indexOf("丹道奇才")>=0&&d.female)forced="pill";
    if(d.traits.indexOf("器道鬼才")>=0&&!d.female)forced="body";
  }
  if(forced){d.prof=forced;return}
  if(deterministic){
    var h=0;for(var i=0;i<d.name.length;i++)h=(h*31+d.name.charCodeAt(i))>>>0;
    d.prof=pool[h%pool.length].id;return;
  }
  var weights=pool.map(function(p){
    var w=10;
    if(S&&S.doctrine==="sword"&&p.id==="sword")w+=14;
    if(S&&S.doctrine==="pill"&&p.id==="pill")w+=14;
    if(S&&S.doctrine==="talisman"&&p.id==="talisman")w+=14;
    if(S&&S.doctrine==="forge"&&p.id==="body")w+=10;
    if(d.job==="pill"&&p.id==="pill")w+=8;
    return w;
  });
  var tot=weights.reduce(function(a,b){return a+b},0),x=Math.random()*tot;
  for(var j=0;j<pool.length;j++){x-=weights[j];if(x<=0){d.prof=pool[j].id;return}}
  d.prof=pool[0].id;
}
function rarityOf(d){
  if(d.apt>=90)return{id:"legend",label:"天纵"};
  if(d.apt>=80)return{id:"epic",label:"上佳"};
  if(d.apt>=65)return{id:"rare",label:"良才"};
  return{id:"common",label:""};
}
function rarityClass(d){return "rar-"+rarityOf(d).id}

/* ---------- 状态迁移 / 兜底（旧存档、异常存档不崩） ---------- */
function cleanStr(v,max){return String(v==null?"":v).replace(/[<>"'&]/g,"").slice(0,max||40)}
function ensureV2(){
  if(!S)return;
  S.sectName=cleanStr(S.sectName,16)||"无名宗";
  if(!S.res)S.res={stone:0,herb:0,fame:0,pill:0,artifact:0};
  ["stone","herb","fame","pill","artifact"].forEach(function(k){
    if(typeof S.res[k]!=="number"||!isFinite(S.res[k]))S.res[k]=0;S.res[k]=Math.max(0,Math.round(S.res[k]))});
  if(!S.buildings)S.buildings={};
  BUILDINGS.forEach(function(b){if(typeof S.buildings[b.id]!=="number")S.buildings[b.id]=0;
    S.buildings[b.id]=clamp(Math.round(S.buildings[b.id]),0,b.max)});
  if(!Array.isArray(S.rivals)||!S.rivals.length)S.rivals=JSON.parse(JSON.stringify(RIVALS_SEED));
  S.rivals=S.rivals.map(function(r,i){
    var seed=RIVALS_SEED.filter(function(x){return x.name===r.name})[0]||RIVALS_SEED[i%RIVALS_SEED.length];
    return {name:seed.name,style:seed.style,desc:seed.desc,
      power:clamp(Math.round(typeof r.power==="number"?r.power:seed.power),1,99999),
      rel:clamp(Math.round(typeof r.rel==="number"?r.rel:seed.rel),-100,100),
      allied:!!r.allied};
  });
  if(!Array.isArray(S.log))S.log=[];
  if(!S.flags)S.flags={};
  if(!Array.isArray(S.scheduled))S.scheduled=[];
  if(!Array.isArray(S.expeditions))S.expeditions=[];
  if(!Array.isArray(S.candidates))S.candidates=[];
  if(!S.stats)S.stats={recruited:S.disciples.length,breakthroughs:0,events:0,tournaments:0};
  if(!DOCTRINES.some(function(d){return d.id===S.doctrine}))S.doctrine="sword";
  if(!SITES.some(function(x){return x.id===S.site}))S.site="qingyun";
  if(typeof S.year!=="number")S.year=1;
  if(typeof S.month!=="number"||S.month<1||S.month>12)S.month=1;
  if(typeof S.turn!=="number")S.turn=0;
  if(typeof S.gradeIdx!=="number")S.gradeIdx=0;
  if(!S.master)S.master={stage:14,xp:0,fate:70,demon:0};
  S.master.stage=clamp(Math.round(S.master.stage||14),0,REALMS.length-1);
  if(typeof S.master.xp!=="number"||!isFinite(S.master.xp))S.master.xp=0;
  S.master.fate=clamp(Math.round(typeof S.master.fate==="number"?S.master.fate:60),0,100);
  if(typeof S.align!=="number"||!isFinite(S.align))S.align=0;
  S.align=clamp(Math.round(S.align),-100,100);
  S.disciples.concat(S.candidates).forEach(function(d){
    if(!d.rels)d.rels={}; if(!Array.isArray(d.techs))d.techs=[];
    if(!Array.isArray(d.traits))d.traits=[];
    if(typeof d.xp!=="number"||!isFinite(d.xp))d.xp=0;
    d.stage=clamp(Math.round(d.stage||0),0,REALMS.length-1);
    d.apt=clamp(Math.round(d.apt||50),0,99);
    d.loyalty=clamp(Math.round(typeof d.loyalty==="number"?d.loyalty:60),0,100);
    d.mood=clamp(Math.round(typeof d.mood==="number"?d.mood:65),0,100);
    if(!d.status)d.status="normal";
    if(!d.job)d.job="cultivate";
    if(!d.rootChar){d.rootChar="灵";d.root="灵根";d.rootColor="#c9a24b"}
    d.name=cleanStr(d.name,12)||"无名弟子";
    if(typeof d.age!=="number"||!isFinite(d.age))d.age=18;
    d.age=clamp(Math.round(d.age),8,300);
    if(!PERSONALITIES.some(function(x){return x.name===d.pers}))d.pers=PERSONALITIES[0].name;
    d.origin=cleanStr(d.origin,40)||"来历成谜";
    if(!d.id||typeof d.id!=="string")d.id=uid();
    d.id=cleanStr(d.id,40);
    var rootDef=ROOTS.filter(function(r){return r.char===d.rootChar||r.name===d.root})[0]||ROOTS[0];
    d.root=rootDef.name;d.rootChar=rootDef.char;d.rootColor=rootDef.color;
    d.traits=d.traits.filter(function(t){return TRAITS.some(function(x){return x.name===t})});
    d.techs=d.techs.filter(function(t){return TECHNIQUES.some(function(x){return x.id===t})});
    if(!JOBS.some(function(j){return j.id===d.job}))d.job="cultivate";
    if(["normal","hurt","expedition"].indexOf(d.status)<0)d.status="normal";
    if(typeof d.hurtMonths!=="number"||!isFinite(d.hurtMonths))d.hurtMonths=0;
    d.hurtMonths=clamp(Math.round(d.hurtMonths),0,24);
    Object.keys(d.rels).forEach(function(k){
      var r=d.rels[k];
      if(!r||["好友","同门","宿敌","师徒"].indexOf(r.type)<0){delete d.rels[k];return}
      r.val=clamp(Math.round(typeof r.val==="number"?r.val:0),-100,100);
    });
    if(!PROFS.some(function(x){return x.id===d.prof}))assignProf(d,true);
  });
  S.expeditions=S.expeditions.filter(function(e){return byId(e.discipleId)&&
    DESTINATIONS.some(function(d){return d.id===e.destId})});
  S.scheduled=S.scheduled.filter(function(x){return x&&typeof x.id==="string"&&
    ["wandererGratitude","beastKing","secretRealmResult","privateFight"].indexOf(x.id)>=0});
  S.log=S.log.slice(0,90).map(function(l){return{when:cleanStr(l&&l.when,20),text:cleanStr(l&&l.text,300),
    kind:(l&&(l.kind==="good"||l.kind==="bad"))?l.kind:""}});
}
function alignAdd(n){ensureV2();S.align=clamp(S.align+n,-100,100);return S.align}
function alignLabel(){
  var a=S.align;
  if(a>=70)return"正道魁首";if(a>=40)return"正道名门";if(a>=15)return"偏向正道";
  if(a<=-70)return"魔道巨擘";if(a<=-40)return"魔道宗门";if(a<=-15)return"偏向魔道";
  return"亦正亦邪";
}
function fateAdd(n){ensureV2();S.master.fate=clamp(S.master.fate+n,0,100)}
function masterPower(){ensureV2();return Math.round(170*Math.pow(1.42,Math.max(0,S.master.stage-9))+S.master.fate)}
function masterXpNeed(){return Math.round(130*Math.pow(1.30,Math.max(0,S.master.stage-9)))}
function masterGainXp(n,quiet){
  ensureV2();S.master.xp+=n;var ups=[];
  while(S.master.xp>=masterXpNeed()&&S.master.stage<25){
    S.master.xp-=masterXpNeed();S.master.stage++;ups.push(REALMS[S.master.stage]);
    addRes("fame",18);fateAdd(8);
    addLog("🌟 宗主突破至"+REALMS[S.master.stage]+"！山门上空灵气倒卷，弟子们与有荣焉，声望 +18。","good");
  }
  if(ups.length&&!quiet){showFx("宗主突破",REALMS[S.master.stage]+" · 威震一方");AudioSys.breakthrough()}
  return ups;
}

/* ---------- 包装原有函数 ---------- */
var _genDisciple=genDisciple;
genDisciple=function(starter){var d=_genDisciple(starter);assignProf(d,false);return d};
var _newGame=newGame;
newGame=function(name,doctrineId,site){
  _newGame(name,doctrineId,site);
  S.master={stage:14,xp:0,fate:70,demon:0,age:36};S.align=0;S.masterActUsed=false;S.goalsClaimed=false;
  ensureV2();
  addLog("宗主本人乃金丹中期真人，江湖上也算一方人物，亲自坐镇山门。行事正邪，全在宗主一念之间——正道得人心，魔道得实惠。","good");
};
var _importSave=importSave;
importSave=function(code){
  if(typeof code!=="string"||code.trim().length<8)return false;
  var ok=_importSave(code.replace(/\s+/g,""));
  if(!ok)return false;
  try{ensureV2()}catch(e){return false}
  if(!S.candidates.length)refreshCandidates(true);
  return true;
};
var _disciplePower=disciplePower;
disciplePower=function(d){return Math.round(_disciplePower(d)*(profOf(d).power||1))};
var _sectPower=sectPower;
sectPower=function(){var base=_sectPower();return S&&S.master?base+Math.round(masterPower()*0.6):base};
var _recruitCost=recruitCost;
recruitCost=function(d){
  var c=_recruitCost(d);
  if(S){c*=1+gradeIdxCalc()*0.05;
    if(S.align>=40&&d.apt>=75)c*=0.85;
    if(S.align<=-40)c*=0.8;}
  return Math.max(10,Math.round(c));
};
var _refreshCandidates=refreshCandidates;
refreshCandidates=function(free){
  _refreshCandidates(free);
  if(!S||!S.candidates.length)return;
  if(S.align>=40){var best=S.candidates.slice().sort(function(a,b){return b.apt-a.apt})[0];
    best.apt=clamp(best.apt+ri(3,8),0,99);}
  if(S.align<=-40){S.candidates.forEach(function(c){c.loyalty=clamp(c.loyalty-10,0,100)});
    var b2=S.candidates[0];b2.apt=clamp(b2.apt+5,0,99);}
};
var _removeDisciple=removeDisciple;
removeDisciple=function(d,reason){
  if(S&&S.flags&&S.flags.masterShield&&reason&&reason.indexOf("叛逃")>=0){
    S.flags.masterShield=0;d.loyalty=48;d.mood=clamp(d.mood+14,0,100);
    addLog("🛡️ "+d.name+"本欲叛逃，宗主亲自出手挽留（消耗护山气运），其痛哭流涕，誓死效忠。","good");
    toast("宗主出手，挽回了 "+esc(d.name));return;
  }
  _removeDisciple(d,reason);
};
var _processPeople=processPeople;
processPeople=function(){
  ensureV2();
  var hurtBefore={};
  S.disciples.forEach(function(d){if(d.status==="hurt")hurtBefore[d.id]=1});
  _processPeople();
  /* 宗主护山气运：挡下本月新受的伤 */
  if(S.flags.masterShield){
    var newly=S.disciples.filter(function(d){return d.status==="hurt"&&!hurtBefore[d.id]});
    if(newly.length){
      var v=newly[0];v.status="normal";v.hurtMonths=0;S.flags.masterShield=0;
      report("🛡️ "+v.name+"本将负伤，宗主气运护体，化险为夷！（护山气运已消耗）","good");
    }
  }
  /* 音修光环 */
  var musics=S.disciples.filter(function(d){return d.prof==="music"&&d.status==="normal"}).length;
  if(musics)S.disciples.forEach(function(d){d.mood=clamp(d.mood+Math.min(3,musics),0,100)});
  /* 宗主被动修炼与气运回复 */
  masterGainXp(9+(S.gradeIdx||0)*2,true);
  fateAdd(2+(S.align>=40?1:0));
  /* 正魔路线月度影响 */
  if(S.align>=40){
    addRes("fame",2);
    S.rivals.forEach(function(r){
      if(r.style==="正道")r.rel=clamp(r.rel+1,-100,100);
      if(r.style==="魔道")r.rel=clamp(r.rel-1,-100,100);});
    if(S.align>=80)addRes("fame",3);
  }else if(S.align<=-40){
    addRes("stone",26);
    S.disciples.forEach(function(d){d.loyalty=clamp(d.loyalty-1,0,100)});
    S.rivals.forEach(function(r){
      if(r.style==="魔道")r.rel=clamp(r.rel+1,-100,100);
      if(r.style==="正道")r.rel=clamp(r.rel-1,-100,100);});
    if(S.align<=-80){addRes("stone",30);addRes("fame",-2)}
  }
};
var _renderAll=renderAll;
renderAll=function(){ensureV2();checkGoals();_renderAll()};

/* ---------- 立绘头像（替代首字头像） ---------- */
avatarHtml=function(d,size){
  size=size||54;
  var p=profOf(d),r=rarityOf(d);
  var h=Math.round(size*1.18);
  return '<div class="portrait rar-'+r.id+'" style="width:'+size+'px;height:'+h+'px" title="'+p.name+'">'+
    '<img src="assets/portrait-'+p.id+'.webp" alt="'+esc(d.name)+'立绘（'+p.name+'）" loading="lazy">'+
    (r.label?'<span class="rar-tag">'+r.label+'</span>':"")+
    '<span class="root-dot" style="background:'+d.rootColor+'">'+esc(d.rootChar)+'</span></div>';
};

/* ---------- 首页：宗主卡 / 正魔 / 新手目标 ---------- */
function masterCardHtml(){
  ensureV2();
  var m=S.master,need=masterXpNeed(),pct=clamp(m.xp/need*100,0,100);
  var used=S.masterActUsed;
  return '<div class="sect-title">宗 主 本 人</div>'+
   '<div class="card master-card"><div class="m-img"><img src="data:image/webp;base64,UklGRhK3AABXRUJQVlA4IAa3AADw0AKdASrgAVgCPpU+mUkloyIorHV9eRASiWVr+JB5VhT7AegrsKyFMgbI4eoREhVqV/lpf1B/m4hVz/l+Z/ynx5JX8InvfzneqP+pf/Tfgc6d5uvTc+vDStcl3yn+o/6XhP6HZlH7Zk/9i/zfM78Af8fWl/peEP694iP6p5RsNvwhQP+t985rJfD+oJ5e+HT+S9Qf+uejp3+P1n/vewd+1/XhBrXsu8B2p0j2AFhOtC84GRwa2ct8hIJgyr91WZDjQDZAwpnxte0jT04pAe/ZR6FHY97DnJPCkpFQMLwhnALU2Qz8rJqbFAp/0vwJqd2fydwhSLCvzwlW/UymgV1wOcSm0RzRkqn956io1UUsNW1RHql4LdcF4cf5sQ2L0T93/iIPVrMtqsl6NHP4l28jg5BTDevy+RvjSy8diLdugI7b+pWgF7VJ+98YQDyfvPilV2lWswr+UL1n9oSen0KrCE9PSz5Kjkr4POBjiRF2jzqnyXqw0Sw8yKom+pQZMmqoQdym5In7tz2AbNG6k9Xn+5IB+4VH+u08UgESRSY4cib3K/DdciOELFXOKlQZsMHb7jpUt+dYZWiNsqNzApDNKe9400EMTkCwUcK6h+7ZCO/gUNPpPhROY2tuBmZBBJdSRXhj1nY0o/i7v9OS2OmTSu+efgLUcGRRQCXM6481r/OUBaE2kTmkYmPSCBfwu7e3Abj8BW67W5/pJLEMjQSM1sK9l4FQlTfSefI7wdMBgYXmUyUmwnv0N7cWKWRiz6pxLGF9BBPInrukFY/EcmnWl/xCivVqtF+15Ml+2P2bpS7qv8o8Zd2wIUKGsUrwR6V/x3QmMRdPwSaS0ccIBuWzekmy6XStunrTST9Yt4wpjZOAfycTgaHwHp8EBZKCkLAAEtFR0Npr0xoRA2sTkk8YCpnr01DcXHpR5P1BfF98P1xObkp4QT60o+Yr3SBJDfKIR9q8qE8RP+DPSBPbMGN9u/mnIrpDfpyOyDzwZ0puq/uHpQBmqLZKuAlnyBJcf+Gy6e7EP5uUCoO3CajM1gzsq+3r0DUNIX9xKbnvzv1HSZ7M50ry3fS6AuudXUIKM34fMCgmCQr4PvbpyV9bG/ONnUPQldjNsuFBLXSpy/zqCgVCg373Tzh1ZWRfAEhtGnkpa88CzDkh1QJb28un92H0KDa2UchKT5tTEATqQwu0iHp2bkPIkgdi8cN2sie0K9AdWXRxVdSpFlebmpS5lCUezZJhIffe/uVBGRz2EMGrCbA9s5lnSor7RiOXqYwCe7XQ1O8hYnBfEiGmqNChRlBWqvTRFFZO9F9Vk465HKSbbiP2VeqbUW3uW18ivFcENpPGiaWPdUgJbKH8DVWbJpCLonYZWQWisppdRkc/LgWK6HA1eFHk7BEMJK5OKZpGNhVGl8WKGCTk2/T3d0ZABXi9Y7hkl0T532j7CsLRWYVqmbPk2SjScdeXF1z1x1xXNTUw/jU0+yvCDrYw3d/3W2EhXHM2Mas44r+fHfyLTMNyOLUsMoDcKF3Dk5qAqQPOHfLohx4c2tWRDV+Ta0+DA0HOJbqf+7ZG+d6sLY9d8b4sjwVlnjAb04Jph6j4ejNLkSFUgTmw+XCpUfaZ7BeQQFYusDvETaerjj7U+fyqT72MbopGmQLU700CyrfuD5sj0TKdLeo9kC3bLD1N/OZwAdSh9De0QBy705RtZH9qrCil5xascRiUWC0eNzQAztHEJOFZrWNDldv8/adhJevUToJl7Ni16sgdn10W/EA5OcId2aWblSAVMBe2EM1z+6rHbk67PJyi4i7DxDYciZiKANXMHNfWn0qhneCas6GAhl0MrugMBY+0LF7HVL2n20wl7fI4kXBRXAb1ZEAnJZ7TscIOJSH61Al7+/Gc4HGnOYaGzKdy+2cXwFvwiCq60e3hMdoUSVuuB0NmRjSVAxfEleTTAGCrzPKE96MVQL1LHVzMz/3Qbe+4IFHtxr2TL0Kv2xOmNRuLBFpjpTBHDFSK+BniaJcnoZr7bqB8HUhywm4ZBpM5OlbK/YQFpjp6pdtfRg+APO2w6+cSjS+g6JOg7ghiAEEtTaFxIMKkuxcu8wH2sMxb2RT3HAsj1ZBuP2wpMJk2sAJFPcYTnYw7OMUFTu86Ykj9JlWhuKoFB9eoLBGekgN+BgD0FDC8FoccJgY+C2ZEbsMp5W3WU7KDRuojsIIDgV4IPPxNBVxTnKrhrZzBhitfg365u1lbg8qpV20RTvtw0jVci+sLMOQsTRiaFP/Dpq8HtT69ALGU9ZiOLx8ohzcdwDR9SsbG6EzpuxO+33U6DiKKqpHrGW95wXa//ohNDA7q+nsqKxuFLJvfjGm+H0lPWDhHyCY1SYt8zC0tHwStsqr3Hg+NB8rYL886cOKaCCOwuZCvzjAWmChrEmKCiI4pnm0lLW2k6CC3KOfsAsQhWNPhsnEV3JVyK6h6+LARfD27sLayiYONrVRXYk5Pc4kleRrIX+rqsqYLatNE6DhMJL1l5hBceMLyPzkjAlxg5AVvj2keIwhIKcvbswNg85HIqspxaxdEh+X42djyUs74Rkhse9da1az5Q//z0Oo3HKV5iNWGqYAM6DP0d0IXGvld3Quj6igVkK7SypqN6D9O4i+wYn01+uQAD+YTh/rmz+tIR0FgjXyN68e6kGNVvTWz9utbf7YzXFdkSraHHzOxuKVzI3dWu6ySgYADelGkJcYNMbShNRCrLx7J+8OyMzzjJsMqAkljbmqa9R5YAo0n19mp//unqFez768arj5U+HS+iP+hrO0obkM1gVJcIdg3hTGfKkuARFUKqd04szQwzJPzX9rAM6EpKQ8r9SlI0cu0GsyoRrGFzbUw/J3d0VWsxMUcRORXZj+mx49Bqd2BN9mBw0rjyLoNsFnpmNRxgFGIp9LUqoUWSMMIshIy2tQSgbPtqraFjxR39L9d58rbliAGR1OuEcLe6Sbk8UR2dMn1Ku8Rc1oK1UvOCTz/FGA5GKUaYRt4xBOjAX4wVfGRz2LOoK/8JvRMhURksoqSHmwCnMTPmgrHYXIFLW2XB+fRZB50StN2OYB8kqasn/7Y8+6WvslnpAYOfeEmFRgOM5Rs4euYBeWwB8vXIDf7drp6AxRbrwttoMwmT+1YMTQQVAooxY9JjYSwl2pKdsERM4krybfhZUZEb3W8wYlBh0wk4czqak+AIAJViGOBS1OH/BUZ1W8oGVTQUjQMLfSlimRHebySBh+xvQET0/dJxweMyE0R4H+zsnAvwiZAV5m+E7US9hfFaxGQNow4ZIaNaZ66fGMxSHvgveAEL6erkZKdKVhiWWKzBh7UFWx4caHPorG+5a2oPMv90drVWociWWLnFvkld6cAIrvKzX7I4BVu8Xsn6RiOfznhuU+tcb9Xkkfoaru39hQuAqtWpbguxc+Qa2A++FG1sszy4S+vcQeypwerTpIFnGYgmdlFENt19W0ss1JIbdqaRgRPHWQOQUd6F0dMpPGyjvwsMe9Xa36sBHTblNYTEQP+O0NFv+/EGDjjACXOgOzD4cgNSzOIqFxh8I9q594INmaO7ePYu7irv8UJbTpPCHWNY3YeLiyDsdN+aKkUrE2kl/UwzzzV7FVo4v4LKMbv+y9sK/1jfb1oB3xQup5gFW32yqyE7HnNoMgJ/Lfs52RHw/kcwSeYhOWqlWEK2CHWwVl85ySIWKTIxMb9Cx+orob5wDZ2YhFyX1XBiwmx+Oo+jjZ8Rxa+Q7qSjl7QKV47+SkzADPgJNOUH5vwzu6SmwLIzXkby6GTtOXgyDoz3a6SEHbeLm7QCiY8AFeLbi+tKicCbDMDBliKZIcQH0UYl/x9PGCWfZQPE8lne2KIPV6hlu0dTknjSffAN8iX4LbWHEohA+ceI2ktGEAPe/polEyjfCN56Qfo8t2MMAYcmyqpYGOJaI5+RiXdawk1ZBlHsonjSxlR8NvPUuhDIZXVRruLDry86vuKGITOOIHAmfJX7eUX1EnrmANeYAtt1FN7q3HsEJg+Yp6MlNGoQADDgWcjUcooOM8WuUGmvHBuvkneFZQLFb2nPOk0qJP9mD61jloKL5yYzXZl8kSOEjXnGDNIVZnRerRIqqqElywLpe6V0IiwuWmkwFHkQgTkJx6/yt3HUUgaaslpWGrjxpLzlpxhO5Rc6kHKI78OYRKAt5+iWDSnfjbcQYMIlp/j31G9/vIQ4j4fHvG3VD1XN5bZVjtjMJuKZAg+LxuKAoNPoLmgaqDMzEjId7RQItOBVy/8zAwdl6p4Pgw4ZmpfLAfWeO6dFS+9FyMZZAKVd1iBhHZGbUFRp8COrcHwTkIVIayHXe1Hy9ZMHv+TYM00902VPNbyK1hjhMwu6zBd9QOv1VdbMeSEX9NeOtpONEHGGyx3Pv9dHD7/X8eEzXLRVktQMrOOJSg7z9kJzbAlcagNqvmZgSun3FsfF6mohjABhf0ZuyPiHoeq3K2LVhe54VVN5GDBtFOe1FdmjPTwiEU6g3wdeiYWGAqA8oR4L6ma2+ENy7XFAbPe69JUQ0vaoXhxoTJ9AP4DI3ltJYUCDt1ILQ8IELeWEHKNOiRvdg0JSXbPp8/LcmSZH/YNoIJwgmWvrgqGRMeektxd1Bqt69SKrYW7Vjkq0M1l/uTgXD0pUDHC4W+i6HhyHkSpmth6fWDpDRweqaRWu2BL1WRlfJyVOmlKDtR+EhB+8I8a2VHOhvhciD48j0pvg+GKhREYVkVrz0op1aCi3DTYMlTnCW/nVu8MqpGfbqw+yvOU6ZBWEZf/r82KPQjOXTvMn44JDCGV9CgX4FIG05oY1O3F/pNiIlsCtS8yhpmOqkf+b6LaWPFmb40gpHbpuU+hzRcqcovLgXLNahTkwNc1G74c/FUKaGqDDyCm9EziTm/PmKJN+651n7jRM0r989hpqmqdNOOaGpqfocq4e4aI44wb5bkWucbmS6HOMh1aRmIzr/JUC/YgevBinfwVouvj6E6Su7YhPTNRUrwfZIWvJFEXk904vnV/Ij6RoWlRl3ADmb532GgnkLr88Fb0AWDd7GDWm+YJ605AjL2liL24T6qACGbdIcsxuCCLAlp8ZQoczDLhROPthv404Czjuuf77lB3TZZ7LworQ4GJg0abYc2YMoceqrFK/+IQXGmpoeg7leMaeHedcaH5FqXTFoSFrKtAFEaQUYQs4kgx78HUkxltoQmgIVJRuyaUDoaITZH3QK+P4XvuV4BHbAa0mmrPZzs/eLLJVS6HBx7/68rmykqdl/cVGSamD4D1fqoyX5qqa4NJRz7LZwUD6LVnffPMKIThp5zKzhQHaMFbNQFIqptclojlRGvofZ3k5MJNA6royBCgasSR+OFy+COfwtPOTAQu3ZoaWoGrRIOzN5PeYF1mAo2u5XkBQK2B7sbquN0QEnantsL8VwmLEcBUVHZ0PlNOf2uX6/9EwUoabCCuOjM8tm9WwVhOPDp0Behgn50NBfT2HgwzMpFb2g7YvwjybZ7qy7cCyYmK2hvpiv+DeAaB2LR8f7IyWm1Cby31d7A9gUElHb+BRPwMin/zc+kHyFvcEoAF7TxSFpH7JjbWQfGDlqn7J9c3DB7h7MB2xRhvyP0ljoIgZN5rQ5VY9m7Rqnpxs5Ke1E7nv7EcxQwH1spb6ZURy1EEzgH3AJXuXvbP8Z9URGvWSBrPGOg0ZC2JCsfcFsn5pnQJr3CCFd5Kj3/wxZmYJu2C5KYutgtkF4l0w/xZBiZlAeMOGR790k5FYbvMjBVPDT1MTOLxU+gxt4rBteFalAIMCkm8SIysMmx8rLYFUS4IZXBJvbdYlEbi21LQrgI6749+8OV7v5los/TtrmnBP74RebXhvz7aAMkG6AWSNZ2tdvuvXKpWIUHCNZBgRZn7+qW0br4muyGyD3c95W3t0iH9OExqajQO6wyBohgWmRRzVhyqS0RcOOSeFDxhIXtQEcjx39WuuWHhn2Wew6eANySlyHB4McKQO09FqZ7NdqUs1M55m0GFYs7mS01e0EEZn/hfKcr/ZfrWVdH9mgpblE7sPzL6pevONo5A/hMZVV5KpqMd0lD6JGKmtBbZzosT0oiGqXCJ4sEMUqQAo7iMYcd4n0cIqXdrZHt4jlzUa/deCUWUpnsluKNE7OFZTeDAk3Vp3uOo9jxEFJ547oxY4sJdnFHMen1d3kRZperrnNxDLbpsI9Jf36l7A5/oQldCNIVuFmpQ0qITAVgEPeGmMt9cks/a6aRcxwWMCewVQN/3j4IU/E/xYvy601NFkKF5NX6SAUQi05dEIu11RuZAmsp1mVZo8sBVGXH3Tz9SqL+Du7gUETCxERsCp6aO4pbYo96M/Opkj7Ps+SVpLLgod3njLhbk06bG3UiPrBX4Vqt0Ob/7FhqtOL0PEPth2azKKMMtXLxkHXVk2DblOtg8yTixUkY4YhokUwR9/hT5NQ1Sn3OUqCNmHhZcHsFSVVk5tvTdyvJES801EN4fZfUidf1u9nsi0heb3RFppeQdOssGk2d1saG52oEJ0x7XonsXw4sz59Ib42CiuL4147beI0kc3NKheHZS+ViixiKIhFz0kbbtELBl0oL5PxWjahH7rauhHe+jyWWdHrd2IlCT5cgbX/ajB7JU/+CETwH9k1biCREBBpNFXaXZp5hPJybH5SJ4q4dESpW7tx2l/0HgvX6/+iDa4B7RavB0Mfvt+jnYyP8LWA/odzi2+yHNWrJhZeupd7UI510V5oye582QC9bMMs9gMsMrhQzka+X51WXb/coQeN1Ur4iibuvEhyp0ObG0hAY6q0QmeLegouxTc36jkXlR08/vsZmV4DnStGaqH+9yqFMkIDFM/0hWmeh97LQCOBNnKLv6ViiDTDWj7DFKxz5Nrphy0X+B7874oETyq0rAJVB9Xyme6RWMQFGyUmn7zvJx4zs3VZL+g02w1MSwY1UW5l2ZAUEVBfJJTwKD0f/xhhV5cNNPJCAFjfd7WxsJcxTDxRB4HWqVIln6IlFPBJ4pupkzf7BKoOiveHiEkghS6ctFLz4TkfShclu3jBLBLfnmySzxcMajuYPF5t+v8TMWa/JzpIs7UDNzvphplgQJY29lIl4Jan0ggg7xaMsAMXMzEcn5DTQhRWt5nPKiB+zafUTwePIrSHT9jtuE+srgP8RedbE2FkqEkg1JT93hvM7Z7cc7z7PrqjxdGmciYazOOh91VD3To9DlkkuAivXiGXyzo7G0PWw1zl1IaqM1atM/rZwQqpjSRqvY5iDuN7dNdanXSP6ILiMVewATyEHz1p2Aygbyx/cMweibA+BqIyPrqusFRG6yH/vHWNiuaaulNxgsPMMMXX/oC16c2eBSB+DG904lG6z/EhSjaMoO3YnZidS739a4YR2LTRyeb1SNghRo+by/QrlMjbEqvRstciz3tGmjKqJ5txtOzWLMLSL78SeGIHhtKnzKSaobN3Kaz+geI76Othzw0LnZ8cG65Od69D/xCdVBF62YFHEYg71Vp2XaE5W7IS5o8B4NBAYizV6SS+KsKEwl0+Y9mwamIc8NpOOXnM4+OJL5dDM9R8MZ5b7rP2eg87sIqGmYZ6HGc+cikisXCEVUv3KkI/JHms6DDk41Iwi2QUo0pbESQ3vw6kFkk+xVDm+1a71eQj7jYwM8smp+muVhV6ULVBb0ZJ3vRHWViMODBWvTODT6E5lyr07GNavsG5XcOLPHvtat+OsAAP7Zjg52PIKMti3wIKaSIuLS8EeX2d/vBArtj72MfjEOQOrlcGB5KVk+TvVTNf3sTih39PEJXShIr/eEAo/tVWxadVus7z8N5eMeFtBd61zRAevWvuUIgR1F36FOLB2gt81ViNzm/zcFzcu6Eeb02zQV6XMKeEiOJOLsePA3nU3qK+tMZeEjsO1jazlRbYbGLraCVM5bh4F++TH7mBJXHoopcKACyg3IWA8l9D3qy+Y/54ENJKNYtjST5VkdjYZnsOa3oSb6/mn7wa510favFCHQyfvyQXdDvAAtXb3F0vagEVgltb9iZyYO9GNynv4lyezA33KxVprv2DDhTl4fYWQf6eyhr6XkOEtcLQ6PHppBX515P//ad8j7DwxO6ZiqabhcC83BWzOtlxBfPC1tJNLHZCU575ts91QZxiU900vkjAekJUv6HUI/2GKqu/VGe7jm76K/2NTAVSMTd9CHSq8GIWBKHtMN9ujCanE2mfzEJOENyNRJeiLsStm1NsONGFcbutKWlOBHuFp1XMulFLsUbw4HLUa0AIKHAJYyL9YU0daRNiELtAu7VmB9L8N3wTR81TrfmJ5NWrjIS+LvECXhzJntQMskgr+8X8mwYHQVpSzYjBuICtqQeEYt4jFg3xcp+XdTiHneXl3hYaFg3hegG3Go7qJy/zeYPJp/mCFbGq51JjU5L4vHElstDR9gWtVToYJ4z89hUvnU6o7/u1ZOWMPg9eqa46rRztPUiVqpHTT6DeB2RpBf7P80z0lQztHiQbuuiUiwDHytwAy2cuFoPaE1b3RiRnWcK81NmYU/LKDaKpcs6w/pHjmPlyr13VKdzng0GqvlPQRrOQTC9oL4eahH/+KZyEveS7Ajlc9AORfBnAPo7Ax3IwaxJ1qvaCwPHzqIPYkTYijycuJNxbdl9s27Q2xwj9MTQOzM+81qlSrvXStB3tXXlz/lSaUVvGaGsOlzcWV3tAhHmu5ZeYbGRAjZ+Epv7Ryb7pbTs3rAqnDDTf4LJgRNPzr/7TBcYKcgm7pgaYVaHJ2tcMfcfuJAWPFI7OoDkFn1v8vj4E/2NxhAp8jZrrRSTKfsVxjJqOajOhjH5dP81H1bIadsYqqv9Ki+cAK+LzhYy3U7cCNEgW9mVk+gz8dPSYBoe3RioCjFJxks5DQlAHqUPaUIbYdQkWWVQ/J4M/WYxkpOWMwU+HuH61H2b8x80BKrGKk+ANibqv3j83r7Bp+HSkQg3vj91nMN3erWi8ZTnbC4/RVgO01XbsOwrLSvB8L00IJAFbpkjrolnbpTJATLXuQmusz9Cq7fJtCkaSnAJRNwLlRFleTglmm/4bgZ3feAJwo+kLMo6i+KBF+A4x2/IKzYkFSgnXx+HwXAWZm8+s6wUxxqdENZ1h1fDygbprxJ4wLaSoA+aCq12Nx5uopkq/opI9apmv4sFLefnMIT+D9zFihBfvYUlv+Vj2gm7B7/oSlni2fTBO+6/Eab2q4oDFciNu14XuNr0FfkX2IzjZXP8ETHoryZmOseTz2aFY2GzmKTtHo/pYPMURo98wjf4S7wSrl+e+pANqKpvbeHHOw2L9p2Q9IIesBSzIib3Np6RSi98lJnlKeNYoP7xBeTEkIoXnr4wV1yd3VThIsCiP4sHi38zHLs1ByntvhVVlsiiEQyWZTz5bX36SU7LpBNHu/ygLfX1FqMVJy2LfS6kHx+UALOsa9Xq8204RrbTgIXlfi2vg1Rm0WCscTuEIBB8GcGnL97vJdNlvEJ6FoDPd5Awssz7ELx8p+v6sYHcmv0ZGO0Xbno1aLpyYDp7tr2rqxvI0fPzIWdvCutley4m9dTLLKtqeUfY8LF2RoyYxsCtO0PGzJGyeKfLhH3HTU7nJ/E4wAJS+C6QxUi9+u1IRHECtfCdvFj5NloM4KpgOcmem6ilHQpvHVNoGlpNckmFayO396xOCNzLtoN/Jx/Kf0sJ8UMDQkOOXM6EJYk0NOPwmMMFh8V70/wpsATlZ6eUuMxjaIX/Tn8kZkIxdw6HzDxnYMeevh120YhIEAV/v73hzlM6h9xFAa4unXXFZDjnJ7QnirjOSHgUQGpbZYk2KMflyHncFRIU7bvB6az6k0YgN9a3rKWVuhmXWvMl366w0JKNRS/Gf5Gv3quR5oUppq+9RLOF+Hz/nyRioOahbcGz4HmbnLDBabItKho2ppAnI41ukfssl559vI/7VQMQv+O9x6tgIG7uS4NWQTS9wMh/4/YGxtpw0oq/l1nP1EKODZDNKB1rdsC7USs/54a14HlN5HleCpygowekVb6OsFqKhFO91vCoJ+fuhcuEFa/gJjhGQsmfZ1+FsWf30rF93AWfGXRDZjOjroKBv1DgB94exLvm3Ehm13f3NfqxTSq0i//M3KVRqTVQ83+5Sz5/rdyfsomwDZXC2+ft/jBX06V889IK0lnJuw2iXQvhqjHwgyNWGzIOt1KGNFbMJ1xOH1RgmruAHWHzapgvwVsmyzHeoQJX3FnvU/QIW+H+ZZnwTjh4kGhnTc5aJoo3SU0+oRigz88GLfcBmVP1Hy5vlK2IpMYcpIgBvcMOw1j1taVprjC0mnVQIdm5PUbQYgTO1elNEXNlU5BfsRL1f8xK6nk+g7haYY371adIFS3OXRqLd8JzFEmCxBseQJAy1la0CG+xL/kyFBwbVxibPLtads3uIo0eweq5NTaWX+sdBSatL0uY58Civyym13mNs0cM+ftL8qG/obSXnWLIwuw3LHgLmmL8/cTFifYwGDWSpJ/bjPlWBAdBc3YSslCN5+ahAt7CNKOFtKEqoYM9ak5mCPD5BvKiDqziRhup2ScYwsV58S7XWz4SkEMcopupdK5lcYj2t+MHvkUZlD1qgNG55QPb4kEmkOSHgLtvyafFXsaszUwYAFDVnnHOq9aWa/EvEfiC3iucJ7ogvR+8Z44uNTxXtqkWO+1idwKjwFj/eTWWdB0WvcJdII4hkNz6MbBKqpxpcE6XLkFoPNqATz5X7qkEnrokHITKIwzgbrPL14V2SEKLC72SA0l5qngfNg+y6P8gY7P79G//4FKpqPGC3kcPyb9E/7m093ZGN6IVYfBdV66d85AEWap8vo2qPBWZ+G12WyOll9mN20wP0Oo/ThUEVvB88h2nGFw28Fv5bha28YLgIpwcWE3zyQ/rpYkEw72t4zukLcrpqYCriJi89Zy1Sz4UX/Uh6qG+r1GGzImfS7qMbq/uavAmQQSCHOlTnTL9DOvByTb34ZPAa2Us/2mecBmFNdaLMAo/mEEXtqvtDgjnzG6exiXvnmmGMh0PGXsSzAF4oPYwE7UJzAeOoNpEpa7Fje5aPGhCxqO27vQdDpUdmnr0KxgvcRTcSfPAmXVmlKKJ/FCcsiyExy9iMhcUmgIWDYN1JqohbGAqehARowS9JmQtsR9jTys9tYp8B36DLdEOSuPy3BSVy4VzFC+R9s0SB0Iu/zRQDBekjFAEcxVmYzO2cLR758UicsGca+xB2RBVzHA8RMZ/pbA12rLyXHfbtcsK7/vvoMitZsNfYKHrJbrbahqpitwZk89vxKdbKdkuvsVI34sovHWQPiOkXStIul/XUqWdb/wTzJl8TrRNrqr15egmA786NMK3SSYdBKf02QyibUIqxcglL6aqLeMo24NwuEnTMMEwY3WRNkkwiFSbGmmJ00MeslObp6LERrf8gFiYRk/o9sYImhFV0lxkiMLXGJkPauK7xOLKIXPBAYsFP/rVN1vylP25iQt8CHfc1+fYAGc/lfZ1KJuh4pPHtJvzSjHhunF1muASD23s3MEZQWBENttbEp6AVXU8nIRNXJRuVazuruvE5dDUp6FxoI2EDIMMmL9SzcA8UROFD5WVod9uRKsykzFveTLdEWKXxsFaniE5kDaAnMEbccJobkgAGqvGXVdWFFAH/dl2hEtCHlpkEB+McCw2MPPOtX+XodD6gBG4iYWnc8CAvs2giNLt04ZnVCYvrIWvRjRQFGIJeOslWgdqkS9aO/N3ASj5Z9NyngxTOJnU96sdeNkoNxGaEeBnmr//984NaQJ1UBPtJwvRGs2zhpGvN609o7F7jpXIJxg1cosnU4Rnf7iQwA4VHK3t68j5NanZUogZeoF3BpPKjVze9+kEfF5Jx2Ly3VZlcFo2jZSAmEYA0DYDGJU3LJpTB1ZAV9Z6hz7BcfCOPeOgrX75/8Y8jcfUU3TttN5eZcKDxZDr1YI8bebNv9faZvAMnR+cbabuA3JlOGjUmA55IQRzxWF81KuW2AuP/UdxwNpyB2wQGAgY6A+QhLGwue0zu4V6MdD+gsifFfk/VE19lwIt2NFJMGEGvWmyGSTnyzPY8S06Bd3YNEhSgYdFoy+aG1p9lg/ABcVT7uSKM8+xjbdxRJ2gYq0AcjbQbNZp43xdwaNn3GVKeyv580GbJDB1l6rzebrc6KOXtiA9htgz9O5qtRFBWdmMCVzUNFZN8ujbQ+4/qwEbrf2Z7Zkz3yoIx3+g4mvFN85fKoljJqfZzDIprHM6xn1sBFnueiuhd0BfDPhzhIpx9l4nrUdEbeT5k8Js6xrMrnQ6nakE26IZKAQYa+Z5fyrBRYpycuM4hnwun/kcFi973SdRYwzVj0PlcB4EUQ8qZ0agHKNb1v+hr7qg5obpgyto4/Q+KkwsUKCO/44nsIsGpQP36m/a8NnbsVMtfTG5XuuHAnZGUni6C64IFqsHtp75c2nCaWBZXxRG/Wyqhd8chquq5BlxzLpxdAB8cYWko4vZzqV6FbLXJrLrUCKCA6X5bLlmW+wreHnzBl/WTvxSjO6UndC77bv7dhb8NqSumjJEmRbIdT9HJnjMikHA/BCP5udUSxuhaFo4lgPlvob8M28f3FDlOyAie0/zs48aDCzzdCgkWrdYWqg8EGBP8LEgz4VKEesUCkR9qU6VeMfCK3FW8D2/ArgQEaK4T25zowp6FUnUr3H9Gjx+BrBN2IG/SO4Tq2jqs5ynGfsJIYYjM53JyP472qUmLg/FCJjj1ZjfCtMOigbEyDwJo6PcUfC2cWzaH8Yf+Xyfmx+JHDfELI2N+ArLAkNmSrzxrzp3z+oeFOlGo8gFZxO27/lqRYxhFI2X6HgvMA0yR+JzHQfL9O399WS882RgkjvGfqx02P/glh2HQTl6sU8rxyrrpKpAmwYBex9qpTzvc3yElCxGR41huzS6tEzV0TBetEDeCVDxI7U+CZDUGZBNqaIYSjP04KARV+zs3N9whDDSmS+HnfSc5VjchC/5Aa8M6iFSayun2Ick2TqbOXBkif8jAk3Z0NhGCsw3QoyvZMSs7WJn8u0itZtDVKUvR0URs5B5XkpUNxHm9+O2ELYVCUb1goxvo8nD3WbGmga6/TY/aRLFBaWMQoz2KAEAl6je25YK/1v4j0JsFBqEcgimBsXNAQRyH9L+qyOiwwXf90sEcQ3e8KdlxF1LPDsscQY0VBlpqDUrxrx+ICtE9tRZqk1XghLisAjBZHqdaxyOWHVHEsY14lBxm6UDK3lxDmP7bPaNsVZju1IuLB1FFrJQVodlXCdvRM0DmQOU4uYUiN2A4+Pb4HbQuk/CJqVcQc1Wg14HuRlhoN0UtkXc8gpU4XAtM30NjsBPeucdgGSzCxxRtMHXbsufu+CwhqxkCzF9hkwYwAh53SRfVud4hXDy85F20gasAUHpqstso1YXF3+OFdrntdVTF8XZnGmmGrf6CrNqoGUuDvo0Qus23EDDdpLIgpJ2iH02iH4lgpsfDotbiZGkjLADiMbINjOhfJM3rorV8HjXTK4nZdriuhGGfjMpTDNMqlObDf4OYgTNWJvGk6+iAUhCtJcY/8BQ7u2bK23INo7Ra3x1YHwATFwy0AaBRaCQUzW5zO8fAR9emdozVUvUbavXjLpTMxZcYBFaVwqRrrekKE/K+A8FxG5JEL7YDx5D8Q9jucMjHnfL77SeSZ6ygwt/9jfULmRPvYburdKMHb174dQjmtcaQfWIKkx6O0PUTt/aPjBxE1k2GDoDgKebGEbbG8RkHPI16tZHs6z7Wl6yu7qsKbOfKNXO4eZ3YZOs8rhcL9da9vejxCxtM8C/jvBzgp8V9nYd12dZ9cIbeqaUPUDb3UA3JYsEc62IkOFg6Hitss2yfzwV5E9mJKAAkBzJaYY4WDmp6Yy3GvrGw3G8X1MA2VhtVqW1zt8hIl4T7zZm1h1BeHZOk8If29yzSFKoSM2BUVHEe/9PqHnL7EZHForsSvzBuv9BfKcUC6/BExmWzimABn7EUNtkzoo7ewvvYFe2jA3e0APDd5VDEH5ZlUhyAbMcnlQo0zhQIQ9CAXY0nh42645DhiKp6qUGzSHxIVfTWDIEK4mX8b85dhQ9g9qBdgx2VqjuzbK0bkbHVxy25wHUAj+pD6NdeSzDcYf/cQfeqlDTxjM5bdO+TgpvjSowjQULtkAuJRh4FG9ZN0errFxs813iMH+xy5WgGlKJ/g6Furx1p5TU4X9ctrAdiwiFms5TbSZ6oDN9Ug+mM2TaSXcfVbIDauebfxe3BRFFziy9Zfm0ClUvi4LXLyWDwu4auviy6DVssYCnjN14F23CyT4KVaBGixTSYTUL76IosOw+TCNc5ZcdPu7NDgY08y25CsIdCL821p8D9ALBpeS+t5ENMdifLN/CsqKcbzfr436zv2hnFBsuY1bYuOwMKiPincR9DohpozooWBueYBdhaZv0pFhPbxfrrbhX/Qwmc7r0PGsaYV3Vh328oDIdMtsWhFSEICgoOHMUALSab/YxL6cCGjjzPX4h1AUFyOI1ny1D+QRCaicwH4URDoDd2rDBoCqbASMjFjMKVa938tFKUsm7qIaqJ9iQMAG1E3M6p8SK3mmUxOZehzdz/l1qE8471vE0H10dq/OdVOXCl9VF8OPIRAAC/0QAZAKgRkeDWg5PvdAfK0AK9MpYHwuuCsK/q5IR+bytKtRHOsDvHFFBFUKxr/f5E0UJKjvh7A2hHfY9EPcRSfX2zrwg3aWDFlV0lXz5Al2ATrWj9C8DImzrugf4FmXFu7dWt8rSc8wBSpZv8mw8/uLKHvtzcKnUnBzJ7ttovbWOZTcSKX6Pu9uaoKo8gYa8/C76qc8Rd1AlIgauNKqXMY8MhZy2pXorfCe13Bh1xrVsEvsNgRmdraqwqgoVFL//8u03YNqTET/wDRfazUSuvR6vUVmgJcO0q68tkY2cEZ8On2sTaeQEoZ9fJA5tqreN/nAUXPfTunOSSR93MniGgtNzkK33DbWdtlUIyIFtW+NJz15OXpFY3LM+DFXUOTvwgNUjF64FWgww1q0IcwUWo3tsRwU/wSvXlje6I4ek+/xsWBzyXOzkT64iKxddn0welR3UGQ5OrncVDGMBGOcfhHX7ZDBqjBRgYc95sIEhycaFIvdxdg0/x8uSP8cS0OgA95BcfASTNrb9j8yx2qvY0XFNo5ZoXC4Fqc+WF+Cv6CWjnG1j43Y4sCmU0qKJSyHCj9I35KJD2QJkMDsREUr1RqNmwm+RXiILGPJm4Je2FaY3DpakFQkmh3nP+sWtSgK424Rsv8JX6qMxBOMK5V6VqBY0iWNAaXjmFnxlZ6GDyDdo3PEtv8rMTongVRP8OKjMnS4Ej1nhWxoGhmf5FW4WYOZVPK4CCAv4JxmeCE/CPb5Suuc/bafwB2Ph6S6GPiLgAajCuN6F9r+POY5Y8lk37WDQjslpdJ9xVADqZyXLwhfFj1L1R8ZUHRAVCfjrBSO+3FwK61WJKwauVAXbJ7mQp0IM7d+VMA28t/HZ9fapQzrZagBOHo8pxzkbFvyYTdgekWtgVbAGP2kdXKfJ1gvCPhg3Y8hlfZKVkS2dmK7mBu0TX3oX5Ud/PtBDHmnqx3k6iEzxetljVHRniB4Twid36ITn0VAT5voJLJOQiKYkGeU0G0Q72ZgIuEFlo2hx1bhEGovBAo4QQebaZa5/0NwKPBTtOdT7oTcOUInhiufATYhvmM+LNhv5PFzW2S5Wgs05DCx5/BZB+reiZt6FlWdISBvjTBl7REvqdAIPpj5QZ+HXl37drrp0MHs4sSDsjPEfJ9yV78bx8GDDmZ0eHv2QUkTmsWVeMJl559qBcLu/zGEaHqxNg3bt7SvoWmfDyEtaokBpZzJYWEceXJZ0g4iNWwHLPtiDXjxk9pUj4OuQnyxvgXcc6D0HKkYEw3fhbK7oWGnbas8HCeTL3Am1+VhuY3HKhasLRpE/RSw+hrP6hN/ZiLKBl7QwsYvN1ojhyBUtj9h3Ja89tKSuamTl5b+PLRz5B2ifcrEQwTRoD/lyDDlJd082I75IqBh08/IuB1ilukGWkBhFs+jgoyawux93OI6ATiPIRMFMVf7ycZh7U1Z7fJvkviFh+Wp8aJ9gCcTPwA6bTAdLyvvo4xuvGuzHaSnXaVBJ8qpOqAQsnG6f4duESK1w6JtrbHbkBhQopcEWKAUqK8+T9lXlAIjIiiTS8UMgA58RycrIKutJ3YwB6L17kLIOzZNm30ExyqnbooHQ6Wz0LSISyXRMRQm/Va1hMtqFJQ1BK/u35+YcTuekNTpdrKXS6VYBitFjUEwcTf5ZHwRfTbmdASLf3G5NG6XKuS28MBGIYK87Ec/FdvXhs5PhUsqh12ngVLPEQXNwPiS7NX0qt2/4Vtd9AkeQpYW3M2c3d7Re38mzDSbFbcBLsQ7DocG89uKokS4DIRjdTHJRcYvJ/ZqLDFf8pBpgdvBED06zEqXwT4lTjGjPRCx0UmqdsmB8qSTJ39pQcmfWqWLU5cM8sVo5UbILvX4WT67fXcWzdbxCuY1sFHOtJSSjtzLTXT0c4v81JbuyIIRvMJNfk7iJAKOfDJBkaEqyKUjAKDM5tR2lFKxYnU6LKS8rf2Wy+qJcDjNJLoyXNzgkfGLDbyAVYH5RT+Ocarhuxwa/d/adFmmHzWlH7011Lbl7qHFi5szdbhc3n3OIXa5HflZcrnz79lNaBGSBsGT6vejza3B+0nxTH37Zx7XEJ8KhQ09rBEnvepObtUYjPkRo0b4T0hsupsc6BYRgwooVDC39Y0P6H6cXn28P9H66aHrjcERkM5i3dOPbZQDQmxri1J7tlGx3vuyHShwhPrnrzvSKjXGuAqc0FUFEk5r60esdcdb66ISyVtsZ9sv9f3GlGVmpBTCzqa51iqOa1pJUXWacXTeiReLAj6s18HkXQGeh7Gb3MBQZbFD1ktyXqgBCuRFQgqX1k4tq4+i9la/SC3WYSw81LAi1+jgBiE1XCZDVQccfop/eytGSeE7L0rvpas3RxrlZI89pIvvCKw/S/dDDyRIa4ki//qh3rw1pcSp2GTXUTLeGdUZYOaPOG5xku3ehPI5fC1qISOX0qx3WE1ylCl1mmUV+cnZVeTaOpQ6JhjPO4HzVAwEkon7KxPPXtrcNoeRQTvUGPWS/OrCucDSYdMV+OK3YcTTNFFRW5emdhUIG2REeO9qYukVdx8vTRbG9yaSSbN4tJ41tY2djkLivaXpcVJ6CfwbuWkCTwCV8Nled1Pyyetv5phAEhJ/2SxaF2sbFayEpnzpm2Q8xmqBeI/VTy8uDKs/rg1a6cIvg1AsPGUbslwow55znOhytKrzMM67ykPM8X1aXMjKsLm2vL/wuSOzy178URVZqk+CD2W0oJjPiCU1372NM8Ouf6IhI/Zx1n6rwRQxb6Il9beOAIWRB/frBtnniEh/jdqRt5dsGGJeqSVPpn078hbhvf6tDxbPBrI7fyJo7lJxmkDS26XDQePFYbsVkDOiEgkAZDnVYUJr7X0d1Sy0xNU6rrKDgoThma6HNq7pyCk1CPtL6HoL/L3zvDFC7+T9G0/L6iyoH2oHHF66MsVjgmmj4I/7Tl5T0s7fbSk1vjUpDxQacLTYXw2vZxOKOxAYqFrLc+qXyJevpydnsutmkyiP1kr9oi4xPkSNofWTYql3iqhHMhu5fbJ2LNP44BBZ1766Msr2xcuopcKhUt8XdtnWkFWgwTxSjqeLZlOLUr3T1+ZvSlh+GoyuJk2Gc1xE7GE4ItZTZrMfkVU/JDfRCwAz2pCnJmVKm2I+N53DccfaCqTMWjXNrP9FNImNqvJ9t+DvIKZQKirQTSHzYvRBb7pUd9s0dnU+zL+lKnGzpQ9+qtEgWs35R6OAR2NxrVkcTGRnfeOiFvAvT2rqEExghbpVwo3YN7v3e4J+lczG5YFoBOP52K6JnWfbFRoe3sb8yxO/KHpZdBLwDRE36zu7u4NPuJsyh6QMEp6qFj12DiD1uzD/7a5sqL46Ue4b/BcjSUAwWXxQIlXpuK4NxYNzFsdwqNzg55e4Xe7ky9/R8kP/11QB4/1y5tvqnkycy9Qi7sSfLUp5Qs3blyYiEXPnp5dhonLz2S5bGFEdIn1FlwAYgO+1oRGBWBjVf9PECfvDoJ8F1CUwjoW9dfJQlypoz0W/rU9OeMv7bqHjubjoLzPQGjlgdwQKRQ/GY7AlrzGiHaAMG0HWl0rrSk0r73Mm3ugU/GF1qLr0orDn8rmxHlS539dmRQPdAy0nMlJjdEI0ZTNy9sksssyNmMD7cCZeO4TgqZzacMrZOjBH0UcnFbwp8NzyMm9OOlpAfFr7FyiEQgUbVlQkoCISg+3E2ug+0YeyGKh+50AmlWVIyCzqtTafW5IQd/jXIMWIYYAb8lzVP+WoceQZ8CjUqTyEK0cIkS6mWm1m6JgKX4r8X7gfp5t0z1Lv6oDaH/SZHAe7BGspiu222TFwRAoAChoAoupsiCZ0qxSOl398ClakHup6J1+NLLPvFuWwjhILFQ9O8zLi++nFmcr5GQoHNtMLZCTubV1K7GZ8NM14hOoL0Sb+azk6XWMqZN8fktmiEzIMLZ2zLKExQYMbgVTOveVa8lTdr2Ha3ZZB0iWEgz+BRUzl8Kvh5qXmjEa1wiXHyTSVyW76dQpUpdonyjZnbVlNrBdN/wLI1EYy1Bd12iCGgUiqX/nEVFPE5TPRjsGUHDO7WRF2SDWssdxIsiNa52yGLLjdWfxtmUGPXAmN6iE3oxLDWhgeXPmdaxQ5Dfli/BppQN/pwK2Bb1YZyE1mB41YzZTiRZxAz4Jr1ZScYoHz6x7esodd+P4qqExxTbxi+fs1MeJhCI/2o+31BS4N5kv9EDs8LVAX7gVWINrLiSG/UNumLPQSJliX0diKUfKCUXClzgvnGOQCqXDmkyfGCrxmXvHAQfEmLAEJaIDM8Mz4cW0AHI5j3PNPsyFUooZj1HnTjJ9X8ayx5un0Oa8OmQBXLSgqg7HMdHpiSCo32JT4BFJrmVS1xWKmcIIAliCR93rRryzIDHG0RbIfNQ7/2o1gNh+wMTdZ/EM7P2mSRGJQJdYfWbVmNwHSTIumenYjJ0Lhc9hwqDBnvuHkLDavylPPbXA/rYJHcZ91yBzbpfdog6YuSAuDdjgn3Vvz1R0HvkMHqPqHIi5IWgo/YvZC6TO4juR5NhnqhOZLfRZ9r46V7Pfs2amkWrDtZZsq/hDnIbeApczJGIswIVl1L6RwP3mRnRfbM/YVjFhSqnn/n8uG+x8E3z12ixoB2pp4pYZw4IRPvf+mJpC/pRgDMK2f4+y2NjjgDV3+88AlW8h8VgZaGbVmnd637tXa00SvO8NnladwBaPoWh6ipQkZnBDXKeZhd0ZSP/hmCvXD3stf8HFZn5/gwVerZnk2bsS1H6KBVTfuH4qyWed9ukj77Z/OxRjdmjonfp6pXo4/S/owRVKJOnvrBxcYYH//zF2j5G4h3SdR6mgZN6IRMui1Y9kfJ4I72II7hYlPRgi+TpI8DdZM6UQj+QEPUuXq1t6gySjrnssEUm06qaonPzuleMM1zL+/blZswdc8rbV/xqqCWlVzJi9ae74ARGXFRZUbn0u10B8ds/n7gBnC7EFUq4Lly6rxpxeMMTYnC9uuWcsWxIaNsZBrUZqNGJG/1kOx54VYQ1tugMYIFDsKkLjDjb7cB7uKbfl7uIAc32Vw6ljb9TZ8EMvFPL5f5eRqJxithxVuGmAqxARqUkSfrF2XgitYDW7Hwrao9grcTgbFJiveNyFXiL8xbnr01bpf1zBxQy5Ah5GNyg44u7RdUL0NUv9GZiIJHsRdh4a0B8UUtaufVUsIxZNN7KMKgmJEqKwX8WZuchm4jHAjoUIXNrDrk88lSq/hoZ4e6qpjbnQPCwvFpKa4EK1twr7Ydx55sgf0FGVyN9RViUNO+0EAHIpRqE0Wuk7RFqzZkVRDSaQ9fDYJiPJaIgl1lfaIzkhFs+9gx6+vVa+PxVYAnWdAepTAEK756XgydBzPgyDW7T3gmSR5ZSBjxkaDpLl2ker96mtOjfwLa94Wru+To7ah3hM2e033of1N6yjAzIxs8DmU9SdCb4pGZtGJRsxc7+/y6qa6nBINOGMgk+foncRZF3XbLV7KKTrso5KRNVTFwpc373fB4+Tvx9gwglx2jmhD9y4oVTfDcatesNyxg0AeDK9tM/4BZlGPqzpQCWpz4KrBPcOBd91BbSjlutKdy+FyPKAiX9wkvjk5FRDZwos3WbNGSb6w/OdtAdVDWXb1Y7DGxAFay2AKvg5d9kqhPqszQ2qoV5kxJqknsG5ZOnb8TKQmmAwhcrBPb/nk1dkHrPgi2cedKvzoRSn7U1/zLgEGWEaQoYCjHKthTx0vzhh1aej9+0o0CPW7zQLbtUKnGEiwImlYURMPnqcHuFOSHdyonYLSYyDb1viKQi8owV9+CjZBruI1q1TPY7xBq9HsJZqGQuxbFb7BtNsUKxKfD25zbYwwgWY+UgZsMKpcwo9vyA9aLe2jLkQXKY6/r1PQaS8q8DdsqUoh99BjSd53ZYGY+bofSzWaSBk8c5YVOiWV1eXZVbJYDt+8zL6OhQ8Cmums9bYpPcEhvY7zKC5T6EABuEXVCjeMgPFf5wq1rtFn/KoJk5WcOwOl668uG0mPUjiVWDAFie3QruCd7FXUSlUZ6ajyzqxVXhGsMqAa9lEXB+1KoPrAgs2m7BWUQ6D6eZkBA6Zoe3brkk+bmhHMgxnxJSP8uK7jCWcmtXymumQL0qCWMkhqCg/+FYIKGUBFf9N0CdlmEY0ww4Ed2HnQz+6JhUTfjtCCoNewJzLUssM7e/1gPCda/kwwyxEzBg4zsm3h1mim6vo7L564PVGIgDlAD8SpX+thT80Pb3ve/iCwMd2GTzrr8EYANruZmcHTfROhgdawJc3RFyfFgaB8AlqpuTvf6f/1zkXaIgcVDLcZWf/ur6UexQ0kJoErp44Ha+j6ud4xQTrXnP1TavCQv015ZGVb6Kkl98cBN/L/0B/EoDmc6ulb2sjcAxVmQfjQ+LgasgpQZmMgbAHurvtWegGbK7N+e3ZnaGpYqxN/GporTkqpbd1d4LyowfExjoi5uR0qr8kpJb8qsFBSm+HIPH2PmFZcpnj3CPtKsnSk/kc4ZzniGyrPfw0DBEpJ0thus5kQ2CFndbKkjzWrcCP9i/q987LCVZ8CXdtTH0emTviTMPYTRjF/g2nvJvGz64KGfOYAy0kM1cd27RFoRpYc7bgAfq/cCgoxfghx9FhmdHpWRX7FBhQEloQrVmLVjbFc04pp1UGhSUPoG4HBx45WBRLSenBiAMkqcxEty/fScs1FLi8v9sKWsT58yH/7EachbRAtr8js0xx1DQLV3zZoTmun0CS0nT40TuHQMt7orMFi4yhpI9Pa34CJlfX4c3RtGQ57MxtR5bujgdINLEwfbvcjbUa3TvnaRs9MyIC/tDr9ngTs4NrxpuegJuC778UvDt+RT0zjDVi2+372MyqXC11ryTJutK34h1L848wahlq2bvJMfplDGVshxwOMokj/IwFwPWmA9hVta65eT+7P92gTFN+3DhQZ0LbyQm40qO4RUM2g0JW5ZzGXOipV7r1SethzWtk70kWeVs7EuRsoTVoClSZuPlUWKs8K/c0LpU2XmI1/vClnQ+pNWxdmHXergLNhhuPt3fQ53Kl9k3UQC3ObJss/81AALZMs+7fWrRFvvPc0OW8iigKtpnc2VR0TVRSa152sF5KUkJcKGXt0KagdILc7yPIXniiDXDYDcr5PlrQc2b0AVxItL1ImvapsxXl0Ig9svEQfLPYax2P4efFT56KI1ETzQ6ZhdVd5r5SACtek1PaqxdJpsjTiMU7z13LOfIuXHvkNmlFqoFovw7G5HJiA63HHcRPmbNqAibDwS3tRaWUJre2irpgNmrMGjseyadmreIr0hMxhQhRY9qIHKQf48qjUrNB5YC3gMpNRnOG57EEpB7sA0RWt8rhWjORXFVfX9xzpMNa3RIHKEjLpF+R99uCRfTxBDO1+3IRlVcOwLHvgIEhBXPHjyYMySrvJkopZDxy2RGMmv/radFHHt//1y2zYoArEMyYlnSdahvKd/YR9N4gKeQdE3E0Ly6k9xXn66VmK8avY71C/ugperdLgnNz90pKFVUouf4+joCgtSzO2nNL5xuCCWRUxPiCCT98K1b9ibeEEBiQGKCt4v2wVq+42wvdGFUxHUi+ZLta0MN9OK2k6TNarTipfZftzlufKYbjMtIIWGmouILi01OSBkvB0PKUhnQB7LxfKZ9hfKR5GfSvZ2ZD+x0zOPeFhTHmqTec1PjAloBEXqGe4WNUQd1V4z6Xu+TLbPuBQnJt99C8xXKIFN5oPqSMDd0AzLLq8kfYSFfdmDo3mgKf+BOkHYKnXMaYef3N/pLLK/9nPrWHy0SwmDIU6CTzSqHaLcA7PrBV3mm1UwXmsHUZk8JeQTFO4dtMJR7hXDuHREip+99WyL29riCxa0IJYlLusYUGwIvvxgbbOY+fj4y4co5YK9QIoEZbc3raEMzU/5l6ezKKkrr4XC+l9n0c4BwVqgAOJZwPeoageNaM9xviVjAO6htIEvFMdyQrgb9Ac2M4bf2wf19oyjNuzhhXXEkMKLbRlFbNzqGmPU8erXxbYL8JjqWa7e8GumkknpwPf48eyeoyWmATcLWx5UIGRAUhiNrQMPnCYa6zCNdFAfq7Z8H0/QaW0J07teFb3HkDv7+mYPwf8mCsZy6y5d7wv+22QhKbTen/Zw8BeuY4vY87djhGdlQfSJLdiscrs/9dmQITOkVR9Bf1HKhAybAAkWegIaAc3zsdB4+AdsHjGioRE0uK1t60NKkPWZPsMiKxc9Vxfn+AkD0SaSQnNvtH8dwyrf2maqpvNniIuqtKdF9hPwy4IDRZ2RxXtVanW+9akZDfz/j1Vg8OQ+xcB+tILE7wONuapVEfhKAdCemQo810lkuWiS55A62xxXKy0r6j6LHSL3irmvUV0jW4d5kNE/YQc6odxxvNYeBjIL7HECJqUjYdB5nBxLPGIulz3ELibTWux+N/ASxUMsMp/CFMkbL7cGLuOTU4LhG2+PgDlkRbrAYAJLm5bM3LXZ9Kxd2nmiUP26r4/coBpu5FjX6gfVh9PgrElhlzmxHGkzaoJrF71USEK+RIFBOcKPga/GV+tuQY4RSYaaGwlMrP2GubVIySTrv9xtgaRRW5QqGO4vtG7ra+7pIuAoVC9SfInyF2uh2VpVldq77b4HWf2AzphJQcDXMsYjmB5LClAdIp9+V6wzwWS6lLe/UfDi5LtkGD3cTnZwwLlWmR2Jz8Ho3xkUwhZVEjxdlqlPKeTybJdYNCyIMCktkXSKq7xZpeK3OkyF/rdfmr8I2PjujPVYJjhBa70Z9zBYrW674lX9iQfZqiaPhsLVY4jVgjJHo8SzrV2Bn2yeu67mwTa5iIRJpj7Odh904x5REfDDsqga298LYpMkXRR19Wcm5ysgeKdwYuRFX1yE7luAr/pPFO5j+tCTCIY+7pb8u8fb1livcAnp9QO3S+YIY+PQrtjH0jsH6LM+hZ3qlyStuTth7ycOOxSUu7Lg9bnFcn94V/lrqGaLOQee8acwx8hx3jY1gxORJfitkEP53GWT4H20Tabtyufs64qec3QGc34nR8N6wkcP0Rm7bIw/LOOeZKema3Y9UxXOjHtRAFQe2TQ3RjbRBx+oHoeQ/sETWPO65Vp53Ijvg3RRHglGbUtFmICfj36Z9d5WApjMxqlqNZx6akhHxCu/GYUgYLlcgXkS19d1ZFTPNMD/rdkKjkpwrxsjYE+5EB/qy9yxhfkG+9IhALMQFwAuYK+n7+NFhm2DCpdpjrhlI+1l0xGZDsry9hgVRfQwddja4uq/fjL04qyHmFW/vdym+jafEUxiigOtOBJLbI0XkVeM6kgReVTltjPFJiKIoNINHtvzzq/NpRIXSNxxdrX58Hhvt9Y782Qn0EUQmZNRd2ylCXSD4jr46wP/LZ/7+F74hErfR9cfIX/1OObVIHFUrRfkuiCWuOLisTK7SXW0Fo4YxQ9xw87h/PFpWZQ2QQZ79WC5qqjoVdgkFfmg8cEgamxUoljcfZbNlw2nkqPx7UWx3fWc65cXzR0kVYU7R27E91YdQvRZGqc8JQUWzeq+JtljrfPFEwgb4kljI52+UheaTnFYWMzct2dqt6KmjcqfKO2aMhjGAYyeip2jFaihzdHLmy83aAO8SjsyEV3Ek7vBvOtoNFLsgW6tLl0Yc/fLYaIPxBYxOMc4+U28pcVbZ0R4cDt1Wo0hr4D0Y5S0Mgbis80FuGV4XocGmcyzALPbiSaRSn3TNvwlDuHRtEKpQQ6BfxVCIduaqwe6VdLvtznJj2Z06HfXpYdKQ0yFcClXQ9xvJORGmH5hYUEUeQpx/n3ArR8cK2Jr/UQt5v+XPV4Gayh4dh1CKw+CsiME5IlDjX4tYB8rDIOG+K5w6DpxFkuxyHjnVvjIXlNbUmNk0eXmv1WNX4eubcUo4+LTWsajtTPCttSA1aS7lVhhOUzHRKondRm2uvx1Ntc8PumNLfuOVuDzfeyCqBst9stJ0Izw5VL3bS+NDFPNRIsyrJebD38Qz2rDMXHtG0pzwCRdgF19jgJGnOWld4gGRIxzLm9mQQA8guVfHOL10q5qHrjTu08o7VFdWBLQ07pPsoMtEDpufAFV6zXXORITgbbgHrFt/gDCVaYkBqNNXibQOjhILCE7Z//AkTabq5exmD7YYXgJ1LD4WmFvrezv98y/I1IfLwIc0tjfxJ7cpFRhI+fDJcsaHcwgNIrYwLyYawtIqbOV3YIrdCPC5QOdK8se3zIf68G/GqHGM7fnOUVcU1owEJrcQg4AUepw2uHK8HtZdVeeNSLsj3VfU+2hoFfkX+kU4paWb/OAbYvC6BuwfFNSLjHFdccuRFwxeJdLTK8d/OjWnMOg6QmyV4TtqsnTmnpaelrB/gso2FvFBMcMD086ZQPtPmEyE2EOuBnk8qe6gznfbcgK08w+Z8i/coEsDJCza9TfwccQ4J5ULR2Yn6s2AIr/xRcuwINivcGXhE0g2pUQxh7K5H+QjgsL9BKNtsT76GAZtCEis+vishB3reGcYZqZMGrUC1I/2tPBeZryMeKkQpNg47jTgkw+c2Gee2kOKDb6D+8zpBjkjZq8PAcOgSHILF+vXnbjLn9tS5bE4kMvhf3iF58zbKZFPDzeJbSJCavStcJqDmGKeFktVhnNI3Wx6FHK4aOPSnG9O3i43IUsJNDu6/ZX0Srr0tXKYaK+y/vuBAK/q8bIUTFBlYk6eLqxY921CmXfU4wJleT3jaTPTHBrX7tx3+5lYA2iy5Z6L86bafxgNrlDp0YzYpA1TCjf/fFvlgu4HT1pwBR3jNJQ9FthWsu8QRcSKP+D2wd59+aoYP9MR8KLZ1m1JU1wgVtlnRp9FCHmg/p3IsLEDGuONyxOo9xVXIiJ7hD8I6nrklX9xSDMpn+N4q/DAybnzbM96iaziwmi8jQac/P8lqzVyX52ffVQxmaroTaF0HiK1Wpm8L4AERHa1HdDRWEaGHmV48P4gCCVoYb6q15/Hf0Us0qFwW2c1upmfvbbqdN9eO+JLCVTPt1Q07ln/FIIBzpF/1YqB0VUVL1HyRKpa2OMF3nn9A8xUk0H1oZj0UO0TtCBd4/c3E+zQ8JJMkGURfGqx5gMSYQCEE1aLtND1d2ukxbzGKF95t4G3yZ6e89nw9WkgdF9eztErEm+aHkHBb7ly0TgCBLo4BulCkBeav/1P6N2qr/avzQPmgOH8CnKM0JCXcd6I6MVHHgYLdxSMDHXsBW21BGsflFnx2sACZvuOvdNgJVwb7lcj31K3ACiItJNo7U/ehr242AIdUPc85ms83jnp4sZR1W2RyQA1J7lfenklCVf9kNtR9THgkRCkKU42GsloQmwgpM/SikvjZIB+oUXQFb9MM8E/5qsh/paKTUwQJC1Jp1elyuPQKAEkA1dYD34ZEcTzbG0YSMsk1mBOwr6029zXRjrUZ2H5mn+/Mq/Nfcr84H2yaax+y9eNbmyt1q4S9mm/czxAt5P1a0IObSPzWcF7P/F5HIhT1r9oygOzI+juIfmWisRNIhph1aozCVRbP9wqyVOr/4LpTjBQwi95UXZXCCwczpakRkOexWXua6w9JIjqooioYSR9Uz5PkZ2KDRKAY7IM/CAjDB/29TMHH/gUMo2P658lN2XX2+OZvlApnxI3pNxrZ3kK5PvLfAZfsBkG67r+VLu8fOPj8oTxtrcZtMBdPxLn0987H878jKOBi0eK+rTnvxh0JMw49r/OWbjsGXkdsQe/1p6/8I06EyhggcesVavIQiwIu6F60tvwGQMo2EhDUtrxjHN3uUXzoJpv2k8eGpNLVFBZ9foXUppuiSr5WIYDc1iN7X05F+y3MM3urwdFNB7UdbKSX259i4OF1oF4Gh9O60PnPCXLXotlzaOOfvi2TxVGsAxCkhcd75FsRVH+eOs/cU3od8D+rMUpfHSxnAsUwmLJ+8ArC/ycW+jB9qS1lHVr2sWT3aIx4HYyypkq7C65hzxe3H9/wC9Awj1hY+GuIujsMaWUYbHmuecA7JLxqueNeL3yLCHIWTpoBynlL/wwJbntdNYiLICnrCkGNI2v+RcyCabbPwBSPhZby+cP8MyF6h/dIUtq2UpSgnNyniMq8UQU2JwOAK2mrgNEgqo88yN+Y0kNjGvNIUakYyyOs+/ooIlhpN5nxVMzCHjNpFlTuGsw0NKSBz/gQ2JnSbA3+hutVEMDmFfKVpFVL1Al+oIl9ndiD6OcdPqettqZWMtCarMp6RoSKby4k9Y6sow4Sbi5MAX/Aa95GTRDA4A+6zo1I88N+cOkZB63hMHci+JRBInCZa4iV8GdYpTngmYhY6jgKF7p/Zl9S1xxNG6it7pUX9lMMWQ//BluEXx9bRDMdEUyqZ6Sz3i8Ky56zTGYEek0H75eVQb3CFXWSiqcpnekkngADBR3pW4x/1rlRd9QnFYDIK6UArEjm4ynFVGEKhQhUZrHfxlDyuL/AarIde+l4ptcluY1CL0kumWVnj3fVJAFN1eIBClz7bXcUjZdQnGOCI1TEEBQXpx1kg59YzsUyH22/X+xkWGYhS+CuO+lzydmCSiStoYDrkwURdLwkEfjOR8F2pR+9pjdrxu8YFmmHVp/9EbxvNhXup9GxmqbW1dqJ2cpbdtjw5D27I8u6iwCTDvj23rSvddKCZZ6924G0lUJzNEyxzy863VCxEkQyD3vDLi6VdUuYz0FGaFVodxn2xa2tLDy0KjkBOHYyiYTUXJIEfO5UcnCdXgPjHncYVkclKbgkv3w+HK9MfFDmkOSQJ//sstlNe7Fuoj2A+9pP9Ywbu250EIr2zRZKJeooZvMClZctXlWTs6CLUHUA+6nCk+yqzO4vkC6LKLw+cN2WOR9KzVwSDBG3dcMr6fFTBwDQs/qq5HKhB1dsUT2Aq89mSBwysRq8cgPpTbfzkt9130fOqjrRpLrpoJCtmEUwIPdHycc1pykwMpFgVlBDdDysW5BNrKJhi+ycdAjmWDD7vpEaYEvWPKgyTP9YDYObTL8WrRpJne8RlJOmFeNdCwW1q9Aig+fQiIkdrnm1k1IbgRETzg9IYTCOCLGuIhJA61UeT435pmxjRQDHX+Rsu9L0ZweKRjCt8gHWax6N8NBq600BIykx6MxzdaBbCh4xr5sAIIw3Pub8k0FxS7TGdG8gTu0JPpwJL7JisLlTjTW8Q/cww2QiikR6Iep3BDvmq9oQbpEev4GTeWaT/tQAECYFdSQ97DQTrcKWtjr83s8a5IThrcgcBvOtz2S7PZEQWV9+nlZPv5T15adYdD7jKHATMY+iPPQzi66AOPpYkYHehtwfp2pOnbfUcLRzbTQaPgF0kWMtA62kJfP2VgLhXtLCE7A51M2IKtZ2/9p1HoGtYizSDj+kIz9M645KzzhUyME2VmMQ2IBe35scdTLI6V3YjylnwfvbSUW1Ko35a0mfGerz4YUU+inm+SA0/tuxfIjR/9o9CaYUZDe/VfE2JKFlV6J/qf2J19Cs9YiUgTHuKyxoVaSjoRoYofGo10GAHutoHvpE0J7l1IVUfEgV63G+V1p/eipvx4mYu8FXT+a1oVfePUpoCt+/BxP75cC6a8x65rTqyDRGWzE1YuYzfTRVa+GMf+HSkZMhWvPoonqxo4VHOUxmH5ZjFI5TauDPMUy4xF/psqcYQ2rve0TPgpD1sxUG51lfvT5Iy32WybeCSBBQk6DUWi7UE3jBe9arNmYXrAhTsYrTuysvkDlDJEd0sg+W7waZdTIlzWx8c6oQCafibJV9gxLH+MWjaYNRtwbTJJVlz+K/J9fqyDa50xHId6anD2/4m+ZxQtz0WfJnWbtsOmWIZZ/zXR6nt9b4EC7V4juiAupUl9JbIke+2UrWbKX5ZyoZYRhCFtbLyCKhDjWdW6tOxSJ4oq7zV7HF81Z5Rb9D2mlh+wNxxonnXdm16785C7LtK46LeC5WoL2W24HEZo5KdNA0KTl3suQN60PDcypFvzucUqoimEIs9okPtT7ODT3ob0zAhHkqNp2z5v7avjl590kcpE7a+X+fBRhgWpqyHMuXJ9CAJMbOMo/KESxoUQx4E+6XxahvON7IOZYYOFutTUy0EUO0OMonD1j8OB7pWuTf0D3F9z1rNgJSer3/wVmk5wX4uLnVZqDmGxvrBeu67hjo9Nj6maaow83BlLukt+1BuceASDJRPPJRAnispVI+QxMkMjbw6XcpJtBbiD9uqZA1YUbY7GhXDyKot3vigTlSqb5lEZ36myqMV+DKq/OuOGg07jLK7LKMTq918gRzC5XM8Gimnujwrz2/q3atG7rEOPM6R7LimzNjiidfbFJYyxIoy8ls1eqRSzgq1I6x6F/CODFNAkNpjQYYX699K0Mhh8fr3q03UIaXfo8D/f2LrVxKm/PnpbcUeHjoNMiDjb0Hvr4yM5nJPqwWpJbz2sJ34Dlwj1p8mZK0od5cGiiUphwIGBOEqyUmwgwXkW4J+kC3epPO4ZyEGIAGOwjrsSwys0KDHSIoL/zypiI7CjPAQ9zOR4Y84gHO2bkmuXlF0xiNl9amlpxZURuLHdIHKnsUiuWqdfmnLWBGGAXp7xSvLXmRW73Fhmlud/QX4s5KZT0LMFEQkTulp/KukIXU1aBFGmioFNq0mLv7calu2ns6HcOuOh7dPAhhwY18YnPanB/Fb4eMT3B3h205+NDvOKAjVyiJz1EXPfbxsijwydikZTh+N8aVQMdrRPLlSbhgYgIvlH4tpUe3f8+aGVCuWvbleBsUlQ2gdI4NLEeaIgz6s6ocEYl5XyKYqk5jQmrTe/uyeWHbFeDmJGY+Y2BTGhxdamc/katowKPhL8mIpm8CfaBxzwk41mehF5GtMYou+GI+8/GOYLNvJHrKKjoHjuUQ3esfWFZZKQEpM4tpXVxpnqCgRyDUJKgPlFIpBDTagz6wmSJS+kUp2dt1QtdewaUZnC+umpBrk4c1a+n+LkArTUcQ+psqp7V+QVX+1xtBSK1GwzbNlDY+0/InRxy3rlyFZgtMkDpvCHCP0LoR65phuMJqaeDe04QeoDAvB2cJbcRht9wnnvm4jox+m6TrGbFlYExDUHU4ViBsKrcCqVgRo2Io63D8t6VCyR7/xwMHkku7J6BvuvjB0lcS3TP3lpEQPPqs7bs4LKgM5s9MC0KtH8zFoF4gP0wOHHAn50SQGgtjDXD9ZS3Cds6X0T+cW6lkTM84DvZt4L0+wthyOtl5520Nr0y/WxdLgdlDHFl74MaTc8ds8sGqVrNX1V6YcHSyfYI7QTDdAUIQQHZnT7miNkewqLLEMSYOLQ0ga0wzpibjhw1a7A8u/cLbQ2p7DBecrV9YpHZVfOsP5wQSKvQoUVy+YVydZfmg4CNkDyuQ4yM7kASY7aPlLBSW80Fv8sdaGBAl6IPsV6lnL4yNCzIGkMiG+PnEj8g4EU3ghczwvOyWRDmnjROMRX43Mds32z2wgvuXMQpau3MiRQcNDRjdVWyRiG9Bwqbb92m9wKeWdTe6jKfEAONHFnyGlyhooDqgljux1xFIaeJQe+Wxnr0DMnXlmmsppy6HfLGTNqlcT4xhW7VbkruJrUzbHDOe4wRZXXYNxdra38aCar23HbNthOsd4/Aj3pvj0oqBDNr8ECATEAb9IU772IiLUoaede+ez+kjscFhrFPbjAzKb/nWHhL5eFspLeJqygCQDeFWF0/8gKwH48OnsoQdfhl/yeCRdpQA+z7yCN0LEGP5QyviAo/P3oefcU6FpfLnSUewlN9IdnfzYUTXbzEFi067fDJ8tjUSsf+OSWXOhSBEIghkyVCkef4FLRfvxy5F9IBCBobqZuu8O/QwKG1zisqq4eQA1ccwIehZIk9dHrtiRpm1Lo5Fasc+hxnJvp6UzKLht9EvdyFTP9qNel2vU1EA+jwrgqEQh8BugCiW93FB9tV7fVCd/TriyjKbw841bTZbAUuMkrLqZusMu3W3fxC4kHaHR9+zHrJRd2Bss+G6Kq+sg5UZrcFtWnmskRkqQjk4mSGWcwkHBVXMF5CdZIFTTj5VtUSjJyMz3zWUSLSiLMjiZkK86sSdHmfFRClgNHpbCtsQFxgRoJofCsoNKV1YfK95B/4tDfGRu58uWdR/S40HlIabqkmTTMbMKR/yw+yc/5hsrQruJiapcOYLryTuXxZaDG1eQclQRl9FRo8xEYgw1lJlbmduxgSMDkXdtdbByWhEg2t2f3ERsBK3Ls+lBjuFpifzsLLMsXcivrNkNUSW/i3bruSaHISppsnnBir5fGumd4rXcmpvGtZgt7aBofNxdtr1lJ7XwzWEat2Cy2rsnWj4dA2c2AJAVGwtGBS12VfgLv3girTT8wbys5slmEVlEemFdUgTMLbgTMKSgzeuA2aTYQLW9YejM5Uq9xtRPiAMblZ+u4NBwVEWnQJGplVMsuCAm4ke2O1Rwcj+BqauTCviyboy2p4FNh4zQJOFhbN+jiBaHVPeK+3pATXRJegTZxmlXl9uxqEq3YGJVX/0DQzFzU4mT6knqW3Wq2bLgcdpAUbLPbiByR+fTR206FSPRZqLGD0HMjMPL4lSMmpHqt/PE0dOeQMyit6WRJLe/+t2olgU2+Bs7/vileQ/UqDx0iDuAXTKEsNVzi5PHvIq1k8PtB3/MwAL1OymENa58q8mbSfdjyTMFcqAwSAdNgtWH28+gVeq/24DYT/uhZiIlv6dU3VeTZEoQSpg7zvH+DXjjcKyn9s7ZlIv/Xx0wPa+ciqomuhjC9XJrppsr4iVeVNTIHn64wvOHwwqkfsLiJQUbmF7YbpH+8zm2TD+rr4ACYHZu6i3ibGGruoKthYqbGtYhbQ5VFDRNETxuPDCv90/DKL4C+OiVWHwP0jt8QnHNafh5aIQFwSVP6Zq6Og3igVbhf3zgGfk7Lis+lDDy0i/RO0gQWuaozsdzU/LVj7b5IMefw2AyWMdxhmZU2Toj8zdFXGaw7BIYV9IOKweFtFElFbXqmIlVL9ICDiF5frdhtW05JBilMswtoit49A//LkpXHKmA3S5+5+VrO9157DZGQLld6gDnc5uvTlmnUu3xLgDGZQ/e96NqlSnD7h5debakAjuq2eTYXJ2By0mHqqRWi7cbuwA81AQqm6wGIuqh154q8jBoSxa2/B8kcoYYNZLCKOUgFg3XLkE0I51GemwiZmTWdC7QURasp3QnkAHuRtK6RcKet3PG+iqYB84fItHIkmXatZ7sqYXkXVOUINli6yCOzd7PEdLC61izLF/X9WIFIgJfc1oxq5zrLfM+terWMGzSgOYD0GLOOjiwg6nkBvce6o7IK0km9TOuW5n8i+0bBB16TB2qy3wJ++Ecfh7Z/WIloIYfg5qME8FBFHhzeah8PyEEu3ZHkXdhRJJygDfQXbZIsCc8gY6gytcbD2b76y0tGRF/l26L4u8I2/m3axjD/V4oM0KupknML3JHAQrN3Db5uncXgBLGhJ08rVNooVSHn5/1J33eAUoBa4zvsSLjKI5xCoExIgMPONmqAKp5ymH7f6WKeFUKMtMyiBsNKA4yP0BAKAkQALRjiV6EARtpmjFhgoNE+jHFEk/JewdjpdTZLdChymNC1mhLLX7jBo9ZFP8BeGIN4WSKbKo9dVhm6KTQHTgf+XakpgpwHoGspIEVMUJ0FLGxegydhK4kJ2M1TuWkpKCUzGCWpssIP+sYZFhlm5r7X/5eQ0lmSXuXCQygxfgJyhQlJRQyz9wu5wFe46bJ+X+EMHWMYXyl4Yx3KAZ66cnGOT9Qlz8QtokkvdTyWTcBOCPzgD+SN1EH27WjOkJryJqFawC2U/GXRA7jDRCegJWYbvpUtOM8Q8TSOMKhSrEoPS7sp1L0XTeDuUVBIWF2JaxgowfTWXk2wfTnnAHebg/m8lPAwsT9VkPvRapaSACoGifHXIOpRtEj2owzH+6JOmpNZLA8U0lJVoqSxk6iOcUFlEgLA/3JkV/RwcQfajTvIxn6ShFG4lEs9J7Cf7u/0ThcS0x2SDd4gK11CdoGcePils4/s+1eDDvRBZl/8HTUjrCIkEA6WRBmmzxMGKjRC+jmDGy/EGUvjAXTblPPBtfO2G9zBQhZVyD46/k8HrH4jQCgPZ0yYFT67zfcbw34pwceKV3JvmF9dMYewNpgWwz+pkNcN8nwk5oKxqZEtPFK61uRAKHED0N6oG/vQ1zS1/rbebjz1nvJP2V39JZ3/U9eQ+fa2vKswOLiifUUjcLJMIMDNWaJbdrLFxwYTi3FczmnGjSs0XfSxwkJ9jeYS7QzY+F6mVQ8F4tcsHsZtdnXI1xEn8WEwTmJjbvRTP/vVXq0UNG6QzsUlPYMvac9meQWP3KhSyHH1OEu3y6uvKTYF16M/fC55khHI50QlP8irtjaylcQYX6aDwovI3XN4rH4/DdVo08H5DR6rAtzEnTmXLJxxG6d2nxZ1cFxI+raM1UEejbSoBpjfVEZolLhO7GTNaB9ivgdkYPkAnUTDYKHN58ob1VE25Uebyw2W39UEeYY15wpRuwKQm4rewzqAVZuG3N1yqfcjxdNqDjVI0yIiPezalj0MGWriYpC2jo1Q3duAs1Cn78BMb4eMW9GKsozhBhXtryrzztRmCJauMBPmzuyoJdhUtrr2DNUynS8GT5pLt7sGvWjykGt+eRiukbag6Ut9SE+I4mZvCoRSBTvMRbGOyGWTEBUoIR0lTKJ47evUf5I5gvIe8U/6nn+FNFMhCb47dWQvrpeNt2ZDsm09S/pSMxXOtfH71fr8bg2LY02fYJK/McRgtVv067XA/S3nJXFklJaYpCVDMKydjKJ0/4qmA/ZeKaOK9Jt8FiWLaVIb46NtTMM9sRnE45b3U2mvROS58BAkcaF3skoy63FznIbtcsVa1OVOpbqpTfhs7f/sn+HWNJCEWvi8pY7Leo8ZNrTFWtEH4cvoVRlgixebfwx9VeAnbRWnELHsltYCdC+PoAKpB4NDE2tXGwbL/K0czQEIzgp2gN0tko0NjyWT6h+bzGE1bmpzFCucxiW3XjhYbljqYfac4sOH5HM1j43Tq/72fvfRLi2alXs9tfPMk8V40YTpxqx9mO/PF57OlHaH2x37iG3XUoqx7RhZ7N//imYvR8cDP52kU9CSLy53SEm7wZwg23aS1WVF1Ht1aRl6DA5u2ZpjWACsF/uhlJvxee+ig9d2y/UQmbyIs7TDEjNAb6TvTtZ0Z/Oi9IYqGnv5j4NiYFLmTE5klip6KkHkZ79lsJEb7MsKmDYWLQKKEzZDv9vcOebkKo+HYrsg/g5XXoXcyP0qVyIw6aCnFBVFcfDitnoiZ+S2Wt83ZZ/cDvRqCHLDRu38c+3DW2obbF4c5uYqmL/QUKbJhYp1P3QvVb1JwZV5Pn8riyLTot4QmwZNQnaJU0JyyirZ+SDqQ41/yzBWniLt2YGm5MvuDaPFhSOj1cUhtkM/bAnTc7S5jFVlwBTC/HIl8u9Brc74Ls3DkMqfxWZgOh1Lz1ZmYzDbmbBdkLGBo9gvfWJPp7b2karq+xOUxa54AwSm3uWByrtdRMK2M5FHUHwscDFGjZYRY9UmAps3cMurV5OflMZEElILQsarZAv851Nt1eDL46dJNniq6twsm7/3Xtm9irNUI5kCFZ/s+WbXqUkwOqJwTXi9U47y6hOLsgmoSTkm0aklkZdOljRbSiSj93s5O7knxorJ6+Bp+ADkpd/wyHfNaqyugLdr7oYUfaoRleGijy8YkP4b9dekuS+WxoYsJX6dUSOTfGWxHLoM5RMsm3GXNsgrBX/QBfKgXZIlQdMvUE+jgXEjk5RwSzq7S9zTIDqMHEC7OMK43kHmpaVuvuyMWlPsXrfpIqKn+Ng0MvYOjQtADNN2UuehaMKj6TCw0/UBOMSUJGPZuC1uXzsqOgxit3deLA3stj74db8+uUB8viK0oJVq2kFSQo/w1/t97ad+9o2+NZHENCg3xZ46BIcIq2hmub3sXvykZMyZg8GtLOpD8aCePCSVHALVHdnswnlQ/+13PX2cBW7RDVcSLSCSnLLzUDSW+2qsyw3EqIHhvhcZ1dv0VXiQXP9hC4rFHqKRmFATzhNNQue4X5AMH7i6sMZY2wtuv6CSps0lOo0OXjVDTPoKOBjLZomCOmw7WGgfRb1diI1QMQdJddMUU7J/AZCj2gjXB9zoVvIDRJSxwqueClqiOToAPGYvqiEMq2G4pLpUbasodAgN+G2Z2bY1iWW7vfXEw9uyjDUH5wbcIC9z83QgTrujWIRav+7qYnOQxN93Qczb5UG/q4jNfcGQ8Krbzj5vVi4HQVkZ1oo9PHBm1fAnOIEaXyuevWEVWFG5+5taLpE8CzIC5g4D3ceOledqWcowLAoYdOqDn3qxr/s/oaOUcSTcsDOyoMdgMClpKNRZWsTkHu7w15pmCy9AYY483LGVP8En/2atnGWbRUj6g6V1c2dSSa3UBH2VvrXqM3ni/6jjBgEKxfqhVRg7xzV+9ZmAGhhTyPUEqPYNgo3EUrA324spcVuPQq/UFZG2GItSvqV8+yPlU8Sg/qywdNsJnWRD7v0WHLmsz4IcLDuiV/X+9dkSyMGYERrdcnqbaYn6pGffEsMfC/PRoHEL68xpKbOKzClo+D8ZJ181sj2XxRYTRf4l9GhGvNqhStqpW/rsZRi9DWlO6sxQVzmu/pik/Qs4gtmhkMBOhYyT2WW79ZPEbPugmv4Y6qyOm10bRvKMGp1YYaMw7V47q3lGaeLIRc3IkE3sS4MzeIg7qQuUwy+ATPk/b9Eta1k1pquaoAAuUYgwrxo/76WmvoqVVutvGVA5xZhZa9OY64yvVCYuqBiwEvfjROBdoL1jZxxggVTnelG83n2l3vvyGKVWV5UDDQFvYlkenprSJ7x7yPrEP0Zr7qNrOQTJ8yK4r/QR1aPAe2L7hdaWZhX1iUEbTRipeAJ0dH0EKDIkaZzdCayGtAa34AKb55bdpOj9VJEE5MN1BgAIbnsPEMe+5r9aECiI+ryXPDdwkZ2e/HS9u6wsH7ExhFvU+dq/wdHWJNfrS0rwLVX0gbVJzy8Q6G16RGzudGGPUwmmhRnsSzo0PJsX4GKR486MiOfJS/OMpPjWbHVp9Ph/+0JmF7bw79kPUDonHlLQa2kaCWd5EToicTR5XRBydIl3h2A18zgxfFWE+wZZ2VpmgGvqj1RzSeO8y2nL4S/J8wuVTQe/7MoRKTTv1HiP4+DwApCHhHZzXDItqbTsjsPZ4thRE+StNfhq9RRTqG0zXYRIxodx7LPkKhOi4D6IcLbdnl5DCDEm7n5Ylqh8V+wJLP0hMYNqHX4mNNu2ZlP9UgdEsvyFSOzdzQGudc6ZNNYPU8BualqMJLY6FTcnGRfd4Nzn/jesssZtu3eUJomLGg3GIV3PLQFSk8Gqh9enB7YPaYNovkgfWaF+zy43PMZ2ubzIKc2lRKX7fgieOj9rITSGQaR172zdfDxqCYJ1o/2yQ3V/kT0BmEqZkwT32D0bfHsMe49EjtYHFCttTiNN9sRHf+K/AfKjakP1tGRLT2hVDkQr0BcpRo4WJeI0DJRCKyXylumqSy/pWPZ9Z8qIT01qMoaPDXF/Zl/RgLLox5Afk67seHhV2u3ZX2CjLBjRPK/I0pSVGPqGhheUYVOZhiuIGDPx2RS5hizJoU98CojsXl07fZyG1ztlgNvFCB3qY4Q/E1GFeV9vYSoREdkbXfI+gQ2s0iRtFNYC3skIqfu/sLMliHELycSdnzEAzVe5UfzRwcf35jdxdCCNihm7b+zYkwSvDF92nl1odb7vpbVj8DvaMfmJyl2sXp3iYwXHmp3V3Y2UWdGikOJSxkV3Qlsx88e/8hfqb3IyAK+XkhlaIjXvU/3js1G5SVJJgU/cEcabIx0C3DHKKy78ty90OHM4bSKkFs4IgjTEycRQegXITRGhYwXohRsh1rXtcVBNP2qm2MtOvDNDq7IqGJm0ubk5r2daNO5PBwQikd2UE5gWHiCxzyyjV/KBp/FUuMBeUuEHYQ41s37y3AVPnstol4ehSRm88Gzj4AZ1Vpz70IySLeh6GghY/3BCdq1pL0kZDj5L6i5AVZMfHkJLBBcx0tCA6M+YRxlM0+5O3XLy4iJo+Zb+pIVKXPtZmelbRHCAfYX6nfkLHrEHII08jQRrY5+zZDFhyWhwY/LqQD5jZ5Gu9z8nQgbS2E3jqOspdggN/tT7sabunmfh/ZYU06a8XRhXhA3vgrN9D2eUhZsV+ssq55+Ag/No7XQYd/LTcu0ZmsQli1QcY0BKijyeUPj3dXGcBZhmwgp1xyxo2nKHfoGjOo2e5yV4Zo6DN+itlGMwa3PefrEofSEGW7xq9WxInU2PmCtXm6XhfxUGTA+nvMkhjM1oR7sHkzsMqerRJG9AEURyQ3jM5gjqV9DrYKGMWmkLZgktfUV/J6OwRc1UagTCfc2gtvtgv4mjzdrXYGwy/cOLNnpnkuksGQDIZNTrpZ3B3hsTrcwjWHjgZOjKEFBQx+IdihashBMfgUijP2m08R4AbpfgyeW3qUGVy1gcllzBboxwHLes8JcChEWRt444TrgTXakcivLQ3oksBpTztLMqH/zTe+G5VTk++7qNNf4hzisPAUGVfhPe1+h7htTot4x/jSBAapD//s1HtHqo64xCRs1VxZd8VFj9hw9kKRdTQ2OnbVSi2GkSv1ulK9QxTv1Lym9RIfKG+JWCNYb18GCHu2DAt/6OVVATeyKeJznss5+5fyKZhMP2LSlUG4eKtH6Lwa2N+rA55gwfnis7Sl8s5AF6tDBKX62lzSZ8DhOxRSdIiibL4jzI//zyompTsmJVGBIPzPYKV+wrdsH8nTCQD2On/Tb77DKdAVwW1xB1ycgrPbesvQXeEwWPUTA7+A0Dkyzk8PijRoYuwRpy9EWrDErxMqjQktTOfAjhZXK9ynEtdNJ3q1dS+LGObRRCz2swHy0/WgU8OVhaijR7eUPfNLfgQX7IFQs7/r0BeTgg2FmJAZD4GYjy75cTaxfgm2JAEHk1vIvFfOz/yaswcZX/YN2+x42BATG3tXeyRsTIJsYU/leya4FwZKyLUf+uroX1AO/15+ZISKiZLHCvl+J4I8gzG469BPXVjBdstaf5lKy0QaNVY5FX1NcS2uDDxqm7HzJ404A6BwuoaUgYVKxF0MhFTvMejFaU/PQsyJbqvbHkRQGgjn7wSzpKFIltnYji+AVdx8Jk09P1/Be58Tkr3GI5cS/too9yXNkvM99+xBES1D7fcl83q4jQJWc2DgWyPR3rRJ9XSnRGNHUsnKdtHZlcbXUXXh13UYcGCY8IBrTckmSbNQ/552VXyjyKcSFd+bHuktbpqgI4UASDTiwpyRL8Fd5+JjfBpZZM/BwnJvLxg0P+D3Apu/BxSaYeMGkWQ9wUHrRB0iL1mzryx1myS1/LU/LnTZcYaQTTmTnqgpKlkZXnax8C4YGhnZFxL5PPI0tDBlY564WIg8bYcgy3+sdsDwJ8TVgF27WCaiEEEIDP1bY1Ba8X68UXVX9LV8GFbU30ARr10ePeDV6yINJ5tIUdkpiA1tLv73jULHL9rf8iC8FgfF9Nc6/ofiqxTkrN5edIG15EgJab1r2QNwSRItE4j+LnYnQlrF76+iQWYzLws5LwkZXH1WJC2m2aT9Wl77IkRk/5mIWJM/dqB1aQjkv756ZfxmCRcY9bJiZMJjMhx8Q+hgf7BPd9+9sG/+tDxikkBb08XK4dq6xJfQTbFyeNBhH8M0YhOv10WvZm2ClzQp7kFfIJ8OM4E9JcPT11VtJgD7CvrJ8P/JEYBn7XdvPfijHse4CLHmJSh83wRBQVeAFI+36AUHMt6XUEXswJHCrLUHQs2pFpB0B9EjOewkpHvaaLNI2SpUmek0ZH/6R6C+o+9xgoQp6n3XyxlRYWyKfsI27OrMiYsv3WBiDEweP4+NzYaBaTZ9Y20awPWJmYrvcErT/69ZJ6/ewD4kK488kxV3lXodxbUd0wykMtFfe5SZ9lrLHsZIpxnwiR7gR/vAzN7DemFxPajHij43Br7QDLbY2JXTZQj2miJqRFO+bXvLF8pmj3pXKjua0iCNsClzi4U5p5rgt6B97Sy2JG8peNDjungO1iF1dm2cxVHFrF3E/AmlvcTD2TV0IWdievZiBfQuSJEllf1q9jAaE6Kf2MaPfqwtU81DS5h4lLgyAqvs1n+/xV2oXVTuFsDJO95E6WCW4S//Y+/DPkZpbM9A05zEBmGULVXm88hVIeGvMkMtSwu5Xp0Emu6Nz/QHt8mk5QAIylZJAybYSNZwBxw1AUldwZpMxrxr0PRttRGmccpASQVXLXzG1ETiEtW03Fto4N4PtEVDcFrSxddM6lBLJWb8UwmWlDZNJlhqklwg6hIHhmISwn/KqUK3onwRCB0tS3R3EmAuEeqGV3/2um2Xtn7TmSO3O62cEOQtn7462DjmgFjHtR3rkwLF2dtFCSNVNWGwWg2e6dzUc7ZIa4E5vkfL2Jl8wIXsNVD2Cpe4tfvufOowMMvmvkQXzj4QykBrZUvfwni2+FRoGL/0ffw3Cfm1ceqjdtBpOfyT31xhKqpEZ6OTabMyMgizipiGSLyELxBK39S4t4LWonM94p7nM40d4HzK9G8jpwDBjW7dGq9L7kCNy0epMn0gRCns2e6lwUFNeNbPTpYa9EdIiuwtLsuTkPDEFzMUerHez9m6FpWf9xPGlySfMoQJBpCWEXEkWdJi8eGyR1wxHV/2P6nWCjDELKJnN/UXnuJ0yu76pLt7KC+Sj1AaQVeYbMXfXiBVSRCmtFW8BJrqNAhOB6QemYkZ7AJkh6SfjX8BVcvOVSPKDyQvx38eBGH/sUZ6AFbObxXJ+e6McQUPaXMN6eWHmL98TxgG6DxZ3LnbZZ2iBLBbF0FEeDDNaLYO0gIkJemaJMXLK63cXPSHEs2iWvTv4ackmA+FyBKEFZK2bmuey/x+t3+qHWCv49sIEwRlBolkJxljuKOrSoXliXDVrTsU2yrtSr8Qog1UVOc+btnxLbSRM/ic5Fnnqs75kOrhhL8LQzaFJDeqlaWW8nLWOAFJA3R9BbO2p7nXyasoJ5CHIBSMrPPsY+qj0KcfAWAEjz99QJwr05M17/4rs7BXL654kR2kbSorjZIOk9/GK+d4KYO9EUYoyVEi5MVVEHaiX3JVH7xLeO7gP8aFcDKYt9Xj3hjJdAPPAs1OTgGywDRAkzjtoJvs11Z0nZjvMmKML9v+kdP4+chIO54C2SrMP3KLlEByEI9SLq++NMAPUvh2OZtEEyZL58c2+SAWFWkRsUFnf3ryXb1JgRRW8E1MRlKXpGIHem/nSYKxQp1+J2a84M+59UDGtw3l/696TfrTShOcZ146KEjbD47KMfAUtpm3q13A1og64lCzhKNDfk1vkxoVLrfNF+/yiAqvKFBYjEzwBG7snsdchyTEAinWBeaL8zMqoTKacyrRAyNHQ5QLK+ILgUyEDrAt5gYBWWPeAnw18ZCBfeiYSwlWTEV2fQCICicVL5204gh+QNEaijhEAphx9CNVU7TP1/eR/v3s5HC9/+4dFksCWrwcGtAooijZ4/fwZC5kBskuBjm99+krl1lDQR88nprwTv/BEu3qBlbGGtGR2Dzpk4Tkm+ksnx8inJvbhMG+ykDpY+r6EcPbcNxv23r85oxNOE7RqYQQbkSzyefkvh0TFHrLA9YsPORBx+HPKpRFZ2Pde0dDgG1ypVxssJclEO0MrMsV1Ir0QfV7JI7HQbIDo2y+wjmMYC2aDGpGASgwNoK+xieXczBs1SYAlE/Y77JifEJH1pkfZz9Z9EMJun6xAnJ7H08q10N2O0CWyTBB6iohdeS9ZE5D2pwdUsJb/9G/S+MJ2bD1nNsfoQWyS6OfePqqt2lkkvjV1wpzzkUk2jw9rT479ZY0WRYUYDPOVo+VL4t4cadbJglmzfTGHBVfRwloPvzn2nZf+VM+RyYO9xZz/YO3wbk9J6MLXtG3kwmXSHNhYsIETm8PgINKtvNbSwPezjdKB2A3Q3VvsHMAIQpmrIbftWBSQ1RzyKAAM/xRy+7b+GbRhog5qMYctNN/69qeOb602uiaVm5JUdHLQ46e/yI2au+CawG5J1147HxZM6lpdSasOVHPF5QuVFyOjlpU/zz29BdT1YQrjfN3Mbk1DvSIs3y9/uCYQ2ycsRn6F36kHwwbk6gzhGGnAehMGglpNdHAzMwFPNpY+Av8ofQKmtXYukLbE9jHIH3oOjuw+3GW2/x49Nkqa9pm2HSNd2GTlW49W574LCAl9LrG7u33c8PAReV3dHFdvcNTnA3d23Zf0OFD9cnQdVTnnO9JJWCr06aBBKc4Wq5CRhtTKr8vl+0BCnI8POWxhSHuG9EdpxFwd1MOw2kFH6+kFZExQUa7EEp8UoCvYxEyGxmAU06MxHez4y2eKMSYcdOzLEqG9fLHGnNFHg6q/Bue7suC4fnXBurg66MZ0ZXpcarxme6lmS1Ng1R6wn5KmnbTb5Yr5NDKVzEau4LorkbhlZr/VPwNnXrv9wIFEvNxYkr3aY5yupHgLxXuTWaQLZUXpo1jEONfDGSqaUj/stYT7uWzoj3gASAh2lgHZCzRbnM2rVLdaSW+8S0UwwxMePLPM7YmDnhxVAPJLop8vRD40In4s0A4hrI9r9DbTtxmJmwjcY4LOLQNKUgQNZCpqnz75bKW+qmTxujafGip8E0fzgc4391DIvAp6eBgKhZi+gvzROZNG2C2O9FxVrjRF+5FxaoWepvXuX2lmDN4hMT+P6Uf2Nn6n4E1G1CscPt6JDq+86GjFLkRiwnRPZUGHAWzmpEdTskO6AicihzIMoUNCmVAOb5S+HdaO+NRZoNabBXtzaMALAFFotrIWziv+DQLNTJZeZVHV9eN7VHM1vK2SGiSECN2wKE7Bo8mNUGpaEau8PsjEpt+8WX6X2AOc6rlluY3yyRKix+7nKlsWKc7vUy0aXCdzvw2lRDiIyACTomys86qv5p8OHNYoNMja/l4U47H1elW9NkCJ0qS5a7aCKj3Pa8yf6ha8Y6mvid2x5idWzr212P4vw92ZrhZBLVxnn/2+Ao+G+q7CMTKoHgzZFZfEL2aQRRCvbccgqWMcvmlms4AeJ76gsUkOC9BoJZA4LCzQW1dZGE+oQ/ij/tH2QfOgeu5nyiMF46pi3PkAmRdabGxwh1axbHYqao7OaZGUsLgLPOflImOj/680bYVcw77N17ZU8d/OIBrkJnNFClrXYNsni+hfD9RO8VEPZAyrE5FbLC+H9W+2cvLYbkseqIvg1CCmxWmvgW0EJI8F7KG+kmmJNeLi8dkC15ruUl+SB/sU/+q51WlCJnwKkRvJjHTXgtWDJTrleRdrRr1WbzSAuJsYBF7+zRABpBL68mbZkFSSMJldbm3OihOMe5bSWGArzfTE8X8J2lKXdZSnaps6DB7L40EdxjCIHWG4t882ZLwH3VTeEYNtgK/6qcl2Lk5VfKlPGSoWqqsOFuH/3MYa8ggNmP0qRXzviATq5ppLgbUAf9NqNkiTGPz7iuw15dS4QnTJRnSSW7q2VYrlBrRekaIoRz7/f8mKXy2Pz9Fp43yffSWWbuwhvdSyWTgDgmq8P8F2AvZNsOPU2oOfsCTaRGVAcwAe8Los5sksMfNWeyLXEe1c5g/FflLuqiL3pgw2Wups0nl2lMIP6uySE1yV1MuNGL3t8x2z/bne428M8AjCAyX5RV3l8Fpwk/DqSoOW2oIYCHYaK/KHRFILv4mzm+Qdmz9KIr2vAnNcJQRYBlikfJ1XUdRn8w0p5WkhUJ6HqbpmMCdlGEPW3jCnJg2C/kIs/XJZh/sKMbQTEBX9CTIQ6HRGVMYGhMqwPa6iipEtWgYIcMGkKG+KGMYaE7EyUSyhOQfsG24TIwvbxltGWOk11zOQ/DMopaqRz1AFK0Ppgcbbpgu7skr0wQFQTJBHXBRLQSmwIUYFXHpOc1zY8MM6+JZH48MKpkcUAeTUiWj6EMPZOwja/4GKkzhQGyBgEaKrJp/bof9errPqm9PGA/HKxm8NG/4J4lG75tkm246Wl6cyBr5ZwFTOnhiOqzyMhOfbrQxbhGrOvXNnJvnRtAnG7YTFC21nVv2xvPnhL486ilJhR13N+S4QCX+m6H9Yxt2SNpMGtWw/xTNefLJBuE02RME7WHyElfIW4JxCFL2ynRVd/NEFb0AhXAV6KnebDZELkpMr9NcEbQaopJFvXz/GVi/ZB/zQk3amk2cjmqH/uLVvA0g+9eLo0q+/2fAW9ZdlqezaspzIzO0ti/mmEc/nBJpsj0QOO+NiEPsBkeNQyuIshdSxvGXe1RPq4JJ3Q6ntqV4vo8/0Y1RKXNh/ePKj+Cy6bA0WJg5KiMeKStIBr8jN7SzPEJZzvUtQ0EkbTQIszlmpli6iAL8yy4SY1stgSDDCthOj6tZjWD2W8qGGWrR1hA8A+WtxeOqcJPZPRVtsOoTR45UR1RvsSf4adE+9Prh2mrPOeSYC2zX2jaFhQjjaTwwWP5Sg3Ll/si/XmTDAk8Rnnwb1YjKvAm7/cvfSF1GG797NfX1l334T5AeaNULuLZBl6D4XKDvITudj9LCSjwnPvOTG57n5jeo+sk9BI3cMCajuebSTf2pl7hHIM1iCy0342coFxUWfi4AOc/LIx6sHV7wFbszKEwwLmLQEkJtqI38eTgA3BmTWNcMn/OrLJTSa/vjj2wFfaxjgyiZprjzg1aEpwVYpIYAhtHEr9Des0pyXMnlMzbMtfdPk1iuY95+DI0kPpAUy2neqvh00004ViGcOJqEJzD/a/pETS0RtmafFSCVBkoxHmwFyBNUMFjbg9FRqNbJ0OjsYWQ8tGzkmXMtls6sIY2NHWCk5zxZG1lBa5J07SDOz7WlGdIuNRAZTh4TjKx8IYNSsCC6lrl1an/8S/k8PUqQVemOwp/BLjpLyw/Fhpv/Pd+nzeSm5sJHoP/ENCGBRoh9t0A17fzEYRRQRtWhQfb3P0LCoo44X4wecg52J6XZ7WFR1j8Pb9sklWzL6TWPi/dmWFjDedoo2xMnLRbWGogfyqATHEERscX7Qx2b5WO+kqBTdf4ouiEpjYHYsmSH09gzzVThObessFbAfO47eSzGlc8hEcqBcG56JuifQ4NGc8Hj0ggGd6xklgrd99+kSm1lwnnSuPtVfUzeuQ3TYoIsCBiTAi6NFuC216ySMife1yAl4a3Sqwowxp0fFp/zKEWtjzSiw1yycgf+EuiyWW15DsG0xRRMXswXExOQ/pe2uZElebFELdxial7tBCneITCtzoSjYVgheWjTJ9Le9OofA4RoJpXzrMmKnWynpKHnsWq2uQYk73lx2s+YH5amQWgmE8/4DKrhJA0l90IRhciOOJ7QpuwlY4Tg59OgzgG7ZwZqdyVlpDuKMQaCg0Txnq9h5WeWnOCKU5oAwvksqwW2Ygm6agDrCqdm71eGyYQBsd6HrRHINN6jJPXtU2fzsJ2jTeGfjCiWFwzNV1ralyyEL33qs7q9tiy6wYb9s4uS+MUtL/DPnmGewUMAfIWAA9EVAS/aGX3VOpGVLiwMfzcCCz2L2TB5zT5ZSJIx1n8FFNzvl7HR5zexInV8nlXL1FoP3ZWW8StVqCm40JJI15hjYquRNF+iDJDGN4KAGyrEBzh2az4G9l7+8famiVfEL58QRAigNmu08GTWGINE/3C93mgeZU5s0g4zHjrGNXTkHFRwyvcxxig4SnpdAaKK1GjJEGOL9n6LUVV0Gr6FFE6sf+o645jCPW+ZtEAIRLbFL7h2Cf85BpTkB4cryG3mbbrSzcCf6k8U2I7Boa9491KGWmutKLHaX0DVwSmKkFZ9Q334R0keas21kVdIeDtfHEpQaj17PAsgwJSqFMIVQWWZypDY5s+6OuvKImGvHLifMJy4tJv+fzesD4PRkgfJpFHITw+syaeJMg8rujxUneELdM7h6c71ft54EXMFxz86qh0/fzXULqWsjE/0XSHRi44LmBjprizs85/7MPAKBk78KgAJoPJ2iJH8HayiLxMjoodG5k/P9+iuAzPVw/+PIhoYChmYpLvjICTMVtbs1vq4ikqyi8a0yCdhMPKBoGTJ/xYN0kGaP38xg4aMvsOCYgX0UiGgqHkDhs46orkOm/ECgSylq/t6eGcWZ6bY81AsFSmxoZs1/Ca5jvGCOlX6FLJVmALDh5bgnNu5MbFAj9twMv304UR5LRVTwQmQqcyCo6E2zJlPa/ewfUccZERv5U2BaYuZdy/nPDOjRrKd/f7OhSd6Qqg7overvzYdSldJ2oe3gmclCC7mbGdtXRuIynJCvMHk/oe6szbayhbSyXmUar5bbdjsYEmV8LuBFCKqzB4lIxuEkfT68Oz3DytKHGBR8maBOUWoJwtKx80ixyV57i1azrFAsbe/46w8pGmlPT2gNuPRwJSv4gbCi2gxWePI9letmnghjqp5xA5E/EXEZ/ha/DK0B23BBUyJ8saJGQDGSHx0H+obmCM70PfVI+U5pl1tF9DQEKXPrdbHB3YXewcqzgVNJpAyFc5VsrFxkIwtmmeH2/7DTTCiOVAzN4SsUxb5KlJ1S1YKNcmcIPmiWteMIbvcCjX/UXBRQ693GTZ5IKgFLt8NU281NOgHXFxxn0j4OY9oxm8suyEMKYvXSIeo0Yl5SO1GXnd6hN9GsWrXT8x7/pYVhO5V3v0PyopZjh9HupumBM8H8p8/pThY7Rk0+eY3kIs708jlKj6EkwO85E+AAMqIvUCurVOBodfCJolePI+eFX3ajrtzdF0XevRkNpkBpqTIdfnTUWLXPeN88sfNnPyuzFU+qf7WNLH1T1YJI9rAlAELi6nRsNbEwrRGGYpuHGZc4ihGfkQAjkPzEYsuT3jU4KrcbfKPJaSjJNO2nC0myTL8o4deTsdNucs0paPjhj3iy7YN2ASFw/yU7UlbMKK84AAo8IBXtyKIem0U9h/VpncmyzmWy+kq060VRsqsSntSXHamUZQrNI4rDCmpu8cqjMBe0U299NLAXcw7ENSd++nkQvU5flEVQ8YcfXU+9K6R2TLRksrLTHFpLYqBvJ2sEYw1oZwdiySVKNKBVBQfFeKmp7aIN6lAolGOINAPAD/Odq2uHHEFBVnRGRr03PVZXv2KxwbaE1nDngcAgiWvag7nVwQ86kmNZwdTDtq1otirW7SWTpTBlrYh50VOv0dbE+1HL1NxmTljgJAbyK+vpbn3v7lRWLPia1mFmKRjHBma+RK2/u07X+jZQQi0sZQ8fR9XayD9D/paD/ayZoWFkdD3xC5ePjOFjBzU1dPJN7eFVgg3qLOoL7RZCTzMOBmQzCfelmzfCdvnlLhe2Gb+iHatvST/1f/y3qiZZhZYdypblVW2kBOctZ8QdvW1MRPXcR7aLrdigSs35l+tvGawSq5IXiGWBGPb59rOMFOQ1raoktL0pYIaA1DKs8zdPCjI7KjbTpPXI0AnSl8cFrLknol1iU4jP7MyPdeu7yK2i+x2QsiaFj9tHdDphZGfx2IFk8Y37Xe9hgI1AKaEWHfA8mq7n3t10Kgx7DoeKQBFCz6TZOqeYSxf2oRLPIOm2dlmnRaTtoNzsgwNMYhsLGvXFGQuWDRA7Dp/RYIgTnVyS3ToMTV6Vkuv2bLE/eSKaOBlKvCwtCqy3EUMwfBs82jBG2O+gzku9OKbmmpe7ONMaeJr0uAPqV6vijRNMKDZk0M21/pcqFhrgU1ZbNpLCv6hkDiwa9nsEO1fEzw5JyPi/RhlxjWCXxJ6iAFz4A1vNtRw57kQikPJBzu9s0ARfeYUFa3+e3bldiGroqzFBEm2mM+OD+65g9bvod2RmaHz03ffGyVcewR1o3d7oq6gG5+XlnCWxZzXs28EbRL+3HSwRN85+CN9jZB7o0FrBk2N5xkUXcjrzN1tplBMNzR9feAddwnQeff1JMCYakK0MrXUeP+0/kEF81/G5Gy2kX1MmWNUCFC88hiyW0ASZauKk6JaWEDo9WuMfvEoM6L0aC6Cex8YnmrQTsGZMfzIrqkStDCrWhi7FujLMemF9NQtBTOJGehGaFhfW018iyvEVz2O9X7GpYW6FNy5taY8dHdAp1tmHL212VzY50pOhrb4XkYBp1MS3VZoQvcfYGTA+81SszeF1ek1X1kC59M6ckm2XB5QS3H4VPcP4wp26cq0vU0K2Rjed5BYLJVpNPmIBuggSbEfp4NVooYzkHPbD4DpJG5zeVkrOpBfUuOsS+nUmeLC07QoMGcF0C9A6jFcT8YhMdFDidCwiGLX6x/h2B4RfBuvunWgKguNPblsZ4LUmVJ8DTpHm81eEv0xqdi768/K8HozrazI7/SSJ2XftwD5pv1ZoOUGlFeqNUqIyIrCKaSqkQwooyWFfan0zFJofKjZ/C8AIaENR//YbiViA8l4UgGppWxC9Jhls3UlshBvjuFna7w66ToHOpzEuZaHwyazDNC/NwAbbeeqvETEPskXt62P7Ar0jNxprdAkJN5bbJ/Y7JRxh539LFKcoHTMo8VCNUopxgNPAr/LQEHlbUq75aCJjMAnig0BiXzNlT50N5sJfFGuNYcaXFlzTmUXUKLc3c6RkwaUofNidp3cS1HBRmD4wm5RZkRlMsWy7lVc2s5ef3kvrBINOlr3PEJvwIns3Wh0dD/rJVu9oHILmRQ1Rcm/SXThuZ/dsRC/vuaKeMFGrOocuV78rMd0ioQGXoyZna9g2Mxj0j72smLj7DTbPcv7CnaimrybyhdVGyRgToomvcERs5BFz8XJgSEHPykRDwe5T8kxLoNr+b5HRquE/wRv8eAjkcMImAo7gRNlOEx5ZvUN9P3KB7INxy2Ul/m7P/vsH1GjmGtgjlVssvKEzMayYXkHurYjQASkv7KXj+Orsg6Haj/aRncOZOGj3vTtgYQ2Hb1ZBd7YCjw5VROwuGhd0HgwtCmgoghFjZaW6VI3E2/5urhovClOhkamQFcZ3ZrIG4m3qPCk6amTyGfolSx8JQVnrN3wLHK5w0fa9euKWAdseiMAQuWyo/yYmYI8Wi5TaNFCJz4A7Nt2YuUXB6QaPGFbAb5BLlAQ1J5ZlrWidgXTtArkeP7lJuQGoHemo4Ylq8p4f4nXEwSmQS896plkZ/EDKsK1Pn5Hq+Tn43lJJcaIWY1WbvGIzL55+CBlZPsCea/q62hWioXun/+7bLogg76K21fl0KgiGlHVDVIPECFqVesHmhIfLzzOpPk5o4osgTaHb8WZqRIPjaLSqB2w04bpxMS641vh6OOdA7rLknStnY9lZAbOBvaZjURDQKZwXJ2YNfkgv2h58D7qswTxLS0xtmLZJfp8llVJYblrMJHh8yjsvSt3TVk++A2uXjY2ri785328cyu4jQRQcvSSPSoEKFdovvPXNDF9TunCXCUoq6sCkvGYoh7ebs9LXM8QKsm7umLKMTFk4qyFoDowmsTTs29MQFFv0LHyNB1UDvQQeTnz5wRjD/LEMiaYS9d5R1pEp9J8KhuuF3A23p0vXhpo5hG+HcTzxVQUcgdajbqCV8bK2h/v5SAt9PLsHsZQCwi05doyMOFoUxvXEIK7ryACN2zbysgombwoGbGjfJgistnC0q0v/kW76d5Ty943LVyHQRrvl+NYm6J0APlt9ga00Oc+YEFuaoipSMEgYtB3ZIEouPxme9BXMKmjs3y+PlQwaloXoPoWqURmATiEEJRRH5rsouKI3Iu0Q3zZyIGrXjo/uC/1zojYAep9RwOFh3KoVAqYborWE0wy6qhCXKGAmWnQTDy6PNoUnpIXqs4lI/Ei91crq1YpHmsOZUElmMVcrdcYqC4tmN5gHybqFXMRyjfUGBtk+4PmnmCtBYziZJMB8ZIeI59T1iDg4HiV5S5C/BLDXCBlpeD6N+/ySpEogPlZsOe31ZbQFKuzY16AjYhDpU701N8E/FzbJFFABbYF08l2jxvw7TwYuXXmoPW+xuGWELuvQackZJ/oJv/AuVfxDevEvdNstFdM5uTT1IYOgZm2x0PzkiZNYBkRjSzD8Ak6UBWC3jT+bvo78mxT11IoD+C6wpOHB2J2CaMDsVWDoPmNiJFFsrIQOqMwW0rEHf2ss+obQ6hUACEm2cTV1act0FmjGYZu9tX2rd7PLqshfYWAtGw+BCQo8zY/Hhy5Sb+JRPJ1UhWWZkkuFFCkWuuAktZS23IWnCE7ro2joTQrL2ap+VgMs8i5tE/l1xD2unNBQIm1wI/yWjAxWdUGgtAWCDvqCiAx2MBAN+Q7QUfCistwy48LcsqJhGHd0R0fH/LQIpD8TFaikuvNvPBjBMD56vKP1MOM6p8HcFMXzZzPhS0jlkTl9lE4moqc0skOPSCGa2bsI/PhzLCwHuxUsw5P4hE3OZwl78utsapjufN7jG9xCIfzE30HTv2VevZqrQavko1as+3+lrhbnbZHWvx9b1kgGaQi9G1pr93Z2tn4DW9f/WYzrObTclMhikUwU1xP9O/w3B2I2zjClhhvwZGlm23kmVLZJr478g01oQKOtMSi6Scpo1UmIWgoD8TTdExKR7t8n7gPlsBRhcFaaGWxtWVlLDymDN0tEkZ2QW49r9heypkm5rMihmD9bUmuIxBtcJeLRV7B60UfkLnobBNI5a+bo1VTvV+c2MDquyu1262k1iyHS6c6a3P+fenTwC24ThbsC5tomHiXLd+nM1CZNWLhzj/lMFz2MX1dv5nlewaR9XcP4o0O/Ne0WchhVBV3M+4VPSvkOFiBgWttwJZIP6yiU4XM+WztlyJO+TyCWu1EveaX/i0IfWWd8P6k8spkRIg1mUsMWXqoZy60MKVEOC+bEHH290OnlL9HSv6sRXpuFXi8ZP1a1g748vLmUHl/qK/6GVZiPhmy3BkX+yaAZIyA6OVJLsFkxOSNSd3s1LKMYRpdvLIPdYJZK3Ga3GlDkexs/t6TNPQcR7+NLOP4lUXRnlrfmrGjrtt6Ti3ZdOjCs0vzI1hXGJ0+K1Ms0FVgFWHYdzx+e5efN4SzUf8SB0cr1ibAKfLNqtAvsvtvQpIdGCoklUsSK+duqvsFJkdeH8sgRpBere9UOd/1jYeXBov0OV/xivELu6/foiEKNp4b3rXT2OZchUGhcN/daEJyfl49+xArzV3VCVnM4VjhyRDyqtafyprEsC3ii4xNhEaVtH6pYVBAPXsfoNwR8+vSjN4r4C6glB/QTtg6RSicWvdFSriUzhvXym7wYgKavM4nwtdL/a7GaP555TarV22I4fitblh+0wHzMZSe/N+hOC1pW8emU+C6jqh+DVm27dvZp0qFugNKpH1Dk8YPAl3tqpCLEtNeM09bfGqhXWwn8uQ212y1WAuEByuSB/VFSatQInA10PyxWJfH9RdBvO3c2jK+Jl3Auqn6hyZ+2opK5QyJYjTRm1RKKfPHTPL/e4iicmDpf7fWV3N7beZ4dgemKt1CnkyV8E002oIAJpTg6wyZz8uClC9WH8E0MrvBYJDgoXL8i7dPV61QZ7Bj9sU+ueDIa68QswXe/7HkY83sr5PoGnE7aXESIaNt1LASySoxjmYGGGYuoIWvuYsbgpul1MNL7Wp09UcRLQLsBcIII+9q44k6ezMJgVQEORyIOWLJaQOpuYTnxFfVCkx93OaVHL5CGHzTAtsTSQPMzRwNF6Eur14nc2w7TASr8SHMqmiVcQOcwFWbLBQUfTUJJSYHM/8jczvqX/7EEQnG42hKqa8t7ypunZUX/PjV9WTjSkS9EjtqjOzv4djXzkBxj3/yfU7ud/Jys+3ZCPneGLyd00hO7lBTDXOVq/DI+HeNW5aiUhEdkOIIHk90o7VoRGrlXi7PrqI2dK39HHxH8vi0Py/YKuyqvJDJdAxYK9kvNW/DF14dUzcJ8EyD7DDjcR53eXzAql1rRg2TWgai4ielHqaEgeVf/lU88eaWsmkSB+MD/FO9ZTklxi6KZpxPTKB4wbOPz1RVXkpEKRAZSQHR5kc0NB7omH3CEC8djb7TcQM6q59nvhhWFyMHofMpMI9m+bEiiPfN35n8hH3/EdEwEuUlD4lik1838LnRrw4TGPqnK6YNfsdKuLTeTFvVDrMgRY0w3JD9sFLjWSBstBLqmEJ5WOlewocNzBM8AZAjrz8lh3rMy/Q7uwt88GHi3DavXkXuPOGvo0itmQssNWEnr4xITBF7eDJwrXF6VH9DyNJAAnghLaMsFwy6UQRuBy9jT7QBSpyMVAOeQ/x1KFsj/aYoFOq1qTppmUiGM4ZHMrucga/B3gKF1+0NzudQyIgo8RlpmNRNkvhbTA3YGGjnSJY8D/e3cHk8KGsrqaSGZFu91UazQAyg867ichu9dsmTsGRWmYp4/GNcBFtlxNtlyYJ72jKTRevoiVXXYsb1AE9TI3GWA0UEHMClL/HL7A6az8njz+4T4Oo1qQ3BZacb/UNGuDy1k4mToS3v5dRGAcyf/0/rVy/kItcyrsdgV8Nln2z8+hVCjgI4m5nAFOJLfD2EzwvsKloNRmBXwmiwaYeBKLvudZCWsOUpWRuHtwEKF3jJ4BJr055xaP0AA/lMrtL3AebrXm4WlhBs2tLuWYZUP1XgzBpis/gMKxTgjVGKrDJIy/mqaSPR6Gw3AS6sbx8+iBqKxaTwV0b6dsqau/vYZRK8ADlRxc8hrtH/cMA11F1DpumStb8WOi+s4r+2jy0eXF5z5wiXnMZqhkZYzD7ITquQ5DmhpxX0aYBcdy5ap/ebcXnp4Spoxcx1BKpluGfNjCWEGLZ959/0e3pzn/Ad7UIu0/g5IrZ2grDOIpDoZa7y44j4Ln7NFiDAjOkGLmX3pPSDT/ozZlV4Zy8tiwEP33YUGk7o+5c21QjnKXO3PsP1+NNwNEvQJyn1Js6uYLtHxqSHrR9CdbxoI8JLxcFyWeh4ejJsa2cNekcgf2HYpGHNHTFJ/j8jSem9ANQYcqZQEUFJEyB2uE1+43kjwx9RcAK3+jeuvCMKZYaMxQdA0qcxE3LkU5DKKumBtj2TkizFM9bK2CzkKbA5iw9/kH/Hi0BF/35unJaF5WFeTqZ9fj1LBcZU6cc4Wq62G/fKiBHoEsVwvALczyiQLJSMum6jhuAx4nBJqH2ThnGD1Vr/YFcLV0An4xKx6nJpPVn+3PfBftzkiWxp/kYTxtF6qfm/l6Zk9+yqRF3JuqGT3/cf5dJMzETlrVmF8Ln9IUGCmCUIrjczEHRB1nNiKp7Z4iEMrOCHdRt/yqDnZkuIrKv9PY4dJ5fiie8OFvQgZBmLispO9yELm3zhvJUzUC9jImHuPXl/srD9kta+r0qF7kCqNoAATzOtPZHXwX2BDY8sppcbUjCDrpSkItJAYd0qptNHowstpEnxdlEHLNB2T5QOeK0pFGokGuAUU/SsCyRQNOd6RvMw4p6yqI2KmwyLvWxFuy7LzFWJpx09KfhGYK+DCpAYV1mUmK7S/zHjokmY/43uPqmaFjrtdUShOkwBugHjTZ3amDrpSE+UmtSNGN7nqIJH22ogJEj4427KgRXoOFbKwjAhUbKxDRqbqc+3wNSwl3zDpCv9toClqFSvIE27yGvZ5eZkq+T2DTK0ZMOPZdu4T6nVILMCkayDxs+ePKCmEV7KXaBa/EgjGJuXldbJtCItbWvjknZSAg3RLmiGAI/VqgwoHiEGiIAYqLUcStuyCHK9JfGUoa1RR7HcS2xGvV6SIvgNUat9omCjKtc5jLsCDcD5NNZRuu2gusu6uYRHYQzVu3AbsbLd733YmLMK/7P969N2m9kPwBxgUcx04QXACwTIrouHxD3lCDIFgLmp5ZpvGOoPcGsgxUXCUpTke0xXJ/zmGMapdC8KbYmFICB8gs6zXbmoGoTNwmwxtKYvw62mZrKsj4lkXRoJVOt/LtdgIWEtZ9eTYqbrOAiSPxp/pK6dgm2szhGzEb+4JgObrUkJ5pR2oigmW9tF6fsBwGlL4Qknvz+Sa2jIP3nOBOxZt0UQ5qA7S+Rwj24IVpXgu/PA02NXin6Si4AHJhBL7hTcvc9iFpESs8sZTVN6akbg2DYUZ2p+DpTtic1FNc+PnALgPLHENM/Ezht/kMQ32/O3CMjjWfWqxV9yMPNr1BJdOiNnHfosCH2iPIc+U0Fkk4KjlNcIFIf8M4Uw9WimJ8rg2r9x2few4bscZlbJCvJd449alJOtdv7nE+ivG5mRNGjVSQ91EcNJ1sRnOrlQZvA0YV9CUs4B/sVteZJ/sYVOLvY7GrrJQXBhugVrrIcLRWkCEHoqlr326Zv54OGNLM+mz2C3RMBr8elebSLkOszIzKh3hNmrYtIx8ia5cIxjiULVA4G5H1LutTTgWp9DGPoUoo9U+QysaPSJ1QZyn8Qds7sILnvPzZ/LitUvd4ifhECI+k6//mn3oqHC6XncOLr3xu+iNWENJxObbh15otLOECFPAbCxRoVSRIBvwE7p1myLjoNEZmaPo0FrUcCRbUQ1LHuhM1U7A0qHHMo3k7UUUFyg+tc/pkFO34eSdUs7lYJQwymeKsCAoJyrKpE5y4gCT3mx3Aigka8FoR7xVX612fWlF1Mo17UGjIrohvKr7lAucMsMFLGrkm837jHXIlNzGwvxleCkS09E2ZbO9n1G8tj4maJoj3dNawg9c7o915CrRW3Kjt92ddTqfUWI1xe0sOmnjUmkqrIq6xFbmvDx2i6CuS763irAZkQCElf6gWTEt4c9UiYso+rSqWADJCjywU1HPYdzD/qlCRsAtN0Xkv6Hh8hPxh8X0sltcBdpjPgoo09Q9u4v90mwgnpiwfQ6lssD3rL1PxOhqzOw7M3le3sdZ5RM5wa9vwhpfsH3aYaQNm8jIJJigFOfJ8ceVJdzsloNQ1fBj3tmBP/3fRtWUP3BnDUVG0lSiBQrLDkZw1SozkFw9juIeSBMRLc0hlryq+CiSuKpl6nBiDzuxZcwam/5nKxxIbrzQKoBNpBdNbI0bwaK/7RqTJogt0NY8Swq7mq/qtH0K2wsPlMyUiEfjJ/qVdBXlz69vI7wJQ8O5+e+A8cF1K5cf+b2Ipky4cWJk2QxozS9yig53IVQIKtbxct4fPZNl5Ixal3OkrYkXhZExtjUp+LNsM1x0sjxuPbNLjzVKUidrhlChU9mtNug2En5K4HCcX0lpQvXzZOHjkkSS3uXrHX9hgKYh0sej89DzwbIXAkbu1/Ojw1dHEgHwkt7SMAln67xj4fg57c+MtyeQVChd/j/t760HSfXPhR/jjRwwuzryVmH2YTCh2Y4BfVAks8JKndVduhlqcrObRnzgH7EWNg2CXZjWapE04o1aQChX08Amz4sVdO6pU6UWAkQ2v3pF6A0NURpKoSN1et0ZtcBcoYRWNndJw55+kij7//JsIzjdo2ujXjshNcyMQlL491NIAs0H3mb38AuMJ9bvqhiKHZJNT9i6mLASnwTfZXa0QEM7l2zq7sucW2DkFcVpNKjb6iW4y/bHB6ELAgIytE+vgcbbnRPYdh2NamBkL5kzoc4rX4z8ptO6NwDXkWx1G7HuiNG7ju+vKBqz714/i/bMCxXBzEIZJE7uT/gyCxAuGmkpg1ICJRhl4zAsDaxTEru3VzhoWuw6kX2iXkuPodRzrluxMj6AP8Y6wzWMuX110mOS/4KyabCEGHaavwz0skEYLy6sxQXqsGfiWYSJRRuzIHxoO0McMzo2fdzBx1G8kPx7vbWSM199KvrGaha266S6J6+ovqIvDZbVmtRh/GAcjstwy8DXxe1X7QFWe8zwRO2W4/yLJtYXI27melG7vdNpXIzFi5dKkqZZSWCRpGQsSFJ5mqpKBAYhslGfiAaA9RIQaZCz7e9vfB2IRbeYv/+O2WA3UwojGK7gOUJ1i9Scb3/u1c6ov0btrC5Uk/vaBOC/2XZBRSKJ4XaOAhszh8ZUx+PAr4vLW0UnrYEIrzWLA3UvIju0ds+pfe+a48bGFjjAZ2faXdiZ2l80xaV0JGNW6QX3bY7G32x9OONFooLMTEDBFPT0Tgby83xNr7T/zyuYj4SGffHdcWc9va/LQAYcaGATWUrs3ug+ccwXtLwMIkX5/LK+6ISO/DXYp21L48Ypeydee/eifE1GXdZm7u1ho97KsB9EsBFvvAp8mWbJUoNYoYNQUMUghPHhrFb3Olc9CuXNeHWbZrQIpd9oyIDkYjiPez4fZUSVojOgfCmgCTbgjPLkrLBmlaM5aVRCeGg/cq+Fj1vnjEUa52dcZklXqAUTtqC9nPkA9MQZbT/Gm+m8GhCojQKVxz8PmD4IH5Coa5FEDcEMzACqv2RPBWArPbCS6KHYp87G2xquMVHbVAWfnmj8ux+5OdofX3Ya9WAJLwNt52nmrZqJ1pRA8a410cs2/an5CfAj3Mk9VuPLaaEu2Xk5eO4fQFUvnfv9G/Ly7MuTVxrr+DKBrStxTphJuZfa9KZzMxiuxA8RjijIo7TzVIwHZ7pa04MYmbSwHV2MAaEVhuqkn3VkVyI83oA2p0oIjk6Ywz2oN/e2PQS08DOR+j/c9Qbv69QkN0jZ3rvPsi85GigIQKkDe+pF6AO6xh7iuWxNVHyWytDlgFv2/UhL7cHHtu7YHmAMyrhL9bUBXVOEjeJx74xNTvA2TWpHitXqFNUVDJb9+cElgk32uPybOX2ErUqlh5ttXBlg5GYaLmak9n22PeNUJ8k1LiPiX8Vj4wo2Gv3rtiulWjnqJkdxM0q7XfRZihFFhOx5cmjoxx7TcbnV8smCg6ZKcSPb+GED7fo/EbKVxWGGGh674+D3Yspdeyovj9oLIDSTp80OVWut0qVmuN8sgmUf2dQqhBNhEIiDLXqviZ/xfeLYSqp3rYM8SqEHCvz60ed8trukMjDOsZ4hL32bd1l7loQHGS1oDxoTFcOvGHLj664rx9O2ouhc0CTvIEvrdsq00pkvBnVZP/YiIu3jIYdBU0cYLOv7+Gb+wpqBpDSdQssJnmzrdpIuvrVcQ0JlcNonLaCtt2uFUuySkNuX86eiYCvtYtV9JB7t5d10HWtA6XuF2x1ER+Bj3tvh9TjOf5/RjGiV1gHKp8+ds1ERqLLk/WJUCJTleZYk5yiyS5sdoGr4zugl3dl4kFg9lByZM7q4yQh6Gau7wpjlcWE2clPDc3Dtj9PndM1BgNmRHJY49N9neOAvJhuMJcprDlbTHau59cYRcuunRNvdzd8ptRM3RF9UqncwFIy/NVfw+s3nC9hPrMLeAVouSlhi7yH/ZUPjOwVNMYwpRZbUnA3ml4D5gvpQyRU63ohBVrlBqRIwlfYG9oTm7KywEUGNQgLFTO9KWRWAgLdF6qihRIr830nMSC6pT0qxtxJ/S7xkembi3BJOwMGdEpWF5jss9EFYxXMk+z2Bf8/RUaKxP+ZnMb2PxBaFbshRuLr4kZrlafg1Qiy8Gv8W427tTdfUBeQrvxjjkw4cvaKCrZrwV4Q4+sIfj0BC3vfDeS17sSllSCmegeblSGMJFKm1/7dkDt+LR97RSx2FZMd3+RvafTv4o+8IirUlf6VzEt1hCNU8K0PIYB4GepjM9AVAZU0H4oA+mbq45ZOYu5qXDPEQEmZ0RC/JSPMaIHaOapjJsE7kjNn4gx/cmpPU+6HLLPYdgBPRTICqKAE9DZ6sNhmMB01HAOYOclOVpPnNTS9Kc3xHYVmfIV50Ng/uBdLpQ7LLrRs/95dEAcX675gHT1VZ7XtoTkUHEiyo8w4QYhsC8l1J4JVC9R9Em/3ETBy5uzbSuNked9UG7CrKWKnT3EbYEvx+AP4YvnsEJD91hoANEvKhYtKg4b/gIzLdKPAusNSaEOJ7HLKEGzUNY+4afZG8os0Uz6n53Dt2fuAUADWxd/gIdbr0MgvKDWF7miHX3CHFcCY+i4AN0KOVZFPrinDKsKEx5PqW/iQ2/0e2tx1dTJbYxpyRyIiL0JiYpmryGCQngXk2Na2tObwX2yfJvWZdNOFxoR1qEQ3csVMqLSQpxWgfN/qtf+nLKz3+LHmfi/cdlt1VhbLz0YH8qG7r4OCwq6p92hTy8Oc8kMzMyv0kAmgAZ6BqKUWz+SwbKCfWnwcs45Id27WmBYwVhTgBfdNUgXWLPz9YJxUgqSR50hW6aRjqXaeLMwfyUFhtc3XD2kXX4iwXvM/Kecz+FRJccFFcDGuC4ox+0HJ5+dWPZx/kWKapIRoqbEuS6EjFu3CPF2JWDb0va82ZzPYTTi0wa/rsLlIC8TMHn7KVt+WUTsbusF9qJjqmXlZ1KZuXUTDgWp8JVZGODCJ022Q56B4EgXUXNXLr/VRq4SHnurKaHcozHdPAMjmlKvMhOnvY9sG4pVqjO15fApiQWsFqOn2Nq12ttBvrLua6jvAup/I1p6yWgiXZwjLciNKPuMFiWrecJ+jhBBiINjRY+cvuoGS5pW/PnyOIafOR+DSfpeOIbwDSLBIUZjSAyeeBWRdMAY+qMJShvwTWZZ7g8hJ6kYpcgv9AzKuP+1yUHmAWy4xy4pPeWDIkEnHr9H10VwY+pRpRkR6z7tBVPaID/A1Hs3te9LCy0rpzvLExI4K5OC5CPi47agpMfXRtN6xlfxngUo6hYvpJYOslTh76T243kO4nM1cnfaitMQyuCrfo2Nwx9ch4aFQEVxr6B8gaBjI/9PWlS2ucUa3AIu0JS3vmcBOzkj7qRRt/Ys1VHyohA0q9nX9Au+S3o+G0tHULEBqKw9AIUWZbFA/9bPcljDvVUn1x8tTOYWCQKAvWXvkqMvXiON1vQWWEZun5vvStGkTU1sq6QLKL+TpfK5fVg1yebZ7OBNvvTFgY/o6D36JjftaKIwuxnwfBaLxpgeIgRYTfWZVC8E27i9eahTCricoaRqFmlGC8ac/PZmsC972kSj8J4hH0NdHsl8DSiijVLrLA3yFgcjQ/pPeXXI4eROT1lefnwU0HV1JrWT/dWuDq86k0GyisoDulvJYdVH++t0FKc48tKzSAg6tbABL4u6fwB8daQss7th665yDinKW9fF5TUUz30dilkDXTRbMhY+rUC9ynh/GjbVs7Urm0Jz5ynu0khuIavhSvePFDhvyv/wYO7BLSWqxUtd/5uiZ3bdVvVeNhlK6ArHiZR1inirK77mHkY+06chLZEFErHzSN76mv6mFLgR4dwmaS0HOO1/rZLdLzLcajmnKRrbt3Ni2GRxCayGBpY4BHJVgwCnGmw3AQOc7XaDrS8mJGDFsrv21XA0dmTZ+loRjcDxND/KuBEVw9NEhenAn/fVbWtfG35lhlmUWI6GVBkIA52aJLtLxp4zMuh9JbE39oft7lC7Mmv3e/2lXrXA2Hnsd44Cpuu4we+q9bqOI8GhFeoiaRrF5W71ZtEWUHlENGEFzJTYCgrqrk+S/R+t5Vrp6IjoYmryoJ8hWpw84kQntamiwlQsBVSgJrwGwocsx11GhCM/b8uEyvsSCz6qm5sW+B8VvWJagvHJmd6sLAumiagCllZkgUdcqLm1KtQ54f0S185pwv3Zd+XcvBfHihnrWiNtFIxofNlTLIET9XzEct1QVUKLInQOpa08DWlq2nX3MYJnEm6uARILohyoosw3PRZjShE8KwDAgSCJ1QYSuGP10HE52XM/+okH1B+tcwFiaZZNxa6hG6h1AS3iHfF3FrSi26HLBsoGclfiLZtIZomRWf69W5iIuRQS5WcB48X1l0hz5T05uuR/Cs0eAPhPvpppckPiZZnmeY4gqTE1Ef7l2c+C5Hox363oLRJyB13RZQfxUaTyWuN/R9iXv6ced3JckK1eLDWXFbm8D5APFVSRx/0J1+WXsOI0QbJoJLid5pdoQ8KkXFYefa4Qjo+M1UiP1czRmEV5+Cz78zUTJhq6yJETvkjLxy4CkfVAvduWTJdZ8qIEzhxIKr3PwWM2ElLNMvkTOHW+UQWNSeG0gyWIeoX0gJY3aNeFAuSyTwOtxtnv6brgtwcpV8RQR73lTWFlNyvQkSSVFJKUlhqeRBA+b/BnDDiQMs5LytugP8gLwBPrvyjAzNPyy9rixG1gdO1kI9X9POT9Kbp/Ag+Ky8zGgevyuQ5e7bIOyI9gmgOwYIX2Nb4kPkg+EOVSZFOZJkZ0tXFnNmPL8BVBHcfWJeKs0w0YBcNLdLlszM990881YquUDZVMAJW7MOw47WUK0ZSG6O3irBAkND5AkQQ66VBg5dgA00BKjHdOCMxDSu65pwiKiIx6LJgjOILpRyOTayYg86tHBd3RWkGYF+9RiczxImeen9Mb7xAXycApu+Ix45XP3k8IHfj75w1qMlMGTFhM+xG8NYE3S9yTSoLLmIqKzXgzgMjYniaAskkhowVvSNFk+CP5F4dUaHKAbaPKZ51YrCOT2YckDmbzFgLiINQ+s9MIqO5iODKPKSiMeJM3BeWvescX8c4SWTFl4qlHDh5ZMcyNN/prh8SsQhjS2cPZTBrMsSGvh/JVGQPP20qdE+SxBQe7UCG0Uyff9eyZ/o5k8Wz6oCykWw6ki2nG17iPeJF0OUFQE+kD0UinvvEyy3JvKvqHuEWM2BQxO2ZT9pN1S14ld71ZHefjOnIf6rjuX420sQab0g9bRX+QMFs1b9foo9qHUdQWvXbwqfOuD1+vebsdNUXYw4+3Oy96MJk01ifh06h8hMCzSx9fg+VomZdvbmZlaqp1tAe22lfe6O8SCa/Tu/cOwH3OorTe6ttZlNMCCqcWzjreIEmcFw6F37YpWUfCf5sinUGKfjJDq0LYElRzD/vV8EtWjYYPltLX+HOc0CFWP9NHQGLr/0EASxvduGynZTvyvqQL9rWc/6tHYTMcyxL6DkCxcldsoqyw2eL3SC39bfzxqh26SMMWbH0EueiqYXMOjBpzDRhojQF0GxZdu5NtMRX8ZjpmIVw+GC+QijuoUmk3i48LQ+OYQo+rjdFopPcJ8K0PUercrCYq559lpPEccgQ9ZDgno/i+Of0n+uj596TK7ip0gQvNB2Y0UvVX9+TBYWTO+uL8aWdJWcS0ji56bPQKrt8RezvPRdmdSKiK3IrlFi3RU1+amY+b6q3vsoMyCHaeNvGUDtm6R1heOO7a0J/iYYJ4YK8h5Hb/Y3Rx5wvVe45KEbUvmMZr76/4BdSw7xIY3JWpwcuzTDuPPcolMlcj0m4rgOGJaX2sovFTYSSbA4Y282pcySSdNlZOJnI+wYiEx+GX1xodKxElNQHE5yd1MdKmojvhOaO2gpaBMFq4InYqSi/37a02p00arcvtuZuKZIrqBiwLFGv1Haf7wiaXbf3HjbJ5W5Hhjmt4g2G1SWhka4pnqna0izhBCXX6NPj02fP6hDTM/RFncrlmxNMXxq1Z2zFyr61zTl+xofCPSDAAsgwV21DDFuq3/WGsodtJM3ThcEb9GqxXxGs6QKr7VS2+HAfFcWKllLb1tcQrAUg2Sjz9S8TmJSesM3O2koCT48OQ/EvpMJR9QJaRMRzs4xH5qNIF8K/FE2leJ3qpJQxqKguUnHTVk0KsG9uk1E0RsO6adbJ407HsbsbVo3Mb3UIKyGmP3wDCnah4yxaAmwQstjSEml+0aIGZqSUKnMwGOYAoyzCmoSfofT+eP2+vo4Rot+hhue4ad2A2udh7N7JFk10wSnb3QNcxI/nN2x2r4Fv4+hVjAeOt3L+eCYrGVC+iDQLjFTdUjMETRLGP07GRlRnW/9emEx9wn7x8ZzGrgGo3EEcipEqWYZ5+ZyoNoy4PgAO1U1qFOI9FcUp7HoWmV5hoePUqvbFQt2IjBQ2bkCws52AF3yPuaaolV+kI1EQ1vo55Ivw0ow+3gIefJZWZc+PrbBponGOmb2D7VSIk1cGa/ocvSikUV6yATOj+kTUomYvzoAWxjXnOJD5hWHJUZGN8QNgYA8FVkjP6jUJ2ZbLEGW/js0jrKW89Tdu+U1PaZUsjsSznr0frtYSNQ3CrC40WfVVGa/jZvO2+2P7iiQk+TPUAXnlRcANba8K3rnMkwzwC1Gx7mdsSL+5hrg/jyjD8+V+vNuIKaPT3usTtRGJeNL/sq6wQTK9tyzSjFyrYyxtsqkyUj0l9WxU/j2ocLr1ZSz6fEv/5NE6RUBSk4HuRuYC7ER5j6AmoTuS1pZDg4rSxWCDZC346bnoAimiL0IMSbdwfugjo/ex9nyaz0waIZ8NNUIwlsc6GJxVbhiKcjAhuE8a8EkvIRS2XWS1KrrZT6CDXYWsG2R94gT4kRRjO+xn7DFL6jVteuLRkXOzxW/ZTMQrwGi/yRmgIxYdV3DWNf2xOYO0ZGnvT/ywUockH5o+kCE45fXaALnhUwav+w103Rne+uQDwKhW8DyFsG4XZOrrWfl7LAUcKc8KGH6+6R3XO3PkJh/O1Pze2lqUlxeyoCcoMY6TdywdLe76Q6OhRwMfNtisk/0/4Sd12RejjaiE1r09BDBVSaA0/xDkz48KO0uuA52BiridKOmpbUTZJoAn6sIlAs7HOftbDK+PdueKRl4nBLTkrtOe5h9DWJNgg8+wKZQnGE1Bu2UPDYkAF4x/UrSY0V5prmmr4OT0LB73yJ6iF0W8ysk7tX7njDIRSddGF5mgiqTBT+41vKTSQXMwjf69z8n9UfHHZrnnVUz/YhsPWaH3CheecblHX6pR/SSwCtz0qejT2FD0E7tqk46N0kWzbjAQ6ioUO0UT9sqBtjFEw9b61Oy+2pybR9MAZJ59aFETjGZ0Gj3MfZ0MwLliOzX+lXnuUej0cbhRPVT2r/fWrPiCYazeB/+xCrPWOp0VXd5uKgMs2xvDZ72/YEr5PgD8m3NZBNkEVo2AI9KrNMmO62iETdmV5mmmO6qjkjakA9VFvPTz9yfn299GdEYzRN3V9a9PtVRzIXINV5H4e7NcXXUZo1zZsZVL6/prp0eooEuXOA8iWwagekvduMQb7KjskgBek6ZcZpRdKo7M8TSjuTe09g67lyxt55/Cq2ot2Q7v2WqXN/M8OQmRbG0lYFmCoOuutfaTWZlf7JOJ0VtBqVC+zHR9SB53V8DQdjpfap8EmY9LJpCk5eh4DkqX7+hDWc1OLI5LR8MtnKU7SHCWZde9ByBetPYhQzOfcGXKPMUTiIDi61hXf7K2cuFuLoWp0DROqsaLwPP65Zv3QZv4IMwkdfvosZ2p6joNuZHpcGkwan5oSX1Q3hJ4MEhLih91X5ZE6N9aAUCSdZE9rHUDkBK82OWAXrTWxqMZux5dFfID6016ueX+Wux7Rv9qLDk0CT4b6KOceuYV1wQSP32o2M4AQRbnxZyWC35oDGIgAq0LofRCtcgP8AGJVU6ebhbj9j/80WI2o8O+pTP+ZI8hNbhow4ChMG+Ot+vT6uJE5GVhbvdVbCFcUwT2GIzdKtZn5K5XTtK6zVCniki2UPygi9x1/zhDSzXgAPYS0QKla+hgiBy9GbIGLhy0Xi7Juh4VlddgCXGB+vJDmqdZhLHYLE8jklyI/eGdNWif5WzVRqVMjtCoIE7AA3v3+SSu6AWjrSmkaPYYeyAB2MojsC5QeqBf4vMpyKFxPGdQnIEAVmfzlv451hrhYxNeyNM/9zyXsUpnlXrlHM456DTgDIFKXyGBOEWxGbmscmXofnmSbOgyI+pHfNZzDxflzPq6TujHC8gcvpEuK3aniLA47z6AwWUiNohS6NInShuLwFjO7R+NkhfGGbqfLVfuguPmHlYin1ah1mY1AAagoBzC69sVVWsti4/rjdT35mf6dhPNcLBC3Qk8esDGYwwLfZrO4kIuVDAlsu2XLAumLnrBW1eyHns8r/NDqNg68CBpuCktSl15lHOvWRu9q9pBAEBhl4oh6kUhHlJnWFLoEwkbpPjYFgm7Hei/zPDF320esC6om4DZ2LuHq4proeaBvCBalkHzqiaRwArEVcWLhnapPIO3k3OURgYo2jRPMNMiD6gXkaL0+CTuMKpkqqbE/m5rsR2aka9NMMMb3r3LCqy6sB1dN9X/5UAs0liwwAEsZPGjUTCLO3UqJr3qgwaoRTFPVCQAAA=" alt="宗主立绘"></div>'+
   '<div class="m-body"><h3>'+esc(S.sectName)+'宗主</h3>'+
   '<div style="margin-top:5px;display:flex;gap:6px;flex-wrap:wrap">'+
   '<span class="tag t-gold">'+REALMS[m.stage]+'</span>'+
   '<span class="tag t-jade">气运 '+m.fate+' / 100</span>'+
   '<span class="tag '+(S.align<=-15?"t-red":S.align>=15?"t-jade":"t-grey")+'">'+alignLabel()+'</span>'+
   (S.flags.masterShield?'<span class="tag t-gold">🛡️ 护山气运已布</span>':"")+'</div>'+
   '<div style="margin-top:9px">'+miniBar("修为",pct,Math.round(m.xp)+"/"+need,"goldbar")+'</div>'+
   '<div class="small muted" style="margin-top:5px">宗主战力 '+masterPower()+'（计入宗门战力）· 每月自动修炼、回复气运</div>'+
   '<div class="master-btns">'+
   '<button class="btn sm jade" data-act="masterCultivate" '+(used?"disabled":"")+'>🧘 修炼<br><small>'+(used?"本月已用":"宗主亲自")+'</small></button>'+
   '<button class="btn sm" data-act="masterBlessPick" '+(m.fate<20?"disabled":"")+'>✨ 灌顶<br><small>耗气运 20</small></button>'+
   '<button class="btn sm" data-act="masterShield" '+((m.fate<25||S.flags.masterShield)?"disabled":"")+'>🛡️ 护山<br><small>'+(S.flags.masterShield?"气运已布":"耗气运 25")+'</small></button>'+
   '</div></div></div>';
}
function alignHtml(){
  ensureV2();
  var pct=clamp((S.align+100)/2,1,99);
  var eff=S.align>=40?"正道加持：每月声望 +2、正道宗门关系渐涨、良才入门礼 -15%、候选弟子资质更佳。":
          S.align<=-40?"魔道加持：每月供奉灵石 +26、入门礼 -20%、魔道宗门关系渐涨；但弟子忠诚每月 -1、正道敌视。":
          "尚未定性：事件抉择会积累正道/魔道倾向。行善积德走正道，杀伐果断走魔道，各有得失。";
  return '<div class="card" style="margin-top:10px"><div class="d-head"><h3 style="font-size:15px;letter-spacing:3px;color:#fff8e6">正 魔 之 路</h3>'+
   '<span class="tag '+(S.align<=-15?"t-red":S.align>=15?"t-jade":"t-grey")+'">'+alignLabel()+' · '+(S.align>0?"+":"")+S.align+'</span></div>'+
   '<div class="align-bar"><i style="left:'+pct+'%"></i></div>'+
   '<div class="align-ends"><span>☠️ 魔道 -100</span><span>亦正亦邪</span><span>正道 +100 ⚖️</span></div>'+
   '<p class="small muted" style="margin:7px 0 0;line-height:1.7">'+eff+'</p></div>';
}
var GOALS=[
 {txt:"招募 1 名新弟子（「弟子」页山下候选）",test:function(){return S.stats.recruited>3}},
 {txt:"给弟子分配一次职司（点弟子卡 → 分配职司）",test:function(){return !!S.flags.jobSet||S.disciples.some(function(d){return d.job!=="cultivate"})}},
 {txt:"推进一月，让宗门运转起来",test:function(){return S.turn>=1}},
 {txt:"兴建或升级任意一栋建筑（「建造」页）",test:function(){
   var sum=0;BUILDINGS.forEach(function(b){sum+=S.buildings[b.id]});return sum>2}},
 {txt:"宗主亲自修炼一次（上方「宗主本人」）",test:function(){return !!S.flags.masterCultivated}},
 {txt:"传授功法或赐下丹药，笼络弟子",test:function(){return !!S.flags.caredDisciple||S.disciples.some(function(d){return d.techs.length>0})}},
 {txt:"处理一次江湖事件（推进月份时触发）",test:function(){return S.stats.events>=1}}
];
function goalsHtml(){
  ensureV2();
  if(S.goalsClaimed&&S.turn>3)return"";
  if(S.turn>12&&!S.goalsClaimed)return"";
  var done=0;
  var rows=GOALS.map(function(g){
    var ok=false;try{ok=!!g.test()}catch(e){}
    if(ok)done++;
    return '<div class="goal-row'+(ok?" done":"")+'"><span class="g-box">'+(ok?"✓":"")+'</span>'+
      '<span class="g-txt">'+g.txt+'</span></div>';
  }).join("");
  return '<div class="sect-title">开 宗 目 标（'+done+' / '+GOALS.length+'）</div>'+
   '<div class="card"><p class="small muted" style="margin:0 0 4px">前三个月照着做，宗门就能站稳脚跟。全部完成奖励灵石 200、声望 20。</p>'+rows+'</div>';
}
function checkGoals(){
  if(!S||S.goalsClaimed)return;
  var all=GOALS.every(function(g){try{return !!g.test()}catch(e){return false}});
  if(all){
    S.goalsClaimed=true;addRes("stone",200);addRes("fame",20);fateAdd(10);
    addLog("🎯 开宗目标全部达成！宗门初具规模，奖励灵石 200、声望 20、宗主气运 +10。","good");
    setTimeout(function(){toast("🎯 开宗目标达成：灵石 +200，声望 +20");AudioSys.fanfare()},60);
  }
}

/* ---------- 建筑可视化 ---------- */
var BLD_STAGE=["未建","初建","小成","大成","圆满","登峰造极"];
viewBuild=function(){
  ensureV2();
  var h='<div class="scroll"><div class="sect-title">宗 门 建 筑</div>';
  h+='<div class="hall-banner"><img src="assets/bld-hall.webp" alt="宗门大殿">'+
     '<div class="hb-cap"><h3>'+esc(S.sectName)+' · 山门</h3><p>'+GRADE_NAMES[gradeIdxCalc()]+'宗门 · '+alignLabel()+' · 弟子 '+S.disciples.length+' 人</p></div></div>';
  h+='<p class="small muted" style="margin:0 2px 12px">建筑即底蕴，升级后气象一新（图面灵光愈盛）。部分建筑需前置建筑方能兴建，后期维护费随等级上涨。</p>';
  BUILDINGS.forEach(function(b){
    var lv=S.buildings[b.id],cost=buildCost(b),maxed=lv>=b.max;
    var pre=BUILD_CHAIN[b.id],preOk=!pre||S.buildings[pre]>=1;
    var pips="";for(var i=0;i<b.max;i++)pips+='<span class="pip'+(i<lv?" on":"")+'"></span>';
    h+='<div class="card bld-card"><div class="bld-img '+(lv===0?"unbuilt":lv>=5?"lv5":lv>=3?"lv3":"")+'">'+
      '<img src="assets/bld-'+b.id+'.webp" alt="'+b.name+'插画" loading="lazy">'+
      '<div class="bld-cap"><h3>'+b.ico+' '+b.name+'</h3>'+
      '<span class="tag '+(lv?"t-gold":"t-grey")+'">'+(lv?lv+" 级 · "+BLD_STAGE[lv]:"未建")+'</span></div></div>'+
      '<div class="bld-body"><div class="d-sub" style="margin-top:0">'+b.desc+'</div><div class="pips">'+pips+'</div>'+
      '<div class="small gold" style="margin-top:6px">'+(lv?b.effect(lv):"建成后："+b.effect(1))+
      (!maxed&&lv?' → 下一级：'+b.effect(lv+1):"")+'</div>'+
      (!preOk?'<div class="small" style="color:#f0a08a;margin-top:4px">需先建成「'+building(pre).name+'」</div>':"")+
      '<button class="btn '+(maxed?"ghost":"primary")+'" data-act="build" data-id="'+b.id+'" '+
      (maxed||!preOk||S.res.stone<cost?"disabled":"")+'>'+
      (maxed?"已满级 · 登峰造极":(lv?"升级至 "+(lv+1)+" 级":"兴建 "+b.name)+" · "+cost+" 灵石")+'</button></div></div>';
  });
  h+='<div style="height:8px"></div></div>';
  return h;
};

/* ---------- 宗门大比：回合制战斗演出 ---------- */
function battleFoe(d,idx){
  var base=180+S.year*70+gradeIdxCalc()*60;
  var foePower=Math.round(base/2.2*rf(0.85,1.2));
  var rival=pick(S.rivals);
  var nm=genName();
  var prof=pick(PROFS);
  var root=weightedRoot();
  return {name:nm.name,female:prof.female,prof:prof.id,root:root.name,rootChar:root.char,rootColor:root.color,
    apt:ri(55,92),stage:clamp(d.stage+ri(-1,2),0,REALMS.length-1),power:foePower,sect:rival.name};
}
function simulateBattle(d,foe,idx){
  var myPower=disciplePower(d)*(S.doctrine==="sword"?1.3:1);
  var myHpMax=Math.round(120+myPower*0.9),foeHpMax=Math.round(120+foe.power*0.9);
  var myHp=myHpMax,foeHp=foeHpMax,rounds=[];
  var mySkills=profOf(d).skills,foeSkills=profDef(foe.prof).skills;
  var firstMine=chance(0.5+(myPower-foe.power)/900);
  for(var r=1;r<=14&&myHp>0&&foeHp>0;r++){
    var order=firstMine?[true,false]:[false,true];
    for(var k=0;k<2;k++){
      if(myHp<=0||foeHp<=0)break;
      var mine=order[k];
      var atkPower=mine?myPower:foe.power;
      var crit=chance(mine&&idx===1?0.2:0.14);
      var dmg=Math.max(4,Math.round(atkPower*rf(0.085,0.15)*(crit?1.65:1)));
      if(mine){foeHp=Math.max(0,foeHp-dmg)}else{myHp=Math.max(0,myHp-dmg)}
      rounds.push({round:r,mine:mine,skill:pick(mine?mySkills:foeSkills),dmg:dmg,crit:crit,
        myHp:myHp,foeHp:foeHp});
    }
  }
  var win=foeHp<=0||(myHp>0&&myHp/myHpMax>foeHp/foeHpMax);
  return {myPower:Math.round(myPower),myHpMax:myHpMax,foeHpMax:foeHpMax,rounds:rounds,win:win};
}
function fighterHtml(id,name,sub,portraitD,hpMax,foeSide){
  return '<div class="fighter'+(foeSide?" foe-side":"")+'" id="fighter-'+id+'">'+
    '<div style="position:relative;display:inline-block">'+avatarHtml(portraitD,92)+
    '<div class="slash-fx" id="slash-'+id+'"></div></div>'+
    '<h4>'+esc(name)+'</h4><div class="f-sub">'+sub+'</div>'+
    '<div class="hp-bar'+(foeSide?" foe":"")+'"><i id="hp-'+id+'" style="width:100%"></i></div>'+
    '<div class="hp-num" id="hpnum-'+id+'">'+hpMax+' / '+hpMax+'</div></div>';
}
function startBattle(cur,idx){
  var d=byId(idx===0?cur.aceId:cur.youngId);
  if(!d){openModal(modalHtml("🏆","宗门大比","","<p style='text-align:center'>出战弟子临时有事，错过了大比。</p>",
    '<button class="btn primary" data-act="closeModal">知道了</button>'));return}
  var foe=battleFoe(d,idx);
  var sim=simulateBattle(d,foe,idx);
  UI.battle={d:d,foe:foe,sim:sim,idx:idx,step:0,applied:false,timer:null};
  var body='<div class="arena">'+
    fighterHtml("me",d.name,esc(S.sectName)+" · "+REALMS[d.stage]+"<br>"+profName(d)+" · 战力 "+sim.myPower,d,sim.myHpMax,false)+
    '<div class="vs-badge">VS</div>'+
    fighterHtml("foe",foe.name,esc(foe.sect)+" · "+REALMS[foe.stage]+"<br>"+profDef(foe.prof).name+" · 战力 "+foe.power,foe,sim.foeHpMax,true)+
    '</div><div class="battle-log" id="battleLog"><div class="b-line sys">— 论剑台上，锣声一响 —</div></div>'+
    '<div id="battleResult"></div>';
  openModal(modalHtml("🏆","宗门大比 · 擂台对决","第 "+S.year+" 年腊月 · "+esc(S.sectName)+" 对阵 "+esc(foe.sect),body,
    '<button class="btn ghost" id="battleSkipBtn" data-act="battleSkip">跳过演出</button>'+
    '<button class="btn primary" id="battleCloseBtn" data-act="battleClose" disabled>静候结果……</button>'));
  AudioSys.drum();
  UI.battle.timer=setInterval(battleStep,880);
}
function battleStep(){
  var b=UI.battle;if(!b)return;
  if(b.step>=b.sim.rounds.length){finishBattle();return}
  var r=b.sim.rounds[b.step];b.step++;
  var log=$("battleLog");
  var atkName=r.mine?b.d.name:b.foe.name,defName=r.mine?b.foe.name:b.d.name;
  var line=document.createElement("div");line.className="b-line";
  line.innerHTML="第"+r.round+"回合 · <b>"+esc(atkName)+"</b> 使出「"+r.skill+"」"+
    (r.crit?' <span class="crit">会心一击！</span>':"")+"，"+esc(defName)+
    ' <span class="dmg">-'+r.dmg+'</span> 气血';
  if(log){log.appendChild(line);log.scrollTop=log.scrollHeight}
  var hpMe=$("hp-me"),hpFoe=$("hp-foe"),numMe=$("hpnum-me"),numFoe=$("hpnum-foe");
  if(hpMe)hpMe.style.width=clamp(r.myHp/b.sim.myHpMax*100,0,100)+"%";
  if(hpFoe)hpFoe.style.width=clamp(r.foeHp/b.sim.foeHpMax*100,0,100)+"%";
  if(numMe)numMe.textContent=r.myHp+" / "+b.sim.myHpMax;
  if(numFoe)numFoe.textContent=r.foeHp+" / "+b.sim.foeHpMax;
  var atkEl=$("fighter-"+(r.mine?"me":"foe")),defEl=$("fighter-"+(r.mine?"foe":"me"));
  var slash=$("slash-"+(r.mine?"foe":"me"));
  [atkEl,defEl].forEach(function(el){if(el)el.classList.remove("atk","hit")});
  if(atkEl){void atkEl.offsetWidth;atkEl.classList.add("atk")}
  if(defEl){void defEl.offsetWidth;defEl.classList.add("hit")}
  if(slash){slash.innerHTML="<i></i>";setTimeout(function(){if(slash)slash.innerHTML=""},430)}
  if(r.crit)AudioSys.breakthrough();else AudioSys.pluck();
  if(b.step>=b.sim.rounds.length)setTimeout(finishBattle,650);
}
function applyTournamentResult(b){
  var d=b.d,idx=b.idx;
  if(b.sim.win){
    var fame=ri(30,55)+(idx===1?18:0),stone=ri(200,380);
    addRes("fame",fame);addRes("stone",stone);d.xp+=60;
    d.loyalty=clamp(d.loyalty+8,0,100);d.mood=clamp(d.mood+16,0,100);
    fateAdd(6);alignAdd(2);
    var txt=d.name+"在宗门大比中力压"+b.foe.sect+"的"+b.foe.name+"，夺得魁首！声望 +"+fame+"，奖金灵石 "+stone+"，宗主气运 +6。";
    addLog("🏆 "+txt,"good");
    return {title:"🏆 大比夺魁",txt:txt};
  }
  d.xp+=idx===1?75:35;d.mood=clamp(d.mood-8,0,100);
  var hurtTxt="";
  if(chance(0.3)){
    if(S.flags.masterShield){S.flags.masterShield=0;hurtTxt="宗主气运护体，未受重伤。"}
    else{d.status="hurt";d.hurtMonths=1;hurtTxt="负伤需静养 1 月。"}
  }
  addRes("fame",6);
  var txt2=d.name+"在大比中惜败于"+b.foe.sect+"的"+b.foe.name+"，虽败犹荣，修为精进，"+S.sectName+"声望 +6。"+hurtTxt+"明年再战！";
  addLog(""+txt2,"");
  return {title:"惜败论剑台",txt:txt2};
}
function finishBattle(){
  var b=UI.battle;if(!b||b.applied)return;
  if(b.timer){clearInterval(b.timer);b.timer=null}
  /* 跳过时直接同步到终局血量 */
  var last=b.sim.rounds[b.sim.rounds.length-1];
  if(last){
    var hpMe=$("hp-me"),hpFoe=$("hp-foe"),numMe=$("hpnum-me"),numFoe=$("hpnum-foe");
    if(hpMe)hpMe.style.width=clamp(last.myHp/b.sim.myHpMax*100,0,100)+"%";
    if(hpFoe)hpFoe.style.width=clamp(last.foeHp/b.sim.foeHpMax*100,0,100)+"%";
    if(numMe)numMe.textContent=last.myHp+" / "+b.sim.myHpMax;
    if(numFoe)numFoe.textContent=last.foeHp+" / "+b.sim.foeHpMax;
    var log=$("battleLog");
    if(log&&b.step<b.sim.rounds.length){
      var line=document.createElement("div");line.className="b-line sys";
      line.textContent="— 剑光交错，胜负已分 —";log.appendChild(line);log.scrollTop=log.scrollHeight;
    }
  }
  b.applied=true;
  var res=applyTournamentResult(b);
  var box=$("battleResult");
  if(box)box.innerHTML='<div class="card" style="margin-top:12px;text-align:center"><h3 class="gold" style="letter-spacing:3px">'+
    res.title+'</h3><p class="small" style="color:var(--paper2);line-height:1.9;margin:8px 0 0">'+esc(res.txt)+'</p></div>';
  var skip=$("battleSkipBtn");if(skip)skip.style.display="none";
  var close=$("battleCloseBtn");
  if(close){close.disabled=false;close.textContent="凯 旋 回 山"}
  if(b.sim.win){showFx("大比夺魁",b.d.name+" · 为"+S.sectName+"争光");AudioSys.fanfare()}
  else AudioSys.bad();
  renderAll();
}
resolveEventChoice=function(idx){
  var cur=UI.currentEvent;if(!cur)return;
  UI.currentEvent=null;
  if(cur.id==="tournament"){
    closeModal();
    if(idx===2){
      addRes("fame",-10);alignAdd(-2);
      var txt="闭门不出，保存了实力，却落了个怯战的名声，声望 -10。";
      addLog(""+S.sectName+"闭门不出，江湖议论纷纷，声望 -10。","bad");
      openModal(modalHtml("📜","事 件 结 果","",'<p style="text-align:center;line-height:2">'+esc(txt)+'</p>',
        '<button class="btn primary" data-act="closeModal">知道了</button>'));
      renderAll();return;
    }
    startBattle(cur,idx);return;
  }
  var choice=cur.ev.choices[idx];
  if(!choice){closeModal();return}
  var result=choice.apply(cur.data);
  addLog(""+result,"");
  closeModal();
  openModal(modalHtml("📜","事 件 结 果","",'<p style="text-align:center;line-height:2">'+esc(result)+'</p>',
    '<button class="btn primary" data-act="closeModal">知道了</button>'));
  renderAll();
};

/* ---------- 新行动（宗主 / 更新日志 / 防连点与冷却） ---------- */
var _doAction=doAction;
doAction=function(act,el){
  ensureV2();
  var id=el.getAttribute("data-id");
  if(act==="masterCultivate"){
    if(S.masterActUsed){toast("本月宗主已修炼过，下月再来");return}
    S.masterActUsed=true;S.flags.masterCultivated=1;
    var gain=Math.round((46+S.master.stage*2)*((S.master.demon||0)>=60?0.7:1));S.master.demon=Math.max(0,(S.master.demon||0)-3);
    addLog("🧘 宗主闭关修炼，修为 +"+gain+"。","good");
    masterGainXp(gain,false);
    toast("宗主修炼完成，修为 +"+gain);AudioSys.pluck();renderAll();return;
  }
  if(act==="masterBlessPick"){
    if(S.master.fate<20){toast("气运不足 20，无法灌顶");return}
    var avail=S.disciples.slice().sort(function(a,b){return disciplePower(b)-disciplePower(a)});
    if(!avail.length){toast("门下暂无弟子");return}
    var btns=avail.map(function(d){
      return '<button class="btn choice" data-act="masterBless" data-id="'+d.id+'"><b>'+
        esc(d.name)+'（'+REALMS[d.stage]+' · '+profName(d)+'）</b><span>修为 '+Math.round(d.xp)+"/"+xpNeed(d)+
        ' · 忠诚 '+d.loyalty+' · 灌顶后修为 +90、忠诚 +8</span></button>';
    }).join("")+'<button class="btn ghost" data-act="closeModal">取消</button>';
    openModal(modalHtml("✨","气运灌顶","耗宗主气运 20 · 助弟子突破瓶颈",
      '<p style="text-align:center">当前气运 <b class="gold">'+S.master.fate+'</b>。选一名弟子，宗主以气运助其冲关。</p>',btns));
    return;
  }
  if(act==="masterBless"){
    var d=byId(id);
    if(!d||S.master.fate<20){toast("气运不足或弟子不存在");return}
    fateAdd(-20);d.xp+=90;d.loyalty=clamp(d.loyalty+8,0,100);d.mood=clamp(d.mood+10,0,100);
    S.flags.caredDisciple=1;
    addLog("✨ 宗主耗气运为"+d.name+"灌顶，灵光罩体，修为暴涨！","good");
    closeModal();processBreakthroughs();
    showFx("气运灌顶",d.name+" · 修为大涨");AudioSys.breakthrough();renderAll();return;
  }
  if(act==="masterShield"){
    if(S.flags.masterShield){toast("护山气运已布防");return}
    if(S.master.fate<25){toast("气运不足 25");return}
    fateAdd(-25);S.flags.masterShield=1;
    addLog("🛡️ 宗主布下护山气运，可挡一次弟子负伤或叛逃。","good");
    toast("🛡️ 护山气运已布防");AudioSys.fanfare();renderAll();return;
  }
  if(act==="battleSkip"){finishBattle();return}
  if(act==="battleClose"){
    if(UI.battle&&UI.battle.timer)clearInterval(UI.battle.timer);
    UI.battle=null;closeModal();return;
  }
  if(act==="changelog"){openChangelog();return}
  if(act==="setJob")S.flags.jobSet=1;
  if(act==="learn"||act==="givePill")S.flags.caredDisciple=1;
  if(act==="challenge"){
    var last=S.flags["challenge_"+id];
    if(typeof last==="number"&&S.turn-last<3){
      toast("刚挑战过该宗门，休整 "+(3-(S.turn-last))+" 月再战（防刷战利品）");return;
    }
    S.flags["challenge_"+id]=S.turn;
    if(S.align<=-40)alignAdd(-2);
  }
  if(act==="gift"){
    var r=S.rivals[+id],beforeStone=S.res.stone,beforeRel=r?r.rel:0;
    _doAction(act,el);
    if(r&&S.res.stone<beforeStone){
      var match=(S.align>=15&&r.style==="正道")||(S.align<=-15&&r.style==="魔道");
      var oppose=(S.align>=15&&r.style==="魔道")||(S.align<=-15&&r.style==="正道");
      if(match){r.rel=clamp(r.rel+6,-100,100);toast(r.name+" 与本宗道途相合，关系额外 +6");renderAll()}
      else if(oppose){r.rel=clamp(r.rel-4,-100,100);toast(r.name+" 与本宗道途相悖，赠礼效果打折");renderAll()}
    }
    return;
  }
  _doAction(act,el);
};

/* ---------- 事件扩容：14 → 35（参考策划案 36 事件库） ---------- */
function randDisciple(){return S.disciples.length?pick(S.disciples):null}
function hurtRand(months){
  var pool=S.disciples.filter(function(d){return d.status==="normal"&&!traitAdd(d,"tough")&&profOf(d).id!=="body"});
  if(!pool.length)pool=S.disciples.filter(function(d){return d.status==="normal"});
  if(!pool.length)return null;
  var v=pick(pool);v.status="hurt";v.hurtMonths=months||ri(1,2);return v;
}
function allXp(n){S.disciples.forEach(function(d){if(d.status==="normal")d.xp+=n})}
function allMood(n){S.disciples.forEach(function(d){d.mood=clamp(d.mood+n,0,100)})}
function allLoyalty(n){S.disciples.forEach(function(d){d.loyalty=clamp(d.loyalty+n,0,100)})}
function relStyle(style,n){S.rivals.forEach(function(r){if(r.style===style)r.rel=clamp(r.rel+n,-100,100)})}
var NEW_EVENTS=[
{id:"ancientCave",ico:"🕳️",title:"古修洞府现世",weight:7,
text:function(){return "山后崖壁崩塌，露出一方古修洞府，石门上刻着「有缘者入」。各宗探子已在山下徘徊。"},
choices:[
{label:"派精锐探索",desc:"70% 得功法心得与灵石 320，30% 弟子负伤",apply:function(){
 if(chance(0.7)){addRes("stone",320);allXp(24);return "洞府中寻得古修手札与灵石 320，全宗修为 +24。";}
 var v=hurtRand(2);return "洞府机关凶险，"+(v?v.name+"负伤而归":"弟子们狼狈撤出")+"，只带回些许灵草。";}},
{label:"全宗出动，强占洞府",desc:"必得灵石 520，声望 -18，魔道倾向 +6",apply:function(){
 addRes("stone",520);addRes("fame",-18);alignAdd(-6);
 return "全宗出动搬空洞府，得灵石 520。江湖议论吃相难看，声望 -18。";}},
{label:"上报正道联盟",desc:"声望 +34，灵石 +180，正道倾向 +8",apply:function(){
 addRes("fame",34);addRes("stone",180);alignAdd(8);relStyle("正道",8);
 return "联盟派人共同发掘，分得灵石 180，"+S.sectName+"高风亮节，声望 +34。";}}]},
{id:"cliffInherit",ico:"🧗",title:"弟子坠崖得传承",weight:5,cond:function(){return S.disciples.length>=2},
text:function(){var d=randDisciple();return (d?d.name:"一名弟子")+"采药坠崖未死，怀抱一枚玉简爬回山门，眼神发亮。"},
choices:[
{label:"收为亲传，亲自教导",desc:"该弟子修为 +90，忠诚 +18，正道倾向 +4",apply:function(){
 var d=randDisciple();if(d){d.xp+=90;d.loyalty=clamp(d.loyalty+18,0,100)}alignAdd(4);
 return "宗主亲授玉简所载功法，"+(d?d.name:"弟子")+"感激涕零，修为暴涨。";}},
{label:"收缴玉简入藏经阁",desc:"全宗修为 +18，该弟子忠诚 -14",apply:function(){
 var d=randDisciple();allXp(18);if(d)d.loyalty=clamp(d.loyalty-14,0,100);
 return "玉简入藏经阁，全宗受益。只是"+(d?d.name:"那弟子")+"闷闷不乐，忠诚大跌。";}},
{label:"装作不知，任其修炼",desc:"该弟子修为 +130，魔道倾向 +3",apply:function(){
 var d=randDisciple();if(d)d.xp+=130;alignAdd(-3);
 return "宗主睁一只眼闭一只眼。"+(d?d.name:"弟子")+"私下苦修，进步神速。";}}]},
{id:"spiritSpring",ico:"⛲",title:"灵泉喷涌",weight:6,
text:function(){return "山门灵泉异动，泉水泛着金光，灵气浓郁得几乎凝成雾。"},
choices:[
{label:"全宗沐浴灵泉",desc:"全体修为 +34，心情 +8",apply:function(){
 allXp(34);allMood(8);return "弟子们沐浴灵泉，洗筋伐髓，全宗修为 +34。";}},
{label:"封存泉水售卖",desc:"灵石 +420，声望 -8，魔道倾向 +4",apply:function(){
 addRes("stone",420);addRes("fame",-8);alignAdd(-4);
 return "灵泉水装瓶售卖，得灵石 420。有人嘀咕宗门钻进钱眼里。";}},
{label:"引泉入灵田",desc:"灵草 +30，此后灵田更旺",apply:function(){
 addRes("herb",30);S.flags.springField=1;
 return "灵泉引入灵田，灵草疯长，采得灵草 30。";}}]},
{id:"meteorIron",ico:"☄️",title:"天降陨铁",weight:5,
text:function(){return "一颗陨铁坠入后山，砸出深坑，铁身流转着星辉，炼器师们眼睛都直了。"},
choices:[
{label:"开炉炼器",desc:"法器 +2，全宗修为 +10",apply:function(){
 addRes("artifact",2);allXp(10);return "陨铁炼成两件上品法器，器坊炉火三日不熄。";}},
{label:"卖给坊市",desc:"灵石 +640",apply:function(){
 addRes("stone",640);return "坊市出高价收购陨铁，灵石 +640。";}},
{label:"镇于山门，聚气运",desc:"宗主气运 +22，声望 +14",apply:function(){
 fateAdd(22);addRes("fame",14);return "陨铁镇于山门，紫气东来，宗主气运 +22。";}}]},
{id:"beastVillage",ico:"🐗",title:"妖兽袭村",weight:8,
text:function(){return "山下村庄派人哭求：一头野猪妖拱毁了半个村子，求仙长除妖。"},
choices:[
{label:"派弟子除妖",desc:"声望 +30，得兽材灵石 160，正道倾向 +8",apply:function(){
 addRes("fame",30);addRes("stone",160);alignAdd(8);
 if(chance(0.25)){var v=hurtRand(1);return "妖兽伏诛，村民箪食壶浆，声望 +30。"+(v?v.name+"受了点轻伤。":"");}
 return "妖兽伏诛，村民箪食壶浆，声望 +30，兽材售得灵石 160。";}},
{label:"先收保护费再除妖",desc:"灵石 +380，声望 -24，魔道倾向 +8",apply:function(){
 addRes("stone",380);addRes("fame",-24);alignAdd(-8);
 return "村民凑齐保护费，妖兽随即伏诛。钱是到手了，名声却臭了。";}},
{label:"闭门不管",desc:"声望 -34，魔道倾向 +5",apply:function(){
 addRes("fame",-34);alignAdd(-5);
 return "村庄迁走大半，江湖传言"+S.sectName+"见死不救，声望 -34。";}}]},
{id:"beastTide",ico:"🦬",title:"兽潮预警",weight:5,cond:function(){return S.year>=2},
text:function(){return "探子急报：深山妖兽大规模异动，兽潮恐在旬日内冲击山门！"},
choices:[
{label:"加固护山大阵",desc:"耗灵石 320，损失为零，声望 +20",apply:function(){
 if(S.res.stone<320)return "灵石不足加固大阵，只能硬扛。兽潮过境，损失灵石 "+Math.round(160*crisisMul())+"。";
 addRes("stone",-320);addRes("fame",20);return "大阵金光大盛，兽潮绕山而过，声望 +20。";}},
{label:"全宗迎战兽潮",desc:"以宗门战力判定，胜得材料灵石 560",apply:function(){
 if(sectPower()>520+S.year*80){addRes("stone",560);addRes("fame",26);fateAdd(6);
  return "弟子们结阵迎战，兽潮溃散，材料售得灵石 560，声望 +26！";}
 var loss=Math.round(240*crisisMul());addRes("stone",-loss);var v=hurtRand(2);
 return "兽潮凶猛，山门受损，损失灵石 "+loss+(v?"，"+v.name+"重伤":"")+"。";}},
{label:"暂避锋芒，封山一月",desc:"声望 -16，全宗心情 -6，无损失",apply:function(){
 addRes("fame",-16);allMood(-6);return "封山避祸，兽潮过境。弟子们憋屈，江湖也有闲话。";}}]},
{id:"demonTempt",ico:"😈",title:"魔修诱惑",weight:6,
text:function(){return "魔道使者夜访，献上一部《血煞功》：「天阶功法，修炼三倍速。宗主，何必守着正道清规？」"},
choices:[
{label:"当场销毁魔功",desc:"声望 +30，正道倾向 +12",apply:function(){
 addRes("fame",30);alignAdd(12);relStyle("正道",6);relStyle("魔道",-8);
 return "宗主一掌震碎玉简，使者脸色铁青而去。江湖称道，声望 +30。";}},
{label:"封存藏经阁，不置可否",desc:"魔道倾向 +3，日后或有用处",apply:function(){
 alignAdd(-3);S.flags.bloodSutra=1;
 return "玉简封入藏经阁最深处。宗主的心思，无人能猜。";}},
{label:"传给弟子修炼",desc:"全宗修为 +70，魔道倾向 +14，声望 -20",apply:function(){
 allXp(70);alignAdd(-14);addRes("fame",-20);relStyle("魔道",10);relStyle("正道",-12);
 return "血煞功下发，弟子们修为暴涨，眼中却多了几分戾气。江湖哗然。";}}]},
{id:"demonShelter",ico:"🩸",title:"魔头求庇护",weight:4,cond:function(){return S.year>=2},
text:function(){return "一名重伤魔头躲入山门，怀揣天阶功法残卷，哀求庇护。正道追兵已在山下。"},
choices:[
{label:"暗中庇护，换取功法",desc:"全宗修为 +55，魔道倾向 +12，20% 被发现罚声望",apply:function(){
 allXp(55);alignAdd(-12);
 if(chance(0.2)){addRes("fame",-40);return "功法到手，全宗修为 +55。却被联盟发现庇护魔头，声望 -40！";}
 return "魔头养伤离去，留下功法残卷，全宗修为 +55，无人知晓。";}},
{label:"交出魔头，领赏",desc:"声望 +44，灵石 +420，正道倾向 +10",apply:function(){
 addRes("fame",44);addRes("stone",420);alignAdd(10);relStyle("正道",10);
 return "魔头被押下山，联盟赏金灵石 420，"+S.sectName+"声望大涨。";}},
{label:"杀人夺宝",desc:"灵石 +700，修为 +40，魔道倾向 +16，全宗心情 -8",apply:function(){
 addRes("stone",700);allXp(40);alignAdd(-16);allMood(-8);
 return "魔头殒命后山，宝物尽归宗门。弟子们看宗主的眼神，多了几分敬畏。";}}]},
{id:"allianceCall",ico:"⚔️",title:"联盟征召",weight:6,cond:function(){return S.year>=2},
text:function(){return "正道联盟传檄：讨伐血煞门，各宗需派精锐参战。"},
choices:[
{label:"派精锐参战",desc:"声望 +52，战利品灵石 460，正道倾向 +10，弟子或负伤",apply:function(){
 addRes("fame",52);addRes("stone",460);alignAdd(10);relStyle("正道",10);relStyle("魔道",-14);
 if(chance(0.35)){var v=hurtRand(2);return "凯旋而归，声望 +52，战利品灵石 460。"+(v?v.name+"负伤休养。":"");}
 return "凯旋而归，声望 +52，战利品灵石 460。";}},
{label:"派外门弟子应付",desc:"声望 +16，正道倾向 +4",apply:function(){
 addRes("fame",16);alignAdd(4);return "凑了个人数，联盟长老面色不虞，但也挑不出大错。";}},
{label:"拒绝征召",desc:"声望 -26，正道关系恶化，魔道倾向 +6",apply:function(){
 addRes("fame",-26);alignAdd(-6);relStyle("正道",-14);
 return "檄文被原样退回。江湖议论："+S.sectName+"莫非与魔道有染？";}}]},
{id:"strongSectLand",ico:"🏔️",title:"强宗索地",weight:5,cond:function(){return S.year>=2},
text:function(){return "邻近大宗遣使傲然道：「贵宗山门灵气尚可，我宗愿以灵石 300 收购，宗主意下如何？」"},
choices:[
{label:"据理力争，寸土不让",desc:"以声望判定，胜声望 +40，败赔灵石 520",apply:function(){
 if(S.res.fame>140||chance(0.45)){addRes("fame",40);alignAdd(4);
  return "宗主舌战群儒，使者拂袖而去。"+S.sectName+"不畏强权，声望 +40。";}
 addRes("stone",-Math.min(520,S.res.stone));return "强宗施压，只得赔付灵石 520 了事。弱小是原罪。";}},
{label:"花钱消灾",desc:"耗灵石 460，息事宁人",apply:function(){
 addRes("stone",-Math.min(460,S.res.stone));return "奉上灵石 460，使者满意而去。破财消灾。";}},
{label:"反唇相讥，约战论剑台",desc:"以宗门战力判定，胜声望 +58",apply:function(){
 if(sectPower()>480+S.year*70){addRes("fame",58);fateAdd(8);
  return "论剑台上大获全胜，强宗灰头土脸，声望 +58！";}
 var v=hurtRand(2);addRes("fame",-18);
 return "技不如人，"+(v?v.name+"负伤，":"")+"声望 -18。知耻而后勇。";}}]},
{id:"marriage",ico:"💍",title:"联姻提议",weight:5,cond:function(){return S.disciples.length>=4},
text:function(){return "百花谷遣媒人来访，提议两宗弟子联姻，嫁妆灵石 620，永结秦晋之好。"},
choices:[
{label:"答应联姻",desc:"灵石 +620，百花谷关系大涨，一名弟子离宗",apply:function(){
 addRes("stone",620);alignAdd(4);
 S.rivals.forEach(function(r){if(r.name==="百花谷")r.rel=clamp(r.rel+42,-100,100)});
 var pool=S.disciples.filter(function(d){return d.status==="normal"});
 if(pool.length>3){var d=pick(pool);removeDisciple(d,"💍 "+d.name+"与百花谷弟子结为道侣，离宗成家，宗主亲送十里。");
  return "联姻成礼，嫁妆灵石 620。"+d.name+"离宗成家，含泪拜别师门。";}
 return "联姻成礼，嫁妆灵石 620，两宗关系大涨。";}},
{label:"婉拒，弟子婚事自由",desc:"百花谷关系 -8，全宗忠诚 +4，正道倾向 +4",apply:function(){
 S.rivals.forEach(function(r){if(r.name==="百花谷")r.rel=clamp(r.rel-8,-100,100)});
 allLoyalty(4);alignAdd(4);
 return "宗主笑道：「我门下弟子，婚事自己做主。」弟子们感动不已。";}},
{label:"反提议结盟",desc:"百花谷关系 +22，声望 +16",apply:function(){
 S.rivals.forEach(function(r){if(r.name==="百花谷")r.rel=clamp(r.rel+22,-100,100)});
 addRes("fame",16);return "婚事未成，盟约先定。两宗互通有无，声望 +16。";}}]},
{id:"poach",ico:"🎣",title:"挖角风波",weight:6,cond:function(){return S.disciples.length>=4},
text:function(){var d=S.disciples.slice().sort(function(a,b){return disciplePower(b)-disciplePower(a)})[0];
 return "有探子报：邻宗开出天价月例，正暗中挖角首席弟子"+(d?d.name:"")+"！";},
choices:[
{label:"加月例挽留",desc:"耗灵石 240，其忠诚 +20",apply:function(){
 var d=S.disciples.slice().sort(function(a,b){return disciplePower(b)-disciplePower(a)})[0];
 addRes("stone",-Math.min(240,S.res.stone));if(d)d.loyalty=clamp(d.loyalty+20,0,100);
 return "月例翻倍，"+(d?d.name:"首席")+"当场表态：生是宗门人。";}},
{label:"以情动人",desc:"忠诚高则留下，否则离去",apply:function(){
 var d=S.disciples.slice().sort(function(a,b){return disciplePower(b)-disciplePower(a)})[0];
 if(!d)return "虚惊一场。";
 if(d.loyalty>=62){d.loyalty=clamp(d.loyalty+10,0,100);
  return "宗主与"+d.name+"彻夜长谈，其感念师恩，拒绝了挖角。";}
 removeDisciple(d,"💔 "+d.name+"被邻宗高薪挖走，留下一封告别信。");
 return d.name+"终究没抵住诱惑，离宗而去。";}},
{label:"放人并索要培养费",desc:"灵石 +780，声望 -14，魔道倾向 +5",apply:function(){
 var d=S.disciples.slice().sort(function(a,b){return disciplePower(b)-disciplePower(a)})[0];
 addRes("stone",780);addRes("fame",-14);alignAdd(-5);
 if(d)removeDisciple(d,""+d.name+"转投邻宗，宗门索得培养费灵石 780。");
 return "一手交钱一手放人，灵石 +780。弟子们心里不是滋味。";}}]},
{id:"enlighten",ico:"💡",title:"弟子顿悟",weight:6,cond:function(){return S.disciples.length>=2},
text:function(){var d=randDisciple();return (d?d.name:"一名弟子")+"观瀑三日，忽然长啸一声，周身灵光大盛——顿悟了！";},
choices:[
{label:"命其公开讲道",desc:"全宗修为 +26，声望 +16，正道倾向 +4",apply:function(){
 allXp(26);addRes("fame",16);alignAdd(4);
 return "讲道三日，弟子们各有所得，"+S.sectName+"声望 +16。";}},
{label:"命其闭关巩固",desc:"该弟子修为 +120",apply:function(){
 var d=randDisciple();if(d)d.xp+=120;
 return (d?d.name:"弟子")+"闭关巩固，修为暴涨，离突破只差临门一脚。";}},
{label:"派其下山历练",desc:"灵石 +300，修为 +40",apply:function(){
 var d=randDisciple();if(d)d.xp+=40;addRes("stone",300);
 return "顿悟之后行万里路，带回灵石 300 与满身风尘。";}}]},
{id:"homesick",ico:"🏡",title:"弟子想下山",weight:6,cond:function(){return S.disciples.length>=3},
text:function(){var d=randDisciple();return (d?d.name:"一名弟子")+"跪求宗主：离家多年，想下山探望老母。";},
choices:[
{label:"准假一月，赠盘缠",desc:"耗灵石 40，其忠诚 +16，心情 +18，正道倾向 +4",apply:function(){
 var d=randDisciple();addRes("stone",-Math.min(40,S.res.stone));
 if(d){d.loyalty=clamp(d.loyalty+16,0,100);d.mood=clamp(d.mood+18,0,100)}alignAdd(4);
 return "宗主准假赠金，"+(d?d.name:"弟子")+"叩首而去，归来后愈发死心塌地。";}},
{label:"拒绝，修行要紧",desc:"其忠诚 -14，全宗修为 +8",apply:function(){
 var d=randDisciple();if(d)d.loyalty=clamp(d.loyalty-14,0,100);allXp(8);
 return "大道未成，何以为家。弟子们收心修炼，只是眼神黯淡。";}},
{label:"派其驻守坊市，顺路探亲",desc:"灵石 +220，其忠诚 +6",apply:function(){
 var d=randDisciple();addRes("stone",220);if(d)d.loyalty=clamp(d.loyalty+6,0,100);
 return "公私两便，坊市驻守带回灵石 220，亲也探了。";}}]},
{id:"marketBoom",ico:"📈",title:"坊市涨价",weight:6,
text:function(){return "坊市丹药价格暴涨，药商们红着眼睛四处收购，价钱比平日高出一倍！"},
choices:[
{label:"趁机抛售丹药",desc:"以 92 灵石/枚出售至多 5 枚",apply:function(){
 var n=Math.min(5,S.res.pill);if(!n)return "宗门无丹药存货，眼睁睁看着行情溜走。";
 addRes("pill",-n);addRes("stone",n*92);return "抛售丹药 "+n+" 枚，得灵石 "+(n*92)+"，大赚一笔！";}},
{label:"囤货惜售，待价而沽",desc:"丹药 +2（炼丹弟子连夜赶工）",apply:function(){
 addRes("pill",2);allMood(-3);return "丹房连夜赶工，丹药 +2。弟子们哈欠连天。";}},
{label:"平价售予散修",desc:"售 2 枚得灵石 90，声望 +22，正道倾向 +6",apply:function(){
 var n=Math.min(2,S.res.pill);addRes("pill",-n);addRes("stone",n*45);
 addRes("fame",22);alignAdd(6);
 return "平价售丹，散修们交口称赞，声望 +22。";}}]},
{id:"herbBlight",ico:"🍂",title:"灵草枯萎",weight:6,cond:function(){return S.buildings.herbField>=1},
text:function(){return "灵田突发虫害，灵草成片枯黄，采药弟子急得团团转。"},
choices:[
{label:"请丹师诊治",desc:"耗灵石 220，灵草 +16",apply:function(){
 addRes("stone",-Math.min(220,S.res.stone));addRes("herb",16);
 return "丹师妙手回春，灵田恢复，灵草 +16。";}},
{label:"拔除重种",desc:"灵草 -12，全宗修为 +10",apply:function(){
 addRes("herb",-Math.min(12,S.res.herb));allXp(10);
 return "壮士断腕，拔除病株。弟子们在劳作中亦有所悟。";}},
{label:"改种毒草卖魔修",desc:"灵石 +460，魔道倾向 +10，声望 -16",apply:function(){
 addRes("stone",460);alignAdd(-10);addRes("fame",-16);relStyle("魔道",6);
 return "毒草卖给魔修，灵石 +460。灵田里飘着若有若无的腥气。";}}]},
{id:"sectFestival",ico:"🎆",title:"宗门庆典",weight:6,
text:function(){return "建宗周年将至，弟子们眼巴巴望着宗主：今年庆典怎么办？"},
choices:[
{label:"大办庆典，广邀宾客",desc:"耗灵石 420，全宗心情 +18，声望 +40",apply:function(){
 if(S.res.stone<420)return "囊中羞涩，大办不起，只能小办。弟子们略感失落，心情 -4。";
 addRes("stone",-420);allMood(18);addRes("fame",40);allLoyalty(5);
 return "宾客盈门，烟火满天，声望 +40，弟子们与有荣焉。";}},
{label:"小办，宗门内部同乐",desc:"耗灵石 140，全宗心情 +10，忠诚 +4",apply:function(){
 addRes("stone",-Math.min(140,S.res.stone));allMood(10);allLoyalty(4);
 return "篝火晚会，烤肉飘香，弟子们其乐融融。";}},
{label:"不办，省钱修炼",desc:"全宗修为 +16，心情 -7",apply:function(){
 allXp(16);allMood(-7);return "庆典取消，照常修炼。山门清净，弟子们嘟嘟囔囔。";}}]},
{id:"omen",ico:"🌈",title:"气运异象",weight:5,
text:function(){return "山门上空紫气东来，祥云凝成麒麟之形，山下百姓纷纷跪拜。"},
choices:[
{label:"开坛祭天",desc:"耗灵石 200，宗主气运 +26，声望 +18",apply:function(){
 addRes("stone",-Math.min(200,S.res.stone));fateAdd(26);addRes("fame",18);
 return "祭天大典庄严肃穆，气运汇聚，宗主气运 +26。";}},
{label:"广发请帖，借势扬名",desc:"声望 +46，各宗关系改善",apply:function(){
 addRes("fame",46);S.rivals.forEach(function(r){r.rel=clamp(r.rel+6,-100,100)});
 return "借异象广邀同道，"+S.sectName+"名声大噪，声望 +46。";}},
{label:"低调行事，闭门谢客",desc:"宗主气运 +12，全宗修为 +14",apply:function(){
 fateAdd(12);allXp(14);return "异象之中闭门苦修，弟子们修为精进。";}}]},
{id:"oldBeggar",ico:"🍶",title:"神秘老者讨酒",weight:6,
text:function(){return "破衣老者坐在山门前讨酒喝，眯着眼打量弟子们，嘴里念念有词。"},
choices:[
{label:"好酒招待",desc:"耗灵石 60，50% 是化神前辈指点",apply:function(){
 addRes("stone",-Math.min(60,S.res.stone));
 if(chance(0.5)){allXp(46);fateAdd(8);
  return "老者酒后吐真言，竟是化神前辈！几句指点，全宗修为 +46。";}
 allMood(6);return "老者喝得尽兴，讲了半夜江湖故事，弟子们心情大好。";}},
{label:"给干粮打发",desc:"无事发生",apply:function(){
 return "老者啃着干粮下山去了，什么也没发生。";}},
{label:"赶走，莫扰清修",desc:"宗主气运 -10，魔道倾向 +3",apply:function(){
 fateAdd(-10);alignAdd(-3);
 return "老者摇头叹息：「有眼无珠。」宗主气运 -10。";}}]},
{id:"righteousTrial",ico:"⚖️",title:"正道审判",weight:9,cond:function(){return S.align<=-35},
text:function(){return "正道联盟使者登门质问：「贵宗与魔修往来密切，江湖已有公论。宗主如何自证清白？」"},
choices:[
{label:"交出可疑之物，自证清白",desc:"声望 -18，正道倾向 +10，保平安",apply:function(){
 addRes("fame",-18);alignAdd(10);relStyle("正道",8);
 return "忍痛交出魔道之物，联盟暂且退去。声望受损，山门保全。";}},
{label:"硬刚：我宗行事，何须解释",desc:"魔道倾向 +12，声望 -30，正道关系大跌",apply:function(){
 alignAdd(-12);addRes("fame",-30);relStyle("正道",-22);relStyle("魔道",12);fateAdd(10);
 return "宗主拂袖送客。正魔之争的阴云，笼罩山门。";}},
{label:"贿赂联盟长老",desc:"耗灵石 680，无事，魔道倾向 +5",apply:function(){
 if(S.res.stone<680)return "灵石不足贿赂，联盟使者冷笑而去，声望 -24。";
 addRes("stone",-680);alignAdd(-5);
 return "灵石开道，审判不了了之。只是这笔账，江湖记下了。";}}]},
{id:"traitorReturn",ico:"🌧️",title:"叛逃弟子归来",weight:4,cond:function(){return S.year>=3&&S.disciples.length<discipleCap()},
text:function(){return "昔日叛逃的弟子已修至筑基，雨夜跪在山门前，请求回归宗门。"},
choices:[
{label:"接纳回归",desc:"多一名筑基弟子，忠诚 45，全宗心情 -5",apply:function(){
 var d=genDisciple(false);d.stage=Math.max(d.stage,9);d.loyalty=45;allMood(-5);alignAdd(4);
 addDisciple(d);return d.name+"叩首认错，回归师门。浪子回头金不换。";}},
{label:"拒绝，门规森严",desc:"声望 +18，全宗忠诚 +4",apply:function(){
 addRes("fame",18);allLoyalty(4);
 return "山门紧闭。弟子们凛然：叛宗者，无路可回。声望 +18。";}},
{label:"设伏擒拿，夺回功法",desc:"60% 得灵石 520，40% 结仇声望 -20，魔道倾向 +8",apply:function(){
 alignAdd(-8);
 if(chance(0.6)){addRes("stone",520);return "伏兵齐出，夺回功法与灵石 520。";}
 addRes("fame",-20);return "对方早有防备，突围而去，江湖传言"+S.sectName+"不念旧情。";}}]}
];
NEW_EVENTS.forEach(function(e){EVENTS.push(e)});
/* 旧事件补正魔倾向 */
var ALIGN_HOOKS={alliance:[8,-2],spy:[4,0],tax:[3,-2],secretRealm:[-2,-4,6],
 festival:[4,0],tribulation:[2,0],wanderer:[3,0],beast:[2,0],prodigy:[2,0],merchant:[0,0,3]};
EVENTS.forEach(function(ev){
  var hooks=ALIGN_HOOKS[ev.id];if(!hooks)return;
  ev.choices.forEach(function(c,i){
    if(!hooks[i])return;
    var orig=c.apply;
    c.apply=function(data){var r=orig(data);alignAdd(hooks[i]);return r};
  });
});

/* ---------- 更新日志（十轮自测记录） ---------- */
var CHANGELOG_ROUNDS=[
 "第1轮 全流程冒烟：建宗→招募→分配→推进→事件→大比→结算走通；发现矿脉收入腊月漏发、事件链腊月被大比吞掉——已修。",
 "第2轮 36个月自动模拟×多局：资源/忠诚/心情/境界无 NaN、无负数、无死局；首年突破偏慢——修炼加速、早期修为需求下调。",
 "第3轮 极端操作：逐出全部弟子后推进、灵石为零、弟子舍满员招募、快速连点推进——均不崩；挑战邻宗可无限刷战利品——加 3 月冷却。",
 "第4轮 存档异常与安全：乱码/截断/旧版 v1 存档码导入——旧档自动迁移，坏档报错不崩；恶意存档注入字段全部白名单清洗。",
 "第5轮 大比演出：回合血条/技能/跳过/结算只发一次奖；首席与新秀同人已修；大比与随机事件同月触发互相覆盖——加事件排队逐个呈现。",
 "第6轮 正魔路线：35 个事件抉择积累倾向，招募/外交/月度收益随路线变化；正道审判只在魔道倾向高时触发。",
 "第7轮 宗主系统：修炼突破、气运灌顶保突破、护山气运挡伤挡叛逃；气运上下限钳制，灌顶后立即结算突破。",
 "第8轮 数值后期：维护费随弟子境界与建筑等级上涨，建筑造价指数上调，防后期灵石溢出；赠礼道途相合/相悖修正。",
 "第9轮 文案与细节：同门情愫可能选中同一人、高人路过无弟子时报错——已修；立绘稀有度边框与职业标签核对。",
 "第10轮 回归复测：36个月模拟+极端用例全绿，手机竖屏无横向溢出，建筑图/立绘加载正常。"
];
function openChangelog(){
  var body='<p class="small muted" style="margin:0 0 8px">本次升级：弟子立绘（六职业）、事件扩至 35 个、大比战斗演出、宗主系统、正魔路线、建筑插画、新手目标清单、数值节奏调整。以下为十轮自测修复记录：</p>'+
   CHANGELOG_ROUNDS.map(function(t){
     return '<div class="log-item"><span class="what">'+esc(t)+'</span></div>'}).join("");
  openModal(modalHtml("📜","更 新 日 志","v2 · 十轮自测迭代",body,
    '<button class="btn primary" data-act="closeModal">知道了</button>'));
}
