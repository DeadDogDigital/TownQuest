import {stops,themes} from './trail-content.js';
import {mapLocations} from './map-data.js';
import {renderTrailMap} from './map.js';
const root=document.getElementById('content');
const path=decodeURIComponent(location.pathname);
const qrMatch=path.match(/\/trail\/(\d{1,2})\/?$/);
const windowMatch=path.match(/\/window\/(\d{1,2})\/?$/);
const isDiscover=/^\/discover\/?$/.test(path);
const isHowToTakePart=/^\/(how-to-take-part|take-part)\/?$/.test(path);
const stop=windowMatch?stops.find(s=>s.id===Number(windowMatch[1])):qrMatch?stops.find(s=>s.qrId===Number(qrMatch[1])):null;
const pad=n=>String(n).padStart(2,'0');
function safe(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

// A little snowfall, with motion disabled when the visitor asks for it.
function createAtmosphere(){
 const layer=document.getElementById('atmosphere');
 if(!layer||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<28;i++){
  const f=document.createElement('i');f.className='snowflake';
  f.style.setProperty('--x',(Math.random()*100)+'%');
  f.style.setProperty('--size',(Math.random()*3+2)+'px');
  f.style.setProperty('--opacity',(Math.random()*.5+.15).toFixed(2));
  f.style.setProperty('--duration',(Math.random()*13+12)+'s');
  f.style.setProperty('--delay',(-Math.random()*24)+'s');
  f.style.setProperty('--drift',(Math.random()*100-50)+'px');layer.appendChild(f);
 }
}
createAtmosphere();

const spiritForTheme={
 'Christmas Past':{icon:'🕯️',name:'The Ghost of Christmas Past',line:'Follow the little lights.'},
 'Christmas Present':{icon:'♥',name:'The Ghost of Christmas Present',line:'Kindness brings warmth.'},
 'Christmas Together':{icon:'🔔',name:'The Spirit of Christmas Together',line:'Listen for the bells.'},
 "Hexham's Christmas Message":{icon:'⛓️',name:'Jacob Marley',line:'The old chains are loosening.'},
 'Christmas Yet to Come':{icon:'✦',name:'The Ghost of Christmas Yet to Come',line:'The future is yours to shape.'}
};
function illustration(theme){
 const images={
  'Christmas Past':{src:'https://commons.wikimedia.org/wiki/Special:FilePath/Ghost_of_Christmas_Past.jpg',alt:'The Ghost of Christmas Past, original John Leech illustration'},
  'Christmas Present':{src:'https://commons.wikimedia.org/wiki/Special:FilePath/Ghost_of_Christmas_Present_John_Leech_1843.jpg',alt:'The Ghost of Christmas Present, original John Leech illustration'},
  'Christmas Together':{src:'https://commons.wikimedia.org/wiki/Special:FilePath/Mr_Fezziwig%27s_Ball_-_A_Christmas_Carol_(1843),_frontispiece_-_BL.jpg',alt:'Mr Fezziwig’s Christmas ball, illustrated by John Leech'},
  "Hexham's Christmas Message":{src:'https://commons.wikimedia.org/wiki/Special:FilePath/Marley%27s_Ghost_-_A_Christmas_Carol_(1843),_opposite_25_-_BL.jpg',alt:'Marley’s Ghost, original John Leech illustration'},
  'Christmas Yet to Come':{src:'https://commons.wikimedia.org/wiki/Special:FilePath/Ghost_of_Christmas_Yet_to_Come.jpg',alt:'The Ghost of Christmas Yet to Come, original John Leech illustration'}
 };
 const a=images[theme]||images['Christmas Past'];
 return '<figure class="story-illustration"><img src="'+a.src+'" alt="'+safe(a.alt)+'" loading="lazy"><figcaption>From the original 1843 illustrated edition of <i>A Christmas Carol</i></figcaption></figure>';
}
function spiritStage(theme){
 const spirit=spiritForTheme[theme]||spiritForTheme['Christmas Past'];
 return '<div class="spirit-stage"><div class="spirit-figure" aria-hidden="true">'+spirit.icon+'</div><div class="spirit-stage-copy"><b>'+safe(spirit.name)+'</b><span>'+safe(spirit.line)+'</span></div></div>';
}
function completedPuzzles(){try{return JSON.parse(localStorage.getItem('hexham-stop-puzzles')||'[]')}catch(e){return []}}
function savePuzzle(id){try{const a=completedPuzzles();if(!a.includes(id)){a.push(id);localStorage.setItem('hexham-stop-puzzles',JSON.stringify(a))}}catch(e){}}
const puzzleTypes=[
 {title:'Match the memories',intro:'Turn over the cards and find the matching pairs.',icon:'🕯️',kind:'memory'},
 {title:'A little kindness',intro:'Find three hidden hearts among the parcels.',icon:'♥',kind:'hearts'},
 {title:'Ring the bells',intro:'Listen to the pattern, then play it back.',icon:'🔔',kind:'bells'},
 {title:'Untangle the chains',intro:'Tap the links in the right order to free Marley.',icon:'⛓️',kind:'chains'},
 {title:'The snowy path',intro:'Find the way through the snow, one turn at a time.',icon:'✦',kind:'path'},
 {title:'Find the odd one out',intro:'One of these Christmas things does not belong. Can you spot it?',icon:'🎄',kind:'odd'},
 {title:'Put the stars in order',intro:'Tap the stars from the smallest number to the largest.',icon:'⭐',kind:'order'},
 {title:'Finish the pattern',intro:'Look carefully, then choose what comes next.',icon:'🎁',kind:'pattern'}
];
function puzzleForStop(s){return puzzleTypes[((s.qrId||s.id)-1)%puzzleTypes.length]}
function puzzleMarkup(s){
 const p=puzzleForStop(s);
 return '<section class="puzzle-card" id="puzzle" data-stop="'+s.id+'"><div class="puzzle-top"><div class="puzzle-badge">'+p.icon+'</div><div><div class="stop-kicker">A little extra mystery · Stop '+pad(s.id)+'</div><h3>'+p.title+'</h3></div></div><p>'+p.intro+'</p><div class="puzzle-board" id="puzzle-board"></div>'+(p.kind==='bells'?'<button type="button" class="btn secondary" id="play-bell-pattern">▶ Hear the bell pattern</button>':'')+'<div class="puzzle-progress"><span id="puzzle-progress"></span></div><div class="puzzle-feedback" id="puzzle-feedback" aria-live="polite"></div><div id="puzzle-result"></div></section>';
}
function setupPuzzle(s){
 const board=document.getElementById('puzzle-board');if(!board)return;
 const feedback=document.getElementById('puzzle-feedback'),progress=document.getElementById('puzzle-progress'),result=document.getElementById('puzzle-result');
 const puzzleId=s.qrId||s.id;
 const p=puzzleForStop(s),done=completedPuzzles().includes(puzzleId);
 const say=t=>feedback.textContent=t,update=(n,total)=>progress.style.width=(n/total*100)+'%';
 function finish(message){savePuzzle(puzzleId);board.innerHTML='';progress.style.width='100%';result.innerHTML='<div class="puzzle-complete">✦ '+message+'<br><strong>You found a little piece of Christmas magic.</strong></div>';feedback.textContent=''}
 if(done){finish('You have already solved this little mystery.');return}
 function tile(label,aria){const b=document.createElement('button');b.type='button';b.className='puzzle-tile';b.textContent=label;b.setAttribute('aria-label',aria||label);board.appendChild(b);return b}
 if(p.kind==='memory'){
  const decks={1:['🕯️','🎄','⭐','⭐','🕯️','🎄'],9:['🎁','🔔','❄️','🔔','❄️','🎁'],17:['🧦','🍪','🎀','🍪','🎀','🧦']};const deck=decks[puzzleId]||decks[1];let first=null,matched=0,locked=false;
  deck.forEach((v,i)=>{const b=tile('?','Memory card '+(i+1));b.addEventListener('click',()=>{if(locked||b.classList.contains('done')||b===first)return;b.textContent=v;b.classList.add('selected');if(!first){first=b;return}if(first.textContent===v){first.classList.remove('selected');first.classList.add('done');b.classList.remove('selected');b.classList.add('done');matched++;first=null;update(matched,3);if(matched===3)finish('The memories have returned.')}else{locked=true;const old=first;first=null;setTimeout(()=>{old.textContent='?';b.textContent='?';old.classList.remove('selected');b.classList.remove('selected');locked=false},650)}})});
 }else if(p.kind==='hearts'){
  const heartSpots={2:[0,2,4],10:[1,2,4],18:[0,3,4]};const hearts=heartSpots[puzzleId]||heartSpots[2];let n=0;Array.from({length:5},(_,i)=>hearts.includes(i)?'♥':['🎁','⭐','🧦','🍪','🔔'][i%5]).forEach((v,i)=>{const b=tile('🎁','Wrapped Christmas present '+(i+1));b.addEventListener('click',()=>{if(b.disabled)return;b.disabled=true;if(v==='♥'){b.textContent='♥';b.classList.add('done');n++;update(n,3);say(['A little kindness.','The warmth is returning.','One more for the spirit.'][n-1]);if(n===3)finish('The golden hearts are glowing again.')}else{b.textContent=v;b.classList.add('selected');say('Not this one. Keep looking.')}})});
 }else if(p.kind==='bells'){
  const sequences={3:[2,1,0],11:[0,2,1],19:[1,0,2]};const seq=sequences[puzzleId]||sequences[3],notes=[392,494,587];let n=0;
  async function tone(freq,when,duration=.32){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ctx=setupPuzzle.audioContext||(setupPuzzle.audioContext=new AC());if(ctx.state==='suspended')await ctx.resume();if(when<=0)when=ctx.currentTime+.01;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(.18,when+.025);gain.gain.exponentialRampToValueAtTime(.0001,when+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start(when);osc.stop(when+duration+.03)}
  const play=document.getElementById('play-bell-pattern');if(play)play.addEventListener('click',()=>{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ctx=setupPuzzle.audioContext||(setupPuzzle.audioContext=new AC());if(ctx.state==='suspended')ctx.resume();say('Listen carefully, then repeat the three notes.');seq.forEach((idx,k)=>tone(notes[idx],ctx.currentTime+.2+k*.62))});
  ['Low','Middle','High'].forEach((label,i)=>{const b=tile('🔔',label+' bell');b.addEventListener('click',()=>{tone(notes[i],0);if(i===seq[n]){b.classList.add('done');n++;update(n,3);say('That’s the note. Keep going…');if(n===3)finish('The bells are ringing together.')}else{n=0;update(0,3);board.querySelectorAll('.puzzle-tile').forEach(x=>x.classList.remove('done'));say('Not quite. Listen and try again.')}})});
 }else if(p.kind==='chains'){
  const chainOrders={4:[0,1,2],12:[2,0,1],20:[1,2,0]};const order=chainOrders[puzzleId]||chainOrders[4];let n=0;['I','II','III'].forEach((v,i)=>{const b=tile('⛓','Chain link '+v);b.addEventListener('click',()=>{if(i===order[n]){b.classList.add('done');b.textContent='✦';n++;update(n,3);say('A link falls away…');if(n===3)finish('Marley’s chains have fallen.')}else{n=0;update(0,3);board.querySelectorAll('.puzzle-tile').forEach(x=>{x.classList.remove('done');x.textContent='⛓'});say('The links are tangled. Start again.')}})});
 }else if(p.kind==='path'){
  const routes={5:['←','↓','→'],13:['↑','→','↓'],21:['→','↑','←']};const route=routes[puzzleId]||routes[5];let n=0;['←','↑','↓','→'].forEach(v=>{const b=tile(v,'Move '+v);b.addEventListener('click',()=>{if(v===route[n]){n++;update(n,3);b.classList.add('done');say('The path is opening…');if(n===3)finish('You found the path to a brighter morning.')}else{n=0;update(0,3);board.querySelectorAll('.puzzle-tile').forEach(x=>x.classList.remove('done'));say('A dead end. Try another way.')}})});
 }else if(p.kind==='odd'){
  const oddSets={6:{items:['🎄','🎁','⭐','☂️'],answer:'☂️',reason:'The umbrella does not belong.'},14:{items:['🕯️','🔔','🎀','⚽'],answer:'⚽',reason:'The football does not belong.'},22:{items:['❄️','⛄','🧤','🍉'],answer:'🍉',reason:'The watermelon does not belong.'}};const set=oddSets[puzzleId]||oddSets[6];set.items.forEach((v,i)=>{const b=tile(v,'Christmas picture '+(i+1));b.addEventListener('click',()=>{if(v===set.answer){b.classList.add('done');finish('Well spotted. '+set.reason)}else{say('That one belongs with the Christmas things. Have another look.')}})});
 }else if(p.kind==='order'){
  const numberSets={7:[3,1,4,2],15:[2,4,1,3],23:[4,2,3,1]};const nums=numberSets[puzzleId]||numberSets[7];let n=1;nums.forEach(v=>{const b=tile('★ '+v,'Star number '+v);b.addEventListener('click',()=>{if(b.disabled)return;if(v===n){b.disabled=true;b.classList.add('done');n++;update(n-1,4);say('That’s right. Keep going…');if(n===5)finish('The stars are in their proper order.')}else{n=1;update(0,4);board.querySelectorAll('.puzzle-tile').forEach(x=>{x.disabled=false;x.classList.remove('done')});say('Not quite. Start with the smallest number.')}})});
 }else{
  const patterns={8:{items:['🎄','🎁','🎄','🎁','🎄','❓'],answer:'🎁',choices:['🎄','🎁','⭐'],hint:'tree, present, tree, present, tree'},16:{items:['🔔','⭐','🔔','⭐','🔔','❓'],answer:'⭐',choices:['🎁','⭐','🔔'],hint:'bell, star, bell, star, bell'},24:{items:['🕯️','❄️','🕯️','❄️','🕯️','❓'],answer:'❄️',choices:['❄️','🎀','🕯️'],hint:'candle, snowflake, candle, snowflake, candle'}};
  const pattern=patterns[puzzleId]||patterns[8];
  const sequence=document.createElement('div');sequence.className='pattern-sequence';sequence.setAttribute('aria-label','Repeating Christmas pattern with the final item missing');sequence.style.display='flex';sequence.style.justifyContent='center';sequence.style.alignItems='center';sequence.style.gap='8px';sequence.style.flexWrap='wrap';sequence.style.margin='8px 0 18px';
  pattern.items.forEach((v,i)=>{const item=document.createElement('span');item.textContent=v;item.style.fontSize='30px';item.style.padding='8px';item.style.minWidth='42px';item.style.textAlign='center';item.style.borderRadius='10px';item.style.background='rgba(255,255,255,.08)';if(i===5)item.style.border='2px dashed currentColor';sequence.appendChild(item)});
  board.appendChild(sequence);
  const prompt=document.createElement('p');prompt.textContent='What comes next?';prompt.style.textAlign='center';prompt.style.fontWeight='600';board.appendChild(prompt);
  pattern.choices.forEach(v=>{const b=tile(v,'Choose '+v);b.addEventListener('click',()=>{if(v===pattern.answer){b.classList.add('done');finish('The pattern is complete. Well spotted!')}else{say('Look at the repeating pattern: '+pattern.hint+'. What should follow?')}})});
 }
}
function christmasPromos(compact=false){
 const mode=compact?' christmas-promos-compact':'';
 return '<section class="christmas-promos'+mode+'" aria-label="More Christmas in Hexham"><div class="christmas-promos-heading"><div class="christmas-promos-kicker">More Christmas in Hexham</div><h2>Make a day of it</h2><p>Enjoy the trail, then discover even more festive magic around town.</p></div><div class="christmas-promo-grid"><article class="christmas-promo-santa"><div class="christmas-promo-eyebrow">At Hexham Old Gaol</div><h3>Meet Father Christmas</h3><p>A special Christmas experience for the family. Choose your date and book your visit.</p><a class="christmas-promo-button" href="https://www.tickettailor.com/all-tickets-calendar/hexhamchristmasexperience/" target="_blank" rel="noopener">Book your Santa visit <span aria-hidden="true">↗</span></a></article><article class="christmas-promo-whats"><div class="christmas-promo-eyebrow">Festive events & activities</div><h3>What’s on in Hexham</h3><p>Find markets, family activities, performances, workshops and more.</p><a class="christmas-promo-link" href="https://hexhamsanta.co.uk/whats-on" target="_blank" rel="noopener">Explore What’s On <span aria-hidden="true">↗</span></a></article></div></section>';
}
function discoverLink(){return '<section class="discover-invite"><div class="discover-mark">✦</div><div><div class="stop-kicker">Beyond the trail</div><h3>There is more to discover in Hexham</h3><p>Find more independent shops, places to eat and local experiences this Christmas.</p><a class="btn" href="/discover">Discover more of Hexham</a></div></section>';}
function renderDiscovery(){
 document.title='Discover more of Hexham | Christmas in Hexham';
 const directory=stops.map(s=>{
  const location=mapLocations[s.id];
  const address=location?.address||'Hexham';
  return '<a class="stop-link" href="/window/'+pad(s.id)+'" aria-label="Explore '+safe(s.shop)+', Christmas trail stop '+pad(s.id)+'"><span class="stop-no">'+pad(s.id)+'</span><span class="stop-name"><strong>'+safe(s.shop)+'</strong><small>'+safe(address)+'</small></span><span class="stop-arrow">›</span></a>';
 }).join('');
 root.innerHTML='<a class="backlink" href="/">← Back to the Christmas trail</a><section class="hero"><div class="lantern">✦</div><div class="eyebrow">Christmas in Hexham</div><h1>Discover more of <span>Hexham</span></h1><div class="rule"></div><p>Meet the independent businesses helping bring this year’s Christmas trail to life. Explore the windows, find their stories and enjoy discovering more of our town.</p></section><section class="story-card discovery-welcome"><div class="stop-kicker">Shop local · Eat local · Explore local</div><h2>Start with the trail businesses</h2><p>These are the 25 businesses taking part in this year’s Lost Spirit of Christmas window trail. Tap a name to see its window clue, story and little extra puzzle.</p><div class="theme-card discover-directory"><div class="stop-list">'+directory+'</div></div><p class="discovery-update">We’ll add more local places and experiences here as their details are confirmed.</p><a class="btn secondary" href="/">Return to the Christmas trail</a></section><div class="paper-note"><strong>Every visit makes a difference.</strong> Choosing to pop into a local independent business helps keep Hexham’s high street distinctive, welcoming and full of life.</div>';
}
function renderHowToTakePart(){
 document.title='How to take part | The Lost Spirit of Christmas';
 const pickupPoints=[
  {name:'Nook',address:'11 Market Street, Hexham NE46 3NS',query:'Nook, 11 Market Street, Hexham NE46 3NS'},
  {name:'Muro Lounge',address:'2–6 Fore Street, Hexham NE46 1ND',query:'Muro Lounge, 2-6 Fore Street, Hexham NE46 1ND'},
  {name:'Lolla Mac',address:"13 St Mary's Chare, Hexham NE46 1NQ",query:"Lolla Mac, 13 St Mary's Chare, Hexham NE46 1NQ"}
 ];
 const points=pickupPoints.map(p=>'<article class="pickup-point"><h3>'+safe(p.name)+'</h3><p>'+safe(p.address)+'</p><a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.query)+'" target="_blank" rel="noopener">Find the pickup point</a></article>').join('');
 root.innerHTML='<a class="backlink" href="/">← Back to the Christmas trail</a><section class="hero how-to-hero"><div class="lantern">✦</div><div class="eyebrow">The Lost Spirit of Christmas</div><h1>How to <span>take part</span></h1><div class="rule"></div><p>Explore Hexham this Christmas, discover 25 festive shop windows and help bring the Lost Spirit of Christmas back to town.</p></section><section class="story-card how-to-card"><div class="stop-kicker">Your trail starts here</div><h2>Pick up your paper trail</h2><p>Collect a paper trail sheet from any of the three pickup points below. Then head out into the town centre and look for the numbered Christmas trail posters in participating business windows.</p><div class="pickup-list">'+points+'</div><h2>What do I do?</h2><ol class="how-to-steps"><li><strong>Find the 25 windows.</strong> Use the paper trail to help you find each numbered poster around Hexham.</li><li><strong>Look closely and solve the clues.</strong> Each window has a festive clue. Write your answers on your paper trail sheet.</li><li><strong>Scan the QR codes if you like.</strong> Each one opens an extra page of the story, with a little interactive puzzle to enjoy. The paper trail is still your main guide.</li><li><strong>Put the message together.</strong> Collect all five parts of Hexham’s Christmas message and see what they reveal.</li></ol>'+trailGroupsGuide()+trailDirectory()+'<p class="how-to-note">You can start at any window and explore at your own pace. Have fun, enjoy the displays and support the local businesses taking part.</p><a class="btn" href="/#trail-map">See the trail map</a><a class="btn secondary" href="/">Explore the windows</a></section>'+christmasPromos();
}

function trailDirectory(){
 const rows=stops.map(s=>{
  const location=mapLocations[s.id];
  const address=location?.address||'Hexham';
  return '<a class="paper-map-row" href="/window/'+pad(s.id)+'"><span class="paper-map-number">'+pad(s.id)+'</span><span class="paper-map-business">'+safe(s.shop)+'</span><span class="paper-map-address">'+safe(address)+'</span><span class="paper-map-arrow" aria-hidden="true">›</span></a>';
 }).join('');
 return '<section class="paper-map-directory" aria-labelledby="paper-map-directory-title"><div class="stop-kicker">Match the paper map to the windows</div><h2 id="paper-map-directory-title">Find each numbered business</h2><p>Use the number printed beside each location on your paper map. The matching business name and street address are listed here.</p><div class="paper-map-list">'+rows+'</div></section>';
}
function trailGroupsGuide(){
 return '<section class="trail-groups-guide"><div class="stop-kicker">How the answer sheet works</div><h2>Follow the five sets of numbers</h2><ol><li><strong>1–5 · Antique key:</strong> collect the five Christmas Past answers.</li><li><strong>6–10 · Golden heart:</strong> collect the five Christmas Present answers.</li><li><strong>11–15 · Bells:</strong> collect the five Christmas Together answers.</li><li><strong>16–20 · Holly:</strong> collect the five Hexham Christmas Message answers.</li><li><strong>21–25 · The final message:</strong> find the five words that complete the sentence at the bottom of the answer sheet.</li></ol><p class="how-to-note">The final sentence reads: “Love and Giving is the Spirit of Christmas.” Stops 21 to 25 provide the five words in order: Love, And, Giving, Spirit and Christmas.</p></section>';
}
\nfunction renderHome(){
 document.title='The Lost Spirit of Christmas | Hexham Christmas Trail';
 const done=completedPuzzles();
 const windowList=stops.map(s=>'<a class="stop-link" href="/window/'+pad(s.id)+'"><span class="stop-no">'+pad(s.id)+'</span><span class="stop-name">'+safe(s.shop)+'</span><span class="stop-arrow">›</span></a>').join('');
 root.innerHTML='<section class="story-card"><div class="stop-kicker">A message from Jacob Marley</div><h2>Something is missing…</h2><div class="home-illustration">'+illustration("Hexham's Christmas Message")+'</div><p>Three spirits. Five mysteries. Twenty-five windows. Help bring Christmas back to Hexham.</p></section>'+christmasPromos()+'<h2 class="section-title">All 25 windows</h2><section class="theme-card"><div class="stop-list">'+windowList+'</div></section><section class="trail-map-card"><div class="map-heading"><div><div class="stop-kicker">Find your way around Hexham</div><h2>Explore the 25 windows</h2><p>Tap a numbered marker to see the shop and open its trail page.</p></div><span class="map-count">25 stops</span></div><div id="trail-map" role="application" aria-label="Map showing the 25 Hexham Christmas trail stops"></div><p class="map-note">Pin positions are approximate shopfront locations. Use Directions for navigation.</p></section><div class="paper-note"><strong>Keep your paper trail close.</strong> The five-part message is only revealed by the printed trail.</div>'+discoverLink();
 renderTrailMap(stops);
 root.insertAdjacentHTML('beforeend',trailDirectory());
}
function renderStop(s){
 document.title=s.shop+' · Stop '+pad(s.id)+' | The Lost Spirit of Christmas';
 const index=stops.findIndex(x=>x.id===s.id),prev=stops[index-1],next=stops[index+1];
 const first=s.story.split(/[.!?]/)[0]+'.';
 root.innerHTML='<a class="backlink" href="/">← All chapters</a><section class="hero"><div class="lantern">'+s.icon+'</div><div class="eyebrow">Window '+pad(s.id)+' · Hexham</div><h1>'+safe(s.shop)+'</h1><div class="rule"></div><p class="hero-copy">'+safe(s.theme)+'</p>'+illustration(s.theme)+'</section>'+spiritStage(s.theme)+'<section class="story-card"><div class="stop-kicker">'+safe(s.storyTitle)+'</div><h2>'+safe(first)+'</h2><p class="story-long">'+safe(s.story)+'</p><div class="stop-display">Look for: '+safe(s.display)+'</div><div class="challenge"><b>Paper trail challenge</b>'+safe(s.challenge)+'</div><div class="symbol-panel"><span class="symbol">'+s.icon+'</span><span><b>Clue collected</b><span>'+safe(s.symbol)+'</span></span></div></section>'+puzzleMarkup(s)+'<div class="navrow">'+(prev?'<a class="btn secondary" href="/window/'+pad(prev.id)+'">Previous</a>':'<a class="btn secondary" href="/">All windows</a>')+(next?'<a class="btn" href="/window/'+pad(next.id)+'">Next window →</a>':'<a class="btn" href="/">Finish</a>')+'</div>'+christmasPromos(true)+discoverLink();
 setupPuzzle(s);
}
document.body.classList.toggle('is-stop-page',Boolean(stop));
document.body.classList.toggle('is-info-page',isHowToTakePart);
if(isHowToTakePart)renderHowToTakePart();else if(isDiscover)renderDiscovery();else if(stop)renderStop(stop);else renderHome();
