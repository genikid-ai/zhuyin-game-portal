const API='https://script.google.com/macros/s/AKfycbz0lBZaot6xKrITbU1n-kiex9SIXWhLQ0EHM1SdIMW22Sf5ZI7mfs2QmN0RXzV3YM1RGA/exec';
const GAME_CODE='LANGUAGE_CHALLENGE_SENIOR_UPPER',VERSION='1.0.0';
const BASE='https://genikid-ai.github.io/imagecard/images/game-folder-3ly40u/';
const CARDS=[
  ['E01','小樹','e01-c909721e.png','e01-3fe82172.png','e01-27657b24.png'],
  ['E02','害羞','e02-660c7cef.png','e02-da51c988.png','e02-3d9a12cd.png'],
  ['E03','青蛙','e03-a33a2fdc.png','e03-c3ee34e7.png','e03-b95af614.png'],
  ['E04','蝴蝶','e04-c6bf4002.png','e04-12e2c0d7.png','e04-b454332e.png'],
  ['E05','鞭炮','e05-e2d21d48.png','e05-2dac28bc.png','e05-7c3bbef6.png'],
  ['E06','大象','e06-991859e1.png','e06-828d56d1.png','e06-1f159c12.png'],
  ['E07','鞋子','e07-3c8b2d6d.png','e07-35b94084.png','e07-6fcbdc71.png'],
  ['E08','餅乾','e08-32b18820.png','e08-3143f226.png','e08-d7935563.png'],
  ['U01','麻雀','u01-3d724bb8.png','u01-b1f9565d.png','u01-c5726479.png'],
  ['U02','雪人','u02-dcde37a5.png','u02-ba2d1aa1.png','u02-d2b95374.png'],
  ['U03','黑熊','u03-a7ab19a1.png','u03-fa3f0e7f.png','u03-fc749556.png'],
  ['U04','裙子','u04-3b7b4beb.png','u04-2f64e378.png','u04-1e5a1286.png'],
  ['X01','花園','x01-8db6874a.png','x01-7ceab5d1.png','x01-43b7f6de.png'],
  ['X02','睡著','x02-4ea8da9a.png','x02-3012a832.png','x02-45f4aed8.png'],
  ['X03','時鐘','x03-f02d43b3.png','x03-2a9f2512.png','x03-d64ded56.png'],
  ['X04','起床','x04-ea16cf00.png','x04-5397d463.png','x04-ef94cc5d.png'],
  ['X05','公雞','x05-5055be23.png','x05-5bb437d5.png','x05-6487f7e7.png'],
  ['X06','窗戶','x06-67f912a2.png','x06-96999657.png','x06-0aec6111.png'],
  ['X07','粽子','x07-f0a8e434.png','x07-48b92e15.png','x07-c4f84a8d.png'],
  ['X08','彩虹','x08-0d244894.png','x08-022b387f.png','x08-da469b08.png']
].map(([code,word,rhyme,wordImage,picture])=>({code,word,rhyme:BASE+rhyme,wordImage:BASE+wordImage,picture:BASE+picture}));

const DEFAULT_YEAR='115學年度',DEFAULT_SCHOOL='管理中心',DEFAULT_CLASS='測試班';
const $=s=>document.querySelector(s),app=$('#app');
const state={screen:'home',year:DEFAULT_YEAR,school:DEFAULT_SCHOOL,className:DEFAULT_CLASS,seat:null,years:[DEFAULT_YEAR],schools:[DEFAULT_SCHOOL],classes:[DEFAULT_CLASS],records:[],ready:false,loading:false,error:'',questions:[],marks:[],options:[],index:0,stage:'rhyme',solved:false,saving:false,sessionId:'',timer:null,toastTimer:null,notice:''};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
function clearAdvance(){if(state.timer)clearTimeout(state.timer);state.timer=null}
function toast(message,success=false,duration=2200){const box=$('#toast');if(state.toastTimer)clearTimeout(state.toastTimer);box.textContent=message;box.classList.toggle('success',success);box.hidden=false;state.toastTimer=setTimeout(()=>box.hidden=true,duration)}
async function api(action,payload={},timeout=20000){const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout);try{const res=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,...payload}),signal:ctl.signal});const data=await res.json();if(!data.ok)throw Error(data.error||'後台操作失敗');return data}catch(e){if(e.name==='AbortError')throw Error('連線逾時，請稍後重試');throw e}finally{clearTimeout(timer)}}
function identity(){return{academicYear:state.year,school:state.school,className:state.className,seat:state.seat}}

