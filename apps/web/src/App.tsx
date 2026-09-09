import { BrowserRouter, Routes, Route, useLocation, useParams } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import AlbumLayout from './components/album-layout'
import { lazy, Suspense, useEffect } from 'react'
import LoadingSpinner from './components/ui/loading-spinner'
import AnimatedBackground from './components/ui/animated-background'
import { loadTikTokPixel, persistAttribution } from './lib/tracking'

const LoginPage = lazy(() => import('./routes/login'))
const RegisterPage = lazy(() => import('./routes/register'))
const PremiumPage = lazy(() => import('./routes/premium'))
const LandingPage = lazy(() => import('./routes/landing'))
const TermsPage = lazy(() => import('./routes/terms'))
const PrivacyPage = lazy(() => import('./routes/privacy'))
const HelpPage = lazy(() => import('./routes/help'))
const ContactPage = lazy(() => import('./routes/contact'))
const SettingsPage = lazy(() => import('./routes/settings'))
const AdminPage = lazy(() => import('./routes/admin'))
const AlbumsListPage = lazy(() => import('./routes/albums/list'))
const CreateAlbumPage = lazy(() => import('./routes/albums/create'))
const JoinAlbumPage = lazy(() => import('./routes/albums/join'))
const AlbumMembersPage = lazy(() => import('./routes/albums/members'))
const ChecklistPage = lazy(() => import('./routes/checklist'))
const OwnedPage = lazy(() => import('./routes/owned'))
const MissingPage = lazy(() => import('./routes/missing'))
const DuplicatesPage = lazy(() => import('./routes/duplicates'))
const DashboardPage = lazy(() => import('./routes/dashboard'))
const HistoryPage = lazy(() => import('./routes/history'))
const SectionsPage = lazy(() => import('./routes/sections'))
const NotFoundPage = lazy(() => import('./routes/not-found'))
const CommandPalette = lazy(() => import('./components/command-palette'))

function CommandPaletteWrapper() {
  const { id } = useParams<{ id: string }>()
  const albumId = id ? Number(id) : undefined
  return <CommandPalette albumId={albumId} />
}

function TrackingBootstrap() {
  const location = useLocation()

  useEffect(() => {
    loadTikTokPixel()
  }, [])

  useEffect(() => {
    persistAttribution(location.search)
  }, [location.search])

  return null
}

function App() {
  return (
    <>
      <AnimatedBackground />
      <BrowserRouter>
        <TrackingBootstrap />
        <AuthProvider>
          <Suspense
            fallback={
              <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--bg-base)]">
                <LoadingSpinner label="Carregando..." />
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<AlbumsListPage />} />
              <Route path="/landing" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/premium" element={<PremiumPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/albums/create" element={<CreateAlbumPage />} />
              <Route path="/albums/join" element={<JoinAlbumPage />} />
              <Route path="/albums/:id" element={<AlbumLayout />}>
                <Route path="members" element={<AlbumMembersPage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="checklist" element={<ChecklistPage />} />
                <Route path="owned" element={<OwnedPage />} />
                <Route path="missing" element={<MissingPage />} />
                <Route path="duplicates" element={<DuplicatesPage />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="sections" element={<SectionsPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
          <Suspense fallback={null}>
            <CommandPaletteWrapper />
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </>
  )
}

export default App
