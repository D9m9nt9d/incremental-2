import { Decimal as D } from "decimal.js"
import { addBase, addCurrency, changeMulti, Currencies, setCurrency, type CurrencyName } from "./currencies.ts"
import type { ReactNode } from "react"
import Currency from "../components/Currency.tsx"
import Id from "../components/Id.tsx"
import { pinIfNotPinned } from "./scrollables.ts"
import { getGameState, setGameState } from "./gameStates.ts"

type Cost = Partial<Record<CurrencyName, D.Value>>
type Check = () => true | string
type OnBought = (loaded: boolean, level: number) => void
type UpgradeState = number | 'refresh'

interface UpgradeLevel {
  Description?: ReactNode
  OnBought: OnBought
  Cost?: Cost
  Check?: Check
  CostLabel?: ReactNode
}

type UpgradeItem = {
  Label: string
  Levels: UpgradeLevel[]
  Requirements: string[]
  Unlocks: string[]
  LoadPriority: number
  setState?: (level: UpgradeState) => void
  FallbackDescription?: ReactNode
}

function level({ Description, Cost, Check, CostLabel, OnBought }: {
  Description?: ReactNode
  Cost?: Cost
  Check?: Check
  CostLabel?: ReactNode
  OnBought: OnBought
}) {
  return {
    Description: Description,
    OnBought: OnBought,
    Cost: Cost,
    Check: Check,
    CostLabel: CostLabel
  } as UpgradeLevel
}

type PerLevel<T> = ((level: number) => T) | T[]

function atLevel<T>(source: PerLevel<T>, level: number): T {
  return typeof source === "function"
    ? source(level)
    : source[level - 1]
}

