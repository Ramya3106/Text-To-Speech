// Elements
const textEl = document.getElementById('text');
const statusEl = document.getElementById('status');
const langEl = document.getElementById('lang');
const voiceEl = document.getElementById('voice');
const rateEl = document.getElementById('rate');
const rateOut = document.getElementById('rateOut');
const pitchEl = document.getElementById('pitch');
const pitchOut = document.getElementById('pitchOut');
const volumeEl = document.getElementById('volume');
const volumeOut = document.getElementById('volumeOut');
const sampleEl = document.getElementById('sample');
const speakBtn = document.getElementById('speakBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const clearBtn = document.getElementById('clearBtn');

const synth = window.speechSynthesis;
let voices = [];
let currentUtterance = null;


const setStatus = (msg = '') => { statusEl.textContent = msg; };


// Persist text between reloads
const STORAGE_KEY = 'tts_text_v1';
textEl.value = localStorage.getItem(STORAGE_KEY) || textEl.placeholder;
textEl.addEventListener('input', () => localStorage.setItem(STORAGE_KEY, textEl.value));


function uniqueLanguages(voices) {
const set = new Set(voices.map(v => v.lang));
return Array.from(set).sort((a,b) => a.localeCompare(b));
}


function populateLangs() {
langEl.innerHTML = '';
const langs = uniqueLanguages(voices);
for (const lang of langs) {
const opt = document.createElement('option');
opt.value = lang; opt.textContent = `${lang}`; langEl.appendChild(opt);
}
const navLang = (navigator.language || 'en').slice(0,2);
const preferred = langs.find(l => l.startsWith(navLang));
if (preferred) langEl.value = preferred;
populateVoicesForLanguage();
}


function populateVoicesForLanguage() {
const chosenLang = langEl.value;
voiceEl.innerHTML = '';
const matches = voices.filter(v => v.lang === chosenLang || v.lang.startsWith(chosenLang.split('-')[0] + '-'))
.sort((a,b) => a.name.localeCompare(b.name));
for (const v of matches) {
const opt = document.createElement('option'); opt.value = v.name; opt.textContent = `${v.name} — ${v.lang}${v.default ? ' (default)' : ''}`; voiceEl.appendChild(opt);
}
if (!matches.length) {
const opt = document.createElement('option'); opt.value = ''; opt.textContent = 'No voices for this language on this device'; voiceEl.appendChild(opt);
}
}


function loadVoices() { voices = synth.getVoices(); if (voices.length) populateLangs(); }
loadVoices(); if (typeof synth.onvoiceschanged !== 'undefined') synth.onvoiceschanged = loadVoices;


langEl.addEventListener('change', populateVoicesForLanguage);


rateEl.addEventListener('input', () => { rateOut.value = `${Number(rateEl.value).toFixed(1)}×`; if (currentUtterance && synth.speaking && !synth.paused) { setStatus('Rate changed: restarting…'); restartSpeaking(); } });
pitchEl.addEventListener('input', () => { pitchOut.value = Number(pitchEl.value).toFixed(1); if (currentUtterance && synth.speaking && !synth.paused) { setStatus('Pitch changed: restarting…'); restartSpeaking(); } });
volumeEl.addEventListener('input', () => { volumeOut.value = Number(volumeEl.value).toFixed(2); });


sampleEl.addEventListener('change', () => { if (sampleEl.value.trim()) { textEl.value = sampleEl.value.trim(); localStorage.setItem(STORAGE_KEY, textEl.value); } });


speakBtn.addEventListener('click', () => speak());
pauseBtn.addEventListener('click', () => togglePause());
stopBtn.addEventListener('click', () => stopSpeaking());
clearBtn.addEventListener('click', () => { textEl.value = ''; localStorage.setItem(STORAGE_KEY, ''); textEl.focus(); });


document.addEventListener('keydown', (e) => {
if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); speak(); }
else if (e.key === ' ') { if (document.activeElement !== textEl) { e.preventDefault(); togglePause(); } }
else if (e.key === 'Escape') { e.preventDefault(); stopSpeaking(); }
});


function makeUtterance(text) {
const u = new SpeechSynthesisUtterance(text);
const selectedVoice = voices.find(v => v.name === voiceEl.value);
if (selectedVoice) u.voice = selectedVoice;
u.rate = Number(rateEl.value);
u.pitch = Number(pitchEl.value);
u.volume = Number(volumeEl.value);
u.lang = selectedVoice?.lang || langEl.value || undefined;


u.onstart = () => setStatus(`Speaking… (${u.lang || 'auto'})`);
u.onend = () => { setStatus('Done.'); currentUtterance = null; };
u.onerror = (ev) => { console.error(ev); setStatus('Error: could not synthesize speech for this text/voice.'); };
return u;
}


function speak() {
const text = (textEl.value || '').trim();
if (!text) { setStatus('Type something to speak.'); textEl.focus(); return; }
if (synth.speaking) { stopSpeaking(true); }
currentUtterance = makeUtterance(text);
synth.speak(currentUtterance);
}


function togglePause() { if (!synth.speaking) return; if (synth.paused) { synth.resume(); setStatus('Resuming…'); } else { synth.pause(); setStatus('Paused.'); } }


function stopSpeaking(silent = false) {
	if (synth.speaking) {
		synth.cancel();
		currentUtterance = null;
		if (!silent) setStatus('Stopped.');
	}
}


function restartSpeaking() {
	if (currentUtterance) {
		const text = currentUtterance.text;
		stopSpeaking(true);
		setTimeout(() => {
			currentUtterance = makeUtterance(text);
			synth.speak(currentUtterance);
		}, 100);
	}
}