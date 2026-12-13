import Currency from "./Currency.tsx"
import Upgrade from "./Upgrade.tsx"
import Row from "./Row.tsx"
import Bar from "./Bar.tsx"

import { removeFromArray, scrollTo } from "../scripts/utils.ts"
import { getGameState, setGameState, useGameState } from "../scripts/gameStates.tsx"
import { addCurrencyCustom, Currencies, formatCurrency } from "../scripts/currencies.ts"

import crystalsIcon from '/src/assets/images/crystal.svg'
import crystalsCave from '/src/assets/images/crystalcave.webp'

import { Decimal as D } from "decimal.js"
import { notify } from "./Notify.tsx"
import { useEffect } from "react"

function MoneyBoostingMachine() {
  const percentage = useGameState('BMBpercents')
  const multiplier = useGameState('BMBmulti')

  function onClick() {
    setGameState('BMBpercents', (prev: any) => Math.min(prev + 7, 100))
  }

  return (
    <div id="MoneyBooster" className="w-72 flex flex-col gap-3 p-4 border-3
    border-gray-300 bg-gray-200 font-medium">
      <div className="flex items-end justify-between">
        <span className="text-xl">Money boost:</span>
        <span className="text-2xl tabular-nums">
          {multiplier.toFixed(2)}x
        </span>
      </div>

      <Bar percent={percentage} class1="bg-lime-400" class2="bg-green-400" />

      <button
        onClick={onClick}
        className="select-none border-3 border-gray-400 bg-gray-200 py-2 font-semibold
        hover:bg-gray-300 active:translate-y-[1px]">
        Click to boost
      </button>
    </div>
  )
}

function CrystalMine() {
  const crystals: crystal[] = useGameState('Crystals')

  type crystal = {
    x: number,
    y: number,
    rotate: number,
    bright: number,
    hue: number,
    size: number
  }

  function onHover(index: number) {
    addCurrencyCustom('Crystals', getGameState('PerCrystal'))
    setGameState('Crystals', (prev: any) => removeFromArray(prev, index))
  }

  return (
    <div id="CrystalMine" className="w-140 h-100 mt-20 mb-5 relative flex flex-wrap place-content-center">
      <img draggable='false' src={crystalsCave} className="w-180 max-w-max h-140 mr-5 mt-2" />
      {crystals.map((info, index) => {
        return (
          <img key={index} src={crystalsIcon} className="w-10 h-10 absolute p-1"
            style={{
              left: `${info.x}%`, top: `${info.y}%`,
              transform: `translate(-50%, -50%) rotate(${info.rotate}deg) scale(${info.size})`,
              filter: `brightness(${info.bright}%) hue-rotate(${info.hue}deg)`
            }}
            onMouseOver={() => onHover(index)}
          />
        )
      })}
    </div>
  )
}

function CrystalBurner() {
  const percentage = useGameState('CBpercents')
  const cost: D.Instance = useGameState('CBCost')

  function onClick() {
    if (percentage > 99) return
    if (Currencies.Crystals.Value.lessThan(100)) {
      notify('Not enough Crystals');
      return;
    }
    addCurrencyCustom('Crystals', cost.negated(), D(1), false)
    setGameState('CBpercents', (prev: any) => Math.min(prev + getGameState('CBPlus'), 100))
  }

  const moneyMulti = useGameState('CBMoneyMulti')
  const crystalsMulti = useGameState('CBCrystalsMulti')

  return (
    <div id="CrystalBurner" className="w-90 flex flex-col p-4 border-3
    border-gray-300 bg-gray-200 font-medium">
      <span className='text-lg'>Boosts:</span>
      <div className="grid grid-cols-3 place-items-center tabular-nums gap-x-2 mb-2">
        <Currency id="Money" text={`${moneyMulti.toFixed(2)}x`} size={5.8} />
        {crystalsMulti === 0 ? null : <Currency id="Crystals" text={`${crystalsMulti.toFixed(2)}x`} size={5.8} />}
      </div>

      <Bar percent={percentage} class1="bg-purple-400" class2="bg-purple-500" />

      <button
        onClick={onClick}
        className="mt-3 flex flex-row place-content-center select-none
        border-3 border-gray-400 bg-gray-200 py-2 
        hover:bg-gray-300 active:translate-y-[1px]">
        Burn <Currency id='Crystals' text={formatCurrency(cost)} />
      </button>
    </div>
  )
}

