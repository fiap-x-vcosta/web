import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth } from './auth/RequireAuth'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { UploadPage } from './pages/UploadPage'
import { VideosPage } from './pages/VideosPage'
import { UploadQueueProvider } from './upload/UploadQueueContext'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <UploadQueueProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/registro" element={<RegisterPage />} />
              <Route
                path="/videos"
                element={
                  <RequireAuth>
                    <VideosPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/upload"
                element={
                  <RequireAuth>
                    <UploadPage />
                  </RequireAuth>
                }
              />
              <Route path="/" element={<Navigate to="/videos" replace />} />
              <Route path="*" element={<Navigate to="/videos" replace />} />
            </Route>
          </Routes>
        </UploadQueueProvider>
      </BrowserRouter>
    </AuthProvider>
  )
}
