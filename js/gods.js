'use strict';

const godHp = 20;
const godHit = 4;

let gods = [];
let wars = [];

function buildGods(past, planets, today) {
    gods = [];
    wars = [];
    const boosts = [];

    for (const entry of past) {
        const effect = entry.choice.options[entry.winner].effect;
        if (!effect) continue;
        const day = entry.day + 1;

        if (effect.god) gods.push(Object.assign({day: day}, effect.god));
        if (effect.war) wars.push({a: effect.war.a, b: effect.war.b, start: day, rounds: [], winner: null});
        if (effect.boost) boosts.push({day: day, god: effect.boost.god, amount: effect.boost.amount});
    }

    for (const planet of planets) {
        if (!planet.ascend || gods.some (god => god.planet === planet.id)) continue;
        const day = planet.day + planet.ascend.after;
        if (day <= today) gods.push(Object.assign({day: day, planet: planet.id}, planet.ascend.god));
    }

    for (const god of gods) {
        god.hp = godHp;
        god.alive = true;
        god.home = planets.find(planet => planet.id === god.planet) || null;
        god.talk = god.talk || makeTalk('I am ' + god.name + '.', 'I will not leave my people.', 'They trust me', 'I am at war.');
    }

    wars.forEach((war,index) => {
        const a = gods.find(god => god.id === war.a);
        const b = gods.find(god => god.id === war.b);
        if (!a || !b) return;

        for (let day = war.start; day <= today && !war.winner; day++) {
            const powerA = a.power + boostOn(boosts,day, a.id);
            const powerB = b.power + boostOn(boosts, day, b.id);
            const aWins = seeded(day * 31 + index * 7 + 3) < powerA / (powerA + powerB);
            const winner = aWins ? a : b;
            const loser = aWins ? b:a;

            loser.hp -= godHit;
            war.rounds.push({day: day, winner: winner, loser: loser});
            if (loser.hp <= 0) {
                loser.alive = false;
                winner.power += 1;
                war.winner = winner;
            }
        }
    });
}

function boostOn(boosts, day, godId) {
    let total = 0;
    for (const boost of boosts) {
        if (boost.day === day && boost.god === godId) total += boost.amount;
    }
    return total;
}

function godNews(today) {
    const lines = [];
    for (const god of gods) {
        if (god.day !== today) continue;
    lines.push(god.home ? god.name + ' has risen on ' + god.home.name + '.' : god.name + ' has arrived from the dark.');
    }
    for (const war of wars) {
        const a = gods.find(god => god.id === war.a);
        const b = gods.find(god => god.id === war.b);
        if (!a || !b) continue;

        if (war.start === today) lines.push(a.name + ' and ' + b.name + ' have begun to fight.');
        for (const round of war.rounds) {
            if (round.day === today) lines.push(round.winner.name + ' struck ' + round.loser.name + '.');
        }
        const last = war.rounds[war.rounds.length - 1];
        if (war.winner && last.day === today) lines.push(last.loser.name + ' has fallen. ' + war.winner.name + ' is the last god in the sky.');
    }
    return lines;
}

const godsTab = document.getElementById('gods-tab');
const godList = document.getElementById('god-list');
const godName = document.getElementById('god-name');
const godLine = document.getElementById('god-line');
const godReplies = document.getElementById('god-replies');
const godStatus = document.getElementById('god-status');

function drawGods() {
    godsTab.classList.toggle('is-hidden', gods.length === 0);
    godList.innerHTML = '';
    for (const god of gods) {
        const button = el('button', 'vote-btn', god.name);
        button.type = 'button';
        button.addEventListener('click', () => showGod(god, startNode(god)));
        godList.appendChild(button);
    }
    if (gods.length > 0) showGod(gods[0], startNode(gods[0]));
}

function warOf(god) {
    return wars.find(war => (war.a === god.id || war.b === god.id) && war.rounds.length > 0);
}

function startNode(god) {
    const war = warOf(god);
    return war && !war.winner ? 'war' : 'start';
}

function godReport(god) {
    const lives = Math.max(0, Math.ceil(god.hp / godHit));
    const lines = ['Life: ' + lives + '/' + (godHp / godHit) + '   Power: ' + god.power];

    const war = warOf(god);
    if (war) {
        for (const round of war.rounds.slice(-3)) {
            lines.push('Day ' + round.day + ': ' + round.winner.name + ' struck ' + round.loser.name + '.');
        }
    }
    return lines.join('\n');
}

function showGod(god, nodeName) {
    godName.textContent = god.home ? god.name + ' of ' + god.home.name : god.name;
    godStatus.textContent = godReport(god);
    godReplies.innerHTML = '';
    for (const button of godList.children) button.classList.toggle('is-picked', button.textContent === god.name);

    if (!god.alive) {
        godLine.textContent = 'The sky is quiet. ' + god.name + ' has fallen.';
        return;
    }

    const node = god.talk[nodeName];
    godLine.textContent = node.line;
    for (const reply of node.replies) {
        const button = el('button', 'vote-btn', reply.label);
        button.type = 'button';
        button.addEventListener('click', () => showGod(god, reply.next || startNode(god)));
        godReplies.appendChild(button);
    }
}