import { Decimal as D } from "decimal.js"
import type { ReactNode } from "react"

import { addBase, addCurrencyCustom, addMulti, changeMulti, Currencies, deleteMulti, formatCurrency, setCurrency, type CurrencyName } from "./currencies.ts"
import { deletePin, pinIfNotPinned } from "./scrollables.ts"
import { getGameState, intervals, setGameState } from "./gameStates.tsx"

import Currency from "../components/Currency.tsx"
import Row from "../components/Row.tsx"
import Id from "../components/Id.tsx"

type Cost = Partial<Record<CurrencyName, D.Value>>
type Check = () => true | string
type OnBought = (level: number, loaded: boolean) => void
type OnRemoved = (level: number) => void
type UpgradeState = number | 'refresh'

interface UpgradeLevel {
  Description?: ReactNode
  OnBought: OnBought
  OnRemoved: OnRemoved
  Cost?: Cost
  Check?: Check
  CostLabel?: ReactNode
  other?: any
}

type UpgradeItem = {
  Label: string
  Levels: UpgradeLevel[]
  ReqType?: 'All' | 'Any'
  Requirements: string[]
  Unlocks: string[]
  LoadPriority: number
  setState?: (level: UpgradeState) => void
  FallbackDescription?: ReactNode
}

function level({ Description, Cost, Check, CostLabel, OnBought, OnRemoved }: UpgradeLevel): UpgradeLevel {
  return {
    Description: Description,
    OnBought: OnBought,
    OnRemoved: OnRemoved,
    Cost: Cost,
    Check: Check,
    CostLabel: CostLabel,
  }
}

type PerLevel<T> = ((level: number) => T) | T[]

function atLevel<T>(source: PerLevel<T>, level: number): T {
  return typeof source === "function"
    ? source(level)
    : source[level - 1]
}

type ForLevels = {
  Description?: PerLevel<ReactNode>
  Cost?: PerLevel<Cost>
  Check?: PerLevel<Check>
  CostLabel?: PerLevel<ReactNode>
  OnBought: PerLevel<OnBought>
  OnRemoved: PerLevel<OnRemoved>
}

function levels(amount: number, { Description, Cost, Check, CostLabel, OnBought, OnRemoved }: ForLevels, offset: number = 0): UpgradeLevel[] {
  const sources = { Description, Cost, Check, CostLabel, OnBought, OnRemoved }

  for (const [name, source] of Object.entries(sources)) {
    if (Array.isArray(source) && source.length !== amount) {
      throw new Error(`"${name}" has ${source.length} items, expected ${amount}`)
    }
  }

  const lvls = []

  const start = 1 + offset
  const end = amount + offset

  for (let i = start; i <= end; i++) {
    lvls.push({
      OnBought: atLevel(OnBought, i),
      OnRemoved: atLevel(OnRemoved, i),
      Cost: Cost && atLevel(Cost, i),
      Check: Check && atLevel(Check, i),
      CostLabel: CostLabel && atLevel(CostLabel, i),
      Description: Description && atLevel(Description, i)
    })
  }

  return lvls
}

// Different fonts have different letter heights so basic font -> currency with cursive (for example) -> basic font looks ugly 
// First levels index is 0 but it sends parameter 1

const r = Math.round

function getMultiplier(value: D): number {
  if (value.lte(0) || value.isNaN()) return 1;
  // 0..100k: linear 1 -> 2s
  if (value.lt(100_000)) return 1 + value.div(100_000).toNumber();
  // 100k+: log scale, 100K -> 2, 1M -> 3, 10M -> 4
  return D.log10(value).toNumber() - 3;
}

function getCrimsonGain(): D {
  return Currencies.Money.Value.div(100000)
}