function computeStats(){
  const rows=state.records;
  return CARDS.map(c=>{
    const qs=rows.flatMap(r=>r.questions||[]).filter(q=>q.code===c.code);
    const n=qs.length,r=qs.filter(q=>q.rhyme==='已熟悉').length,w=qs.filter(q=>q.wordMark==='已熟悉').length;
    return{code:c.code,word:c.word,n,r,w,rRate:n?Math.round(r/n*100):null,wRate:n?Math.round(w/n*100):null};
  });
}
function suggestedReviewWords(){
  return computeStats()
    .filter(s=>s.n>=1&&((s.rRate!==null&&s.rRate<60)||(s.wRate!==null&&s.wRate<60)))
    .map(s=>({
      word:s.word,
      needRhyme:s.rRate!==null&&s.rRate<60,
      needWord:s.wRate!==null&&s.wRate<60,
      minRate:Math.min(s.rRate??100,s.wRate??100)
    }))
    .sort((a,b)=>a.minRate-b.minRate||a.word.localeCompare(b.word,'zh-Hant'));
}

/* =========================================================
   Storybook Poster JPG Exporter (ONLY 待加強語詞 + Same Squirrel Mascot, NO numbers/copyright)
   ========================================================= */
function safeFilePart(v){return String(v||'').replace(/[\\/:*?"<>|]/g,'-').trim()}
function roundedRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function drawFluffyCloud(ctx,cx,cy,s,color){ctx.save();ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,28*s,0,Math.PI*2);ctx.arc(cx-26*s,cy+9*s,20*s,0,Math.PI*2);ctx.arc(cx+28*s,cy+9*s,22*s,0,Math.PI*2);ctx.fill();ctx.restore()}
function drawSparkleStar(ctx,cx,cy,r,color){ctx.save();ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<10;i++){const rad=i%2===0?r:r*.45,a=-Math.PI/2+i*Math.PI/5;ctx[i?'lineTo':'moveTo'](cx+Math.cos(a)*rad,cy+Math.sin(a)*rad)}ctx.closePath();ctx.fill();ctx.restore()}
function loadDataImage(src){return new Promise(resolve=>{if(!src){resolve(null);return}const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src})}

async function downloadReportJpg(){
  try{if(document.fonts&&document.fonts.ready)await document.fonts.ready}catch{}
  const review=suggestedReviewWords();
  const rows=state.records;
  const mascots=window.REPORT_MASCOTS||{};
  const mascotImg=await loadDataImage(review.length?mascots.encourage:(rows.length?mascots.trophy:mascots.encourage));
  const font='"Chiron GoRound TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const cols=4,rowCount=review.length?Math.ceil(review.length/cols):1;
  const width=1600;
  const boardH=review.length?146+rowCount*148+42:290;
  const height=Math.max(920,330+boardH+120);
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=width;canvas.height=height;

  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,'#ffefd6');
  sky.addColorStop(0.5,'#fffdf5');
  sky.addColorStop(1,'#e1f4ef');
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);

  ctx.fillStyle='rgba(255,222,125,.65)';ctx.beginPath();ctx.arc(1490,82,108,0,Math.PI*2);ctx.fill();
  drawFluffyCloud(ctx,160,96,1.35,'rgba(255,255,255,.9)');
  drawFluffyCloud(ctx,975,78,1.0,'rgba(255,255,255,.84)');
  drawSparkleStar(ctx,645,112,14,'#ffb833');
  drawSparkleStar(ctx,965,160,11,'#47bca9');

  // Warm sand dunes & pastel turquoise lagoon at bottom
  ctx.fillStyle='#bfe9e2';
  ctx.beginPath();ctx.moveTo(0,height-135);ctx.quadraticCurveTo(450,height-210,980,height-125);ctx.quadraticCurveTo(1320,height-70,width,height-145);ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
  ctx.fillStyle='#fae0b0';
  ctx.beginPath();ctx.moveTo(0,height-84);ctx.quadraticCurveTo(540,height-155,1140,height-88);ctx.quadraticCurveTo(1400,height-55,width,height-105);ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();

  ctx.strokeStyle='rgba(240,196,130,.9)';ctx.lineWidth=8;
  roundedRect(ctx,28,28,width-56,height-56,42);ctx.stroke();

  ctx.fillStyle='#e57728';roundedRect(ctx,96,76,286,52,26);ctx.fill();
  ctx.strokeStyle='#fffef5';ctx.lineWidth=4;roundedRect(ctx,96,76,286,52,26);ctx.stroke();
  ctx.fillStyle='#ffffff';ctx.font=`800 25px ${font}`;ctx.textAlign='center';
  ctx.fillText('韻詞尋寶・大上',239,111);

  ctx.textAlign='left';ctx.fillStyle='#6b330c';ctx.font=`800 66px ${font}`;
  ctx.fillText('班級待加強語詞',96,212);
  ctx.fillStyle='#866448';ctx.font=`700 24px ${font}`;
  ctx.fillText('提供老師日常複習與發音引導參考',98,254);

  ctx.fillStyle='#fffdf5';roundedRect(ctx,1054,84,448,158,32);ctx.fill();
  ctx.strokeStyle='#f3c55e';ctx.lineWidth=5;roundedRect(ctx,1054,84,448,158,32);ctx.stroke();
  ctx.fillStyle='#f9e9b8';ctx.beginPath();ctx.arc(1084,114,9,0,Math.PI*2);ctx.arc(1472,114,9,0,Math.PI*2);ctx.fill();
  ctx.textAlign='center';ctx.fillStyle='#c45814';ctx.font=`800 34px ${font}`;
  ctx.fillText(state.year||'—',1278,150);
  ctx.fillStyle='#4f2a0e';ctx.font=`800 38px ${font}`;
  ctx.fillText(`${state.school||''}・${state.className||''}`,1278,208);

  const boardX=96,boardY=316,boardW=width-192;
  ctx.fillStyle='rgba(145,86,28,.13)';roundedRect(ctx,boardX,boardY+12,boardW,boardH,38);ctx.fill();
  ctx.fillStyle='#fffef9';roundedRect(ctx,boardX,boardY,boardW,boardH,38);ctx.fill();
  ctx.strokeStyle='#f2c583';ctx.lineWidth=5;roundedRect(ctx,boardX,boardY,boardW,boardH,38);ctx.stroke();
  ctx.save();ctx.setLineDash([12,10]);ctx.strokeStyle='#f4dcb6';ctx.lineWidth=3;
  roundedRect(ctx,boardX+18,boardY+18,boardW-36,boardH-36,28);ctx.stroke();ctx.restore();

  if(mascotImg){
    const mSize=316,mx=width/2-mSize/2,my=38;
    ctx.save();
    ctx.shadowColor='rgba(145,82,24,.22)';
    ctx.shadowBlur=18;
    ctx.shadowOffsetY=8;
    ctx.drawImage(mascotImg,mx,my,mSize,mSize);
    ctx.restore();
  }

  ctx.textAlign='center';ctx.fillStyle='#a84c12';ctx.font=`800 34px ${font}`;
  ctx.fillText('建議複習的語詞清單',width/2,boardY+92);

  if(review.length){
    const gapX=24,gapY=24,padX=54;
    const cardW=(boardW-padX*2-gapX*(cols-1))/cols,cardH=124;
    const palette=[
      {bg:'#fff5e4',bd:'#f2be78',lip:'#f2d3a2'},
      {bg:'#e6f7f3',bd:'#8fd6c8',lip:'#b3e3da'},
      {bg:'#fff8db',bd:'#f3ca68',lip:'#f4da93'},
      {bg:'#ffefe8',bd:'#f5b79c',lip:'#f4cbb8'}
    ];
    review.forEach((item,idx)=>{
      const col=idx%cols,row=Math.floor(idx/cols);
      const x=boardX+padX+col*(cardW+gapX),y=boardY+132+row*(cardH+gapY);
      const p=palette[idx%palette.length];
      ctx.fillStyle=p.lip;roundedRect(ctx,x,y+7,cardW,cardH,28);ctx.fill();
      ctx.fillStyle=p.bg;roundedRect(ctx,x,y,cardW,cardH,28);ctx.fill();
      ctx.strokeStyle=p.bd;ctx.lineWidth=4;roundedRect(ctx,x,y,cardW,cardH,28);ctx.stroke();
      ctx.fillStyle='#4f2a0e';ctx.textAlign='center';ctx.font=`800 48px ${font}`;
      ctx.fillText(item.word,x+cardW/2,y+66);
      const tag=item.needRhyme&&item.needWord?'結合韻・語詞':item.needRhyme?'結合韻':'語詞';
      ctx.fillStyle='rgba(255,255,255,.86)';roundedRect(ctx,x+cardW/2-82,y+80,164,30,15);ctx.fill();
      ctx.fillStyle='#a65218';ctx.font=`700 18px ${font}`;
      ctx.fillText(tag,x+cardW/2,y+101);
    });
  }else{
    ctx.fillStyle='#fff6e6';roundedRect(ctx,boardX+90,boardY+136,boardW-180,104,28);ctx.fill();
    ctx.strokeStyle='#f2c484';ctx.lineWidth=3;roundedRect(ctx,boardX+90,boardY+136,boardW-180,104,28);ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle=rows.length?'#257a49':'#856850';ctx.font=`800 36px ${font}`;
    ctx.fillText(rows.length?'本班目前沒有待加強的語詞，大家表現都很棒喔！':'完成闖關後，這裡會整理本班待加強的語詞',width/2,boardY+200);
  }

  canvas.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;
    a.download=`${safeFilePart(state.year)}_${safeFilePart(state.school)}_${safeFilePart(state.className)}_大上待加強語詞.jpg`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  },'image/jpeg',.94);
}

