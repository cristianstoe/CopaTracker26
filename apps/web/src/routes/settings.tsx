import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Lock,
  Trash,
  Warning,
  Check,
  X,
  Eye,
  EyeSlash,
} from '@phosphor-icons/react'
import { useAuth } from '../contexts/AuthContext'
import { authClient } from '../lib/auth-client'
import Toast from '../components/ui/toast'
import UserAvatar from '../components/ui/user-avatar'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const { user, loading, logout, refreshUser } = useAuth()
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)

  // Profile edit
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  // Password change
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)

  // Delete account
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [showDeletePassword, setShowDeletePassword] = useState(false)
  const [deleteStep, setDeleteStep] = useState(0)

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center" style={{ backgroundColor: 'var(--bg-base)' }}>
        <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    navigate('/login')
    return null
  }

  const handleUpdateProfile = async () => {
    if (!name.trim() && !email.trim()) return
    setSaving(true)
    try {
      const updates: { name?: string; email?: string } = {}
      if (name.trim() && name.trim() !== user.name) updates.name = name.trim()
      if (email.trim() && email.trim() !== user.email) updates.email = email.trim()

      if (Object.keys(updates).length === 0) {
        setToast('Nenhuma alteração detectada')
        setTimeout(() => setToast(''), 2000)
        setSaving(false)
        return
      }

      const result = await authClient.updateUser(updates)
      if (result.error) throw new Error(result.error.message)
      await refreshUser()
      setToast('Perfil atualizado com sucesso')
      setName('')
      setEmail('')
    } catch (err: any) {
      setToast(err.message || 'Erro ao atualizar perfil')
    } finally {
      setSaving(false)
      setTimeout(() => setToast(''), 3000)
    }
  }

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      setToast('As senhas não coincidem')
      setTimeout(() => setToast(''), 3000)
      return
    }
    if (newPassword.length < 6) {
      setToast('A nova senha deve ter pelo menos 6 caracteres')
      setTimeout(() => setToast(''), 3000)
      return
    }

    setSaving(true)
    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      })
      if (result.error) throw new Error(result.error.message)
      setToast('Senha alterada com sucesso')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowPasswordForm(false)
    } catch (err: any) {
      setToast(err.message || 'Erro ao alterar senha')
    } finally {
      setSaving(false)
      setTimeout(() => setToast(''), 3000)
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteStep === 0) {
      setDeleteStep(1)
      return
    }

    setSaving(true)
    try {
      const result = await authClient.deleteUser({
        password: deletePassword,
        callbackURL: '/landing',
      })
      if (result.error) throw new Error(result.error.message)
      // logout and redirect
      await logout()
      navigate('/landing')
    } catch (err: any) {
      setToast(err.message || 'Erro ao excluir conta')
      setSaving(false)
      setTimeout(() => setToast(''), 3000)
    }
  }

  return (
    <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: 'var(--bg-base)' }}>
      <div className="max-w-2xl mx-auto px-4 pt-5 pb-5">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="flex items-center gap-3 mb-8"
        >
          <button
            onClick={() => navigate(-1)}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
            style={{
              backgroundColor: 'var(--bg-raised)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-muted)',
            }}
          >
            <ArrowLeft size={16} />
          </button>
          <h1
            className="text-xl font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
          >
            Configurações
          </h1>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          {/* Profile Section */}
          <section className="glass-card rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-4">
              <UserAvatar
                name={user.name}
                image={user.image}
                className="w-14 h-14 text-sm font-bold"
                style={{ backgroundColor: 'var(--accent-primary-dim)', color: 'var(--accent-primary)', border: '2px solid var(--accent-primary-dim)' }}
              />
              <div>
                <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                  {user.name}
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {user.email}
                </p>
                {user.isAdmin && (
                  <span
                    className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                    style={{ backgroundColor: 'var(--accent-warm-dim)', color: 'var(--accent-warm)' }}
                  >
                    Admin
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Nome
                </label>
                <input
                  type="text"
                  value={name}
                  placeholder={user.name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg text-sm transition-colors outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    border: '1px solid var(--border-default)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-body)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  placeholder={user.email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg text-sm transition-colors outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                  style={{
                    backgroundColor: 'var(--bg-raised)',
                    border: '1px solid var(--border-default)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-body)',
                  }}
                />
              </div>

              <button
                onClick={handleUpdateProfile}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--text-inverse)',
                }}
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Check size={16} weight="bold" />
                )}
                Salvar alterações
              </button>
            </div>
          </section>

          {/* Password Section */}
          <section className="glass-card rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-warm-dim)', color: 'var(--accent-warm)' }}
              >
                <Lock size={20} weight="fill" />
              </div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                Senha
              </h2>
            </div>

            {!showPasswordForm ? (
              <button
                onClick={() => setShowPasswordForm(true)}
                className="w-full px-4 py-3 rounded-lg text-sm font-medium transition-colors text-left"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              >
                Alterar senha
              </button>
            ) : (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                className="space-y-4"
              >
                <div className="relative">
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Senha atual
                  </label>
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-4 py-3 pr-10 rounded-lg text-sm transition-colors outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      border: '1px solid var(--border-default)',
                      color: 'var(--text-primary)',
                      fontFamily: 'var(--font-body)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3 top-[26px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {showCurrent ? <EyeSlash size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <div className="relative">
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Nova senha
                  </label>
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-3 pr-10 rounded-lg text-sm transition-colors outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      border: '1px solid var(--border-default)',
                      color: 'var(--text-primary)',
                      fontFamily: 'var(--font-body)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-[26px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {showNew ? <EyeSlash size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Confirmar nova senha
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg text-sm transition-colors outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      border: '1px solid var(--border-default)',
                      color: 'var(--text-primary)',
                      fontFamily: 'var(--font-body)',
                    }}
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowPasswordForm(false)}
                    className="flex-1 px-4 py-3 rounded-lg text-sm font-medium transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-raised)',
                      border: '1px solid var(--border-default)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleChangePassword}
                    disabled={saving || !currentPassword || !newPassword || !confirmPassword}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--accent-warm)',
                      color: 'var(--text-inverse)',
                    }}
                  >
                    {saving ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Check size={16} weight="bold" />
                    )}
                    Alterar
                  </button>
                </div>
              </motion.div>
            )}
          </section>

          {/* Danger Zone */}
          <section className="glass-card rounded-xl p-6 space-y-5" style={{ borderColor: 'var(--accent-danger-dim)' }}>
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-danger-dim)', color: 'var(--accent-danger)' }}
              >
                <Trash size={20} weight="fill" />
              </div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--accent-danger)', fontFamily: 'var(--font-display)' }}>
                Zona de Perigo
              </h2>
            </div>

            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              A exclusão da conta é irreversível. Todos os seus dados, álbuns e progresso serão permanentemente removidos.
            </p>

            <AnimatePresence>
              {showDeleteConfirm ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-4"
                >
                  {deleteStep === 0 && (
                    <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--accent-danger-dim)' }}>
                      <div className="flex items-start gap-3">
                        <Warning size={20} className="shrink-0 mt-0.5" style={{ color: 'var(--accent-danger)' }} />
                        <div>
                          <p className="text-sm font-medium mb-1" style={{ color: 'var(--accent-danger)' }}>
                            Tem certeza?
                          </p>
                          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            Esta ação não pode ser desfeita. Todos os seus dados serão excluídos permanentemente.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {deleteStep === 1 && (
                    <div className="relative">
                      <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                        Digite sua senha para confirmar
                      </label>
                      <input
                        type={showDeletePassword ? 'text' : 'password'}
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        className="w-full px-4 py-3 pr-10 rounded-lg text-sm transition-colors outline-none focus:ring-2 focus:ring-[var(--accent-danger)]/40"
                        style={{
                          backgroundColor: 'var(--bg-raised)',
                          border: '1px solid var(--accent-danger-dim)',
                          color: 'var(--text-primary)',
                          fontFamily: 'var(--font-body)',
                        }}
                        placeholder="Sua senha atual"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDeletePassword(!showDeletePassword)}
                        className="absolute right-3 top-[26px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {showDeletePassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setShowDeleteConfirm(false)
                        setDeleteStep(0)
                        setDeletePassword('')
                      }}
                      className="flex-1 px-4 py-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                      style={{
                        backgroundColor: 'var(--bg-raised)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <X size={16} />
                      Cancelar
                    </button>
                    <button
                      onClick={handleDeleteAccount}
                      disabled={saving || (deleteStep === 1 && !deletePassword)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--accent-danger)',
                        color: 'white',
                      }}
                    >
                      {saving ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Trash size={16} weight="fill" />
                      )}
                      {deleteStep === 0 ? 'Sim, excluir conta' : 'Confirmar exclusão'}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold transition-colors"
                  style={{
                    backgroundColor: 'var(--accent-danger-dim)',
                    color: 'var(--accent-danger)',
                    border: '1px solid var(--accent-danger-dim)',
                  }}
                >
                  <Trash size={16} weight="fill" />
                  Excluir minha conta
                </button>
              )}
            </AnimatePresence>
          </section>
        </motion.div>
      </div>

      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />
    </div>
  )
}
