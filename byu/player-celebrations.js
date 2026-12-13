/* Individual broadcast compositions. Photography must identify the player and be cleared for use. */
(function(){
'use strict';
const rows=[
 ['01','Bear Touchdown','Bear Bachmeier','47','rush','QUARTERBACK TOUCHDOWN','QB KEEPER','rush-keeper','RUN TO THE PYLON','/byu/assets/IMG_0837.webp','Existing Horst Family Stadium photo'],
 ['02','LJ Touchdown','LJ Martin','4','rush','RUSHING TOUCHDOWN','NORTH–SOUTH','rush-power','THROUGH THE LINE','/byu/assets/player-celebrations/lj-martin.jpeg'],
 ['03','Legend Glasker Touchdown','Legend Glasker','1','receive','RECEIVING TOUCHDOWN','DEEP THREAT','deep-ball','OVER THE TOP','/byu/assets/player-celebrations/legend-glasker.jpeg'],
 ['04','Satuala Pick-Six','Faletau Satuala','11','pick-six','PICK-SIX','COAST TO COAST','six-boundary','RETURN FOR SIX','/byu/assets/player-celebrations/faletau-satuala.jpeg'],
 ['05','Prassas Pick-Six','Tommy Prassas','22','pick-six','PICK-SIX','HOUSE CALL','six-counter','PICKED OFF • TAKEN HOME','/byu/assets/player-celebrations/tommy-prassas.jpeg'],
 ['06','Sione Moa Touchdown','Sione Moa','30','rush','RUSHING TOUCHDOWN','GOAL LINE','rush-goal','PUNCH IT IN','/byu/assets/player-celebrations/sione-moa.jpeg'],
 ['07','Kyler Kasper Touchdown','Kyler Kasper','3','receive','RECEIVING TOUCHDOWN','THE CATCH POINT','catch-point','ABOVE THE COVERAGE','/byu/assets/player-celebrations/kyler-kasper.jpeg'],
 ['08','Walker Lyons Touchdown','Walker Lyons','7','receive','RECEIVING TOUCHDOWN','THE SEAM','seam','FIND THE WINDOW','/byu/assets/player-celebrations/walker-lyons.jpeg'],
 ['09','Satuala Interception','Faletau Satuala','11','interception','INTERCEPTION','SIDELINE THEFT','sideline-theft','POSSESSION CHANGES','/byu/assets/player-celebrations/faletau-satuala.jpeg'],
 ['10','Tausili Akana Sack','Tausili Akana','13','sack','QUARTERBACK SACK','EDGE PRESSURE','edge-rush','CLOSE THE ANGLE','/byu/assets/player-celebrations/tausili-akana.jpeg'],
 ['11','Bodie Schoonover Sack','Bodie Schoonover','48','sack','QUARTERBACK SACK','POCKET COLLAPSE','collapse','NO ESCAPE','/byu/assets/player-celebrations/bodie-schoonover.jpeg'],
 ['12','Cade Uluave Sack','Cade Uluave','4','sack','QUARTERBACK SACK','MIKE PRESSURE','mike-blitz','STRAIGHT THROUGH','/byu/assets/player-celebrations/cade-uluave.jpeg'],
 ['13','Cannon DeVries Return','Cannon DeVries','32','return','RETURN ALERT','OPEN FIELD','return-lanes','FLIP THE FIELD','/byu/assets/player-celebrations/cannon-devries.jpeg'],
 ['14','Matthias Dunn Field Goal','Matthias Dunn','97','field-goal','KICK IS GOOD','FIELD GOAL / SPECIAL TEAMS','uprights','THREE POINTS','/byu/assets/player-celebrations/matthias-dunn.jpeg'],
 ['15','Prassas Interception','Tommy Prassas','22','interception','INTERCEPTION','READ & REACT','coverage-read','TURNOVER • BYU BALL','/byu/assets/player-celebrations/tommy-prassas.jpeg'],
 ['16','Uluave Interception','Cade Uluave','4','interception','INTERCEPTION','MIDDLE CLOSED','middle-closed','TURNOVER • BYU BALL','/byu/assets/player-celebrations/cade-uluave.jpeg']
];
const slugs=["bear","lj","legend","satuala","prassas","moa","kasper","lyons","satuala-int","akana","schoonover","uluave","devries","dunn","prassas-int","uluave-int"];
const players=Object.freeze(Object.fromEntries(rows.map(([id,label,name,number,category,title,tag,layout,footer,image,imageCredit])=>{
 const key='customhero'+id+'clipxx';
 return [key,Object.freeze({id:slugs[Number(id)-1],key,label,name,number,category,title,tag,layout,footer,image:image??null,imageCredit:imageCredit??null})];
})));
/* Live vector crops keep the original files untouched. Cutouts are reserved
 for two frames; the kicker and breakaway photos keep the play around them. */
const layered={
 'rush-goal':{background:'stadium-wasatch',credit:'Stadium photo: Pastelitodepapa · CC BY 4.0',width:800,height:450,
  outline:[[29,246],[61,230],[77,219],[130,205],[168,190],[206,169],[251,154],[305,144],[354,142],[371,129],[418,130],[438,134],[445,121],[438,93],[445,53],[461,27],[478,0],[554,0],[579,20],[594,43],[600,72],[592,112],[593,128],[617,137],[641,143],[657,155],[668,180],[667,196],[686,213],[705,242],[715,264],[714,285],[704,309],[682,322],[654,324],[614,317],[589,306],[590,354],[586,397],[596,411],[609,450],[412,450],[413,429],[421,413],[421,392],[415,365],[417,324],[405,276],[398,251],[386,215],[352,207],[307,207],[259,200],[207,208],[166,225],[143,248],[122,253],[98,258],[81,271],[68,265],[57,253],[31,253]]},
 'collapse':{background:'cougars-take-the-field',credit:'Stadium photo: Ken Lund · CC BY-SA 2.0',width:404,height:495,
  outline:[[151,18],[157,8],[171,0],[198,0],[211,12],[216,38],[214,49],[203,63],[207,72],[219,79],[227,91],[232,114],[225,128],[228,149],[241,179],[253,202],[264,222],[269,233],[275,244],[273,264],[270,274],[262,281],[257,281],[258,272],[260,265],[255,269],[256,258],[260,248],[255,239],[243,226],[224,194],[212,172],[211,190],[207,212],[208,224],[211,246],[212,272],[207,303],[198,333],[191,348],[186,373],[179,402],[171,429],[171,441],[179,449],[175,460],[182,472],[193,483],[195,495],[164,495],[145,483],[134,471],[137,455],[146,439],[142,423],[143,401],[148,374],[151,351],[154,328],[143,305],[131,279],[121,251],[115,229],[118,211],[121,192],[118,170],[115,157],[107,175],[102,196],[98,224],[93,245],[92,250],[98,260],[103,271],[109,282],[108,288],[99,282],[92,275],[92,292],[94,301],[91,304],[84,299],[76,294],[72,287],[72,277],[75,253],[76,241],[74,223],[74,195],[76,173],[80,150],[83,125],[90,107],[95,95],[94,82],[104,70],[116,63],[133,63],[146,66],[147,56],[144,47],[145,31]]}
};
const svgNS='http://www.w3.org/2000/svg';
const artwork={
 'rush-keeper':[['M-50 730L850 50 M130 830L1020 90 M320 920L1190 110 M500 1010L1370 155','soft'],['M-35 800Q410 420 767 403T1230 94','line'],['M1060 118L1230 94L1186 250','line']],
 'rush-power':[['M682 825V0 M820 825V0 M958 825V0 M1096 825V0 M1234 825V0','soft'],['M682 775L936 440L819 379L975 160L1215 89','line'],['M1075 42L1215 89L1185 220','line'],['M715 687h90m0-24v49m221-470h88m-44-24v49','fine']],
 'deep-ball':[['M-30 708Q400 250 1120 316 M-20 807Q415 323 1330 385','soft'],['M78 686Q570 123 1310 383','line'],['M1237 283L1310 383L1188 406','line'],['M1050 400l28-25m10 62l28-25m9 61l28-25','fine']],
 'six-boundary':[['M740 0L1440 360 M655 0L1440 420 M518 0L1440 497 M400 0L1440 535','soft'],['M175 828Q320 699 656 691L824 548L731 423L1078 254L1187 92','line'],['M1103 112L1187 92L1199 201','line']],
 'six-counter':[['M0 722L1400 235M0 794L1400 307M0 866L1400 379','soft'],['M-45 722L407 606L550 430L708 475L1266 168','line'],['M1113 172L1266 168L1219 318','line'],['M1110 475L1400 370','fine']],
 'rush-goal':[['M-80 466H1480M-80 511H1480M-80 559H1480M-80 608H1480','soft'],['M0 740H1440M0 766H1440','line'],['M704 704L800 596L760 570L870 450','line'],['M826 439L870 450L873 506','line']],
 'catch-point':[['M-130 620L900-90M40 800L1120-62M295 870L1290-11','soft'],['M885 0V410 M885 410H1360','fine'],['M885 410m-136 0a136 136 0 1 0 272 0a136 136 0 1 0-272 0','line'],['M885 410m-174 0a174 174 0 1 0 348 0a174 174 0 1 0-348 0','soft']],
 'seam':[['M200 820L440 0M420 820L630 0M670 820L810 0M940 820L990 0M1190 820L1140 0','soft'],['M637 822L744 497L936 405L955 158','line'],['M909 229L955 158L995 222','line'],['M1042 169L1111 103M1064 190L1133 124','fine']],
 'sideline-theft':[['M44 0V825M88 0V825M113 0V825','line'],['M56 65H0M56 170H0M56 275H0M56 380H0M56 485H0M56 590H0M56 695H0','fine'],['M125 700L279 572L235 433L528 214','line'],['M463 227L528 214L508 276','line'],['M0 180H555 M0 330H555 M0 480H555 M0 630H555','soft']],
 'edge-rush':[['M1440 580C1090 126 835 175 596 194M1440 680C1068 199 837 227 620 250M1440 790C1010 232 811 302 605 312','soft'],['M1405 779C1104 241 960 207 725 320','line'],['M828 223L725 320L860 321','line']],
 'collapse':[['M50 100L455 414L50 712 M1340 100L939 414L1340 712','line'],['M-55 143L332 414L-50 675M1460 143L1067 414L1460 675','soft'],['M560 440L619 367L673 447L729 340L791 448L843 385','fine']],
 'mike-blitz':[['M691 -10V810 M738 -10V810 M785 -10V810','soft'],['M741 -26V402L684 523V749','line'],['M642 695L684 749L729 695','line'],['M525 301H923M541 413H899M554 534H878','fine']],
 'return-lanes':[['M-10 825L700 0M160 825L813 0M340 825L928 0M540 825L1029 0M750 825L1134 0M953 825L1240 0','soft'],['M440 825L745 518L721 399L1205 158','line'],['M1086 137L1205 158L1131 257','line'],['M320 665l61-67m625-70l61-67','fine']],
 'uprights':[['M934-35V350H1209V-35M1072 350V672','line'],['M948-35V336H1195V-35','fine'],['M737 749Q934 584 1072 672Q1220 578 1450 746','soft'],['M934 470H1209M901 495H1243M860 520H1285','soft']],
 'coverage-read':[['M0 95H1440M0 275H1440M0 450H1440M0 630H1440M180 0V820M420 0V820M660 0V820M900 0V820M1140 0V820','soft'],['M168 705Q303 403 540 292T1114 140','line'],['M540 292m-71 0a71 71 0 1 0 142 0a71 71 0 1 0-142 0','fine'],['M486 235L594 349 M486 349L594 235','line']],
 'middle-closed':[['M706 50L1001 144V417Q984 597 706 724Q431 595 411 417V144Z','line'],['M706 101L960 180V415Q939 565 706 680Q476 564 451 416V180Z','fine'],['M0 450H430M1001 450H1400M0 525H480M961 525H1400','soft']]
};
function node(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text)n.textContent=text;return n}
function get(key){return players[key]||players[typeof key==='string'?key+'x':'']||null}
function render(key,options={}){
 const cue=get(key);if(!cue)return null;
 const card=node('article','pc-stage');
 card.dataset.cue=cue.key;card.dataset.category=cue.category;card.dataset.layout=cue.layout;card.dataset.photo=cue.image?'true':'false';card.dataset.motion=options.animation==='none'?'off':'on';
 card.setAttribute('aria-label',cue.name+', '+cue.title);
 const art=document.createElementNS(svgNS,'svg');art.setAttribute('class','pc-field');art.setAttribute('viewBox','0 0 1400 800');art.setAttribute('preserveAspectRatio','xMidYMid slice');art.setAttribute('aria-hidden','true');
 for(const [d,cl] of artwork[cue.layout]){const p=document.createElementNS(svgNS,'path');p.setAttribute('d',d);p.setAttribute('class','pc-'+cl);art.append(p)}
 const layer=cue.image&&layered[cue.layout];
 if(layer){
  card.dataset.layered='true';
  const background=node('img','pc-stadium-photo');background.src='/byu/assets/pressbox/'+layer.background+'.webp';background.alt='';
  const credit=node('small','pc-layer-credit',layer.credit);card.append(background,credit);
 }
 card.append(art);
 const n=node('div','pc-number',cue.number);n.setAttribute('aria-hidden','true');card.append(n);
 if(cue.image){const figure=node('figure','pc-player-image'),img=node('img');img.src=cue.image;img.alt=cue.name;if(layer){const shape=layer.outline.map(([x,y])=>(100*x/layer.width).toFixed(2)+'% '+(100*y/layer.height).toFixed(2)+'%').join(',');img.style.clipPath='polygon('+shape+')';}img.addEventListener('error',()=>{card.dataset.photo='false';figure.remove()},{once:true});figure.append(img);card.append(figure)}
 const copy=node('div','pc-copy'),deck=node('p','pc-deck','BYU FOOTBALL'),type=node('h2','pc-title',cue.title),player=node('p','pc-name',cue.name),meta=node('span','pc-meta','#'+cue.number);
 player.append(meta); copy.append(deck,type,player,node('p','pc-tag',cue.tag));card.append(copy);
 const footer=node('p','pc-footer',cue.footer);card.append(footer);
 if(cue.imageCredit){const credit=node('span','pc-credit',cue.imageCredit);card.append(credit)}
 const logo=window.ByuHouseIntro?.playoffBadge('cue');if(logo)card.append(logo);
 return card;
}
window.ByuPlayerCelebrations=Object.freeze({players,get,render});
})();
