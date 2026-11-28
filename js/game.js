'use strict';

const config = {
    launchDate: '2026-11-27',
    timeZone: 'America/New_York',
    typeSpeedMs: 22,
    linePauseMs: 320,
    recapLimit: 5,
    storageKey: 'accretion-save-v1'
}

const dev = {
    dayOffset: 2, // each day pretends its next day real time
    fakeCrowd: true // adds pretend votes for testing
}

//if making a chain requiring one choice, use requires: {'id': 'choice number'}
//effect is what the choice would add to the universe
// star: { id, x, y, color }
//planet: { id, star, name, orbit, color, civ} orbits star with that id
const choices = [
    {
        id: 'first-star',
        question: 'Which star will be planted first?',
        options: [
            { label: 'A yellow star', recap: 'A steady yellow star was planted.', effect: { star: { id: 'main', name: 'Helios-I', x: 1500, y: 1000, color: '#ffaa5e'}}},
            { label: 'A blue star', recap: 'A strange blue star was planted.', effect: { star: { id: 'main', name: 'Alberion', x: 1500, y: 1000, color: '#6fa8dc'}}}, // make it so that this one turns into a monster
        ]
    },
    {
        id: 'first-world',
        question: 'Give your star its first world:',
        options: [
            { label: 'A world of oceans', recap: 'A world of oceans orbits the star.', effect: {planet: {id:'home', star:'main', name:'Maelstrom', orbit: 130, color: '#0b3cc3', civ: 'Filled with sirens who live for the currents.'}}},
            { label: 'A world of grass', recap: 'A suitable terrestrial world orbits the star.', effect: {planet: {id:'home', star:'main', name:'Erin', orbit: 130, color: '#7bb661', civ: 'Filled with farmers who love nature.'}}}
        ]
    },
    {
        id: 'storm',
        question: 'A storm gathers over the world. Should I calm it?',
        options: [
            { label: 'Calm it', recap: 'The storm was calmed and no damage was done.'},
            { label: 'Let it rage', recap: 'The storm was left to rage.'}
        ]
    }
];

const text = {
    intro: [
        'EPI INITIALIZED.',
        'Hello human. I am EPI.',
        'This is a universe, ready for you to fill it.',
        'I am here to help you grow it.',
        'Each day I will ask you one question. Whatever majority wants is what I will choose.'
    ],
    welcomeBack: [
        'EPI INITIALIZED.',
        'Welcome back, human.'
    ],
    recapHeader: 'Recent decisions:',
    todayHeader: "Today's decision:",
    prompt: 'Enter 1 or 2.',
    alreadyVoted: 'Your vote has already been recorded.',
    submitted: 'Vote submitted: ',
    yesterdayHeader: "Yesterday's decision:",
    tie: 'The vote was tied, so I chose at random.',
    returnLater: 'Return after 12:00 AM EST.',
    noChoice: 'The world is doing fine today.'
};

const dayMS = 86400000;

function todayKey() {
    const now = new Date(Date.now() + dev.dayOffset * dayMS);
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: config.timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(now);
}

function dayNumber(dayKey) {
    return Math.round((Date.parse(dayKey + 'T00:00:00Z') - Date.parse(config.launchDate + 'T00:00:00Z')) / dayMS);
}

function dayNumberKey(i) {
    return new Date(Date.parse(config.launchDate + 'T00:00:00Z') + i * dayMS).toISOString().slice(0, 10);
}

function getPast(todayNumber) {
    const past = [];
    for (let day = 0; day < todayNumber; day++) {
        const choice = pickChoice(past);
        const results = getResults(dayNumberKey(day));
        if (choice && results) past.push({day : day, choice: choice, winner: results.winner});
    }
    return past;
}

function pickChoice(past) {
    return choices.find(choice =>
        !past.some(old => old.choice.id === choice.id) && requirementsMet(choice, past));
}

