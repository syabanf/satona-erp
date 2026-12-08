import { RouterProvider } from 'react-router/dom'
import { activeConfig } from '@/domain/config'
import { SessionProvider } from '@/presentation/hooks/SessionProvider'
import { ServicesContext } from '@/presentation/hooks/useServices'
import { ToastProvider } from '@/presentation/ui/Toast'
import { applyAccent } from '@/presentation/ui/accent'
import { services } from './container'
import { router } from './router'

applyAccent(activeConfig().org.accent)

export function App() {
  return (
    <ServicesContext.Provider value={services}>
      <SessionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </SessionProvider>
    </ServicesContext.Provider>
  )
}