const Upgrades: { [key: string]: UpgradeItem } = {
  '#1': {
    Label: 'The grand start',
    Levels: [
      level({
        Description: <>Start generating{cur('Money', '0.0001')} per second</>,
        CostLabel: 'Free!',
        OnBought: () => addBase('Money', 0.0001),
        OnRemoved: () => addBase('Money', -0.0001),
      }),
    ],
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },
  '#2': {
    Label: 'The repetition',
    Levels: levels(5, {
      Description: (i) => <>Plus{cur('Money', String(i / 10000))} base.</>,
      Cost: (i) => { return { 'Money': (i * i * 1.5 / 10000) } },
      OnBought: () => (level) => addBase('Money', level / 10000),
      OnRemoved: () => (level) => addBase('Money', -level / 10000)
    }),
    LoadPriority: 1,
    Requirements: ['#1'], Unlocks: [],
  },
  '#3': {
    Label: 'Repetition of repetition',
    Levels: [
      ...levels(3, {
        Description: () => <>Plus 5 levels to {id('#2')}.</>,
        Cost: (i) => { return { 'Money': (i * i * i * i * i / 1000) } },
        OnBought: () => () => {
          const length = Upgrades['#2'].Levels.length
          Upgrades['#2'].Levels = [
            ...Upgrades['#2'].Levels,
            ...levels(5, {
              Description: (i) => {
                i += length;
                return <>Plus{cur('Money', String(i / 10000))} base.</>
              },
              Cost: (i) => {
                i += length;
                return { 'Money': D(i * i * 2 / 10000) }
              },
              OnBought: () => (level) => addBase('Money', level / 10000),
              OnRemoved: () => (level) => addBase('Money', -level / 10000)
            })
          ]
          Upgrades['#2'].setState?.('refresh')
        },
        OnRemoved: () => () => {
          const lm5 = Upgrades['#2'].Levels.length - 5
          const newLevel = getLevel('#2') >= lm5 ? lm5 : getLevel('#2')
          setLevel('#2', newLevel)
          Upgrades['#2'].Levels = Upgrades['#2'].Levels.slice(0, lm5)
          Upgrades['#2'].setState?.('refresh')
        }
      })
    ],
    LoadPriority: 5,
    Requirements: ['#2'], Unlocks: [],
  },
  '#4': {
    Label: 'More money',
    Levels: [
      level({
        Description: <>Plus{cur('Money', '0.0089')} base</>,
        Cost: { 'Money': 0.05 },
        OnBought: () => addBase('Money', 0.0089),
        OnRemoved: () => addBase('Money', -0.0089)
      })
    ],
    LoadPriority: 1,
    Requirements: ['#2'], Unlocks: [],
  },
  '#5': {
    Label: 'Money boosting',
    Levels: [
      level({
        Description: <>Unlock money boosting machine</>,
        Cost: { 'Money': 0.6 },
        OnBought() {
          pinIfNotPinned('MoneyBooster')
          setGameState('HasMBM', true)
        },
        OnRemoved() {
          deletePin('MoneyBooster')
          setGameState('HasMBM', false)
        }
      })
    ],
    LoadPriority: 1,
    Requirements: ['#4'], Unlocks: [],
  },
  '#6': {
    FallbackDescription: <>Lose money boost more slowly</>,
    Label: 'Slowdown',
    Levels: levels(4, {
      Cost: (i) => { return { 'Money': i * i } },
      OnBought: () => (level) =>
        setGameState('BMBminus', (prev: any) => prev - (level === 4 ? 0.25 : 0.23)),
      OnRemoved: () => (level) =>
        setGameState('BMBminus', (prev: any) => prev + (level === 4 ? 0.25 : 0.23)),
    }),
    LoadPriority: 1,
    Requirements: ['#5'], Unlocks: [],
  },
  '#7': {
    Label: 'Autoclicker',
    Levels: [
      level({
        Description: <>Auto click money boosting machine</>,
        Cost: { 'Money': 499 },
        OnBought() {
          intervals['#7'] = () => {
            if (!getGameState('HasMBM')) return
            setGameState('BMBpercents', (prev: any) => Math.min(prev + 7, 100))
          }
        },
        OnRemoved() {
          delete intervals['#7']
        }
      })
    ],
    LoadPriority: 1,
    Requirements: ['#5'], Unlocks: [],
  },
  '#8': {
    Label: 'Filler upgrade',
    Levels: [
      level({
        Description: <>Plus{cur('Money', '0.02')} base</>,
        Cost: { 'Money': 2.5 },
        OnBought: () => addBase('Money', 0.02),
        OnRemoved: () => addBase('Money', -0.02)
      })
    ],
    LoadPriority: 1,
    Requirements: ['#5'], Unlocks: [],
  },
  '#9': {
    Label: 'Another one',
    Levels: [
      level({
        Description: <>Plus{cur('Money', '0.02')} base</>,
        Cost: { 'Money': 3 },
        OnBought: () => addBase('Money', 0.02),
        OnRemoved: () => addBase('Money', -0.02)
      })
    ],
    LoadPriority: 1,
    Requirements: ['#8'], Unlocks: [],
  },
  '#10': {
    Label: 'One more filler upgrade',
    Levels: [
      level({
        Description: <>Plus{cur('Money', '0.03')} base</>,
        Cost: { 'Money': 4 },
        OnBought: () => addBase('Money', 0.03),
        OnRemoved: () => addBase('Money', -0.03)
      })
    ],
    LoadPriority: 1,
    Requirements: ['#9'], Unlocks: [],
  },
  '#11': {
    Label: 'Crystals!',
    Levels: [
      level({
        Description: <><br />Unlock the crystal cave<br /><br />Spawns one crystal every 5 seconds. Can hold maximum 5 crystals at once</>,
        Cost: { 'Money': 10 },
        OnBought() {
          pinIfNotPinned('CrystalMine')
          setGameState('HasCM', true)
        },
        OnRemoved() {
          deletePin('CrystalMine')
          setGameState('HasCM', false)
        }
      })
    ],
    LoadPriority: 5,
    Requirements: ['#10'], Unlocks: [],
  },
  '#12': {
    Label: 'Faster crystals!',
    Levels: levels(16, {
      Description: (i) => {
        const step = 0.25
        const next = 5 - (i * step)
        return <>Crystal spawn speed<br />{fromTo(next + step, next)}</>
      },
      Cost: (i) => { return { 'Crystals': r(i ** 1.6) } },
      OnBought: () => () => setGameState('CSTiming', (prev: number) => prev - 250),
      OnRemoved: () => () => setGameState('CSTiming', (prev: number) => prev + 250)
    }),
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },
  '#13': {
    Label: 'More space for crystals!',
    Levels: levels(15, {
      Description: (i) => {
        const step = 1
        const next = 5 + (i * step)
        return <>Crystals limit<br />{fromTo(next - step, next)}</>
      },
      Cost: (i) => { return { 'Crystals': r(i ** 1.3) } },
      OnBought: () => () => setGameState('CSMax', (prev: number) => prev + 1),
      OnRemoved: () => () => setGameState('CSMax', (prev: number) => prev - 1)
    }),
    LoadPriority: 1,
    Requirements: ['#12'], Unlocks: [],
  },
  '#14': {
    Label: 'More crystals!',
    Levels: levels(2, {
      Description: (i) => {
        return <>Crystals per spawn<br />{fromTo(i, i + 1)}</>
      },
      Cost: [
        { 'Crystals': 7 },
        { 'Crystals': 1000 },
      ],
      OnBought: () => () => setGameState('CSAmount', (prev: number) => prev + 1),
      OnRemoved: () => () => setGameState('CSAmount', (prev: number) => prev - 1)
    }),
    LoadPriority: 1,
    Requirements: ['#12'], Unlocks: [],
  },
  '#15': {
    Label: 'More money',
    FallbackDescription: <>Plus{cur('Money', '0.05')} base</>,
    Levels: levels(2, {
      Cost: [
        { 'Money': 20, 'Crystals': 10 },
        { 'Money': 30, 'Crystals': 16 }
      ],
      OnBought: () => () => addBase('Money', 0.05),
      OnRemoved: () => () => addBase('Money', -0.05)
    }),
    LoadPriority: 1,
    Requirements: ['#14'], Unlocks: [],
  },
  '#16': {
    Label: 'Double crystal',
    Levels: levels(4, {
      Description: (i) => <>Plus{cur('Crystals', String(i / 10))} per crystal</>,
      Cost: (i) => {
        return {
          'Money': r(10 * i ** 1.7),
          'Crystals': r(10 * i ** 1.4),
        }
      },
      OnBought: () => (i) => setGameState('PerCrystal', (prev: D) => prev.plus(D(i / 10))),
      OnRemoved: () => (i) => setGameState('PerCrystal', (prev: D) => prev.minus(D(i / 10))),
    }),
    LoadPriority: 1,
    Requirements: ['#15'], Unlocks: [],
  },
  '#1-XP': {
    Label: 'XP gathering',
    Levels: [level({
      Description: <>Start generating{cur('XP', '1')} per second. This will come in handy later.</>,
      Cost: {
        'Money': 10,
        'Crystals': 10,
      },
      OnBought: () => addBase('XP', 1),
      OnRemoved: () => addBase('XP', -1),
    })],
    LoadPriority: 1,
    Requirements: ['#15'], Unlocks: [],
  },
  '#17': {
    Label: 'Green green',
    Levels: levels(5, {
      Description: (i) => {
        if (i < 3) return <>Plus{cur('Money', '0.1')} base</>
        else if (i < 5) return <>Plus{cur('Money', '0.15')} base</>
        else return <>Plus{cur('Money', '0.3')} base</>
      },
      Cost: [
        { 'Money': 30, },
        { 'Money': 40, },
        { 'Money': 70, },
        { 'Money': 100, },
        { 'Money': 110, },
      ],
      OnBought: () => (i) => {
        if (i < 3) addBase('Money', 0.1)
        else if (i < 5) addBase('Money', 0.15)
        else addBase('Money', 0.3)
      },
      OnRemoved: () => (i) => {
        if (i < 3) addBase('Money', -0.1)
        else if (i < 5) addBase('Money', -0.15)
        else addBase('Money', -0.3)
      }
    }),
    LoadPriority: 1,
    Requirements: ['#16'], Unlocks: [],
  }, // 0.2 => 1
  '#18': {
    Label: 'Triple crystal',
    FallbackDescription: <>Plus{cur('Crystals', '0.25')} per crystal</>,
    Levels: levels(4, {
      Cost: (i) => {
        return {
          'Money': r(20 * i ** 1.3),
        }
      },
      OnBought: () => () => setGameState('PerCrystal', (prev: D) => prev.plus(D(0.25))),
      OnRemoved: () => () => setGameState('PerCrystal', (prev: D) => prev.minus(D(0.25))),
    }),
    LoadPriority: 1,
    Requirements: ['#16'], Unlocks: [],
  },
  '#19': {
    Label: 'Quadruple crystal',
    Levels: levels(2, {
      Description: [
        <>Plus{cur('Crystals', '0.4')} per crystal</>,
        <>Plus{cur('Crystals', '0.6')} per crystal</>
      ],
      Cost: [
        { 'Money': 100, },
        { 'Money': 160, },
      ],
      OnBought: [
        () => setGameState('PerCrystal', (prev: D) => prev.plus(D(0.4))),
        () => setGameState('PerCrystal', (prev: D) => prev.plus(D(0.6))),
      ],
      OnRemoved: [
        () => setGameState('PerCrystal', (prev: D) => prev.minus(D(0.4))),
        () => setGameState('PerCrystal', (prev: D) => prev.minus(D(0.6))),
      ]
    }),
    LoadPriority: 1,
    Requirements: ['#18'], Unlocks: [],
  },

  '#20A': {
    Label: 'Active',
    Levels: [level({
      Description: <>{cur('Crystals', '2x')} gain, 100x {id('#20B', "#20B's")} price</>,
      Cost: {
        'Money': 100,
        'Crystals': 100,
      },
      OnBought: () => {
        multUpgLvl('#20B', 100, 1)

        addMulti('Crystals', 2)
      },
      OnRemoved: () => {
        multUpgLvl('#20B', 1 / 100, 1)

        addMulti('Crystals', 1 / 2)
      }
    })],
    LoadPriority: 1,
    Requirements: ['#19'], Unlocks: [],
  },
  '#21A': {
    Label: 'Active 2',
    Levels: [level({
      Description: <>{cur('Crystals', '1.5x')} gain</>,
      Cost: {
        'Money': 100,
        'Crystals': 200,
      },
      OnBought: () => addMulti('Crystals', 1.5),
      OnRemoved: () => addMulti('Crystals', 1 / 1.5)
    })],
    LoadPriority: 1,
    Requirements: ['#20A'], Unlocks: [],
  },
  '#22A': {
    Label: 'Active 3',
    Levels: [level({
      Description: <>{cur('Crystals', '1.5x')} gain</>,
      Cost: {
        'Money': 100,
        'Crystals': 500,
      },
      OnBought: () => addMulti('Crystals', 1.5),
      OnRemoved: () => addMulti('Crystals', 1 / 1.5)
    })],
    LoadPriority: 1,
    Requirements: ['#21A'], Unlocks: [],
  },

  '#20B': {
    Label: 'Passive',
    Levels: [level({
      Description: <>Start generating{cur('Crystals', '3')} per second, but 100x {id('#20A', "#20A's")} price</>,
      Cost: {
        'Money': 100,
        'Crystals': 100,
      },
      OnBought() {
        multUpgLvl('#20A', 100, 1)
        addBase('Crystals', 3)
      },
      OnRemoved() {
        multUpgLvl('#20A', 1 / 100, 1)
        addBase('Crystals', -3)
      }
    })],
    LoadPriority: 1,
    Requirements: ['#19'], Unlocks: [],
  },
  '#21B': {
    Label: 'Passive 2',
    Levels: [level({
      Description: <>Plus{cur('Crystals', '5')} per second</>,
      Cost: {
        'Money': 100,
        'Crystals': 200,
      },
      OnBought: () => addBase('Crystals', 5),
      OnRemoved: () => addBase('Crystals', -5)
    })],
    LoadPriority: 1,
    Requirements: ['#20B'], Unlocks: [],
  },
  '#22B': {
    Label: 'Passive 3',
    Levels: [level({
      Description: <>Plus{cur('Crystals', '12')} per second</>,
      Cost: {
        'Money': 100,
        'Crystals': 500,
      },
      OnBought: () => addBase('Crystals', 12),
      OnRemoved: () => addBase('Crystals', -12)
    })],
    LoadPriority: 1,
    Requirements: ['#21B'], Unlocks: [],
  },

  '#23': {
    Label: 'Doubles',
    Levels: [level({
      Description: <>{cur('Crystals', '2x,')}{cur('Money', '2x')}</>,
      Cost: {
        'Money': 500,
        'Crystals': 3000,
      },
      OnBought() {
        addMulti('Crystals', 2)
        addMulti('Money', 2)
      },
      OnRemoved() {
        addMulti('Crystals', 1 / 2)
        addMulti('Money', 1 / 2)
      }
    })],
    LoadPriority: 1,
    ReqType: 'Any',
    Requirements: ["#22B", "#22A"], Unlocks: [],
  },

  '#24': {
    Label: 'Crystal burner',
    Levels: [level({
      Description: <>{cur('Crystals', 'Crystals')} burner machine<br/>
        {s('(burn crystals to get a money boost)', 'text-xs opacity-80')}</>,
      Cost: {
        'Money': 250,
        'Crystals': 1000,
      },
      OnBought() {
        pinIfNotPinned('CrystalBurner')
        setGameState('HasCB', true)
      },
      OnRemoved() {
        deletePin('CrystalBurner')
        setGameState('HasCB', false)
      }
    })],
    LoadPriority: 1,
    Requirements: ["#23"], Unlocks: [],
  },

  '#25': {
    Label: '',
    FallbackDescription: <>Burning crystals is more effective<br />{s("(more fuel per burn)", 'opacity-80 text-sm')}</>,
    Levels: levels(3, {
      Cost: (i) => {
        return {
          'Money': 200 * i,
          'Crystals': 700 * i,
        }
      },
      OnBought: () => () => setGameState('CBPlus', (prev: number) => prev + 1),
      OnRemoved: () => () => setGameState('CBPlus', (prev: number) => prev - 1),
    }),
    LoadPriority: 1,
    Requirements: ["#24"], Unlocks: [],
  },

  '#26': {
    Label: '',
    FallbackDescription: 'Lose fuel more slowly',
    Levels: levels(3, {
      Cost: (i) => {
        return {
          'Money': r(500 * i ** 1.2),
          'Crystals': r(950 * i ** 1.15),
        }
      },
      OnBought: () => () => setGameState('CBMinus', (prev: number) => prev - 0.04),
      OnRemoved: () => () => setGameState('CBMinus', (prev: number) => prev + 0.04),
    }),
    LoadPriority: 1,
    Requirements: ["#25"], Unlocks: [],
  },

  '#27': {
    Label: '',
    FallbackDescription: <>Cheaper fuel ({cur('Crystals', '-5')} )</>,
    Levels: levels(15, {
      Cost: (i) => {
        return {
          'Money': r(300 * i ** 0.8),
          'Crystals': r(600 * i ** 0.8),
        }
      },
      OnBought: () => () => setGameState('CBCost', (prev: D.Instance) => prev.plus(-5)),
      OnRemoved: () => () => setGameState('CBCost', (prev: D.Instance) => prev.plus(5)),
    }),
    LoadPriority: 1,
    Requirements: ["#25"], Unlocks: [],
  },

  '#28': {
    Label: '',
    FallbackDescription: <>Bigger money boost (+1x),<br />but more expensive fuel<br/>({cur('Crystals', '+10 ')})</>,
    Levels: levels(5, {
      Cost: (i) => {
        return {
          'Money': 700 * i ** 0.8,
          'Crystals': 700 * i,
        }
      },
      OnBought: () => () => {
        setGameState('CBCost', (prev: D.Instance) => prev.plus(10))
        setGameState('CBMoneyMax', (prev: number) => prev + 1)
      },
      OnRemoved: () => () => {
        setGameState('CBCost', (prev: D.Instance) => prev.plus(-10))
        setGameState('CBMoneyMax', (prev: number) => prev - 1)
      }
    }),
    LoadPriority: 1,
    Requirements: ["#27"], Unlocks: [],
  },

  '#29': {
    Label: '',
    Levels: [level({
      Description: <>Fuel boosts crystals (2x)</>,
      Cost: {
        'Money': 2000,
        'Crystals': 2000,
      },
      OnBought: () => setGameState('CBCrystalsMax', (prev: number) => prev + 1),
      OnRemoved: () => setGameState('CBCrystalsMax', (prev: number) => prev - 1)
    })],
    LoadPriority: 1,
    Requirements: ["#27"], Unlocks: [],
  },

  '#30': {
    Label: '',
    FallbackDescription: <>Bigger crystal boost (+1x),<br />but more expensive fuel<br/>({cur('Crystals', '+20 ')})</>,
    Levels: levels(3, {
      Cost: (i) => {
        return {
          'Money': 1000 * i,
          'Crystals': 1000 * i,
        }
      },
      OnBought: () => () => {
        setGameState('CBCost', (prev: D.Instance) => prev.plus(20))
        setGameState('CBCrystalsMax', (prev: number) => prev + 1)
      },
      OnRemoved: () => () => {
        setGameState('CBCost', (prev: D.Instance) => prev.plus(-20))
        setGameState('CBCrystalsMax', (prev: number) => prev - 1)
      }
    }),
    LoadPriority: 1,
    Requirements: ["#29"], Unlocks: [],
  },

  '#31': {
    Label: 'More crystals 2',
    FallbackDescription: <>Plus 5 levels to {id('#13')}</>,
    Levels: levels(6, {
      Cost: (i) => {
        return {
          'Money': 1000 * i,
          'Crystals': 1000 * i,
        }
      },
      OnBought: () => () => {
        addLvlsToUpg('#13', 5, {
          Description: (i) => {
            const step = 1
            const next = 5 + (i * step)
            return <>Crystals limit<br />{fromTo(next - step, next)}</>
          },
          Cost: (i) => { return { 'Crystals': r(10 * i ** 1.1) } },
          OnBought: () => () => setGameState('CSMax', (prev: number) => prev + 1),
          OnRemoved: () => () => setGameState('CSMax', (prev: number) => prev - 1)
        })
      },
      OnRemoved: () => () => {
        removeLvlsFromUpg('#13', 5)
      }
    }),
    LoadPriority: 5,
    Requirements: ["#29"], Unlocks: [],
  },

  '#32': {
    Label: 'Money',
    Levels: levels(2, {
      Description: [
        <>Plus{cur('Money', '0.4')} base</>,
        <>Plus{cur('Money', '0.6')} base</>,
      ],
      Cost: [
        { 'Crystals': 4000 },
        { 'Crystals': 7000 },
      ],
      OnBought: [
        () => addBase('Money', 0.4),
        () => addBase('Money', 0.6)
      ],
      OnRemoved: [
        () => addBase('Money', -0.4),
        () => addBase('Money', -0.6)
      ],
    }),
    LoadPriority: 1,
    Requirements: ['#24'], Unlocks: [],
  }, // 1 => 2

  '#33': {
    Label: 'Crystals',
    Levels: [level({
      Description: <>Plus{cur('Crystals', '20')} base</>,
      Cost: { 'Crystals': 10000, Money: 5000 },
      OnBought: () => addBase('Crystals', 20),
      OnRemoved: () => addBase('Crystals', -20),
    })],
    LoadPriority: 1,
    Requirements: ['#32'], Unlocks: [],
  }, // 20 => 40

  '#34': {
    Label: 'MONEY',
    Levels: [level({
      Description: <>Plus{cur('Money', '3')} base</>,
      Cost: { 'Crystals': 50000, Money: 10000 },
      OnBought: () => addBase('Money', 3),
      OnRemoved: () => addBase('Money', -3),
    })],
    LoadPriority: 1,
    Requirements: ['#33'], Unlocks: [],
  }, // 2 => 5

  '#2-XP': {
    Label: 'XP gathering 2',
    Levels: [level({
      Description: <>Plus{cur('XP', '1')} per second.</>,
      Cost: {
        'Money': 20_000,
        'Crystals': 100_000,
      },
      OnBought: () => addBase('XP', 1),
      OnRemoved: () => addBase('XP', -1),
    })],
    LoadPriority: 1,
    Requirements: ['#34'], Unlocks: [],
  },

  '#35': {
    Label: 'Some upgrade',
    FallbackDescription: <>Boost{cur('Money', 'Money')}{s(' gain')}{s(' based')} on current{cur('Crystals', 'Crystals')}</>,
    Levels: [level({
      Cost: {
        'Money': 20_000,
        'Crystals': 100_000,
      },
      OnBought() {
        const upg = Upgrades['#35']
        const lvl = upg.Levels[0]
        const crystals = Currencies.Crystals

        function update() {
          const boost = getMultiplier(crystals.Value)
          lvl.Description = <>{cur('Crystals', crystals.Formatted)} crystals boost: {cur('Money', boost.toFixed(2) + 'x')}</>
          changeMulti('Money', 'crymon', boost)
          upg.setState?.('refresh')
        }

        update()
        intervals['#50'] = update;
      },
      OnRemoved() {
        delete intervals['#50'];
        deleteMulti('Money', 'crymon')
        Upgrades['#35'].Levels[0].Description = null
      },
    })],
    LoadPriority: 1,
    Requirements: ['#34'], Unlocks: [],
  },

  '#36': {
    Label: 'Mega efficient',
    FallbackDescription: <>Plus 2 level to {id('#26')}</>,
    Levels: [level({
      Cost: {
        'Money': 35_000,
        'Crystals': 125_000,
      },
      OnBought() {
        addLvlsToUpg('#26', 2, {
          Cost: (i) => {
            return {
              'Money': r(1_000 ** i),
              'Crystals': r(1_500 ** i),
            }
          },
          OnBought: () => () => setGameState('CBMinus', (prev: number) => prev - 0.035),
          OnRemoved: () => () => setGameState('CBMinus', (prev: number) => prev + 0.035),
        }, 0)
      },
      OnRemoved() {
        removeLvlsFromUpg('#26', 2)
      }
    })],
    LoadPriority: 5,
    Requirements: ["#35", "#31"], Unlocks: [],
  },

  '#37A': {
    Label: '$$$',
    FallbackDescription: <>Plus{cur('Money', '10')} base</>,
    Levels: [level({
      Cost: { 'Money': 500_000_000 },
      OnBought: () => addBase('Money', 10),
      OnRemoved: () => addBase('Money', -10),
    })],
    LoadPriority: 1,
    Requirements: ['#35'], Unlocks: []
  },

  '#37': PlusCurUpg("#35", 1),
  '#38': PlusCurUpg("#37", 2),
  '#39': PlusCurUpg("#38", 3),
  '#40': PlusCurUpg("#39", 4),
  '#41': PlusCurUpg("#40", 5),
  '#42': PlusCurUpg("#41", 6),
  '#43': PlusCurUpg("#42", 7),
  '#44': PlusCurUpg("#43", 8),
  '#45': PlusCurUpg("#44", 9),
  '#46': PlusCurUpg("#45", 10),
  '#47': PlusCurUpg("#46", 11),
  '#48': PlusCurUpg("#47", 12),

  '#49': {
    Label: 'Slow earning',
    FallbackDescription: <>Money boosts money</>,
    Levels: [level({
      Cost: {
        'Crystals': 100_000,
        'Money': 1_000_000,
      },
      OnBought() {
        const upgFif = Upgrades['#50']
        const lvlFif = upgFif.Levels[0]

        const upg = Upgrades['#49']
        const lvl = upg.Levels[0]

        const money = Currencies.Money

        function update() {
          lvlFif.Description = <>
            <Currency id='Money' text={money.Formatted} size={6} className="tabular-nums tracking-tighter" />
            <span className="text-xl font-bold">&#8201;{" =>"}</span>
            <Currency id='Crimson money' text={formatCurrency(getCrimsonGain())} size={6} className="tabular-nums tracking-tighter" />
            <br/>
            Buying this upgrade will make you lose all your basic currencies and upgrades up until
            this point (upgrades from #1 to #50).
          </>
          upgFif.setState?.('refresh')

          const boost = getMultiplier(money.Value)
          lvl.Description = <>{cur('Money', money.Formatted)} money boosts: {cur('Money', boost.toFixed(2) + 'x')}</>
          changeMulti('Money', 'monmon', boost)
          upg.setState?.('refresh')
        }

        update();
        intervals['#49'] = update;
      },
      OnRemoved() {
        delete intervals['#49'];
        deleteMulti('Money', 'monmon')
        Upgrades['#49'].Levels[0].Description = null
      },
    })],
    LoadPriority: 10,
    Requirements: ["#48"], Unlocks: [],
  },

  '#50': {
    Label: 'Additional currency',
    FallbackDescription: '???',
    Levels: [level({
      CostLabel: 'Free?',
      OnBought: () => {
        for (let i = 1; i <= 19; i++) { setLevel('#' + i, 0) }
        for (let i = 20; i <= 22; i++) { setLevel('#' + i + 'A', 0); setLevel('#' + i + 'B', 0) }
        for (let i = 23; i <= 50; i++) { setLevel('#' + i, 0) }
        setLevel('#37A', 0)

        addCurrencyCustom('Crimson money', getCrimsonGain())
        setCurrency('Money', D(0))
        setCurrency('Crystals', D(0))
      },
      OnRemoved: () => {
        Upgrades['#50'].Levels[0].Description = null
      },
    })],
    LoadPriority: 0,
    Requirements: ["#49"], Unlocks: [],
  },

  '#51': {
    Label: 'Additional board',
    FallbackDescription: <>Unlock secondary board {s('(scroll right)', 'text-sm opacity-80')}</>,
    Levels: [level({
      Cost: {
        'Crystals': 500_000,
      },
      OnBought: () => setGameState('HasSecondaryBoard', true),
      OnRemoved: () => setGameState('HasSecondaryBoard', false),
    })],
    LoadPriority: 10,
    Requirements: ["#49"], Unlocks: [],
  },

  // Crimson upgs

  '#52': {
    Label: 'Faster millions',
    FallbackDescription: <>Divide {id('#37A', "#37A's")} cost by 1K</>,
    Levels: [level({
      Cost: { 'Crimson money': 20 },
      OnBought: () => multUpgLvl('#37A', 1 / 1000, 1),
      OnRemoved: () => multUpgLvl('#37A', 1000, 1),
    })],
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  '#53': {
    Label: 'Decent boost',
    FallbackDescription: <>{cur('Money', '1.1x')} money gain</>,
    Levels: levels(5, {
      Cost: (i) => {
        return {
          'Crimson money': 20 + (i * 15)
        }
      },
      OnBought: () => () => addMulti('Money', 1.1),
      OnRemoved: () => () => addMulti('Money', 1 / 1.1),
    }),
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  '#54': {
    Label: 'Quick start',
    FallbackDescription: <>Plus{cur('Money', '0.01')} base</>,
    Levels: levels(10, {
      Cost: (i) => {
        return {
          'Crimson money': 5 + (i * 5)
        }
      },
      OnBought: () => () => addBase('Money', 0.01),
      OnRemoved: () => () => addBase('Money', -0.01),
    }),
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  '#55': {
    Label: 'More crystals',
    FallbackDescription: <>{cur('Crystals', '1.1x')} crystals gain</>,
    Levels: levels(5, {
      Cost: (i) => {
        return {
          'Crimson money': i * 10
        }
      },
      OnBought: () => () => addBase('Crystals', 0.01),
      OnRemoved: () => () => addBase('Crystals', -0.01),
    }),
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  '#56': {
    Label: 'More crimson',
    FallbackDescription: <>{cur('Crimson money', '2x')} gain</>,
    Levels: [level({
      Cost: {
        'Crimson money': 25
      },
      OnBought: () => addMulti('Crimson money', 2),
      OnRemoved: () => addMulti('Crimson money', 1 / 2),
    })],
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  '#6-XP': {
    Label: 'XP gathering 4',
    Levels: [level({
      Description: <>Plus{cur('XP', '1')} per second.</>,
      Cost: { 'Crimson money': 50 },
      OnBought: () => addBase('XP', 1),
      OnRemoved: () => addBase('XP', -1),
    })],
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  '#57': {
    Label: 'Yeah',
    FallbackDescription: <>Unlock automation board</>,
    Levels: [level({
      Cost: { 'Crimson money': 5, 'Money': 500_000 },
      OnBought: () => {
        setGameState('HasAutomationBoard', true)
      },
      OnRemoved: () => {
        setGameState('HasAutomationBoard', false)
      },
    })],
    LoadPriority: 1,
    Requirements: ['#56'], Unlocks: [],
  },

  // Secondary board

  '#3-XP': {
    Label: 'Unlocks levels',
    Levels: [level({
      Description: <>You can buy levels with XP to get permanent boosts.</>,
      Cost: { 'XP': 300 },
      OnBought() {
        pinIfNotPinned('XPLevels')
        setGameState('HasXPLevels', true)
      },
      OnRemoved() {
        deletePin('XPLevels')
        setGameState('HasXPLevels', false)
      },
    })],
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  '#4-XP': {
    Label: 'Unlocks item shop',
    Levels: [level({
      Description: <>Item shop contains items that you can buy with different currencies to get permanent boosts. {s('(Coming soon)', 'opacity-80 text-sm')}</>,
      Cost: { 'XP': 300 },
      OnBought: () => setGameState('HasItemShop', true),
      OnRemoved: () => setGameState('HasItemShop', false),
    })],
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  '#5-XP': {
    Label: 'XP gathering 3',
    Levels: [level({
      Description: <>Plus{cur('XP', '1')} per second.</>,
      Cost: { 'XP': 300 },
      OnBought: () => addBase('XP', 1),
      OnRemoved: () => addBase('XP', -1)
    })],
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },

  // Automation board

  '#1-AUTO': {
    Label: 'Automation',
    Levels: [level({
      Description: <>Start generating {cur('Gears', '1')} per second.<br/>Unlock the automation machine.<br/>{s('(Work in progress)', 'text-sm opacity-60')}</>,
      Cost: {
        'Money': 5_000_000,
        'Crystals': 1_000_000,
        'XP': 500,
        'Crimson money': 100, 
      },
      OnBought: () => {
        addBase('Gears', 1)
        pinIfNotPinned('AutomationMachine')
        setGameState('HasAM', true)
      },
      OnRemoved: () => {
        addBase('Gears', -1)
        deletePin('AutomationMachine')
        setGameState('HasAM', false)
      }
    })],
    LoadPriority: 1,
    Requirements: [], Unlocks: [],
  },
}

function PlusCurUpg(req: string, amount: number) {
  return {
    Label: '$',
    FallbackDescription: <>Plus{cur('Money', String(amount))} base</>,
    Levels: [level({
      Cost: {
        'Money': 500 * 2 ** amount
      },
      OnBought: () => addBase('Money', amount),
      OnRemoved: () => addBase('Money', -amount),
    })],
    LoadPriority: 1,
    Requirements: [req], Unlocks: []
  }
}

function fromTo(from: any, to: any) {
  return (<>{from} -&gt; {to}</>)
}

function cur(currency: CurrencyName, text?: string) {
  if (currency === 'Gears')
    return <Currency id={currency} text={text} />
  
  return (<>&#8201;<Currency id={currency} text={text} /></>)
}

function s(text: string, className?: string) {
  return (<span className={className}>{text}</span>)
}

function id(id: string, text?: string) {
  return (<Id id={id} text={text} />)
}

function mulCost(cost: Cost | undefined, amount: number) {
  if (cost) {
    for (const cur in cost) {
      const key = cur as CurrencyName
      cost[key] = D(amount).times(cost[key] ?? 100)
    }
  }
}

function multUpgLvl(upgId: string, amount: number, level?: number) {
  const upg = Upgrades[upgId]
  if (level) mulCost(upg.Levels[level - 1].Cost, amount)
  else for (const lvl of upg.Levels) mulCost(lvl.Cost, amount)
  upg.setState?.('refresh')
}

function addLvlsToUpg(id: string, amount: number, lvlInfo: ForLevels, offset?: number) {
  const upg = Upgrades[id]
  const upgLvls = upg.Levels
  upg.Levels = [
    ...upg.Levels,
    ...levels(amount, lvlInfo, offset ?? upgLvls.length)
  ]
  upg.setState?.('refresh')
}

function removeLvlsFromUpg(id: string, amount: number) {
  const upg = Upgrades[id]
  const lm = upg.Levels.length - amount
  const currentLevel = getLevel(id)
  const newLevel = currentLevel >= lm ? lm : currentLevel
  setLevel(id, newLevel)
  upg.Levels = upg.Levels.slice(0, lm)
  upg.setState?.('refresh')
}

// Fill unlocks
for (const upgId in Upgrades) {
  Upgrades[upgId].Requirements.forEach(id => {
    const otherUpg = Upgrades[id]
    if (!otherUpg) {
      console.warn(`Upgrade: ${upgId} has invalid req: ${id}`)
      return
    }
    otherUpg.Unlocks.push(upgId)
  })
}
// console.log(Upgrades)

const BoughtUpgrades: { [key: string]: number } = {
  // '#1': 2,
  // '#2': 13,
  // '#3': 1,
}

// Functions

function getLevel(id: string) {
  return BoughtUpgrades[id] || 0
}

function setLevel(id: string, level: number, loaded: boolean = false) {
  const upgInfo = Upgrades[id]
  const lvls = upgInfo.Levels

  const currentLvl = getLevel(id)
  const targetLvl = Math.max(0, Math.min(level, lvls.length))

  BoughtUpgrades[id] = targetLvl
  localStorage.setItem('boughtUpgrades', JSON.stringify(BoughtUpgrades))

  const run = (i: number, action: () => void) => {
    try { action() }
    catch (e) {
      console.warn(`setLevel - id: ${id}, lvl: ${i + 1}, error: See below`)
      console.error(e)
    }
  }

  // upgrade 1 > 2 > 3 > 4
  for (let i = currentLvl; i < targetLvl; i++) {
    run(i, () => lvls[i].OnBought(i + 1, loaded))
  }

  // downgrade 6 > 5 > 4 > 3
  for (let i = currentLvl - 1; i >= targetLvl; i--) {
    run(i, () => lvls[i].OnRemoved(i + 1))
  }

  upgInfo.setState?.(targetLvl)
}

function buyUpgrade(id: string): [boolean, string] {
  const upgInfo = Upgrades[id]
  const level = getLevel(id)

  const lvls = upgInfo.Levels
  const lvlInfo = lvls[level]

  const Maxed = !lvlInfo
  if (Maxed) return [false, 'Upgrade is at max level']

  if (upgInfo.ReqType === 'Any') {
    const hasAny = upgInfo.Requirements.some(id => getLevel(id) > 0)
    if (!hasAny && upgInfo.Requirements[0])
      return [false, `Requires one of: ${upgInfo.Requirements.join(', ')}`]
  } else {
    const missingIds = upgInfo.Requirements.filter(id => getLevel(id) === 0)
    if (missingIds.length > 0)
      return [false, `Missing upgrade${missingIds.length === 1 ? '' : 's'}: ${missingIds.join(', ')}`]
  }

  if (lvlInfo.Check) {
    const reason = lvlInfo.Check()
    if (reason != true) return [false, reason]
  }

  if (lvlInfo.Cost) {
    const lacking: CurrencyName[] = []
    for (const key in lvlInfo.Cost) {
      const currency = key as CurrencyName
      const needed = lvlInfo.Cost[currency]!
      if (Currencies[currency].Value.lessThan(needed)) lacking.push(currency)
    }

    if (lacking.length > 0) {
      const last = lacking.pop()
      const list = lacking.length > 0 ? `${lacking.join(', ')} and ${last}` : last
      return [false, `Not enough ${list}`]
    }

    for (const key in lvlInfo.Cost) {
      const currency = key as CurrencyName
      const needed = lvlInfo.Cost[currency]!
      setCurrency(currency, Currencies[currency].Value.minus(needed))
    }
  }

  setLevel(id, level + 1)

  return [true, 'Success']
}

function loadSavedUpgrades() {
  const savedUnparsed = localStorage.getItem('boughtUpgrades')
  if (savedUnparsed) {
    const saved: Record<string, number> = JSON.parse(savedUnparsed)

    for (const id in saved) {
      if (!Upgrades[id]) delete saved[id]
    }

    const sorted = Object.entries(saved).sort(
      ([a], [b]) => Upgrades[b].LoadPriority - Upgrades[a].LoadPriority
    )

    for (const [id, lvl] of sorted) {
      setLevel(id, lvl, true)
    }
  }
}

export {
  Upgrades, BoughtUpgrades,
  buyUpgrade, getLevel, setLevel,
  loadSavedUpgrades,
  type UpgradeItem, type UpgradeState
}