/* =========================================================
   Storybook UI Rendering
   ========================================================= */
function confettiHtml(count=24){
  return `<div class="confetti-layer" aria-hidden="true">${Array.from({length:count},(_,i)=>`<i style="left:${(i*17+4)%96}%;animation-delay:${(i%7)*0.09}s;animation-duration:${1.1+(i%4)*0.22}s"></i>`).join('')}</div>`;
}
function updateFullscreenButton(){const b=$('#fullscreenToggle');if(!b)return;const active=!!document.fullscreenElement;b.setAttribute('aria-label',active?'離開全螢幕':'切換全螢幕');b.title=active?'離開全螢幕':'全螢幕';b.classList.toggle('is-active',active)}
async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()}catch{toast('此裝置無法切換全螢幕，請使用瀏覽器的全螢幕功能。')}}
document.addEventListener('fullscreenchange',updateFullscreenButton);

function squirrelMessage(){
  if(state.seat!==null)return `${state.seat} 號小探險家準備好了嗎？一起出發去尋寶吧！`;
  if(state.className&&state.ready)return '太棒了！點一下你的座號徽章，我們馬上登島！';
  if(state.className&&state.loading)return '小松鼠正在整理座號徽章，稍等一下喔！';
  return '嗨！先選好班級，跟小松鼠一起出發去尋寶島吧！';
}

