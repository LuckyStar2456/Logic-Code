import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import IDEPage from './pages/IDEPage'
import TUIPage from './pages/TUIPage'
import SettingsPage from './pages/SettingsPage'
import { GlobalStyles } from './styles/GlobalStyles'
import { useStore } from './store/useStore'

function App() {
  const projectPath = useStore((state) => state.projectPath)
  const setProjectPath = useStore((state) => state.setProjectPath)

  return (
    <>
      <GlobalStyles />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage onSelectProject={setProjectPath} />} />
          <Route path="/ide" element={<IDEPage projectPath={projectPath} />} />
          <Route path="/tui" element={<TUIPage projectPath={projectPath} />} />
          <Route path="/settings" element={<SettingsPage projectPath={projectPath} />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App
