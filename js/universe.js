'use strict';

const universe = {width: 3000, height: 2000};
const size = { star: 384, planet: 96};

const space = document.getElementById('space');
const hint = document.getElementById('hint');
const planetPanel = document.getElementById('planet-panel');

const spriteFolder = {star: 'assets/stars/', planet: 'assets/planets/'};
const spriteFrames = 25;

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
    for (const entry of getPast(dayNumber(todayKey()))) {
        const effect = entry.choice.options[entry.winner].effect;
        if (!effect) continue;
        if (effect.star) stars.push(effect.star);
        if (effect.planet) planets.push(Object.assign({}, effect.planet));
    }
}

function drawUniverse() {
    buildWorld();
    worldEl.innerHTML = '';
    hint.classList.toggle('is-hidden', stars.length > 0);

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

function openPlanet(planet) {
    document.getElementById('planet-name').textContent = planet.name;
    document.getElementById('planet-civ').textContent = planet.civ;
    planetPanel.classList.remove('is-hidden');
    currentPlanet = planet;
}

const planetEnter = document.getElementById('planet-enter');
const viewName = document.getElementById('view-name');
const planetView = document.getElementById('planet-view');
const planetExit = document.getElementById('planet-exit');
const planetClose = document.getElementById('planet-close');

planetEnter.addEventListener('click', () => {
    viewName.textContent = currentPlanet.name;
    planetView.classList.remove('is-hidden');
});

planetExit.addEventListener('click', () => {
    planetView.classList.add('is-hidden');
})

planetClose.addEventListener('click', () => planetPanel.classList.add('is-hidden'));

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