'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const nav = $('#navigation');
function toggleNav(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
menu.addEventListener('click', () => toggleNav(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleNav(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleNav(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) toggleNav(false);
});
$$('dialog:not(#toy-drawer)').forEach(dialog => {
  dialog.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
  });
});

// The four hand-drawn strokes follow the actual width of the headline.
const line = $('#rainbow').getContext('2d');
line.lineCap = 'round';
['#fc87b4','#ffc856','#5fd6cb','#99a2ff'].forEach((color,i) => {
  line.beginPath();
  line.strokeStyle = color;
  line.lineWidth = 11 - i * 0.8;
  line.moveTo(12 + i * 20, 42 + i * 11);
  line.bezierCurveTo(212, 3 + i * 12, 537, -12 + i * 16, 754 - i * 34, 39 + i * 8);
  line.stroke();
});

const runs = new WeakMap();
function animateOnce(target, state, ms) {
  clearTimeout(runs.get(target));
  target.classList.remove(state);
  void target.offsetWidth;
  target.classList.add(state);
  runs.set(target, setTimeout(() => target.classList.remove(state), ms));
}
let toastTimeout;
function notify(text) {
  const toast = $('.toast');
  clearTimeout(toastTimeout);
  toast.textContent = text;
  toast.classList.add('visible');
  toastTimeout = setTimeout(() => toast.classList.remove('visible'), 2600);
}

// One short burst per action. Pieces live only for the duration of their flight.
function confetti(source, count, reach, parent = document.body) {
  if (reduceMotion.matches || !Element.prototype.animate || document.querySelectorAll('.confetti').length > 70) return;
  const colors = ['#f868a2','#8251dd','#ffc328','#2ccbc1','#64bffc','#ff9676'];
  const rect = source.getBoundingClientRect();
  const box = parent === document.body ? {left:0,top:0} : parent.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.setAttribute('aria-hidden','true');
    piece.style.background = colors[i % colors.length];
    piece.style.left = rect.left - box.left + rect.width / 2 + 'px';
    piece.style.top = rect.top - box.top + rect.height / 2 + 'px';
    if(i%3===0)piece.style.borderRadius='50%';
    parent.appendChild(piece);
    const dx = reach * (Math.random()*2-1);
    const dy = -reach * (.4 + .75 * Math.random());
    const turn = Math.random()*640 - 320;
    const keyframes = Array.from({length:13},(_,n)=>{
      const t=n/12;
      return {transform:'translate('+dx*t+'px,'+(dy*3.2*t*(1-t)+reach*0.7*t*t)+'px) rotate('+turn*t+'deg) scale('+(1-t*.4)+')',opacity: Math.min(1,(1-t)*3)};
    });
    const flight = piece.animate(keyframes,{duration:700 + Math.random()*550,easing:'ease-out'});
    flight.onfinish = flight.oncancel = () => piece.remove();
  }
}
reduceMotion.addEventListener('change', () => {
  if (reduceMotion.matches) $$('.confetti').forEach(el => el.remove());
});

