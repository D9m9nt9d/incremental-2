import { useState, type ReactNode } from "react"
import { addMulti, changeMulti } from "./currencies"
import { random, randomFloat } from "./utils"
import { Decimal as D } from "decimal.js"
import Currency from "../components/Currency"

// Game states
// Why not default useStates: i don't like how you have to use them inside elements, this will be easier to use

// useGameState = react elements
// getGameState = scripts
// setGameState = both

type Updater<T> = T | ((prev: T) => T)
type GameStateName = keyof typeof gameStates
type GameStateItem = {
  save?: boolean
  value: any
  onChanged?: (cur: any) => void
  setState?: (prev: any) => void
  other?: any
}

function defineGameStates<K extends string>(states: Record<K, GameStateItem>) {
  return states
}

// The states

const gameStates = defineGameStates({
  Pinned: { value: {} },

  HasMBM: {
    value: false,
    onChanged(value) {
      if (value) {
        this.other = setInterval(() => {
          setGameState('BMBpercents',
            (prev: any) => Math.max(prev - getGameState('BMBminus'), 0))
        }, 100)
      } else {
        clearInterval(this.other)
      }
    }
  },
  BMBpercents: {
    value: 0,
    onChanged(value) { setGameState('BMBmulti', 1 + value / 100 * 4) }
  },
  BMBmulti: {
    value: 1,
    onChanged(value) { changeMulti('Money', 'MoneyBoostingMachine', value) }
  },
  BMBminus: { value: 1 },

  HasCM: {
    value: false,
    onChanged(value) {
      if (value) gameStates.CSTiming.onChanged?.(gameStates.CSTiming.value)
      else clearInterval(gameStates.CSTiming.other)
    }
  },
  Crystals: { value: [] },
  PerCrystal: { value: D(1) },
  CSMax: { value: 5 },
  CSAmount: { value: 1 },
  CSTiming: {
    value: 5000,
    onChanged(value) {
      clearInterval(this.other)
      this.other = setInterval(() => {
        const current = getGameState('Crystals')
        const difference = getGameState('CSMax') - current.length
        if (difference <= 0) return

        const plus: any[] = []
        const toSpawn = Math.min(difference, getGameState('CSAmount'))
        for (let i = 1; i <= toSpawn; i++) plus.push(createRandomCrystal())

        setGameState('Crystals', (prev: any) => [...prev, ...plus])
      }, value)
    }
  },

  HasCB: {
    value: false,
    onChanged(value) {
      if (value) {
        this.other = setInterval(() => {
          setGameState('CBpercents',
            (prev: any) => Math.max(prev - getGameState('CBMinus'), 0))
        }, 100)
      } else {
        clearInterval(this.other)
      }
    }
  },
  CBpercents: {
    value: 0,
    onChanged(value) {
      setGameState('CBMoneyMulti', 1 + value / 100 * getGameState('CBMoneyMax'))
      const crystalsMax = getGameState('CBCrystalsMax')
      setGameState('CBCrystalsMulti', crystalsMax ? (1 + value / 100 * crystalsMax) : 0)
    }
  },
  CBMoneyMax: { value: 4 },
  CBMoneyMulti: {
    value: 1,
    onChanged(value) { changeMulti('Money', 'CrystalBurner', value) }
  },
  CBCrystalsMax: { value: 0 },
  CBCrystalsMulti: {
    value: 0,
    onChanged(value) { changeMulti('Crystals', 'CrystalBurner', value || 1) }
  },
  CBMinus: { value: 0.2 },
  CBPlus: { value: 3 },
  CBCost: { value: D(100) },

  HasSecondaryBoard: { value: false },
  HasItemShop: { value: false },
  HasLevels: { value: false },
  level: {
    save: false,
    value: 0,
    other: 0,
    onChanged(value) {
      const oldLevel = this.other

      for (const { lvl, onAdded, onRemoved } of levels) {
        if (oldLevel < lvl && value >= lvl) onAdded()
        else if (oldLevel >= lvl && value < lvl) onRemoved()
      }

      this.other = value
    }
  },
})

// State functions

function useGameState(name: GameStateName) {
  const [state, setState] = useState(getGameState(name))
  gameStates[name].setState = setState
  return state
}

function setGameState(key: GameStateName, value: Updater<any>) {
  const state = gameStates[key]
  const next = typeof value === 'function' ? value(state.value) : value
  state.value = next
  state.setState?.(() => next)
  state.onChanged?.(next)
  
  if (state.save) localStorage.setItem(SAVE_PREFIX + key, JSON.stringify(next))
}

function getGameState(key: GameStateName) {
  return gameStates[key].value
}

function loadSavedGameStates() {
  for (const key of Object.keys(gameStates) as GameStateName[]) {
    const state: GameStateItem = gameStates[key]
    if (!state.save) continue

    const raw = localStorage.getItem(SAVE_PREFIX + key)
    if (raw === null) continue

    try {
      setGameState(key, JSON.parse(raw))
    } catch (e) {
      console.warn(`Failed to load game state "${key}"`, e)
    }
  }
}

// Other

const SAVE_PREFIX = 'gameState:'

type lvl = {
  lvl: number, 
  onAdded: () => void, 
  onRemoved: () => void, 
  component: ReactNode
 }

const levels: lvl[] = [
  {
    lvl: 1,
    onAdded: () => addMulti('XP', 2),
    onRemoved: () => addMulti('XP', 1 / 2),
    component: <>Level 1 -&#8201;<Currency id='XP' text="2x" /> gain</>,
  }, {
    lvl: 2,
    onAdded: () => addMulti('XP', 2),
    onRemoved: () => addMulti('XP', 1 / 2),
    component: <>Level 2 -&#8201;<Currency id='XP' text="2x" /> gain</>,
  }, {
    lvl: 3,
    onAdded: () => addMulti('XP', 2),
    onRemoved: () => addMulti('XP', 1 / 2),
    component: <>Level 3 -&#8201;<Currency id='XP' text="2x" /> gain</>,
  }, {
    lvl: 4,
    onAdded: () => addMulti('XP', 2),
    onRemoved: () => addMulti('XP', 1 / 2),
    component: <>Level 4 -&#8201;<Currency id='XP' text="2x" /> gain</>,
  }, {
    lvl: 5,
    onAdded: () => addMulti('XP', 2),
    onRemoved: () => addMulti('XP', 1 / 2),
    component: <>Level 5 -&#8201;<Currency id='XP' text="2x" /> gain</>,
  }, {
    lvl: 10,
    onAdded: () => addMulti('XP', 2),
    onRemoved: () => addMulti('XP', 1 / 2),
    component: <>Level 10 -&#8201;<Currency id='XP' text="2x" /> gain</>,
  },
]

export {
  gameStates, useGameState,
  getGameState, setGameState,
  loadSavedGameStates,
  levels,
}

function createRandomCrystal() {
  return {
    x: random(4, 96),
    y: random(5, 95),
    rotate: random(0, 359),
    bright: random(95, 105),
    hue: random(-10, 10),
    size: randomFloat(.9, 1.1)
  }
}