function home(){
  const locked=new Set(state.records.map(r=>Number(r.seat)));
  const readyToStart=state.ready&&state.seat!==null;
  return `<section class="sb-home">
    <aside class="home-left">
      <div class="home-header-badge">
        <span class="ribbon-pill">韻詞尋寶・大上</span>
        <h1 class="home-title">韻詞尋寶</h1>
        <p class="home-subtitle">小松鼠的陽光藏寶島冒險</p>
      </div>
      <div class="mascot-stage">
        <div class="speech-bubble">${esc(squirrelMessage())}</div>
        <div class="mascot-medallion">
          <img src="${state.seat!==null?'assets/mascot-squirrel-cheer.png':'assets/mascot-squirrel.png'}" alt="小松鼠探險家" />
        </div>
      </div>
      <div class="home-left-foot">
        <button class="btn-teal" id="report" ${!state.ready?'disabled':''}>📋 查看全班成果</button>
        <p class="home-copyright">© 傑尼爾教育文化事業集團 版權所有</p>
      </div>
    </aside>

    <div class="home-notebook">
      <div class="notebook-tabs">
        <span class="notebook-heading">🗺️ 尋寶出發登記本</span>
        <span class="notebook-dots" aria-hidden="true"><i></i><i></i><i></i></span>
      </div>
      ${state.error?`<p class="error-banner" role="alert">${esc(state.error)}</p>`:''}
      <div class="identity-bar">
        <label>學年度
          <select id="year"><option value="">請選擇學年度</option>${state.years.map(y=>`<option ${y===state.year?'selected':''}>${esc(y)}</option>`).join('')}</select>
        </label>
        <label>園所
          <select id="school" ${!state.year||state.loading?'disabled':''}><option value="">請選擇園所</option>${state.schools.map(s=>`<option ${s===state.school?'selected':''}>${esc(s)}</option>`).join('')}</select>
        </label>
        <label>班級
          <select id="className" ${!state.school||state.loading?'disabled':''}><option value="">請選擇班級</option>${state.classes.map(c=>`<option ${c===state.className?'selected':''}>${esc(c)}</option>`).join('')}</select>
        </label>
      </div>

      <div class="seat-board">
        ${state.className?(state.ready?`
          <div class="seat-board-head">
            <h2>點選你的座號徽章</h2>
            <span class="seat-legend">✓ 表示已完成並鎖定</span>
          </div>
          <div class="seat-grid">
            ${Array.from({length:30},(_,i)=>{
              const n=i+1,isLocked=locked.has(n);
              return `<button class="seat ${state.seat===n?'selected':''} ${isLocked?'locked':''}" data-seat="${n}" ${!state.ready||isLocked?'disabled':''} aria-label="${n} 號${isLocked?'，已完成':''}">${n}</button>`;
            }).join('')}
          </div>
        `:`<div class="seat-placeholder"><span>🧭</span><div>正在讀取該班座號徽章…</div></div>`):`
          <div class="seat-placeholder"><span>🏝️</span><div>請先在上方選擇學年度、園所與大班班級<br>座號徽章就會出現在這裡喔！</div></div>
        `}
      </div>

      <div class="notebook-footer">
        <p class="notebook-note">老師與幼兒一起操作；初次發音由老師記錄，後續練習不改變初次紀錄。</p>
        <button class="btn-launch ${readyToStart?'ready-pulse':''}" id="start" ${readyToStart?'':'disabled'}>出發尋寶！ →</button>
      </div>
    </div>
  </section>`;
}