// The hunt is independent of all visitor enquiries. No names or game progress leave this page.
const hunt = $('#hunt');
const stars = $$('[data-star]');
const collected = new Set();
const clues = {
  hello:'Look beside the photo carousel just below the adventure.',
  hug:'Look for Zora holding a present beside the birthday candles.',
  peek:'Visit the address card. Someone’s peeking over the edge!'
};
const progress = $('#progress');
const hint = $('#clue');
const hintButton = $('#get-hint');
const huntAction = $('#hunt-action');
let playing = false;
function updateHunt() {
  const n = collected.size;
  const done = n === stars.length;
  progress.textContent = done ? '3 / 3' : playing ? n + ' / 3' : 'Find Zora';
  $('.hunt-open').setAttribute('aria-label','Find Zora, '+n+' of 3 found. Open star hunt');
  $('#hunt-heading').textContent = done ? 'You found all three!' : n ? 'Keep looking!' : 'Can you find Zora?';
  $('#hunt-copy').textContent = done ? 'Three cheers for you! Zora’s ready to play again.' :
    n ? 'You’ve found '+n+' of 3 stars. Find Zora in a new spot to collect the next star.' :
    'Look for our smiling tiger in the purple jacket in three places on this page. Tap Zora in each hiding spot to collect a star.';
  $$('.score .goldstar').forEach((el,i) => el.classList.toggle('collected', i < n));
  huntAction.textContent = done ? 'Play again' : playing ? 'Keep exploring' : 'Let’s play';
  hintButton.hidden = done;
  hint.hidden = true;
  hintButton.textContent = 'Give me a clue';
  hintButton.setAttribute('aria-expanded','false');
  for (const star of stars) {
    const found = collected.has(star.dataset.star);
    star.classList.toggle('found',found);
    star.setAttribute('aria-pressed',String(found));
  }
  $('.speech').textContent = collected.has('hello') ? 'You found me!' : 'Hi, I’m Zora!';
}
function openHunt(celebrate=false) {
  window.fzTrack?.('hunt_open', { found_count: collected.size, completed: collected.size === stars.length });
  updateHunt();
  $('.toast').classList.remove('visible');
  $('.toast').textContent = '';
  hunt.showModal();
  huntAction.focus({preventScroll:true});
  if (celebrate) confetti($('#hunt-picture'),44,Math.min(172, hunt.clientWidth/2 - 11),hunt);
}
$('.hunt-open').addEventListener('click', () => openHunt());
hintButton.addEventListener('click', () => {
  window.fzTrack?.('hunt_hint', { found_count: collected.size });
  const missing = stars.find(s => !collected.has(s.dataset.star));
  if (!missing) return;
  hint.textContent = clues[missing.dataset.star];
  hint.hidden = !hint.hidden;
  hintButton.textContent = hint.hidden ? 'Give me a clue' : 'Hide clue';
  hintButton.setAttribute('aria-expanded',String(!hint.hidden));
});
huntAction.addEventListener('click', () => {
  const restart = collected.size === stars.length;
  if (restart) collected.clear();
  const goHome = restart || (!playing && !collected.size);
  playing = true;
  updateHunt();
  hunt.close();
  if(goHome){
    document.getElementById('gallery').scrollIntoView({behavior:reduceMotion.matches?'instant':'smooth'});
    stars[0].focus({preventScroll:true});
  }
});
for (const star of stars) {
  star.addEventListener('click', () => {
    animateOnce(star,'hop',960);
    const name = star.dataset.star;
    if (collected.has(name)) {
      if (collected.size === stars.length) openHunt();
      else notify('You found Zora here already. Keep exploring!');
      return;
    }
    collected.add(name);
    playing = true;
    updateHunt();
    window.fzTrack?.('hunt_star_found', { star_name: name, found_count: collected.size });
    if (collected.size === stars.length) {
      window.fzTrack?.('hunt_complete', { found_count: collected.size });
      openHunt(true);
    } else {
      confetti(star,18,95);
      notify('You found Zora! '+ collected.size +' of 3 stars collected.');
    }
  });
}
updateHunt();

