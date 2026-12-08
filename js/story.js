'use strict';

function makeTalk(hello, about, people, war, asks) {
    hello = hello || '...';
    about = about || '...';
    people = people || '...';
    war = war || hello;
    asks = asks || ['Who are you?', 'And your people?'];

    const replies = [{label: asks[0], next: 'about'}, {label: asks[1], next: 'people'}];
    return {
        start: {line: hello, replies: replies},
        war: {line: war, replies: replies},
        about: {line: about, replies: [{ label: 'I see.', next: null}]},
        people: {line: people, replies: [{label: 'I see.', next: null}]}
    }
}

function warChoice(id, question, homeRecap, voidRecap) {
    return {
        id: id,
        question: question,
        requires: {'first-war': 'any'},
        options: [
            {label: 'The god of this world', recap: homeRecap, effect: {boost: {god: 'home-god', amount: 3}}},
            {label: 'The visitor', recap: voidRecap, effect: {boost: {god: 'void', amount: 3}}}
        ]
    };
}

//if making a chain requiring one choice, use requires: {'id': 'choice number'}
const choices = [
    {
        id: 'first-star',
        question: 'Which star will be planted first?',
        options: [
            { label: 'A yellow star', recap: 'A steady yellow star was planted.', effect: { star: { id: 'main', name: 'Helios-I', x: 1500, y: 1000, sprite: 'helios-I'}}},
            { label: 'A blue star', recap: 'A strange blue star was planted.', effect: { star: { id: 'main', name: 'Alberion', x: 1500, y: 1000, sprite: 'alberion'}}}, // make it so that this one turns into a monster
        ]
    },
    {
        id: 'first-world',
        question: 'Give your star its first world:',
        options: [
            { label: 'A world of oceans', recap: 'A world of oceans orbits the star.', effect: {planet: {id:'home', star:'main', name:'Maelstrom', orbit: 240, sprite: 'maelstrom', civ: 'Filled with sirens who live for the currents. Previewing scene.', ascend: {after: 14, god: {id: 'home-god', name: 'Maelstrom', power: 4}}}}},
            { label: 'A world of grass', recap: 'A suitable terrestrial world orbits the star.', effect: {planet: {id:'home', star:'main', name:'Erin', orbit: 240, sprite: 'erin', civ: 'Filled with farmers who love nature. Previewing scene.', ascend: {after: 14, god: {id: 'home-god', name: 'Erin', power: 4}}}}}
        ]
    },
    {
        id: 'storm',
        question: 'A storm gathers over the world. Should I calm it?',
        options: [
            { label: 'Calm it', recap: 'The storm was calmed and no damage was done.'},
            { label: 'Let it rage', recap: 'The storm was left to rage.'}
        ]
    },
    {
        id: 'first-prayers',
        question: 'The people of your world have started to pray, but no one answers. Should I help?',
        options: [
            {label: 'Answer them', recap: 'The prayers of the world were answered and the people are at peace.'},
            {label: 'Do not answer.', recap: 'The prayers were unanswered, and as the people got more desperate, the prayers grew.'}
        ]
    },
    {
        id: 'erin-god',
        question: 'The farmers leave fruit at the edge of their fields every night, and it is gone by morning. Something is there. Intervene?',
        requires: {'first-world': 2},
        options: [
            {label: 'Let them be', recap: "The farmers were heard and a god of Fields ascended. I've named her Verdana.", effect: {god: {id: 'home-god', planet: 'home', name: 'Verdane', power: 6, talk: makeTalk(
                'I am every field they have sown and every grain they have grown.',
                'They love their crops, and so their faith will be as hard as stone.'
            )}}},
            {label: 'Intervene', recap: "The farmers' faiths were tested and they all failed the test. A god of Winter rose on Erin whose name was Niev.", effect: {god: {id: 'home-god', planet: 'home', name: 'Niev', power: 7, talk: makeTalk(
                'I am the one who will sow ice into their crops.',
                'I am the one who will reform this planet.',
                'There is war nearby.'
            )}}}
        ]
    },
    {
        id: 'maelstrom-god',
        question: 'The sirens sing the same song at every tide, and the water had begun to reflect the song out into space. Listen?',
        requires: { 'first-world': 1},
        options: [
            {label: 'Listen to the song', recap: 'The sea was heard, and a god of the Tide rose on the planet whose name was Nere.', effect: {god: {id: 'home-god', planet: 'home', name: 'Nere', power: 6, talk: makeTalk(
                'You gazed upon me and acknowledged me.',
                'I am the tide and everything that comes with it.',
                'Something has been planted in this planet long ago, and it is becoming active.',
                'I will not disappoint you, Eros.'
            )}}},
            {label: 'Neglect the song', recap: 'The sea was left singing to nothing and its sacred song sunk. A god of the deep rose whose name was Tehom.', effect: {god: {id: 'home-god', planet: 'home', name: 'Tehom', power: 7, talk: makeTalk(
                'I am the silence under the sea, the one that recieved the lost song.',
                'I will defeat the enemy planted under our pristine sea.'
            )}}}
        ]
    },
    {
    id: 'void-god',
    question: 'Something emerges from the dark and wants a place in the growing galaxy. Should it stay?',
    requires: {'first-world': 'any'},
    options: [
        {label: 'Let it be', recap: 'An all-devouring god was allowed to stay in your world, one who I will call Xul.', effect: {god: {id: 'void', name: 'Xul', power: 10, talk: makeTalk(
            '...Be careful, Architect.',
            'I am Nothing.',
            'I may end up eating this world.',
            '...',
            ['What are you?', 'What do you want?']
        )}}},
        {label: 'Drive it away', recap: 'You tried to send the visitor away, but it defied you. Xul.', effect: {god: {id: 'void', name: 'Xul', power: 12, talk: makeTalk(
            '...I will not spare you, Architect.',
            'I am Nothing.',
            'I want everything you created.',
            'This world will be eaten.',
            ['What are you?', 'What do you want?']
        )}}}
    ]
    },
    {
        id: 'first-war',
        question: 'Xul wants to invade your planet. Who are you rooting for?',
        requires: {'void-god': 'any'},
        options: [
            {label: 'The god of this world', recap: 'The gods went to war, and EPI favored the god of the planet.', effect: {war: {a: 'home-god', b: 'void' }, boost: {god: 'home-god', amount: 3}}},
            {label: 'Xul', recap: 'The gods went to war, and EPI favored Xul.', effect: {war: {a: 'home-god', b: 'void'}, boost: {god: 'void', amount: 3}}}
        ]
    },
    warChoice('war-comet', 'A mysterious comet crosses the sky amidst the battle. Who will touch it?', 'The comet revealed itself to the god of the world.', 'The comet lit the way for Xul, though was devoured.'),
    warChoice('war-prayers', 'The mortals below beg for the war to end. Whose side do their prayers join?', 'The prayers of the mortals strengthened their god.', 'The prayers were drowned out by their screams, and Xul grew stronger.'),
    warChoice('war-storm', 'A mythical storm falls upon the battlefield. Whose hand will it strengthen?', 'The lightning struck for the god of the world.', 'The storm was absorbed by Xul.')
];