function progressHtml(){
  return `<div class="journey-trail" aria-label="尋寶第 ${state.index+1} 關，共 5 關">
    <div class="trail-steps">${Array.from({length:5},(_,i)=>`<i aria-hidden="true" class="gem-node ${i<state.index?'done':i===state.index?'now':''}">◆</i>`).join('')}</div>
    <span class="round-chip">第 ${state.index+1} 關／共 5 關</span>
  </div>`;
}

function teacherPanel(){
  const mark=state.marks[state.index]?.[state.stage];
  const stageTip=state.stage==='rhyme'?'跟著小松鼠，大聲唸唸看這個結合韻！':'好棒喔！再來唸唸看這個語詞吧！';
  return `<aside class="teacher-col">
    <div class="teacher-box">
      <div class="teacher-head"><span>老師記錄</span><small>初次發音</small></div>
      <div class="teacher-buttons">
        <button data-mark="familiar" class="${mark==='familiar'?'selected':''}" aria-label="已熟悉" aria-pressed="${mark==='familiar'}" title="已熟悉">🌳</button>
        <button data-mark="practice" class="${mark==='practice'?'selected':''}" aria-label="需要練習" aria-pressed="${mark==='practice'}" title="需要練習">🌱</button>
      </div>
      <p class="teacher-legend">🌳 已熟悉　　🌱 需要練習</p>
      ${state.stage==='word'?'<button class="btn-back-stage" id="back-stage">← 上一階段／修改紀錄</button>':state.index>0?'<button class="btn-back-stage" id="back-question">← 上一題／修改紀錄</button>':''}
    </div>
    <div class="companion-card">
      <div class="companion-mascot"><img src="${state.stage==='rhyme'?'assets/mascot-squirrel-think.png':'assets/mascot-squirrel-encourage.png'}" alt="小松鼠陪伴" /></div>
      <p class="companion-tip">${stageTip}</p>
    </div>
  </aside>`;
}

