import { Outlet, useParams, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import BottomNav from './bottom-nav'

export default function AlbumLayout() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const location = useLocation()

  // Extract the current sub-route (dashboard, checklist, etc.)
  const subRoute = location.pathname.split('/').pop() || 'dashboard'

  return (
    <div className="min-h-[100dvh] bg-transparent">
      <motion.div
        key={subRoute}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <Outlet />
      </motion.div>

      <BottomNav albumId={albumId} />
    </div>
  )
}
