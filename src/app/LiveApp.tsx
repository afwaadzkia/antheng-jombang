import SiteApp from './SiteApp.tsx'
import { Board } from './site/ConditionsPanel.tsx'
import { useLiveBoard } from './site/use-live-board.ts'

export default function LiveApp() {
  const { board, error, refresh } = useLiveBoard()
  return <Board.Provider value={{ reports: board.reports, error, live: true, pending: !board.now && !error, refresh }}>
    <SiteApp />
  </Board.Provider>
}