function game(){
  const q=state.questions[state.index],picture=state.stage==='picture';
  const title=picture?'找找看圖片':state.stage==='rhyme'?'唸唸結合韻':'唸唸語詞';
  return `<section class="sb-game">
    <header class="journey-bar">
      <div class="journey-left">
        <button class="btn-back-pill" id="back-home" type="button">← 返回重選</button>
        <span class="stage-title-pill">${title}</span>
        <span class="seat-chip">${esc(state.className)}・${state.seat} 號</span>
        ${picture?'<button class="btn-back-stage" id="back-stage">← 上一階段／修改紀錄</button>':''}
      </div>
      ${progressHtml()}
    </header>
    ${picture?`
      <div class="picture-stage">
        <div class="easel-col">
          <div class="guide-prompt-row">
            <div class="guide-mascot"><img src="${state.solved?'assets/mascot-squirrel-cheer.png':'assets/mascot-squirrel-think.png'}" alt="小松鼠找線索" /></div>
            <h2>${state.solved?'找到寶藏線索了！好厲害！':'找找看，哪一張圖片和左邊語詞一樣？'}</h2>
          </div>
          <article class="hero-easel">
            <div class="card-mat"><img src="${q.wordImage}" alt="${esc(q.word)}語詞圖卡" /></div>
          </article>
        </div>
        <div class="choices-col">
          <div class="choices">
            ${state.options[state.index].map((c,i)=>`<button class="choice ${state.solved&&c.code===q.code?'found':''}" data-picture="${esc(c.code)}" ${state.solved?'disabled':''} aria-label="圖片選項 ${i+1}"><img src="${c.picture}" alt="圖片選項 ${i+1}" /></button>`).join('')}
          </div>
          <p class="picture-note">請找出對應圖片。選錯可以再試；圖片選擇不計分。</p>
        </div>
      </div>
    `:`
      <div class="reading-stage">
        <article class="hero-easel">
          <div class="card-mat"><img src="${state.stage==='rhyme'?q.rhyme:q.wordImage}" alt="${esc(q.word)}的${state.stage==='rhyme'?'結合韻':'語詞'}圖卡" /></div>
        </article>
        ${teacherPanel()}
      </div>
    `}
  </section>`;
}

function finish(){
  return `<section class="sb-finish">
    ${confettiHtml(28)}
    <div class="finish-card">
      <div class="finish-mascot"><img src="assets/mascot-squirrel-trophy.png" alt="小松鼠慶祝尋寶完成" /></div>
      <h1>你完成尋寶闖關了！</h1>
      <p>願意開口、勇敢嘗試，就是最棒的進步！✨</p>
      <div class="finish-actions">
        <button class="btn-launch" id="home">回到首頁 🏝️</button>
      </div>
    </div>
  </section>`;
}

function saveScreen(){
  return `<section class="sb-finish">
    <div class="finish-card">
      <div class="finish-mascot"><img src="assets/mascot-squirrel.png" alt="小松鼠儲存中" /></div>
      <h1>${state.saving?'正在儲存老師的觀察紀錄…':'成績尚未儲存'}</h1>
      <p>${state.error?esc(state.error):'請稍候，不要關閉畫面。'}</p>
      ${!state.saving?'<button class="btn-launch" id="retry">重新儲存</button>':''}
    </div>
  </section>`;
}

