import { getGameState, setGameState } from "./gameStates.tsx";

type ScrollableName = keyof typeof scrollables;
type ScrollableItem = {
  className: string
  display: string
  index: number
}

type Pinned = Partial<Record<ScrollableName, boolean>>

const scrollables = {
  MoneyBooster: {
    className: 'text-green-600 font-[Comic_Neue]',
    display: 'Money booster',
    index: 0,
  },
  CrystalMine: {
    className: 'font-[Jost] text-violet-500',
    display: 'Crystal mine',
    index: 1,
  },
  CrystalBurner: {
    className: 'font-[Jost] text-purple-600',
    display: 'Crystal burner',
    index: 2,
  },
  XPLevels: {
    className: 'font-[Tektur] text-blue-800',
    display: 'Levels',
    index: 3,
  },
  AutomationMachine: {
    className: 'font-[Suwannaphum] text-zinc-700',
    display: 'Automations',
    index: 5,
  },
} satisfies Record<string, ScrollableItem>;

function pinIfNotPinned(name: ScrollableName) {
  const pinned: Pinned = getGameState('Pinned')

  const wasntPinned = pinned[name] === undefined
  if (wasntPinned) setPin(name, true)
}

function deletePin(name: ScrollableName) {
  const pinned: Pinned = getGameState('Pinned')

  delete pinned[name]
  localStorage.setItem('pinned', JSON.stringify(pinned))
  setGameState('Pinned', { ...pinned })
}

function setPin(name: ScrollableName, value: boolean) {
  const pinned: Pinned = getGameState('Pinned')

  if (!scrollables[name]) {
    deletePin(name)
    return
  }

  pinned[name] = value
  localStorage.setItem('pinned', JSON.stringify(pinned))
  setGameState('Pinned', { ...pinned })
  
  if (value) console.log(name, 'was pinned')
  else console.log(name, 'was unpinned')
}

function loadSavedPins() {
  const savedUnparsed = localStorage.getItem('pinned')
  if (savedUnparsed) {
    const saved = JSON.parse(savedUnparsed)
    for (const id in saved) {
      setPin(id as ScrollableName, saved[id])
    }
  }
}

export {
  scrollables,
  pinIfNotPinned, setPin, deletePin,
  loadSavedPins,
  type Pinned, 
  type ScrollableName,
  type ScrollableItem,
}