function requirementsMet(choice, past) {
    for (const id in choice.requires) {
        const old = past.find(entry => entry.choice.id === id);
        if (!old || old.winner + 1 !== choice.requires[id]) return false;
    }
    return true;
}

// repeatable number between 0 and 1 (same input = same output)
function seeded(i) {
    const x = Math.sin(i * 127.1) * 43758.5453;
    return x - Math.floor(x);
}

function freshSave() {
    return {
        met: false,
        votes: {},
        tallies: {}
    };
}

function loadSave() {
    try {
        const raw = localStorage.getItem(config.storageKey);
        return raw ? Object.assign(freshSave(), JSON.parse(raw)) : freshSave();
    } catch (e) {
        return freshSave();
    }
}

function writeSave() {
    try {
        localStorage.setItem(config.storageKey, JSON.stringify(save));
    } catch (e) {/* storage blocked*/}
}

const save = loadSave();
// wiping test data => localStorage.clear() in console

function getResults(dayKey) {
    const i = dayNumber(dayKey);
    if (i < 0) return null;

    const t = save.tallies[dayKey] || {};
    let a = t[1] || 0;
    let b = t[2] || 0;

    if (dev.fakeCrowd) {
        a += Math.floor(seeded(i * 2 + 1) *100) + 10;
        b += Math.floor(seeded(i * 2 + 2) * 100) + 10;
    }

    const total = a + b;
    if (total === 0) return null; //nobody voted that day

    const pctA = Math.round((a / total) * 100);
    const tied = a === b;
    // on tie EPI will pick at random.
    const winner = tied ? (seeded(i + 99) < 0.5 ? 0 : 1) : (a > b ? 0 : 1);

    return { counts: [a, b], percents: [pctA, 100 - pctA], total: total, tied: tied, winner: winner};
}


const win = document.getElementById('terminal-win');
const app = document.getElementById('epi-app');
const close = document.getElementById('close-btn');
const out = document.getElementById('terminal');
const command = document.getElementById('command');
const typed = document.getElementById('typed');
const textbox = document.getElementById('textbox');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function scrollDown() { out.scrollTop = out.scrollHeight; }

// creates element with optional class and text
function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

//epi typing with one line each
async function say(text) {
    const p = el('p', 'epi-line');
    out.appendChild(p);
    for (const ch of text) {
        p.textContent += ch;
        scrollDown();
        await sleep(config.typeSpeedMs);
    }
    await sleep(config.linePauseMs);
}

async function sayAll(lines) {
    for (const line of lines) await say(line);
}

//instantly print a line
function printLine(text) {
    out.appendChild(el('p', null, text));
    scrollDown();
}

//state shared between vote panel and handling vote
let currentChoice = null;
let past = [];
let currentOptions = [];

function renderVotePanel(choice) {
    const box = el('div', 'box');
    box.appendChild(el('p', 'box-question', choice.question));
    currentOptions = choice.options.map((option, i) => {
        const line = el('p', 'box-option', (i + 1) + '. ' + option.label);
        box.appendChild(line);
        return line;
    });
    out.appendChild(box);
    scrollDown();
}

function renderResultsPanel(choice, results) {
    const box = el('div', 'box');
    box.appendChild(el('p', 'box-question', choice.question));
    choice.options.forEach((option, i) => {
        const row = el('div', 'result-row' + (i === results.winner ? ' is-winner' : ''));
        const top = el('div', 'result-top');
        const bar = el('div', 'bar');
        const fill = el('div', 'bar-fill');
        const knob = el('div', 'bar-knob');

        top.append(el('span', null, (i + 1) + '. ' + option.label), el('span', null, results.percents[i] + '%'));
        bar.append(fill, knob)
        row.append(top, bar);
        box.appendChild(row);
        requestAnimationFrame(() => requestAnimationFrame(() => {
            fill.style.width = results.percents[i] + '%';
            knob.style.left = results.percents[i] + '%';
        }));
    });
    out.appendChild(box);
    scrollDown();
}

let acceptingInput = false;
let sessionStarted = false;