function markText(v){return v==='已熟悉'?'<span class="mark">🌳 已熟悉</span>':'<span class="mark practice">🌱 需要練習</span>'}
function report(){
  const rows=state.records,avg=rows.length?Math.round(rows.reduce((n,r)=>n+Number(r.score),0)/rows.length):'—';
  const stats=computeStats();
  return `<section class="sb-report">
    <div class="report-card">
      <header class="report-head">
        <div>
          <span class="ribbon-pill">老師檢視・全班成果</span>
          <h1>${esc(state.year)}・${esc(state.school)}・${esc(state.className)}</h1>
        </div>
        <div class="report-actions">
          <button class="btn-launch" id="download-jpg" style="padding:11px 24px;font-size:1rem;">下載待加強語詞 JPG</button>
          <button class="btn-teal" id="home">← 回首頁</button>
        </div>
      </header>
      ${state.notice?`<p class="error-banner" role="status">${esc(state.notice)}</p>`:''}
      <div class="summary">
        <div><strong>${rows.length}</strong><span>完成人數</span></div>
        <div><strong>${avg}${avg==='—'?'':' 分'}</strong><span>平均成績</span></div>
        <div><strong>${rows.filter(r=>Number(r.score)===100).length}</strong><span>滿分人數</span></div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>座號</th>${Array.from({length:5},(_,i)=>`<th>第 ${i+1} 題</th>`).join('')}<th>成績</th><th>操作</th></tr></thead>
          <tbody>${rows.length?rows.map(r=>`<tr><td>${esc(r.seat)} 號</td>${(r.questions||[]).map(q=>`<td>${esc(q.word)}<small>結合韻 ${markText(q.rhyme)}</small><small>語詞 ${markText(q.wordMark)}</small></td>`).join('')}<td><strong>${esc(r.score)} 分</strong></td><td><button class="delete" data-delete="${esc(r.recordId)}">刪除成績</button></td></tr>`).join(''):'<tr><td colspan="8">目前尚無完成紀錄</td></tr>'}</tbody>
        </table>
      </div>
      <section class="section">
        <h2>各語詞發音觀察</h2>
        <p class="muted">分開統計結合韻與語詞的「已熟悉」次數（下載 JPG 僅保留待加強語詞，不含分數與百分比）。</p>
        <div class="stats-grid">${stats.map(s=>`<div class="stat"><strong>${esc(s.word)}</strong><small>觀察 ${s.n} 次</small><div>結合韻：${s.r}／${s.n}</div><div>語詞：${s.w}／${s.n}</div></div>`).join('')}</div>
      </section>
    </div>
  </section>`;
}

function render(){
  const view=state.screen==='home'?home():state.screen==='game'?game():state.screen==='finish'?finish():state.screen==='report'?report():saveScreen();
  const portalLink=state.screen==='home'?`<a class="portal-home-link" href="../../" aria-label="回到語文闖關遊樂園首頁"><span aria-hidden="true">🎡</span><span>遊樂園首頁</span></a>`:'';
  app.innerHTML=`${portalLink}<button class="fullscreen-toggle" id="fullscreenToggle" type="button" aria-label="切換全螢幕" title="全螢幕"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button><div class="sb-stage">${view}</div>`;
  bind();
  $('#fullscreenToggle').onclick=toggleFullscreen;
  updateFullscreenButton();
}

