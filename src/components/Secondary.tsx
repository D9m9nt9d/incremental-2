import { levels, setGameState, useGameState } from "../scripts/gameStates"
import { addCurrencyCustom, Currencies } from "../scripts/currencies"
import { scrollTo } from "../scripts/utils"
import Upgrade from "./Upgrade"
import Row from "./Row"
import Currency from "./Currency"
import { notify } from "./Notify"
import { Decimal as D } from "decimal.js"

function Levels() {
  const level = useGameState('XPLevel')

  const step = 100
  const levelsPerStep = 10

  const cost = Math.ceil((level+1)/levelsPerStep)*step

  function onClick() {
    if (Currencies.XP.Value.lt(cost)) {
      notify('Not enough XP')
      return
    }
    addCurrencyCustom('XP', D(-cost), D(1), false)
    setGameState('XPLevel', (prev: number) => prev + 1)
  }

  return (<div id="XPLevels" className="p-3 bg-zinc-100 border-3 border-zinc-300">
    <div className="flex flex-col gap-2">
      <Row className="w-full justify-between items-baseline
        bg-gray-200 py-1 px-3">
        <p className="text-xl">Current level:</p>
        <p className="text-2xl mr-1 tabular-nums">{level}</p>
      </Row>
      <button className="w-full flex flex-row gap-1 justify-center select-none
        border-3 border-gray-300 bg-gray-200 py-2 px-4 font-semibold
        hover:bg-gray-300 active:translate-y-px"
        onClick={onClick} 
      >Level up for<Currency id="XP" text={cost.toFixed()} />
      </button>
    </div>

    <div className="bg-gray-200 w-70 mt-2">
      <p className="text-lg text-center">Milestones</p>
      <div className="h-30 overflow-y-auto scrollbar-thin scrollbar-gutter-both flex flex-col
        scrollbar-track-transparent scrollbar-thumb-zinc-300/50 hover:scrollbar-thumb-zinc-300
      ">
        {levels.map((lvl, index) => {
          return (
            <span key={index} className={"whitespace-pre " + (level < lvl.lvl ? 'opacity-50' : '')}>
              Level <span className="tabular-nums tracking-tighter">{lvl.lvl}</span> -{lvl.component}
            </span>
          )
        })}
      </div>
    </div>
  </div>)
}

function ItemShop() {
  return (<div>

  </div>)
}

function Secondary() {
  const hasItemShop = useGameState('HasItemShop')
  const hasLevels = useGameState('HasXPLevels')

  return (
    <div className="
      flex flex-col flex-wrap items-center
      min-w-400 px-55 py-8 z-2
      bg-sky-100/20
      font-[montserrat]
      ">
      <Row className="gap-10 mt-10">
        <Upgrade style='s' id="#3-XP" />
        <Upgrade style='s' id="#4-XP" />
        <Upgrade style='s' id="#5-XP" />
      </Row>
      <Row className="mt-10">
        {hasLevels && <Levels />}
        {hasItemShop && <ItemShop />}
      </Row>

      <button
        onClick={() => scrollTo('#4-XP')}
        className="top-1962 absolute h-10 w-42
          rounded-full bg-zinc-400 text-white opacity-50 
          hover:bg-zinc-500 transition-colors cursor-pointer"
      >scroll to the top
      </button>
    </div>
  )
}

export default Secondary