async function playDialogue() {
    if (!save.met) {
        await sayAll(text.intro);
    }
    else {
        await sayAll(text.welcomeBack);
        const recent = past.slice(-config.recapLimit);
        if (recent.length > 0) {
            await say(text.recapHeader);
            for (const entry of recent) {
                await say('DAY ' + entry.day + ': ' + entry.choice.options[entry.winner].recap);
            }
        }
    }
    save.met = true;
    writeSave();
}

// results of yesterday vote if any
async function showYesterday() {
    const last = past[past.length - 1];
    if (!last || last.day !== dayNumber(todayKey()) - 1) return;

    const results = getResults(dayNumberKey(last.day));
    await say(text.yesterdayHeader);
    renderResultsPanel(last.choice, results);
    if (results.tied) await say(text.tie);
}

async function runSession() {
    const today = todayKey();
    past = getPast(dayNumber(today));
    currentChoice = pickChoice(past);

    await playDialogue();

    if (!currentChoice) {
        await showYesterday();
        await say(text.noChoice);
        return;
    }

    if (save.votes[today]) {
        await say(text.alreadyVoted);
        await showYesterday();
        await say(text.returnLater);
        return;
    }

    await say(text.todayHeader);
    renderVotePanel(currentChoice);
    await say(text.prompt);
    enableInput();
}

function enableInput() {
    acceptingInput = true;
    textbox.value = '';
    typed.textContent = '';
    command.classList.remove('is-hidden');
    focusInput();
    scrollDown();
}

function disableInput() {
    acceptingInput = false;
    command.classList.add('is-hidden');
    textbox.value = '';
    typed.textContent = '';
}

async function submitVote(pick) {
    const today = todayKey();
    disableInput();
    printLine('> ' + pick);

    //remember vote
    save.votes[today] = pick;
    save.tallies[today] = save.tallies[today] || {};
    save.tallies[today][pick] = (save.tallies[today][pick] || 0) + 1;
    writeSave();

    //update panel
    currentOptions[pick - 1].classList.add('is-selected');

    await say(text.submitted + currentChoice.options[pick - 1].label + '.');
    await showYesterday();
    await say(text.returnLater);
}

function focusInput() { textbox.focus({ preventScroll: true}); }

textbox.addEventListener('input', () => {
    textbox.value = textbox.value.replace(/[^12]/g, '').slice(0, 1); //only 1 or 2 allowed
    typed.textContent = textbox.value;
});

textbox.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (!acceptingInput) return;
    const v = textbox.value;
    if (v === '1' || v === '2') submitVote(Number(v));
});

win.addEventListener('click', () => { if (acceptingInput) focusInput(); });

//open, close, and drag window
function openTerminal() {
    win.classList.remove('is-hidden');
    if (acceptingInput) focusInput();
    if (!sessionStarted) { // epi only talks first time its opened
        sessionStarted = true;
        runSession();
    }
}

function closeTerminal() {
    win.classList.add('is-hidden');
    app.focus();
}

app.addEventListener('click', openTerminal);
close.addEventListener('click', closeTerminal);

//drag window
let drag = null;

win.addEventListener('pointerdown', e => {
    if (e.target.closest('.panel, button, textarea')) return;
    const r = win.getBoundingClientRect();
    win.style.transform = 'none';
    win.style.left = r.left + 'px';
    win.style.top = r.top + 'px';
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top};
    win.setPointerCapture(e.pointerId);
});

win.addEventListener('pointermove', e => {
    if (!drag) return;
    const maxX = Math.max(0, window.innerWidth - win.offsetWidth);
    const maxY = Math.max(0, window.innerHeight - win.offsetHeight);
    win.style.left = Math.min(Math.max(0, e.clientX - drag.dx), maxX) + 'px';
    win.style.top = Math.min(Math.max(0, e.clientY - drag.dy), maxY) + 'px';
});

const endDrag = () => {
    drag = null;
};

win.addEventListener('pointerup', endDrag);
win.addEventListener('pointercancel', endDrag);