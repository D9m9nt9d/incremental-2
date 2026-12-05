import { useState } from "react";
import { useGameState } from "../scripts/gameStates";
import { scrollables, setPin, type Pinned, type ScrollableName } from "../scripts/scrollables";

import pinIcon from '/src/assets/images/pin.svg'

function scrollTo(name: ScrollableName) {
  document.getElementById(name)?.scrollIntoView({
    behavior: 'smooth',
    block: 'center',
    inline: 'center',
  })
}

function Scrollables({ pinned, editing }: {
  pinned: Pinned
  editing: boolean
}) {
  const names = (Object.keys(pinned) as ScrollableName[])
    .filter((name) => editing || pinned[name])
    .sort((a, b) => scrollables[a].index - scrollables[b].index)

  if (names.length === 0) {
    return (
      <p className="px-2.5 py-2 text-xs text-zinc-500">
        Nothing is pinned...
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-0.5 overflow-y-auto p-0.5">
      {names.map((name) => {
        const info = scrollables[name]
        const isPinned = pinned[name]

        return (
          <li key={name}>
            <button
              className={`group flex items-center gap-2 w-full rounded-sm px-2.5 py-1.5 select-none
                cursor-pointer transition-all hover:bg-zinc-900/5 motion-reduce:transition-none
                ${editing && isPinned ? 'bg-zinc-900/5 duration-250' : 'duration-200'}`}
              onClick={editing ? () => setPin(name, !isPinned) : () => scrollTo(name)}
            >
              {editing && <img src={pinIcon} alt="" draggable="false"
                className={`size-4 object-contain transition duration-200 motion-reduce:transition-none
                  ${isPinned ? '-rotate-45 scale-110' : 'opacity-35 grayscale group-hover:opacity-70'}`}
              />}
              <span className={info.className}>{info.display}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function RightSide() {
  const pinned = useGameState('Pinned')
  const [editing, setEditing] = useState(false)

  if (Object.keys(pinned).length === 0) return null

  return (
    <div className='fixed right-1 top-1 z-5 flex flex-col
     max-h-[calc(100dvh-1.5rem)] min-w-40 gap-1 rounded-md bg-zinc-100 p-1 text-zinc-900'>
      <header className="flex items-center justify-between border-zinc-100 pb-1.5 pl-2">
        <h2 className="font-bold">Pinned</h2>
        <button onClick={() => setEditing(prev => !prev)}
          className="bg-zinc-200/60 hover:bg-zinc-200 border-zinc-200/80
            border-2 rounded-sm px-2.5 py-0.5 font-bold
            cursor-pointer transition-colors duration-100"
        >{editing ? 'Save' : 'Edit'}
        </button>
      </header>

      <Scrollables pinned={pinned} editing={editing} />
    </div>
  )
}

export default RightSide