async function years(useDefault=true){state.loading=true;render();try{const d=await api('academicYears');state.years=d.years||[];if(state.years.length){state.year=(useDefault&&state.years.includes(DEFAULT_YEAR))?DEFAULT_YEAR:state.years[0];await schools(useDefault)}else{state.loading=false;render()}}catch(e){state.error=e.message;state.loading=false;render()}}
async function schools(useDefault=false){state.loading=true;state.ready=false;if(!useDefault){state.school='';state.className=''}state.seat=null;state.records=[];render();let matchedSchool='';try{const d=await api('schools',{academicYear:state.year,grade:'大班'});state.schools=d.schools||[];state.error='';if(useDefault&&state.schools.includes(DEFAULT_SCHOOL)){matchedSchool=DEFAULT_SCHOOL;state.school=matchedSchool}else if(useDefault){state.school='';state.className=''}}catch(e){state.error=e.message;if(useDefault){state.school='';state.className=''}}finally{if(matchedSchool)await classes(useDefault);else{state.loading=false;render()}}}
async function classes(useDefault=false){state.loading=true;state.ready=false;if(!useDefault)state.className='';state.seat=null;state.records=[];render();let matchedClass='';try{const d=await api('classes',{academicYear:state.year,school:state.school,grade:'大班'});state.classes=d.classes||[];state.error='';if(useDefault){matchedClass=state.classes.find(c=>c===DEFAULT_CLASS||String(c).trim().replace(/班$/,'')+'班'===DEFAULT_CLASS)||'';state.className=matchedClass}}catch(e){state.error=e.message;if(useDefault)state.className=''}finally{if(matchedClass)await syncClass();else{state.loading=false;render()}}}
async function syncClass(){state.loading=true;state.ready=false;state.seat=null;render();try{const d=await api('classResults',{academicYear:state.year,school:state.school,className:state.className});state.records=d.rows||[];state.ready=true;state.error=''}catch(e){state.error=e.message}finally{state.loading=false;render()}}
function start(){const pick=g=>shuffle(CARDS.filter(c=>c.code[0]===g)).slice(0,g==='U'?1:2);state.questions=shuffle([...pick('E'),...pick('X'),...pick('U')]);state.marks=Array.from({length:5},()=>({rhyme:null,word:null}));state.options=state.questions.map(q=>shuffle([q,...shuffle(CARDS.filter(c=>c.code!==q.code)).slice(0,5)]));state.index=0;state.stage='rhyme';state.solved=false;state.sessionId=crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random();state.screen='game';render()}
function mark(value){state.marks[state.index][state.stage]=value;if(state.stage==='rhyme')state.stage='word';else state.stage='picture';render()}
function picture(code){if(state.solved)return;const q=state.questions[state.index];if(code!==q.code){toast('🔎 再看看其他圖片，我們一起找！',false,2300);return}state.solved=true;render();toast('💎 找到線索了！',true,2000);clearAdvance();state.timer=setTimeout(()=>{state.timer=null;advance()},2000)}
function advance(){if(state.screen!=='game'||!state.solved)return;if(state.index<4){state.index++;state.stage='rhyme';state.solved=false;render()}else save()}
async function save(){state.screen='saving';state.saving=true;state.error='';render();try{const questions=state.questions.map((q,i)=>({code:q.code,word:q.word,rhyme:state.marks[i].rhyme,wordMark:state.marks[i].word}));await api('submit',{gameCode:GAME_CODE,version:VERSION,...identity(),sessionId:state.sessionId,questions},30000);state.saving=false;state.screen='finish';render()}catch(e){state.saving=false;state.error=e.message;render()}}
async function remove(recordId){const record=state.records.find(r=>r.recordId===recordId);if(!record)return;if(!confirm(`確定刪除 ${record.seat} 號的有效成績嗎？舊紀錄會保留，座號可以重新闖關。`))return;try{await api('softDelete',{gameCode:GAME_CODE,version:VERSION,...identity(),seat:record.seat,recordId});await syncClass();state.notice=`${record.seat} 號成績已刪除，該座號可重新闖關。`;state.screen='report';render()}catch(e){state.notice=e.message;render()}}
function backStage(){clearAdvance();if(state.stage==='picture'){state.solved=false;state.stage='word'}else if(state.stage==='word')state.stage='rhyme';render()}
function backQuestion(){clearAdvance();if(state.index===0)return;state.index--;state.stage='picture';state.solved=false;render()}
function backToSeats(){const started=state.index>0||state.stage!=='rhyme'||state.marks.some(m=>m.rhyme||m.word);if(started&&!confirm('確定要返回重選座號嗎？目前尚未完成的闖關進度不會儲存。'))return;clearAdvance();state.screen='home';state.seat=null;state.questions=[];state.marks=[];state.options=[];state.index=0;state.stage='rhyme';state.solved=false;state.sessionId='';state.notice='';render()}
function goHome(){clearAdvance();state.screen='home';state.seat=null;state.notice='';syncClass()}
function bind(){
  if(state.screen==='home'){
    $('#year').onchange=e=>{state.year=e.target.value;schools(false)};
    $('#school').onchange=e=>{state.school=e.target.value;classes(false)};
    $('#className').onchange=e=>{state.className=e.target.value;syncClass()};
    document.querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>{state.seat=Number(b.dataset.seat);render()});
    $('#start').onclick=start;
    $('#report').onclick=()=>{state.screen='report';render()};
  }else if(state.screen==='game'){
    if($('#back-home'))$('#back-home').onclick=backToSeats;
    document.querySelectorAll('[data-mark]').forEach(b=>b.onclick=()=>mark(b.dataset.mark));
    document.querySelectorAll('[data-picture]').forEach(b=>b.onclick=()=>picture(b.dataset.picture));
    if($('#back-stage'))$('#back-stage').onclick=backStage;
    if($('#back-question'))$('#back-question').onclick=backQuestion;
  }else if(state.screen==='report'){
    $('#home').onclick=goHome;
    if($('#download-jpg'))$('#download-jpg').onclick=downloadReportJpg;
    document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>remove(b.dataset.delete));
  }else if(state.screen==='finish'){
    $('#home').onclick=goHome;
  }else if($('#retry')){
    $('#retry').onclick=save;
  }
}
render();years();
