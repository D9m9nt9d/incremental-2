import Leftside from './components/Leftside.tsx'
import Middle from './components/Middle.tsx'
import RightSide from './components/Rightside.tsx'
import Notifications from './components/Notify.tsx';

function App() {
  return (
    <div>
      <Leftside />
      <Middle />
      <RightSide />
      <Notifications />
    </div>
  )
}

export default App