function Basic() {
  useEffect(() => {
    if (sessionStorage.getItem("visited")) return;
    sessionStorage.setItem("visited", "true");
    scrollTo('#1')
  }, [])

  return (
    <div className="
      flex flex-col flex-wrap items-center
      px-55 py-6 z-2
      font-[montserrat]
      ">
      <Upgrade id='#1' />
      <Upgrade className="mt-12 mr-24" id='#2' />
      <Row className="mt-12">
        <Upgrade className="mr-3" id='#3' />
        <Upgrade className="ml-12" id='#4' />
      </Row>
      <Row className="mt-12">
        <Upgrade className="mt-2 mr-12" id='#5' />
        {useGameState('HasMBM') && <MoneyBoostingMachine />}
      </Row>
      <Row className="mt-15">
        <Upgrade className="" id='#6' />
        <Upgrade className="mx-5" id='#7' />
        <Upgrade className="" id='#8' />
      </Row>
      <Upgrade className="mt-12 ml-80" id='#9' />
      <Upgrade className="mt-12 ml-30" id='#10' />
      <Upgrade className="mt-15" id="#11" />
      {useGameState('HasCM') && <CrystalMine />}
      <Upgrade className="mt-15" id="#12" />
      <Row className="mt-15">
        <Upgrade className="" id='#13' />
        <Upgrade className="mx-5" id='#14' />
      </Row>
      <Upgrade className="mt-15 ml-20" id='#15' />
      <Row className="mt-10">
        <Upgrade className="mr-20" id='#1-XP' />
        <Upgrade className="mr-30 mt-5" id='#16' />
      </Row>
      <Row className="mt-14">
        <Upgrade className="ml-20" id='#17' />
        <Upgrade className="mt-1 ml-20" id='#18' />
      </Row>
      <Upgrade className="mt-15" id='#19' />
      <Row className="mt-15">
        <Upgrade className="mr-5" id='#20A' />
        <Upgrade className="ml-5" id='#20B' />
      </Row>
      <Row className="mt-15">
        <Upgrade className="mr-5" id='#21A' />
        <Upgrade className="ml-5" id='#21B' />
      </Row>
      <Row className="mt-15">
        <Upgrade className="mr-5" id='#22A' />
        <Upgrade className="ml-5" id='#22B' />
      </Row>
      <Upgrade className="mt-15 ml-5" id='#23' />
      <Row className="mt-10 items-center">
        <Upgrade className="ml-30 mr-10" id='#24' />
        {useGameState('HasCB') && <CrystalBurner />}
      </Row>
      <Row className="mt-15">
        <Upgrade className="mt-2" id='#32' />
        <Upgrade className="ml-12" id='#25' />
        <Upgrade className="ml-8" id='#26' />
      </Row>
      <Row className="mt-15">
        <Upgrade className="mt-2" id='#33' />
        <Upgrade className="ml-12" id='#27' />
        <Upgrade className="ml-8" id='#28' />
      </Row>
      <Row className="mt-15">
        <Upgrade className="mt-2" id='#34' />
        <Upgrade className="ml-12" id='#29' />
        <Upgrade className="ml-8" id='#30' />
      </Row>
      <Row className="mt-15">
        <Upgrade className="mt-4 mr-20" id='#2-XP' />
        <Upgrade className="mt-2 mr-20" id='#35' />
        <Upgrade className="mr-20" id='#31' />
      </Row>
      <Row className="mt-13">
        <Upgrade className="mt-2 mr-15" id='#37A' />
        <Upgrade className="mr-15" id='#37' />
        <Upgrade id='#36' />
      </Row>
      <Upgrade className="mt-10 ml-50" id='#38' />
      <Upgrade className="mt-10 mr-50" id='#39' />
      <Upgrade className="mt-10 ml-50" id='#40' />
      <Upgrade className="mt-10 mr-50" id='#41' />
      <Upgrade className="mt-10 ml-50" id='#42' />
      <Upgrade className="mt-10 mr-50" id='#43' />
      <Upgrade className="mt-10 ml-50" id='#44' />
      <Upgrade className="mt-10 mr-50" id='#45' />
      <Upgrade className="mt-10 ml-50" id='#46' />
      <Upgrade className="mt-10 mr-50" id='#47' />
      <Upgrade className="mt-10 ml-50" id='#48' />
      <Upgrade className="mt-15" id='#49' />
      <Row className="items-center">
        <Upgrade className="mt-15 ml-50" id='#50' size={7} height={10} />
        <Upgrade className="mt-15 ml-15" id='#51' />
      </Row>
      <Row className="items-center mt-15 gap-15">
        <Upgrade className="ml-10" id='#52' />
        <Upgrade id='#53' />
        <Upgrade id='#54' />
      </Row>
      <Row className="items-center mt-15 gap-15">
        <Upgrade id='#55' />
        <Upgrade id='#56' />
        <Upgrade id='#6-XP' />
      </Row>
      <Upgrade className="mt-15 mr-10" id="#57" />
    </div>
  )
}

export default Basic