const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let activeMediaUrl = null;
let projects = JSON.parse(localStorage.getItem('aivs-projects') || '[]');
let voices = [];
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
function go(tab){$$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+tab));$$('.nav').forEach(n=>n.classList.toggle('active',n.dataset.tab===tab));$('#crumbName').textContent=({create:'Создать',voice:'Озвучка',edit:'Монтаж',images:'Изображения'})[tab];window.scrollTo({top:0,behavior:'smooth'})}
$$('.nav').forEach(n=>n.addEventListener('click',()=>go(n.dataset.tab)));
$$('[data-go]').forEach(n=>n.addEventListener('click',()=>go(n.dataset.go)));
$('#startCreate').onclick=()=>go('edit');
$('#helpBtn').onclick=()=>$('#helpDialog').showModal();
$('#closeHelp').onclick=$('#closeHelp2').onclick=()=>$('#helpDialog').close();

function refreshVoices(){
  if(!('speechSynthesis' in window)){toast('Озвучка не поддерживается этим браузером');return}
  voices=speechSynthesis.getVoices();
  const select=$('#voiceSelect');select.innerHTML='<option value="">Автоматический русский</option>';
  voices.filter(v=>/^ru/i.test(v.lang)).forEach((v,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=`${v.name} (${v.lang})`;select.append(o)});
}
if('speechSynthesis' in window){refreshVoices();speechSynthesis.onvoiceschanged=refreshVoices}
$('#voiceRate').oninput=e=>$('#rateVal').textContent=Number(e.target.value).toFixed(2).replace(/0$/,'')+'×';
$('#speakBtn').onclick=()=>{
 const text=$('#voiceText').value.trim();if(!text){toast('Сначала введи текст');return}
 if(!('speechSynthesis' in window)){toast('Браузер не поддерживает озвучку');return}
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ru-RU';u.rate=Number($('#voiceRate').value);
 const chosen=$('#voiceSelect').value;if(chosen!==''&&voices[Number(chosen)])u.voice=voices[Number(chosen)];
 speechSynthesis.speak(u);toast('Запускаю озвучку');
};
$('#stopSpeak').onclick=()=>{window.speechSynthesis?.cancel();toast('Озвучка остановлена')};
$('#copyVoice').onclick=()=>copy($('#voiceText').value);
function copy(t){if(!t){toast('Пока нечего копировать');return}if(navigator.clipboard?.writeText)navigator.clipboard.writeText(t).then(()=>toast('Скопировано')).catch(()=>toast('Не удалось скопировать'));else toast('Копирование недоступно в этом браузере')}

$('#mediaInput').onchange=e=>{
 const f=e.target.files[0];if(!f)return;
 if(activeMediaUrl)URL.revokeObjectURL(activeMediaUrl);activeMediaUrl=URL.createObjectURL(f);
 const video=$('#videoPreview'),img=$('#imagePreview');
 video.hidden=true;img.hidden=true;$('.preview-placeholder').hidden=true;
 if(f.type.startsWith('video/')){video.src=activeMediaUrl;video.hidden=false;$('#mediaType').textContent='ВИДЕО';video.onloadedmetadata=()=>$('#durationLabel').textContent=fmt(video.duration)}
 else if(f.type.startsWith('image/')){img.src=activeMediaUrl;img.hidden=false;$('#mediaType').textContent='ИЗОБРАЖЕНИЕ';$('#durationLabel').textContent='СТАТИЧНЫЙ КАДР'}
 else {toast('Выбери видео или изображение');return}
 toast('Медиа добавлено');
};
function fmt(s){if(!Number.isFinite(s))return '00:00';return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`}
$('#playPause').onclick=()=>{const v=$('#videoPreview');if(v.hidden){toast('Сначала загрузи видео');return}if(v.paused){v.play();$('#playPause').textContent='Ⅱ Пауза'}else{v.pause();$('#playPause').textContent='▶ Воспроизвести'}};
$('#videoPreview').ontimeupdate=()=>$('#durationLabel').textContent=fmt($('#videoPreview').currentTime)+' / '+fmt($('#videoPreview').duration);
function updateSub(){const s=$('#subtitleOverlay');s.textContent=$('#showSubtitle').checked?$('#subtitleText').value:''}
$('#subtitleText').oninput=updateSub;$('#showSubtitle').onchange=updateSub;
$('#downloadMedia').onclick=()=>{if(!activeMediaUrl){toast('Сначала загрузи файл');return}const a=document.createElement('a');a.href=activeMediaUrl;a.download=$('#mediaInput').files[0]?.name||'media';a.click()};
function renderProjects(){const list=$('#projectList');$('#projectCount').textContent=projects.length+' проектов';if(!projects.length){list.innerHTML='<div class="empty-state"><span>✧</span><b>Здесь появятся твои проекты</b><small>Создай первый ролик — и он сохранится в этом браузере.</small></div>';return}list.innerHTML=projects.map(p=>`<div class="project-row"><div class="project-thumb">▶</div><div><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.date)} · ${escapeHtml(p.subtitle||'Без титров')}</small></div></div>`).join('')}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
$('#saveProject').onclick=()=>{const p={name:$('#projectName').value.trim()||'Без названия',subtitle:$('#subtitleText').value.trim(),date:new Date().toLocaleString('ru-RU'),media:$('#mediaInput').files[0]?.name||''};projects.unshift(p);projects=projects.slice(0,30);localStorage.setItem('aivs-projects',JSON.stringify(projects));renderProjects();toast('Проект сохранён в этом браузере')};
renderProjects();

$('#generateScript').onclick=()=>{
 const idea=$('#ideaInput').value.trim();if(!idea){toast('Опиши тему ролика');return}
 const fmt=$('#formatSelect').value,tone=$('#toneSelect').value;
 const script=`СЦЕНАРИЙ · ${fmt}\nСтиль: ${tone}\n\nКАДР 1 — ЗАЦЕПКА (0–3 сек.)\nНачни с самого эффектного кадра по теме: «${idea}». Добавь короткую фразу, которая сразу вызывает интерес.\n\nКАДР 2 — ЗНАКОМСТВО (3–8 сек.)\nПокажи главный объект крупным и средним планом. Закадровый текст: «Сейчас покажу, почему на это стоит обратить внимание».\n\nКАДР 3 — ДЕТАЛИ (8–18 сек.)\nСделай 2–3 динамичных плана, покажи важные особенности и добавь короткие подписи на экране.\n\nКАДР 4 — ФИНАЛ (18–25 сек.)\nЗаверши самым красивым кадром и понятным призывом: «Напиши в комментариях, что думаешь!»\n\nСОВЕТ ПО МОНТАЖУ\nМеняй планы каждые 2–3 секунды, добавь субтитры и негромкую фоновую музыку.`;
 $('#scriptOutput').textContent=script;toast('Сценарий подготовлен');
};
$('#copyScript').onclick=()=>copy($('#scriptOutput').textContent);
$('#useVoice').onclick=()=>{const s=$('#scriptOutput').textContent;if(!s||s.startsWith('Твой сценарий')){toast('Сначала создай сценарий');return}$('#voiceText').value=s;go('voice')};
$('#copyPrompt').onclick=()=>copy($('#promptInput').value);
if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
