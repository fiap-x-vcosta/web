import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth } from './auth/RequireAuth'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { UploadPage } from './pages/UploadPage'
import { VideosPage } from './pages/VideosPage'
import { UploadNavigationGuard } from './upload/UploadNavigationGuard'
import { UploadQueueProvider } from './upload/UploadQueueContext'

function AuthedShell() {
  return (
    <UploadQueueProvider>
      <UploadNavigationGuard />
      <Layout />
    </UploadQueueProvider>
  )
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <AuthedShell />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'registro', element: <RegisterPage /> },
      {
        path: 'videos',
        element: (
          <RequireAuth>
            <VideosPage />
          </RequireAuth>
        ),
      },
      {
        path: 'upload',
        element: (
          <RequireAuth>
            <UploadPage />
          </RequireAuth>
        ),
      },
      { index: true, element: <Navigate to="/videos" replace /> },
      { path: '*', element: <Navigate to="/videos" replace /> },
    ],
  },
])

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
