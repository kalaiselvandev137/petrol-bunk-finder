
import { Toaster } from 'react-hot-toast'
import AppRouter from './Router/AppRouter'
import { ThemeProvider } from './shared/context/ThemeContext'

function App() {


  return (
    <ThemeProvider>
     <AppRouter/>
     <Toaster position="top-right" reverseOrder={false} toastOptions={{ style: { background: 'var(--surface)', color: 'var(--text)' } }} />
    </ThemeProvider>
  )
}

export default App


