// GENERATED FILE — do not edit by hand.
// Source: scripts/gen-seed.mjs (the same plan that seeds Supabase).
// Regenerate with: node scripts/gen-demo-course.mjs
import type { ExerciseType } from './types'

export interface DemoExercise {
  id: string
  position: number
  type: ExerciseType
  prompt: string
  payload: unknown
}

export interface DemoLevel {
  id: string
  position: number
  title: string
  xpReward: number
  exercises: DemoExercise[]
}

export interface DemoUnit {
  id: string
  position: number
  title: string
  goal: string
  color: string
  levels: DemoLevel[]
}

export const DEMO_COURSE_META = {
  code: 'es-en',
  name: 'Spanish',
  nativeName: 'Español',
  flagEmoji: '\u{1F1EA}\u{1F1F8}',
  fromLanguage: 'en',
  toLanguage: 'es',
} as const

export const DEMO_UNITS: DemoUnit[] = [
  {
    "id": "demo-u1",
    "position": 1,
    "title": "Unit 1",
    "goal": "Use basic phrases, greet people",
    "color": "#58CC02",
    "levels": [
      {
        "id": "demo-l0",
        "position": 2,
        "title": "Basics 2",
        "xpReward": 14,
        "exercises": [
          {
            "id": "demo-l0-e1",
            "position": 1,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "La casa es grande.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "house"
                },
                {
                  "id": "t3",
                  "text": "is"
                },
                {
                  "id": "t4",
                  "text": "big"
                },
                {
                  "id": "d1",
                  "text": "small"
                },
                {
                  "id": "d2",
                  "text": "car"
                }
              ],
              "answer": [
                "The",
                "house",
                "is",
                "big"
              ],
              "answerText": "The house is big."
            }
          },
          {
            "id": "demo-l0-e2",
            "position": 2,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"el perro\"?",
            "payload": {
              "word": "el perro",
              "options": [
                {
                  "id": "o1",
                  "text": "the dog"
                },
                {
                  "id": "o2",
                  "text": "the cat"
                },
                {
                  "id": "o3",
                  "text": "the horse"
                }
              ],
              "correctId": "o1",
              "correctText": "the dog"
            }
          },
          {
            "id": "demo-l0-e3",
            "position": 3,
            "type": "match_pairs",
            "prompt": "Tap the matching pairs",
            "payload": {
              "pairs": [
                {
                  "id": "p1",
                  "left": "la casa",
                  "right": "the house"
                },
                {
                  "id": "p2",
                  "left": "el perro",
                  "right": "the dog"
                },
                {
                  "id": "p3",
                  "left": "el libro",
                  "right": "the book"
                },
                {
                  "id": "p4",
                  "left": "la mesa",
                  "right": "the table"
                }
              ]
            }
          },
          {
            "id": "demo-l0-e4",
            "position": 4,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "La casa",
              "sentenceAfter": "grande.",
              "options": [
                {
                  "id": "o1",
                  "text": "es"
                },
                {
                  "id": "o2",
                  "text": "soy"
                },
                {
                  "id": "o3",
                  "text": "eres"
                }
              ],
              "correctId": "o1",
              "correctText": "es",
              "translation": "The house is big."
            }
          },
          {
            "id": "demo-l0-e5",
            "position": 5,
            "type": "select_image",
            "prompt": "Which one of these is \"el libro\"?",
            "payload": {
              "word": "el libro",
              "options": [
                {
                  "id": "o1",
                  "text": "the book",
                  "emoji": "📕"
                },
                {
                  "id": "o2",
                  "text": "the table",
                  "emoji": "🪑"
                },
                {
                  "id": "o3",
                  "text": "the door",
                  "emoji": "🚪"
                }
              ],
              "correctId": "o1",
              "correctText": "the book"
            }
          },
          {
            "id": "demo-l0-e6",
            "position": 6,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"la mesa\"?",
            "payload": {
              "word": "la mesa",
              "options": [
                {
                  "id": "o1",
                  "text": "the table"
                },
                {
                  "id": "o2",
                  "text": "the chair"
                },
                {
                  "id": "o3",
                  "text": "the floor"
                }
              ],
              "correctId": "o1",
              "correctText": "the table"
            }
          },
          {
            "id": "demo-l0-e7",
            "position": 7,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "Me gusta el café.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "I"
                },
                {
                  "id": "t2",
                  "text": "like"
                },
                {
                  "id": "t3",
                  "text": "the"
                },
                {
                  "id": "t4",
                  "text": "coffee"
                },
                {
                  "id": "d1",
                  "text": "tea"
                },
                {
                  "id": "d2",
                  "text": "need"
                }
              ],
              "answer": [
                "I",
                "like",
                "the",
                "coffee"
              ],
              "answerText": "I like the coffee."
            }
          },
          {
            "id": "demo-l0-e8",
            "position": 8,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "El sol",
              "sentenceAfter": "amarillo.",
              "options": [
                {
                  "id": "o1",
                  "text": "es"
                },
                {
                  "id": "o2",
                  "text": "soy"
                },
                {
                  "id": "o3",
                  "text": "son"
                }
              ],
              "correctId": "o1",
              "correctText": "es",
              "translation": "The sun is yellow."
            }
          }
        ]
      },
      {
        "id": "demo-l1",
        "position": 3,
        "title": "Greetings",
        "xpReward": 16,
        "exercises": [
          {
            "id": "demo-l1-e1",
            "position": 1,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"buenos días\"?",
            "payload": {
              "word": "buenos días",
              "options": [
                {
                  "id": "o1",
                  "text": "good morning"
                },
                {
                  "id": "o2",
                  "text": "good night"
                },
                {
                  "id": "o3",
                  "text": "goodbye"
                }
              ],
              "correctId": "o1",
              "correctText": "good morning"
            }
          },
          {
            "id": "demo-l1-e2",
            "position": 2,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "Hola, ¿cómo estás?",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "Hello"
                },
                {
                  "id": "t2",
                  "text": "how"
                },
                {
                  "id": "t3",
                  "text": "are"
                },
                {
                  "id": "t4",
                  "text": "you"
                },
                {
                  "id": "d1",
                  "text": "what"
                },
                {
                  "id": "d2",
                  "text": "is"
                }
              ],
              "answer": [
                "Hello",
                "how",
                "are",
                "you"
              ],
              "answerText": "Hello how are you."
            }
          },
          {
            "id": "demo-l1-e3",
            "position": 3,
            "type": "match_pairs",
            "prompt": "Tap the matching pairs",
            "payload": {
              "pairs": [
                {
                  "id": "p1",
                  "left": "hola",
                  "right": "hello"
                },
                {
                  "id": "p2",
                  "left": "adiós",
                  "right": "goodbye"
                },
                {
                  "id": "p3",
                  "left": "gracias",
                  "right": "thank you"
                },
                {
                  "id": "p4",
                  "left": "por favor",
                  "right": "please"
                }
              ]
            }
          },
          {
            "id": "demo-l1-e4",
            "position": 4,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "Yo",
              "sentenceAfter": "bien.",
              "options": [
                {
                  "id": "o1",
                  "text": "estoy"
                },
                {
                  "id": "o2",
                  "text": "está"
                },
                {
                  "id": "o3",
                  "text": "eres"
                }
              ],
              "correctId": "o1",
              "correctText": "estoy",
              "translation": "I am well."
            }
          },
          {
            "id": "demo-l1-e5",
            "position": 5,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"hasta luego\"?",
            "payload": {
              "word": "hasta luego",
              "options": [
                {
                  "id": "o1",
                  "text": "see you later"
                },
                {
                  "id": "o2",
                  "text": "good morning"
                },
                {
                  "id": "o3",
                  "text": "thank you"
                }
              ],
              "correctId": "o1",
              "correctText": "see you later"
            }
          },
          {
            "id": "demo-l1-e6",
            "position": 6,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "Buenas noches.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "Good"
                },
                {
                  "id": "t2",
                  "text": "night"
                },
                {
                  "id": "d1",
                  "text": "morning"
                },
                {
                  "id": "d2",
                  "text": "day"
                }
              ],
              "answer": [
                "Good",
                "night"
              ],
              "answerText": "Good night."
            }
          },
          {
            "id": "demo-l1-e7",
            "position": 7,
            "type": "select_image",
            "prompt": "Which one of these is \"el gato\"?",
            "payload": {
              "word": "el gato",
              "options": [
                {
                  "id": "o1",
                  "text": "the cat",
                  "emoji": "🐱"
                },
                {
                  "id": "o2",
                  "text": "the dog",
                  "emoji": "🐶"
                },
                {
                  "id": "o3",
                  "text": "the bird",
                  "emoji": "🐦"
                }
              ],
              "correctId": "o1",
              "correctText": "the cat"
            }
          },
          {
            "id": "demo-l1-e8",
            "position": 8,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "¿Cómo",
              "sentenceAfter": "?",
              "options": [
                {
                  "id": "o1",
                  "text": "estás"
                },
                {
                  "id": "o2",
                  "text": "estoy"
                },
                {
                  "id": "o3",
                  "text": "es"
                }
              ],
              "correctId": "o1",
              "correctText": "estás",
              "translation": "How are you?"
            }
          }
        ]
      }
    ]
  },
  {
    "id": "demo-u2",
    "position": 2,
    "title": "Unit 2",
    "goal": "Talk about food and drinks",
    "color": "#1CB0F6",
    "levels": [
      {
        "id": "demo-l2",
        "position": 1,
        "title": "Food 1",
        "xpReward": 12,
        "exercises": [
          {
            "id": "demo-l2-e1",
            "position": 1,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "Ella quiere el queso.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "She"
                },
                {
                  "id": "t2",
                  "text": "wants"
                },
                {
                  "id": "t3",
                  "text": "the"
                },
                {
                  "id": "t4",
                  "text": "cheese"
                },
                {
                  "id": "d1",
                  "text": "he"
                },
                {
                  "id": "d2",
                  "text": "bread"
                }
              ],
              "answer": [
                "She",
                "wants",
                "the",
                "cheese"
              ],
              "answerText": "She wants the cheese."
            }
          },
          {
            "id": "demo-l2-e2",
            "position": 2,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"la sopa\"?",
            "payload": {
              "word": "la sopa",
              "options": [
                {
                  "id": "o1",
                  "text": "the soup"
                },
                {
                  "id": "o2",
                  "text": "the salad"
                },
                {
                  "id": "o3",
                  "text": "the bread"
                }
              ],
              "correctId": "o1",
              "correctText": "the soup"
            }
          },
          {
            "id": "demo-l2-e3",
            "position": 3,
            "type": "match_pairs",
            "prompt": "Tap the matching pairs",
            "payload": {
              "pairs": [
                {
                  "id": "p1",
                  "left": "la manzana",
                  "right": "the apple"
                },
                {
                  "id": "p2",
                  "left": "el queso",
                  "right": "the cheese"
                },
                {
                  "id": "p3",
                  "left": "el vino",
                  "right": "the wine"
                },
                {
                  "id": "p4",
                  "left": "la sopa",
                  "right": "the soup"
                }
              ]
            }
          },
          {
            "id": "demo-l2-e4",
            "position": 4,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "Yo",
              "sentenceAfter": "una manzana.",
              "options": [
                {
                  "id": "o1",
                  "text": "como"
                },
                {
                  "id": "o2",
                  "text": "comes"
                },
                {
                  "id": "o3",
                  "text": "come"
                }
              ],
              "correctId": "o1",
              "correctText": "como",
              "translation": "I eat an apple."
            }
          },
          {
            "id": "demo-l2-e5",
            "position": 5,
            "type": "select_image",
            "prompt": "Which one of these is \"el queso\"?",
            "payload": {
              "word": "el queso",
              "options": [
                {
                  "id": "o1",
                  "text": "the cheese",
                  "emoji": "🧀"
                },
                {
                  "id": "o2",
                  "text": "the rice",
                  "emoji": "🍚"
                },
                {
                  "id": "o3",
                  "text": "the fish",
                  "emoji": "🐟"
                }
              ],
              "correctId": "o1",
              "correctText": "the cheese"
            }
          },
          {
            "id": "demo-l2-e6",
            "position": 6,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"el arroz\"?",
            "payload": {
              "word": "el arroz",
              "options": [
                {
                  "id": "o1",
                  "text": "the rice"
                },
                {
                  "id": "o2",
                  "text": "the pasta"
                },
                {
                  "id": "o3",
                  "text": "the soup"
                }
              ],
              "correctId": "o1",
              "correctText": "the rice"
            }
          },
          {
            "id": "demo-l2-e7",
            "position": 7,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "El hombre abre la puerta.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "man"
                },
                {
                  "id": "t3",
                  "text": "opens"
                },
                {
                  "id": "t4",
                  "text": "the"
                },
                {
                  "id": "t5",
                  "text": "door"
                },
                {
                  "id": "d1",
                  "text": "window"
                },
                {
                  "id": "d2",
                  "text": "closes"
                }
              ],
              "answer": [
                "The",
                "man",
                "opens",
                "the",
                "door"
              ],
              "answerText": "The man opens the door."
            }
          },
          {
            "id": "demo-l2-e8",
            "position": 8,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "Ella",
              "sentenceAfter": "el pollo.",
              "options": [
                {
                  "id": "o1",
                  "text": "quiere"
                },
                {
                  "id": "o2",
                  "text": "quiero"
                },
                {
                  "id": "o3",
                  "text": "quieren"
                }
              ],
              "correctId": "o1",
              "correctText": "quiere",
              "translation": "She wants the chicken."
            }
          }
        ]
      },
      {
        "id": "demo-l3",
        "position": 2,
        "title": "Food 2",
        "xpReward": 14,
        "exercises": [
          {
            "id": "demo-l3-e1",
            "position": 1,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"la naranja\"?",
            "payload": {
              "word": "la naranja",
              "options": [
                {
                  "id": "o1",
                  "text": "the orange"
                },
                {
                  "id": "o2",
                  "text": "the lemon"
                },
                {
                  "id": "o3",
                  "text": "the grape"
                }
              ],
              "correctId": "o1",
              "correctText": "the orange"
            }
          },
          {
            "id": "demo-l3-e2",
            "position": 2,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "Yo bebo agua fría.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "I"
                },
                {
                  "id": "t2",
                  "text": "drink"
                },
                {
                  "id": "t3",
                  "text": "cold"
                },
                {
                  "id": "t4",
                  "text": "water"
                },
                {
                  "id": "d1",
                  "text": "hot"
                },
                {
                  "id": "d2",
                  "text": "eat"
                }
              ],
              "answer": [
                "I",
                "drink",
                "cold",
                "water"
              ],
              "answerText": "I drink cold water."
            }
          },
          {
            "id": "demo-l3-e3",
            "position": 3,
            "type": "match_pairs",
            "prompt": "Tap the matching pairs",
            "payload": {
              "pairs": [
                {
                  "id": "p1",
                  "left": "el arroz",
                  "right": "the rice"
                },
                {
                  "id": "p2",
                  "left": "el pollo",
                  "right": "the chicken"
                },
                {
                  "id": "p3",
                  "left": "la naranja",
                  "right": "the orange"
                },
                {
                  "id": "p4",
                  "left": "el pescado",
                  "right": "the fish"
                }
              ]
            }
          },
          {
            "id": "demo-l3-e4",
            "position": 4,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "El vino",
              "sentenceAfter": "rojo.",
              "options": [
                {
                  "id": "o1",
                  "text": "es"
                },
                {
                  "id": "o2",
                  "text": "soy"
                },
                {
                  "id": "o3",
                  "text": "son"
                }
              ],
              "correctId": "o1",
              "correctText": "es",
              "translation": "The wine is red."
            }
          },
          {
            "id": "demo-l3-e5",
            "position": 5,
            "type": "select_image",
            "prompt": "Which one of these is \"el pescado\"?",
            "payload": {
              "word": "el pescado",
              "options": [
                {
                  "id": "o1",
                  "text": "the fish",
                  "emoji": "🐟"
                },
                {
                  "id": "o2",
                  "text": "the chicken",
                  "emoji": "🍗"
                },
                {
                  "id": "o3",
                  "text": "the cheese",
                  "emoji": "🧀"
                }
              ],
              "correctId": "o1",
              "correctText": "the fish"
            }
          },
          {
            "id": "demo-l3-e6",
            "position": 6,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"el desayuno\"?",
            "payload": {
              "word": "el desayuno",
              "options": [
                {
                  "id": "o1",
                  "text": "breakfast"
                },
                {
                  "id": "o2",
                  "text": "lunch"
                },
                {
                  "id": "o3",
                  "text": "dinner"
                }
              ],
              "correctId": "o1",
              "correctText": "breakfast"
            }
          },
          {
            "id": "demo-l3-e7",
            "position": 7,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "La manzana es roja.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "apple"
                },
                {
                  "id": "t3",
                  "text": "is"
                },
                {
                  "id": "t4",
                  "text": "red"
                },
                {
                  "id": "d1",
                  "text": "green"
                },
                {
                  "id": "d2",
                  "text": "orange"
                }
              ],
              "answer": [
                "The",
                "apple",
                "is",
                "red"
              ],
              "answerText": "The apple is red."
            }
          },
          {
            "id": "demo-l3-e8",
            "position": 8,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "Nosotros",
              "sentenceAfter": "en el restaurante.",
              "options": [
                {
                  "id": "o1",
                  "text": "comemos"
                },
                {
                  "id": "o2",
                  "text": "como"
                },
                {
                  "id": "o3",
                  "text": "come"
                }
              ],
              "correctId": "o1",
              "correctText": "comemos",
              "translation": "We eat at the restaurant."
            }
          }
        ]
      },
      {
        "id": "demo-l4",
        "position": 3,
        "title": "Drinks",
        "xpReward": 16,
        "exercises": [
          {
            "id": "demo-l4-e1",
            "position": 1,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"el agua\"?",
            "payload": {
              "word": "el agua",
              "options": [
                {
                  "id": "o1",
                  "text": "the water"
                },
                {
                  "id": "o2",
                  "text": "the juice"
                },
                {
                  "id": "o3",
                  "text": "the milk"
                }
              ],
              "correctId": "o1",
              "correctText": "the water"
            }
          },
          {
            "id": "demo-l4-e2",
            "position": 2,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "Ella bebe café.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "She"
                },
                {
                  "id": "t2",
                  "text": "drinks"
                },
                {
                  "id": "t3",
                  "text": "coffee"
                },
                {
                  "id": "d1",
                  "text": "he"
                },
                {
                  "id": "d2",
                  "text": "eats"
                }
              ],
              "answer": [
                "She",
                "drinks",
                "coffee"
              ],
              "answerText": "She drinks coffee."
            }
          },
          {
            "id": "demo-l4-e3",
            "position": 3,
            "type": "match_pairs",
            "prompt": "Tap the matching pairs",
            "payload": {
              "pairs": [
                {
                  "id": "p1",
                  "left": "agua",
                  "right": "water"
                },
                {
                  "id": "p2",
                  "left": "leche",
                  "right": "milk"
                },
                {
                  "id": "p3",
                  "left": "jugo",
                  "right": "juice"
                },
                {
                  "id": "p4",
                  "left": "té",
                  "right": "tea"
                }
              ]
            }
          },
          {
            "id": "demo-l4-e4",
            "position": 4,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "Yo",
              "sentenceAfter": "leche.",
              "options": [
                {
                  "id": "o1",
                  "text": "bebo"
                },
                {
                  "id": "o2",
                  "text": "bebe"
                },
                {
                  "id": "o3",
                  "text": "bebes"
                }
              ],
              "correctId": "o1",
              "correctText": "bebo",
              "translation": "I drink milk."
            }
          },
          {
            "id": "demo-l4-e5",
            "position": 5,
            "type": "select_image",
            "prompt": "Which one of these is \"el café\"?",
            "payload": {
              "word": "el café",
              "options": [
                {
                  "id": "o1",
                  "text": "the coffee",
                  "emoji": "☕"
                },
                {
                  "id": "o2",
                  "text": "the tea",
                  "emoji": "🍵"
                },
                {
                  "id": "o3",
                  "text": "the water",
                  "emoji": "💧"
                }
              ],
              "correctId": "o1",
              "correctText": "the coffee"
            }
          },
          {
            "id": "demo-l4-e6",
            "position": 6,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"frío\"?",
            "payload": {
              "word": "frío",
              "options": [
                {
                  "id": "o1",
                  "text": "cold"
                },
                {
                  "id": "o2",
                  "text": "hot"
                },
                {
                  "id": "o3",
                  "text": "warm"
                }
              ],
              "correctId": "o1",
              "correctText": "cold"
            }
          },
          {
            "id": "demo-l4-e7",
            "position": 7,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "El restaurante es nuevo.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "restaurant"
                },
                {
                  "id": "t3",
                  "text": "is"
                },
                {
                  "id": "t4",
                  "text": "new"
                },
                {
                  "id": "d1",
                  "text": "old"
                },
                {
                  "id": "d2",
                  "text": "hotel"
                }
              ],
              "answer": [
                "The",
                "restaurant",
                "is",
                "new"
              ],
              "answerText": "The restaurant is new."
            }
          },
          {
            "id": "demo-l4-e8",
            "position": 8,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "La sopa",
              "sentenceAfter": "caliente.",
              "options": [
                {
                  "id": "o1",
                  "text": "está"
                },
                {
                  "id": "o2",
                  "text": "estoy"
                },
                {
                  "id": "o3",
                  "text": "estás"
                }
              ],
              "correctId": "o1",
              "correctText": "está",
              "translation": "The soup is hot."
            }
          }
        ]
      }
    ]
  },
  {
    "id": "demo-u3",
    "position": 3,
    "title": "Unit 3",
    "goal": "Describe people and places",
    "color": "#CE82FF",
    "levels": [
      {
        "id": "demo-l5",
        "position": 1,
        "title": "Describe 1",
        "xpReward": 12,
        "exercises": [
          {
            "id": "demo-l5-e1",
            "position": 1,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"alto\"?",
            "payload": {
              "word": "alto",
              "options": [
                {
                  "id": "o1",
                  "text": "tall"
                },
                {
                  "id": "o2",
                  "text": "short"
                },
                {
                  "id": "o3",
                  "text": "young"
                }
              ],
              "correctId": "o1",
              "correctText": "tall"
            }
          },
          {
            "id": "demo-l5-e2",
            "position": 2,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "Mi hermano es alto.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "My"
                },
                {
                  "id": "t2",
                  "text": "brother"
                },
                {
                  "id": "t3",
                  "text": "is"
                },
                {
                  "id": "t4",
                  "text": "tall"
                },
                {
                  "id": "d1",
                  "text": "sister"
                },
                {
                  "id": "d2",
                  "text": "short"
                }
              ],
              "answer": [
                "My",
                "brother",
                "is",
                "tall"
              ],
              "answerText": "My brother is tall."
            }
          },
          {
            "id": "demo-l5-e3",
            "position": 3,
            "type": "match_pairs",
            "prompt": "Tap the matching pairs",
            "payload": {
              "pairs": [
                {
                  "id": "p1",
                  "left": "alto",
                  "right": "tall"
                },
                {
                  "id": "p2",
                  "left": "baja",
                  "right": "short"
                },
                {
                  "id": "p3",
                  "left": "feliz",
                  "right": "happy"
                },
                {
                  "id": "p4",
                  "left": "triste",
                  "right": "sad"
                }
              ]
            }
          },
          {
            "id": "demo-l5-e4",
            "position": 4,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "Mi hermana",
              "sentenceAfter": "feliz.",
              "options": [
                {
                  "id": "o1",
                  "text": "está"
                },
                {
                  "id": "o2",
                  "text": "estoy"
                },
                {
                  "id": "o3",
                  "text": "es"
                }
              ],
              "correctId": "o1",
              "correctText": "está",
              "translation": "My sister is happy."
            }
          },
          {
            "id": "demo-l5-e5",
            "position": 5,
            "type": "select_image",
            "prompt": "Which one of these is \"nuevo\"?",
            "payload": {
              "word": "nuevo",
              "options": [
                {
                  "id": "o1",
                  "text": "new",
                  "emoji": "✨"
                },
                {
                  "id": "o2",
                  "text": "old",
                  "emoji": "🕰️"
                },
                {
                  "id": "o3",
                  "text": "slow",
                  "emoji": "🐢"
                }
              ],
              "correctId": "o1",
              "correctText": "new"
            }
          },
          {
            "id": "demo-l5-e6",
            "position": 6,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"rápido\"?",
            "payload": {
              "word": "rápido",
              "options": [
                {
                  "id": "o1",
                  "text": "fast"
                },
                {
                  "id": "o2",
                  "text": "slow"
                },
                {
                  "id": "o3",
                  "text": "small"
                }
              ],
              "correctId": "o1",
              "correctText": "fast"
            }
          },
          {
            "id": "demo-l5-e7",
            "position": 7,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "La ciudad es muy grande.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "city"
                },
                {
                  "id": "t3",
                  "text": "is"
                },
                {
                  "id": "t4",
                  "text": "very"
                },
                {
                  "id": "t5",
                  "text": "big"
                },
                {
                  "id": "d1",
                  "text": "small"
                },
                {
                  "id": "d2",
                  "text": "village"
                }
              ],
              "answer": [
                "The",
                "city",
                "is",
                "very",
                "big"
              ],
              "answerText": "The city is very big."
            }
          },
          {
            "id": "demo-l5-e8",
            "position": 8,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "El perro",
              "sentenceAfter": "lento.",
              "options": [
                {
                  "id": "o1",
                  "text": "es"
                },
                {
                  "id": "o2",
                  "text": "soy"
                },
                {
                  "id": "o3",
                  "text": "eres"
                }
              ],
              "correctId": "o1",
              "correctText": "es",
              "translation": "The dog is slow."
            }
          }
        ]
      },
      {
        "id": "demo-l6",
        "position": 2,
        "title": "Describe 2",
        "xpReward": 14,
        "exercises": [
          {
            "id": "demo-l6-e1",
            "position": 1,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"triste\"?",
            "payload": {
              "word": "triste",
              "options": [
                {
                  "id": "o1",
                  "text": "sad"
                },
                {
                  "id": "o2",
                  "text": "happy"
                },
                {
                  "id": "o3",
                  "text": "tall"
                }
              ],
              "correctId": "o1",
              "correctText": "sad"
            }
          },
          {
            "id": "demo-l6-e2",
            "position": 2,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "El parque está cerca.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "park"
                },
                {
                  "id": "t3",
                  "text": "is"
                },
                {
                  "id": "t4",
                  "text": "near"
                },
                {
                  "id": "d1",
                  "text": "far"
                },
                {
                  "id": "d2",
                  "text": "school"
                }
              ],
              "answer": [
                "The",
                "park",
                "is",
                "near"
              ],
              "answerText": "The park is near."
            }
          },
          {
            "id": "demo-l6-e3",
            "position": 3,
            "type": "match_pairs",
            "prompt": "Tap the matching pairs",
            "payload": {
              "pairs": [
                {
                  "id": "p1",
                  "left": "rápido",
                  "right": "fast"
                },
                {
                  "id": "p2",
                  "left": "lento",
                  "right": "slow"
                },
                {
                  "id": "p3",
                  "left": "nuevo",
                  "right": "new"
                },
                {
                  "id": "p4",
                  "left": "viejo",
                  "right": "old"
                }
              ]
            }
          },
          {
            "id": "demo-l6-e4",
            "position": 4,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "La casa",
              "sentenceAfter": "vieja.",
              "options": [
                {
                  "id": "o1",
                  "text": "es"
                },
                {
                  "id": "o2",
                  "text": "soy"
                },
                {
                  "id": "o3",
                  "text": "son"
                }
              ],
              "correctId": "o1",
              "correctText": "es",
              "translation": "The house is old."
            }
          },
          {
            "id": "demo-l6-e5",
            "position": 5,
            "type": "select_image",
            "prompt": "Which one of these is \"la ciudad\"?",
            "payload": {
              "word": "la ciudad",
              "options": [
                {
                  "id": "o1",
                  "text": "the city",
                  "emoji": "🏙️"
                },
                {
                  "id": "o2",
                  "text": "the village",
                  "emoji": "🏘️"
                },
                {
                  "id": "o3",
                  "text": "the park",
                  "emoji": "🌳"
                }
              ],
              "correctId": "o1",
              "correctText": "the city"
            }
          },
          {
            "id": "demo-l6-e6",
            "position": 6,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"el parque\"?",
            "payload": {
              "word": "el parque",
              "options": [
                {
                  "id": "o1",
                  "text": "the park"
                },
                {
                  "id": "o2",
                  "text": "the street"
                },
                {
                  "id": "o3",
                  "text": "the shop"
                }
              ],
              "correctId": "o1",
              "correctText": "the park"
            }
          },
          {
            "id": "demo-l6-e7",
            "position": 7,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "La casa es grande.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "house"
                },
                {
                  "id": "t3",
                  "text": "is"
                },
                {
                  "id": "t4",
                  "text": "big"
                },
                {
                  "id": "d1",
                  "text": "small"
                },
                {
                  "id": "d2",
                  "text": "car"
                }
              ],
              "answer": [
                "The",
                "house",
                "is",
                "big"
              ],
              "answerText": "The house is big."
            }
          },
          {
            "id": "demo-l6-e8",
            "position": 8,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "Ella",
              "sentenceAfter": "muy alta.",
              "options": [
                {
                  "id": "o1",
                  "text": "es"
                },
                {
                  "id": "o2",
                  "text": "soy"
                },
                {
                  "id": "o3",
                  "text": "eres"
                }
              ],
              "correctId": "o1",
              "correctText": "es",
              "translation": "She is very tall."
            }
          }
        ]
      },
      {
        "id": "demo-l7",
        "position": 3,
        "title": "Places",
        "xpReward": 16,
        "exercises": [
          {
            "id": "demo-l7-e1",
            "position": 1,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"la escuela\"?",
            "payload": {
              "word": "la escuela",
              "options": [
                {
                  "id": "o1",
                  "text": "the school"
                },
                {
                  "id": "o2",
                  "text": "the hospital"
                },
                {
                  "id": "o3",
                  "text": "the bank"
                }
              ],
              "correctId": "o1",
              "correctText": "the school"
            }
          },
          {
            "id": "demo-l7-e2",
            "position": 2,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "El banco está cerrado.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "bank"
                },
                {
                  "id": "t3",
                  "text": "is"
                },
                {
                  "id": "t4",
                  "text": "closed"
                },
                {
                  "id": "d1",
                  "text": "open"
                },
                {
                  "id": "d2",
                  "text": "shop"
                }
              ],
              "answer": [
                "The",
                "bank",
                "is",
                "closed"
              ],
              "answerText": "The bank is closed."
            }
          },
          {
            "id": "demo-l7-e3",
            "position": 3,
            "type": "match_pairs",
            "prompt": "Tap the matching pairs",
            "payload": {
              "pairs": [
                {
                  "id": "p1",
                  "left": "escuela",
                  "right": "school"
                },
                {
                  "id": "p2",
                  "left": "banco",
                  "right": "bank"
                },
                {
                  "id": "p3",
                  "left": "tienda",
                  "right": "shop"
                },
                {
                  "id": "p4",
                  "left": "calle",
                  "right": "street"
                }
              ]
            }
          },
          {
            "id": "demo-l7-e4",
            "position": 4,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "La tienda",
              "sentenceAfter": "abierta.",
              "options": [
                {
                  "id": "o1",
                  "text": "está"
                },
                {
                  "id": "o2",
                  "text": "estoy"
                },
                {
                  "id": "o3",
                  "text": "estás"
                }
              ],
              "correctId": "o1",
              "correctText": "está",
              "translation": "The shop is open."
            }
          },
          {
            "id": "demo-l7-e5",
            "position": 5,
            "type": "select_image",
            "prompt": "Which one of these is \"el hospital\"?",
            "payload": {
              "word": "el hospital",
              "options": [
                {
                  "id": "o1",
                  "text": "the hospital",
                  "emoji": "🏥"
                },
                {
                  "id": "o2",
                  "text": "the school",
                  "emoji": "🏫"
                },
                {
                  "id": "o3",
                  "text": "the bank",
                  "emoji": "🏦"
                }
              ],
              "correctId": "o1",
              "correctText": "the hospital"
            }
          },
          {
            "id": "demo-l7-e6",
            "position": 6,
            "type": "multiple_choice",
            "prompt": "Which one of these is \"cerca\"?",
            "payload": {
              "word": "cerca",
              "options": [
                {
                  "id": "o1",
                  "text": "near"
                },
                {
                  "id": "o2",
                  "text": "far"
                },
                {
                  "id": "o3",
                  "text": "left"
                }
              ],
              "correctId": "o1",
              "correctText": "near"
            }
          },
          {
            "id": "demo-l7-e7",
            "position": 7,
            "type": "translate_tiles",
            "prompt": "Translate this sentence",
            "payload": {
              "source": "La niña lee un libro.",
              "direction": "es-en",
              "tokens": [
                {
                  "id": "t1",
                  "text": "The"
                },
                {
                  "id": "t2",
                  "text": "girl"
                },
                {
                  "id": "t3",
                  "text": "reads"
                },
                {
                  "id": "t4",
                  "text": "a"
                },
                {
                  "id": "t5",
                  "text": "book"
                },
                {
                  "id": "d1",
                  "text": "boy"
                },
                {
                  "id": "d2",
                  "text": "writes"
                }
              ],
              "answer": [
                "The",
                "girl",
                "reads",
                "a",
                "book"
              ],
              "answerText": "The girl reads a book."
            }
          },
          {
            "id": "demo-l7-e8",
            "position": 8,
            "type": "fill_blank",
            "prompt": "Fill in the blank",
            "payload": {
              "sentenceBefore": "Nosotros",
              "sentenceAfter": "en la ciudad.",
              "options": [
                {
                  "id": "o1",
                  "text": "vivimos"
                },
                {
                  "id": "o2",
                  "text": "vive"
                },
                {
                  "id": "o3",
                  "text": "vivo"
                }
              ],
              "correctId": "o1",
              "correctText": "vivimos",
              "translation": "We live in the city."
            }
          }
        ]
      }
    ]
  }
]
