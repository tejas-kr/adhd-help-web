import { Providers } from './app/providers'
import { Router } from './app/router'

export default function App() {
  return (
    <div className="app-viewport">
      <div className="app-frame">
        <Providers>
          <Router />
        </Providers>
      </div>
    </div>
  )
}
