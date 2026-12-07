'use strict';

function addScrollbar(box) {
    const track = el('div', 'scroll-track');
    const knob = el('div', 'scroll-knob');
    track.appendChild(knob);
    box.after(track);

    function update() {
        const max = box.scrollHeight - box.clientHeight;
        const room = track.offsetHeight - knob.offsetHeight;
        track.style.visibility = max > 0 ? 'visible' : 'hidden';
        knob.style.top = (max > 0 ? box.scrollTop / max * room - 8 : 0) + 'px';
    }

    box.addEventListener('scroll', update);
    new ResizeObserver(update).observe(box);
    new MutationObserver(update).observe(box, { childList: true, subtree: true, characterData: true});

    let grab = null;
    knob.addEventListener('pointerdown', e => {
        grab = { y: e.clientY, top: box.scrollTop };
        knob.setPointerCapture(e.pointerId);
    });
    knob.addEventListener('pointermove', e => {
        if (!grab) return;
        const room = track.offsetHeight - knob.offsetHeight;
        box.scrollTop = grab.top + (e.clientY - grab.y) / room * (box.scrollHeight - box.clientHeight);
    });
    knob.addEventListener('pointerup', () => {grab = null;});
    update();
}

addScrollbar(out);