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
    .sort((a, b) => scrollables[a].index - scrollables[b].index)

  const anyVisible = editing || names.some((name) => pinned[name])

  return (
    <>
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none
          ${anyVisible ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <p className="px-2.5 pt-3 pb-1 text-xs text-zinc-500">
            Nothing is pinned...
          </p>
        </div>
      </div>

      <ul className="flex flex-col p-0.5 overflow-y-auto
        scrollbar-track-transparent scrollbar-thumb-neutral-500">
        {names.map((name) => {
          const info = scrollables[name]
          const isPinned = pinned[name]
          const shown = editing || isPinned

          return (
            <li key={name}
              className={`grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none
                ${shown ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}
            >
              <div className={`min-h-0 overflow-hidden ${shown ? 'py-px' : ''}`}>
                <button
                  disabled={!shown}
                  className={`group flex items-center w-full rounded-sm px-2.5 py-1.5 select-none
                    cursor-pointer transition-colors hover:bg-zinc-900/5 motion-reduce:transition-none
                    ${editing && isPinned ? 'bg-zinc-900/5 duration-250' : 'duration-200'}`}
                  onClick={editing ? () => setPin(name, !isPinned) : () => scrollTo(name)}
                >
                  <img
                    src={pinIcon} alt="" draggable="false"
                    className={`object-contain transition-[width,height,opacity,rotate,scale,filter,margin-right] duration-200 motion-reduce:transition-none
                      ${editing ? 'size-4 mr-2' : 'size-0 mr-0'}
                      ${isPinned ? '-rotate-45 scale-110' : 'grayscale'}
                      ${!editing
                        ? 'opacity-0'
                        : isPinned
                          ? 'opacity-100'
                          : 'opacity-35 group-hover:opacity-70'}`}
                  />
                  <span className={info.className}>{info.display}</span>
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function RightSide() {
  const pinned = useGameState('Pinned')
  const [editing, setEditing] = useState(false)

  if (Object.keys(pinned).length === 0) return null

  return (
    <div className={`fixed right-1 top-1 z-5 max-h-[calc(100dvh-0.55rem)] 
      transition-[min-width] duration-200 ease-in-out ${editing ? 'min-w-46' : 'min-w-40'}
      flex flex-col gap-0.2 rounded-md bg-zinc-100 text-zinc-900 p-1`}>
      <header className="flex items-center justify-between border-zinc-100 pl-2">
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