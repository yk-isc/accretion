'use strict';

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
            { label: 'A world of oceans', recap: 'A world of oceans orbits the star.', effect: {planet: {id:'home', star:'main', name:'Maelstrom', orbit: 240, sprite: 'maelstrom', civ: 'Filled with sirens who live for the currents. Previewing scene.'}}},
            { label: 'A world of grass', recap: 'A suitable terrestrial world orbits the star.', effect: {planet: {id:'home', star:'main', name:'Erin', orbit: 240, sprite: 'erin', civ: 'Filled with farmers who love nature. Previewing scene.'}}}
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