// Scene and WhatsApp draft share the theme selected by the visitor.
const themes = $$('input[name="theme"]');
const descriptions = ['pink balloons and a golden crown','lilac balloons and a gold moon','a little whale and turquoise balloons','a rainbow arch and multicoloured balloons'];
const partyTheme = $('#enquiry-theme');
const themeField = $('#theme-field');
let chosenTheme = null;
function previewTheme(i) {
  const previous = chosenTheme;
  themes[i].checked = true;
  chosenTheme = themes[i].value;
  partyTheme.value = chosenTheme;
  const image = $('#theme-image');
  image.src = 'assets/theme-' + i + '.webp';
  image.alt = chosenTheme + ' party with ' + descriptions[i];
  $('.theme-caption').textContent = chosenTheme;
  animateOnce($('#stage'),'switching',380);
  if (previous !== chosenTheme) {
    window.fzTrack?.('party_theme_select', { section_name: 'parties', theme: chosenTheme });
  }
}
themes.forEach((radio,i) => {
  radio.addEventListener('change', () => { if (chosenTheme !== radio.value) previewTheme(i); });
  radio.addEventListener('click', () => {
    if(chosenTheme !== radio.value) previewTheme(i);
  });
});
const service = $('#service');
const enquiry = $('#enquiry');
const date = $('#date');
const form = $('#enquiry-form');
const isParty = () => service.value === 'Birthday Parties';
const partyFields = $('#party-fields');
const partyPackage = $('#party-package');
const partyGuests = $('#party-guests');
const partyTime = $('#party-time');
const partyDecor = $('#party-decor');
const partyCatering = $('#party-catering');
const partyMenuNotes = $('#party-menu-notes');
const packageLabels = {
  classic: '6 children and their parents, 3 hours total (1 hour party time + 2 hours of free indoor play for the children) — LKR 14,500',
  custom: 'a customised birthday package',
  undecided: 'the available birthday packages'
};
function showRelevantFields(){
  const party = isParty();
  themeField.hidden = !party;
  partyTheme.disabled = !party;
  partyFields.hidden = !party;
  partyPackage.disabled = partyDecor.disabled = partyCatering.disabled = !party;
  const custom = party && partyPackage.value !== 'classic';
  $('#custom-guest-fields').hidden = !custom;
  partyGuests.disabled = partyTime.disabled = !custom;
  $('#catering-field').hidden = !(party && partyCatering.checked);
  partyMenuNotes.disabled = !(party && partyCatering.checked);
}
service.addEventListener('change',showRelevantFields);
partyPackage.addEventListener('change',showRelevantFields);
partyCatering.addEventListener('change',showRelevantFields);
partyTheme.addEventListener('change', () => {
  const idx = themes.findIndex(t => t.value === partyTheme.value);
  if(idx !== -1) {
    previewTheme(idx);
    partyDecor.checked = true;
  }
  else chosenTheme = '';
});
$$('[data-enquire]').forEach(button => button.addEventListener('click',() => {
  const origin = button.closest('main > section')?.id
    || (button.closest('header') ? 'header' : button.closest('#toy-pole') ? 'play-pole' : 'other');
  window.fzTrack?.('enquiry_open', {
    section_name: origin,
    service: button.dataset.enquire,
    package: button.dataset.package || '',
    addons: button.dataset.addons || '',
    party_theme: chosenTheme || ''
  });
  const today = new Date();
  date.min = [today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
  service.value = button.dataset.enquire;
  if (isParty()) {
    partyPackage.value = button.dataset.package || 'undecided';
    partyGuests.value = '';
    partyTime.value = '';
    partyDecor.checked = button.dataset.addons === 'decor' || !!chosenTheme;
    partyCatering.checked = button.dataset.addons === 'food';
    partyMenuNotes.value = '';
    partyTheme.value = chosenTheme || (partyDecor.checked ? $('input[name="theme"]:checked').value : '');
  } else {
    partyTheme.value = '';
  }
  showRelevantFields();
  enquiry.showModal();
}));
form.addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#name').value.trim();
  if(!name) { $('#name').focus(); return; }
  const message = [
    'Hi Funzora! My name is ' + name + '.',
    service.value === 'General enquiry' ? 'I would like to plan a visit.' : 'I would like to enquire about ' + service.value + '.',
    isParty() ? 'I am interested in ' + packageLabels[partyPackage.value] + '.' : '',
    isParty() && !partyGuests.disabled && partyGuests.value ? 'Number of children: ' + partyGuests.value + '.' : '',
    isParty() && !partyTime.disabled && partyTime.value.trim() ? 'Preferred play time: ' + partyTime.value.trim() + '.' : '',
    isParty() && partyDecor.checked ? (partyTheme.value ? 'We like the ' + partyTheme.value + ' decoration theme.' : 'We would like to arrange decorations.') + ' Please confirm the decoration cost.' : '',
    isParty() && partyCatering.checked ? 'We would like to discuss food and catering.' : '',
    isParty() && partyCatering.checked && partyMenuNotes.value.trim() ? 'Menu preferences and quantity: ' + partyMenuNotes.value.trim() : '',
    service.value === 'Supervised Play & Care' ? 'Could you explain the activities and how authorised parents can view the session on their phone?' : '',
    date.value ? 'My preferred date is ' + date.value + '.' : '',
    'Could you please share more details and confirm availability?'
  ].filter(Boolean).join(' ');
  window.open('https://wa.me/94701350020?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
  enquiry.close();
});
