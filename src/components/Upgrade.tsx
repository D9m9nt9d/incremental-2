import { useState } from 'react'
import { confetti } from "@tsparticles/confetti";
import { type UpgradeState, buyUpgrade, getLevel, Upgrades } from '../scripts/upgrades.tsx'
import { Currencies, formatCurrency, type CurrencyName } from '../scripts/currencies'
import Currency from './Currency.tsx'
import { random, setConfettiContainer } from '../scripts/utils.ts';
import { notify } from './Notify.tsx';

function Upgrade({ id, className, style, size = 5, height }: {
  id: string, className?: string, style?: 's' | 'a', size?: number, height?: number
}) {
  if (!Upgrades[id]) {
    console.warn('Invalid upgrade id - ' + id)
    return
  }

  const [level, setLevel] = useState<UpgradeState>(getLevel(id))

  if (level === 'refresh') {
    setLevel(getLevel(id))
    return
  }

  const upgInfo = Upgrades[id]
  upgInfo.setState = setLevel

  const lvls = upgInfo.Levels
  let lvlInfo = lvls[level]

  const Maxed = !lvlInfo
  if (Maxed) lvlInfo = lvls[level - 1]

  const particleColors = ["#e7e9ec", "#d3d8e0", "#acb5c2"]

  let cost = null
  if (Maxed) {
    cost = ''
  } else if (lvlInfo.CostLabel) {
    cost = lvlInfo.CostLabel
  } else if (lvlInfo.Cost) {
    cost = []
    const divider = ', '
    const keys = Object.keys(lvlInfo.Cost) as CurrencyName[]
    const lastKey = keys[keys.length - 1]

    for (const key in lvlInfo.Cost) {
      const currency = key as CurrencyName
      const needed = lvlInfo.Cost[currency]!
      cost.push(
        <Currency key={currency} id={currency} 
          text={formatCurrency(needed) + (currency !== lastKey ? divider : '')} />
      )
      particleColors.push(Currencies[currency].ParticleColor)
    }
  }

  function doParticles(e: React.MouseEvent<HTMLDivElement>, amount: number) {
    let { clientX: x, clientY: y } = e;

    // keyboard clicks have no mouse position, use button center just in case
    if (e.type === 'click' && e.detail === 0) {
      const rect = e.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    confetti({
      position: {
        x: (x / window.innerWidth) * 100,
        y: (y / window.innerHeight) * 100,
      },
      spread: 360,
      count: amount,
      startVelocity: 10,
      gravity: 1,
      decay: 0.9,
      ticks: 60,
      scalar: 0.7,
      shapes: ["circle"],
      colors: particleColors,
      flat: true,
      disableForReducedMotion: false,
    }).then(container => setConfettiContainer(container));
  }

  function onClick(e: React.MouseEvent<HTMLDivElement>) {
    const [success, reason] = buyUpgrade(id)
    if (!success) notify(reason)
    doParticles(e, success ? 40 : random(3, 6))
  }

  function onRightClick(e: React.MouseEvent<HTMLDivElement>) {
    e.preventDefault()
    let i = 0
    while (buyUpgrade(id)[0]) i++
    doParticles(e, Math.min(random(3, 6) + i * 35, 250))
  }

  let prim, seco = null

  if (!style) {
    prim = 'bg-gray-200 border-3 border-gray-300 rounded-md'
    seco = 'bg-gray-300/50 scrollbar-thumb-gray-200 hover:scrollbar-thumb-gray-300'
  } else if (style === 's') {
    prim = 'bg-zinc-100 text-zinc-800 border-3 border-zinc-300 rounded-md'
    seco = 'bg-zinc-200/50 scrollbar-thumb-zinc-200 hover:scrollbar-thumb-zinc-300'
  } else if (style === 'a') {
    prim = 'bg-zinc-300 text-zinc-800 rounded-md border-3 border-zinc-400'
    seco = 'bg-zinc-200/50 scrollbar-thumb-zinc-200 hover:scrollbar-thumb-zinc-300'
  } else {
    console.warn('Invalid upgrade style - ' + style)
  }

  const width = 52 * size
  height = 15.6 * (height ?? size)

  return (
      <div id={id} className={`h-fit ${prim} ${(className ? className : '')}`}
        style={{ width: `${width}px` }}>
        <div className='py-1 px-2 flex flex-row justify-between'>
          <div className=''>{id}</div>
          <div className='p'>{upgInfo.Label}</div>
        </div>
        <div className={`text-center ${seco}
        overflow-y-auto scrollbar-thin scrollbar-gutter-both scrollbar-track-transparent
        transition-all transition-discrete duration-200 ease-in-out
        content-center-safe justify-center-safe whitespace-pre-wrap
        `} style={{ height: `${height}px` }}>
          {lvlInfo.Description || upgInfo.FallbackDescription}
        </div>
        <div id={id + 'btn'} className={'py-1 px-2 flex flex-row justify-between select-none ' + (Maxed ? '' : 'cursor-pointer')}
          onClick={onClick} onContextMenu={onRightClick}>
          <div className='flex flex-row flex-wrap'>{cost}</div>
          <div>{Maxed ? 'Maxed!' : `${level}/${lvls.length}`}</div>
        </div>
      </div>
    )
}

export default Upgrade