function levels(amount: number, { Description, Cost, Check, CostLabel, OnBought }: {
  Description?: PerLevel<ReactNode>
  Cost?: PerLevel<Cost>
  Check?: PerLevel<Check>
  CostLabel?: PerLevel<ReactNode>
  OnBought: PerLevel<OnBought>
}): UpgradeLevel[] {
  const sources = { Description, Cost, Check, CostLabel, OnBought }

  for (const [name, source] of Object.entries(sources)) {
    if (Array.isArray(source) && source.length !== amount) {
      throw new Error(`"${name}" has ${source.length} items, expected ${amount}`)
    }
  }

  const lvls = []

  for (let i = 1; i <= amount; i++) {
    lvls.push({
      OnBought: atLevel(OnBought, i),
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

const Upgrades: { [key: string]: UpgradeItem } = {
  '#1': {
    Label: 'The grand start',
    Levels: [
      level({
        Description: <>Start generating{cur('Money', '0.0001')} per second</>,
        CostLabel: 'Free!',
        OnBought: () => {
          addBase('Money', 0.0001)
          setInterval(() => addCurrency('Money'), 1000);
        },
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
      OnBought: (_) => (_, level) => addBase('Money', level / 10000)
    }),
    LoadPriority: 1,
    Requirements: ['#1'], Unlocks: [],
  },
  '#3': {
    Label: 'Repetition of repetition',
    Levels: [
      ...levels(3, {
        Description: (_) => <>Plus 5 levels to {id('#2')}.</>,
        Cost: (i) => { return { 'Money': (i * i * i * i * i / 1000) } },
        OnBought: (_) => (_) => {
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
              OnBought: (_) => (_, level) => addBase('Money', level / 10000)
            })
          ]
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
        OnBought: () => addBase('Money', 0.0089)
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
        OnBought: () => {
          pinIfNotPinned('MoneyBooster')
          setGameState('HasMBM', true)
          setInterval(() => {
            setGameState('BMBpercents',
              (prev: any) => Math.max(prev - getGameState('BMBminus'), 0))
          }, 100)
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
      OnBought: () => (_, level) =>
        setGameState('BMBminus', (prev: any) => prev - (level === 4 ? 0.25 : 0.23)),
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
        OnBought: () => {
          setInterval(() => {
            setGameState('BMBpercents',
              (prev: any) => Math.min(prev + 7, 100))
          }, 1000)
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
        OnBought: () => addBase('Money', 0.02)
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
        OnBought: () => addBase('Money', 0.02)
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
        OnBought: () => addBase('Money', 0.03)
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
        OnBought: () => {
          pinIfNotPinned('CrystalMine')
          setGameState('HasCM', true)
          setGameState('CSTiming', 5000)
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
      Cost: (i) => { return { 'Crystals': Math.round(i ** 1.6) } },
      OnBought: () => () => {
        setGameState('CSTiming', (prev: number) => prev - 250)
      }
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
      Cost: (i) => { return { 'Crystals': Math.round(i ** 1.3) } },
      OnBought: () => () => setGameState('CSMax', (prev: number) => prev + 1)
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
        { 'Crystals': 10 },
        { 'Crystals': 1000 },
      ],
      OnBought: () => () => setGameState('CSAmount', (prev: number) => prev + 1)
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
      OnBought: () => () => addBase('Money', 0.05)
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
          'Money': Math.round(10 * i ** 1.7),
          'Crystals': Math.round(10 * i ** 1.4),
        }
      },
      OnBought: () => (_, i) => setGameState('PerCrystal', (prev: number) => prev + i / 10)
    }),
    LoadPriority: 1,
    Requirements: ['#15'], Unlocks: [],
  },
  '#1-XP': {
    Label: 'XP gathering',
    Levels: [level({
      Description: <>Start generating{cur('XP', '0.00001')} per second. This will come in handy later.</>,
      Cost: {
        'Money': Math.round(10),
        'Crystals': Math.round(10),
      },
      OnBought: () => {
        addBase('XP', 0.00001)
        setInterval(() => addCurrency('XP'), 1000);
      },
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
      OnBought: () => (_, i) => {
        if (i < 3) addBase('Money', 0.1)
        else if (i < 5) addBase('Money', 0.15)
        else addBase('Money', 0.3)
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
          'Money': Math.round(20 * i ** 1.3),
        }
      },
      OnBought: () => () => setGameState('PerCrystal', (prev: number) => prev + 0.25)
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
        () => setGameState('PerCrystal', (prev: number) => prev + 0.4),
        () => setGameState('PerCrystal', (prev: number) => prev + 0.6),
      ]
    }),
    LoadPriority: 1,
    Requirements: ['#18'], Unlocks: [],
  },


  '#20A': {
    Label: 'Active',
    Levels: [level({
      Description: <>{cur('Crystals', '2x')} gain, 100x {id('#20B', "#20B's")}, {id('#20B', "#22B's")} price</>,
      Cost: {
        'Money': 100,
        'Crystals': 100,
      },
      OnBought: () => {
        multUpgLvl('#20B', 100, 1)

        changeMulti('Crystals', 'active', 2)
      }
    })],
    LoadPriority: 1,
    Requirements: ['#19'], Unlocks: [],
  },
  '#20B': {
    Label: 'Passive',
    Levels: [level({
      Description: <>Start generating{cur('Crystals', '0.1')} per second, but 100x {id('#20A', "#20A's")} price</>,
      Cost: {
        'Money': 100,
        'Crystals': 100,
      },
      OnBought: () => {
        multUpgLvl('#20A', 100, 1)

        addBase('Crystals', 0.1)
        setInterval(() => addCurrency('Crystals'), 1000);
      }
    })],
    LoadPriority: 1,
    Requirements: ['#19'], Unlocks: [],
  },
  '#21': {
    Label: 'Snake',
    Levels: [level({
      Description: <>Unlock the snake minigame that lets you earn apples that boost your crystals</>,
      Cost: {
        'Money': 100,
        'Crystals': 100,
      },
      OnBought: () => {
        multUpgLvl('#20A', 100, 1)

        addBase('Crystals', 0.1)
        setInterval(() => addCurrency('Crystals'), 1000);
      }
    })],
    LoadPriority: 1,
    Requirements: ['#19'], Unlocks: [],
  },
  '#22A': {
    Label: 'Snake',
    Levels: [level({
      Description: <>Apples boost crystals earned</>,
      Cost: {
        'Money': 100,
        'Crystals': 100,
      },
      OnBought: () => {
        multUpgLvl('#20A', 100, 1)

        addBase('Crystals', 0.1)
        setInterval(() => addCurrency('Crystals'), 1000);
      }
    })],
    LoadPriority: 1,
    Requirements: ['#19'], Unlocks: [],
  },
  '#22B': {
    Label: 'Snake',
    Levels: [level({
      Description: <>Apples boost passive crystal generation</>,
      Cost: {
        'Money': 100,
        'Crystals': 100,
      },
      OnBought: () => {
        multUpgLvl('#20A', 100, 1)

        addBase('Crystals', 0.1)
        setInterval(() => addCurrency('Crystals'), 1000);
      }
    })],
    LoadPriority: 1,
    Requirements: ['#19'], Unlocks: [],
  },
}

function fromTo(from: any, to: any) {
  return (<>{from} -&gt; {to}</>)
}

function cur(currency: CurrencyName, text?: string) {
  return (<>&#8201;<Currency id={currency} text={text} /></>)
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

function buyUpgrade(id: string) {
  const upgInfo = Upgrades[id]
  let level = getLevel(id)

  const lvls = upgInfo.Levels
  const lvlInfo = lvls[level]

  const Maxed = !lvlInfo
  if (Maxed) return [false, 'Upgrade is at max level']

  let missingId: string | false = false
  upgInfo.Requirements.forEach(otherId => {
    if (!missingId && getLevel(otherId) === 0) missingId = otherId
  })
  if (missingId) return [false, `Missing upgrade ${missingId}`]

  if (lvlInfo.Check) {
    const reason = lvlInfo.Check()
    if (reason != true) return [false, reason]
  }

  if (lvlInfo.Cost) {
    for (const key in lvlInfo.Cost) {
      const currency = key as CurrencyName
      const needed = lvlInfo.Cost[currency]!
      if (Currencies[currency].Value.lessThan(needed)) return [false, `Not enough ${currency}`]
    }

    for (const key in lvlInfo.Cost) {
      const currency = key as CurrencyName
      const needed = lvlInfo.Cost[currency]!
      setCurrency(currency, Currencies[currency].Value.minus(needed))
    }
  }

  level += 1
  BoughtUpgrades[id] = level
  localStorage.setItem('boughtUpgrades', JSON.stringify(BoughtUpgrades))
  upgInfo.setState?.(level)
  try { lvlInfo.OnBought(false, level) }
  catch (e) {
    console.warn(`buyUpgrade - id: ${id}, lvl: ${level}, error: See below`)
    console.error(e)
  }

  return [true, 'Success']
}

function loadUpgrade(id: string, level: number) {
  const upgInfo = Upgrades[id]
  const lvls = upgInfo.Levels

  // console.log(id, level)
  // console.log(upgInfo)
  // console.log(lvls)

  for (let i = 0; i <= level - 1; i++) {
    // console.log(i)
    try { lvls[i].OnBought(true, i + 1) }
    catch (e) {
      console.warn(`loadUpgrade - id: ${id}, lvl: ${level}, error: See below`)
      console.error(e)

      if (!lvls[i]) {
        console.warn('Clearing local storage because:')
        console.warn(`Non existent level: ${i} in upgrade: ${id}`)
        localStorage.clear()
      }
    }
  }

  upgInfo.setState?.(level)
}

function loadSavedUpgrades() {
  const savedUnparsed = localStorage.getItem('boughtUpgrades')
  if (savedUnparsed) {
    const saved = JSON.parse(savedUnparsed)
    for (const id in saved) {
      if (!Upgrades[id]) {
        console.warn('Clearing local storage because:')
        console.warn(`Non existent upgrade: ${id}`)
        localStorage.clear()
        continue
      }
      BoughtUpgrades[id] = saved[id]
    }
  }

  const sorted = Object.entries(BoughtUpgrades).sort(
    ([a], [b]) => Upgrades[b].LoadPriority - Upgrades[a].LoadPriority
  )

  for (const [id, lvl] of sorted) {
    loadUpgrade(id, lvl)
  }
}

export {
  Upgrades, BoughtUpgrades,
  buyUpgrade, loadUpgrade, getLevel,
  loadSavedUpgrades,
  type UpgradeItem, type UpgradeState
}