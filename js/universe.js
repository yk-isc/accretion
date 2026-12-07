'use strict';

const universe = {width: 3000, height: 2000};
const size = { star: 384, planet: 96};

const space = document.getElementById('space');
const hint = document.getElementById('hint');

const spriteFolder = {star: 'assets/stars/', planet: 'assets/planets/'};
const spriteFrames = 25;

const viewName = document.getElementById('view-name');
const civText = document.getElementById('civ-text');
const civTab = document.getElementById('civ-tab');
const powerBtn = document.getElementById('power-btn');

function makeSprite(className, thing, pixels) {
    const node = el('div', className);
    node.style.width = pixels + 'px';
    node.style.height = pixels + 'px';

    if (!thing.sprite) {
        node.style.background = thing.color
        return node;
    }

    node.style.backgroundImage = 'url(' + spriteFolder[className] + thing.sprite + '.png)';
    node.style.backgroundSize = (spriteFrames * pixels) + 'px ' + pixels + 'px';
    node.style.setProperty('--end', (-spriteFrames * pixels) + 'px');
    node.style.animationDelay = '-' + (Math.random() * 3).toFixed(2) + 's';
    node.classList.add('is-animated');
    return node;
}

const worldEl = el('div', 'world');
worldEl.id = 'world';
worldEl.style.width = universe.width + 'px';
worldEl.style.height = universe.height + 'px';
space.appendChild(worldEl);

let stars = [];
let planets =[];
let panX = 0;
let panY = 0;
let currentPlanet = null;

//collect all stars and planets that option added
function buildWorld() {
    stars = [];
    planets = [];
    const today = dayNumber(todayKey());
    const past = getPast(today);
    for (const entry of past) {
        const effect = entry.choice.options[entry.winner].effect;
        if (!effect) continue;
        if (effect.star) stars.push(effect.star);
        if (effect.planet) planets.push(Object.assign({day: entry.day + 1}, effect.planet));
    }
    buildGods(past, planets, today);
}

function drawUniverse() {
    buildWorld();
    worldEl.innerHTML = '';
    hint.classList.toggle('is-hidden', stars.length > 0);
    space.classList.toggle('has-world', stars.length > 0);

    for (const star of stars) {
        const node = makeSprite('star', star, size.star);
        node.style.left = (star.x - size.star / 2) + 'px';
        node.style.top = (star.y - size.star / 2) + 'px';
        worldEl.appendChild(node);
    }

    for (const planet of planets) {
        const star = stars.find(s => s.id === planet.star);
        if (!star) continue;

        const ring = el('div', 'orbit');
        const ringSize = planet.orbit * 2;
        ring.style.cssText = 'width:' + ringSize + 'px;height:' + ringSize + 'px;left:' + (star.x - planet.orbit) + 'px;top:' + (star.y - planet.orbit) + 'px';
        worldEl.appendChild(ring);

        const node = makeSprite('planet', planet, size.planet);
        node.addEventListener('click', () => { if (!moved) openPlanet(planet); });
        worldEl.appendChild(node);
        planet.node = node;
        planet.star = star;
    }
    centerOnStar();
    drawGods();
}

function orbitLoop(time) {
    for (const planet of planets) {
        if (!planet.node) continue;
        const angle = time / 20000 + planet.orbit;

        planet.node.style.left = (planet.star.x + Math.cos(angle) * planet.orbit - size.planet / 2) + 'px';
        planet.node.style.top = (planet.star.y + Math.sin(angle) * planet.orbit - size.planet / 2) + 'px';
    }
    requestAnimationFrame(orbitLoop);
}

const sceneTile = { width: 128, height: 64};
const sceneScale = 4;
const scenes = {
    erin: {
        layers: [
            {name: 'sky', y: -8},
            {name: 'clouds', y: -8},
            {name: 'mountains', y: 8},
            {name: 'ground', y: 8},
            {name: 'walkway', y: 8}
        ]
    }
};

function drawScene(planet) {
    const holder = document.getElementById('civilization');
    holder.innerHTML = '';
    const scene = scenes[planet.sprite];
    if (!scene) return;

    const frame = el('div', 'scene');
    frame.style.width = (sceneTile.width * sceneScale) + 'px';
    frame.style.height = (sceneTile.height * sceneScale) + 'px';
    for (const layer of scene.layers) {
        const node = el('div', 'scene-layer');
        node.style.top = (layer.y || 0) * sceneScale + 'px';
        node.style.bottom = -(layer.y || 0) * sceneScale + 'px';
        node.style.backgroundImage = 'url(assets/scenes/' + planet.sprite + '/' + layer.name + '.png)';
        frame.appendChild(node);
    }
    holder.appendChild(frame);
}


function showTab(name) {
    for (const tab of document.querySelectorAll('.os-tab')) {
        tab.classList.toggle('is-active', tab.dataset.tab === name);
        document.getElementById('page-' + tab.dataset.tab).classList.toggle('is-hidden', tab.dataset.tab !== name);
    }
}

function openPlanet(planet) {
    currentPlanet = planet;
    viewName.textContent = planet.name;
    const god = gods.find(g => g.planet === planet.id);
    civText.textContent = planet.civ + (god ? '\n\nGod: ' + god.name + (god.alive ? '' : ' (fallen)') : '');
    drawScene(planet);
    civTab.classList.remove('is-hidden');
    openTerminal();
    showTab('civ');
}

for (const tab of document.querySelectorAll('.os-tab')) {
    tab.addEventListener('click', () => showTab(tab.dataset.tab));
}

powerBtn.addEventListener('click', () => {
    civTab.classList.add('is-hidden');
    showTab('terminal');
});

//scroll thru drag
let panDrag = null;
let moved = false;

function setPan(x, y) {
    panX = Math.min(0, Math.max(space.clientWidth - universe.width, x));
    panY = Math.min(0, Math.max(space.clientHeight - universe.height, y));
    worldEl.style.transform = 'translate(' + panX + 'px,' + panY + 'px)';
}

function centerOnStar() {
    const target = stars[0] || { x: universe.width / 2, y: universe.height / 2};
    setPan(space.clientWidth / 2 - target.x, space.clientHeight / 2 - target.y);
}

space.addEventListener('pointerdown', e => {
    if (stars.length === 0) return;
    panDrag = { x: e.clientX, y: e.clientY, panX: panX, panY: panY};
    moved = false;
});

window.addEventListener('pointermove', e => {
    if (!panDrag) return;
    const dx = e.clientX - panDrag.x;
    const dy = e.clientY - panDrag.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) {
        moved = true;
        space.classList.add('is-dragging');
    }
    if (moved) setPan(panDrag.panX + dx, panDrag.panY + dy);
});

window.addEventListener('pointerup', () => {
    panDrag = null;
    space.classList.remove('is-dragging');
    setTimeout(() => {moved = false;}, 0);
});

window.addEventListener('resize', () => setPan(panX, panY));

drawUniverse();
requestAnimationFrame(orbitLoop);