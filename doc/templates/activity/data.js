/* ============================================================
   {{DISPLAY_ES}} — the items of the example activity.

   Replace these examples with the app's own content. Each locale has its own
   items (they are not translations of each other, see the i18n docs).
   Shape of one item:
     text      the question on screen
     options   three answers (the first is not always the right one)
     correct   index of the right answer in options
     hints     one hint per option, in the same order; the right one is ''
     explanation  why the right answer is right (shown after a second wrong try)
   ============================================================ */
var ACTIVITY_DATA = {
  es: [
    {
      text: '¿Qué hace una abeja en el gimnasio? ¡Zumba!',
      options: [
        'Juego de palabras: "zumba" es un baile de gimnasio y también el sonido de la abeja',
        'Las abejas hacen ejercicio para producir miel',
        'Las abejas no pueden entrar en el gimnasio'
      ],
      correct: 0,
      hints: [
        '',
        '¿Hace la abeja ejercicio para producir miel? Piensa en el sonido que hace al volar.',
        '¿Está prohibido que entren abejas? Fíjate en la palabra que dice la abeja.'
      ],
      explanation: 'La palabra "zumba" tiene dos sentidos: un baile y el ruido de la abeja.'
    },
    {
      text: '¿Por qué el libro de historia estaba triste? Porque tenía demasiado pasado.',
      options: [
        'Los libros de historia son aburridos',
        'Doble sentido: "pasado" como tiempo antiguo y como cosas dolorosas',
        'Los libros se entristecen cuando nadie los lee'
      ],
      correct: 1,
      hints: [
        '¿La historia es aburrida, o hay una palabra con dos sentidos? Mira la palabra "pasado".',
        '',
        '¿Los libros sienten algo cuando nadie los lee? Fíjate en la palabra "pasado".'
      ],
      explanation: '"Pasado" es el tiempo que ya fue, y también lo que duele recordar.'
    },
    {
      text: '¿Qué le dijo el cero al ocho? Bonito cinturón.',
      options: [
        'Los números tienen buenos modales',
        'Los ceros son redondos y el ocho lleva cinturón con forma de cero',
        'El ocho se compró un cinturón nuevo'
      ],
      correct: 1,
      hints: [
        '¿Los números tienen modales? Fíjate en la forma de los dos números.',
        '',
        '¿Compró el ocho algo? Mira otra vez la forma del número.'
      ],
      explanation: 'El ocho parece dos ceros uno encima de otro: el cinturón del chiste.'
    }
  ],
  en: [
    {
      text: 'What does a bee do at the gym? Zumba!',
      options: [
        'Wordplay: "zumba" is a gym dance and also the sound a bee makes',
        'Bees exercise to make honey',
        'Bees are not allowed in the gym'
      ],
      correct: 0,
      hints: [
        '',
        'Do bees exercise to make honey? Think about the sound they make when they fly.',
        'Are bees banned from gyms? Look at the word the bee says.'
      ],
      explanation: '"Zumba" has two meanings: a dance, and the buzzing of a bee.'
    },
    {
      text: 'Why was the history book sad? Because it had too much past.',
      options: [
        'History books are boring',
        'Double meaning: "past" as the old days and as painful things',
        'Books get sad when nobody reads them'
      ],
      correct: 1,
      hints: [
        'Is history boring, or is there a word with two meanings? Look at the word "past".',
        '',
        'Do books feel anything when nobody reads them? Look at the word "past".'
      ],
      explanation: '"Past" is the time that has gone, and also what hurts to remember.'
    },
    {
      text: 'What did zero say to eight? Nice belt.',
      options: [
        'Numbers have good manners',
        'Zeros are round, and eight wears a belt shaped like a zero',
        'Eight bought a new belt'
      ],
      correct: 1,
      hints: [
        'Do numbers have manners? Look at the shape of the two numbers.',
        '',
        'Did eight buy something? Look at the shape of the number again.'
      ],
      explanation: 'Eight looks like two zeros, one on top of the other: the belt of the joke.'
    }
  ]
};
