import { useGameState } from "../scripts/gameStates"
import Upgrade from "./Upgrade"
import Row from "./Row"
import { scrollTo } from "../scripts/utils"

function Levels() {
  return (<div>

  </div>)
}

function ItemShop() {
  return (<div>

  </div>)
}

function Secondary() {
  const hasItemShop = useGameState('HasItemShop')
  const hasLevels = useGameState('HasLevels')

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
      <Row>
        {hasLevels && <Levels />}
        {hasItemShop && <ItemShop />}
      </Row>

      <button
        onClick={() => scrollTo('#4-XP')}
        className="mt-auto px-6 py-2 rounded-full bg-zinc-400 text-white opacity-50
          hover:bg-zinc-500 transition-colors cursor-pointer"
      >scroll to the top
      </button>
    </div>
  )
}

export default Secondary