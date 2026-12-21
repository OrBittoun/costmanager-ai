import Dashboard from '../mui-dashboard-template/Dashboard.jsx'
import LanguageProvider from './LanguageProvider';

function App() {
  return (
    <LanguageProvider>
      <Dashboard />
    </LanguageProvider>
  )
}

export default App
