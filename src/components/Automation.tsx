import { automations, setGameState, useGameState } from "../scripts/gameStates"
import { scrollTo } from "../scripts/utils"

import Upgrade from "./Upgrade"

function AutomationMachine() {
  const toRender: React.ReactNode[] = []

  const prev = useGameState('EnabledAutomations')

  for (const autoId in automations) {
    const info = automations[autoId]
    if (!info.unlocked) continue

    const enabled = prev[autoId]

    function onClick() {
      setGameState('EnabledAutomations', { ...prev, [autoId]: !enabled })
    }

    toRender.push(
      <button key={autoId} onClick={onClick}
        className="w-full py-2 px-3 flex flex-row justify-between
          bg-zinc-400 border-zinc-700 border-b-6 active:border-b-2 active:mt-1"
      >
        {info.name}
        <span>
          Status: <span className={`inline-block w-16 ${enabled ? 'text-green-900' : 'text-red-900'}`}>
            {enabled ? 'Enabled' : 'Disabled'}
          </span>
        </span>
      </button>
    )
  }

  return (
    <div id="AutomationMachine"className="w-100 p-4 flex flex-col gap-2 bg-zinc-500 border-4 border-zinc-800">
      <p className="px-3 py-1.5 bg-zinc-800 text-zinc-200 text-xl font-bold">AUTOMATIONS CONTROL PANEL</p>
      {toRender}
    </div>
  )
}

function Automation() {
  return (
    <div className="
      flex flex-col flex-wrap items-center
      min-w-400 px-55 py-8 z-2
      bg-zinc-200/80
      font-[Suwannaphum]
      ">
      <Upgrade id='#1-AUTO' size={6.5} height={8} style="a" className="mb-10"/>

      {useGameState('HasAM') && <AutomationMachine />}

      <button
        onClick={() => scrollTo('#1-AUTO')}
        className="top-2130 absolute h-10 w-42
          rounded-xs bg-zinc-600 text-white opacity-40 
          hover:bg-zinc-700 transition-colors cursor-pointer"
      >scroll to the top
      </button>
    </div>
  )
}

export default Automation