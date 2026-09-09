import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Cards,
  Check,
  CheckCircle,
  Confetti,
  CreditCard,
  Crown,
  Infinity as InfinityIcon,
  LockKey,
  ShieldCheck,
  Sparkle,
  Trophy,
  UsersThree,
  X,
} from '@phosphor-icons/react'
import { useAuth } from '../contexts/AuthContext'
import {
  paymentsApi,
  type CardPaymentFormData,
  type LifetimeIntentResponse,
  type PaymentResultResponse,
  type PaymentStatusResponse,
  type PlanSlug,
  type SubscriptionIntentResponse,
} from '../lib/api'
import PaymentBrick from '../components/payment-brick'
import LoadingSpinner from '../components/ui/loading-spinner'
import { trackTikTokEvent } from '../lib/tracking'

type PaidPlanSlug = 'premium_monthly' | 'premium_lifetime'
type CheckoutIntent = LifetimeIntentResponse | SubscriptionIntentResponse

const plans: Array<{
  slug: PaidPlanSlug
  label: string
  shortLabel: string
  price: string
  cadence: string
  badge: string
  summary: string
  bullets: string[]
}> = [
  {
    slug: 'premium_monthly',
    label: 'Premium Mensal',
    shortLabel: 'Mensal',
    price: 'R$ 4,90',
    cadence: '/mes',
    badge: 'Flexivel',
    summary: 'Para testar sem compromisso e manter tudo liberado.',
    bullets: ['Albuns ilimitados', 'Checklist completo', 'Cancele quando quiser'],
  },
  {
    slug: 'premium_lifetime',
    label: 'Premium Lifetime',
    shortLabel: 'Lifetime',
    price: 'R$ 30,00',
    cadence: 'unico',
    badge: 'Melhor escolha',
    summary: 'Uma vez pago, sua conta fica Premium permanente.',
    bullets: ['Sem renovacao', 'Todos os albuns', 'Acesso permanente'],
  },
]

const benefits = [
  { icon: Cards, label: 'Albuns ilimitados', description: 'Crie colecoes sem teto artificial.' },
  { icon: Trophy, label: 'Checklist completo', description: 'Acompanhe todas as figurinhas da Copa.' },
  { icon: UsersThree, label: 'Mais membros', description: 'Convide sua galera para colaborar.' },
]

const celebrationDots = Array.from({ length: 26 }, (_, index) => ({
  id: index,
  left: 12 + ((index * 29) % 76),
  delay: (index % 8) * 0.05,
  x: ((index % 2 === 0 ? 1 : -1) * (24 + ((index * 11) % 80))),
  y: -(80 + ((index * 17) % 180)),
  color: index % 3 === 0 ? '#10b981' : index % 3 === 1 ? '#f59e0b' : '#3b82f6',
}))

function isLifetimeIntent(intent: CheckoutIntent | null): intent is LifetimeIntentResponse {
  return Boolean(intent && 'paymentId' in intent)
}

function isSubscriptionIntent(intent: CheckoutIntent | null): intent is SubscriptionIntentResponse {
  return Boolean(intent && 'mpPlanId' in intent)
}

function getResultTone(result: PaymentResultResponse) {
  if (result.success || result.accepted || result.status === 'approved' || result.status === 'active') return 'success'
  if (result.requiresAction || result.status === 'pending') return 'pending'
  return 'error'
}

function isSuccessfulResult(result: PaymentResultResponse | null) {
  return Boolean(result && getResultTone(result) === 'success')
}

function formatPeriod(date: string | null | undefined) {
  if (!date) return null
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(date))
}

function getApiErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { message?: string; error?: string } }).data
    return data?.message || data?.error || 'Nao foi possivel carregar o checkout.'
  }
  if (error instanceof Error) return error.message
  return 'Nao foi possivel carregar o checkout.'
}

function getActivePlanCopy(slug?: PlanSlug, periodEnd?: string | null, planStatus?: string | null) {
  if (slug === 'premium_lifetime') {
    return {
      title: 'Premium Lifetime ativo',
      detail: 'Acesso permanente liberado nesta conta.',
      badge: 'Para sempre',
      icon: InfinityIcon,
    }
  }

  if (slug === 'premium_monthly') {
    if (planStatus === 'cancelled') {
      return {
        title: 'Renovacao mensal cancelada',
        detail: periodEnd ? `Premium liberado ate ${periodEnd}.` : 'A recorrencia foi cancelada.',
        badge: 'Sem renovacao',
        icon: CalendarCheck,
      }
    }

    return {
      title: 'Premium Mensal ativo',
      detail: periodEnd ? `Periodo atual ate ${periodEnd}.` : 'Assinatura mensal ativa.',
      badge: 'Mensal',
      icon: CalendarCheck,
    }
  }

  return {
    title: 'Premium ativo',
    detail: 'Sua conta esta com recursos Premium liberados.',
    badge: 'Ativo',
    icon: Crown,
  }
}

function ResultNotice({ result }: { result: PaymentResultResponse }) {
  const tone = getResultTone(result)
  const Icon = tone === 'success' ? CheckCircle : tone === 'pending' ? ShieldCheck : X

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={[
        'mb-4 flex items-start gap-3 rounded-[var(--radius-md)] border p-3 text-sm',
        tone === 'success'
          ? 'border-[var(--accent-primary)]/25 bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
          : tone === 'pending'
            ? 'border-[var(--accent-warm)]/25 bg-[var(--accent-warm-dim)] text-[var(--accent-warm)]'
            : 'border-[var(--accent-danger)]/25 bg-[var(--accent-danger-dim)] text-[var(--accent-danger)]',
      ].join(' ')}
      role="status"
    >
      <Icon size={18} weight="fill" className="mt-0.5 flex-shrink-0" />
      <span>{result.message}</span>
    </motion.div>
  )
}

function PaymentToast({
  visible,
  onDismiss,
}: {
  visible: boolean
  onDismiss: () => void
}) {
  useEffect(() => {
    if (!visible) return
    const timeout = window.setTimeout(onDismiss, 3600)
    return () => window.clearTimeout(timeout)
  }, [onDismiss, visible])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed left-4 right-4 top-4 z-[70] mx-auto max-w-sm rounded-[var(--radius-lg)] border border-[var(--accent-primary)]/25 bg-[rgba(12,22,19,0.96)] p-3 shadow-[var(--shadow-lg)] backdrop-blur"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--text-inverse)]">
              <CheckCircle size={21} weight="fill" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text-primary)]">Pagamento aprovado</p>
              <p className="text-xs text-[var(--text-secondary)]">Premium liberado na sua conta.</p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function CelebrationModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/72 px-4 pb-4 pt-16 backdrop-blur-sm sm:items-center sm:pb-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="premium-success-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md overflow-hidden rounded-[var(--radius-xl)] border border-[var(--accent-primary)]/25 bg-[var(--bg-surface)] shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {celebrationDots.map((dot) => (
                <motion.span
                  key={dot.id}
                  className="absolute bottom-20 h-2 w-2 rounded-full"
                  style={{ left: `${dot.left}%`, backgroundColor: dot.color }}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 1, 0], x: dot.x, y: dot.y, scale: [0.4, 1, 0.85] }}
                  transition={{ delay: dot.delay, duration: 1.45, repeat: Infinity, repeatDelay: 1.1 }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-black/20 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              aria-label="Fechar"
            >
              <X size={17} weight="bold" />
            </button>

            <div className="relative px-6 pb-6 pt-10 text-center">
              <motion.div
                initial={{ rotate: -8, scale: 0.8 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ delay: 0.05, type: 'spring', stiffness: 260, damping: 16 }}
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-[var(--radius-xl)] bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-[var(--shadow-glow-primary)]"
              >
                <Confetti size={38} weight="fill" />
              </motion.div>
              <p className="mt-5 text-xs font-bold uppercase text-[var(--accent-primary)]">Premium liberado</p>
              <h2 id="premium-success-title" className="mt-2 font-display text-3xl font-bold leading-tight text-[var(--text-primary)]">
                Seu album acabou de subir de nivel.
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                Os limites foram removidos. Agora voce pode criar mais albuns, completar a colecao inteira e convidar mais gente.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-2">
                {['Sem teto', 'Completo', 'Colaborativo'].map((item) => (
                  <div key={item} className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] px-2 py-3 text-xs font-semibold text-[var(--text-secondary)]">
                    {item}
                  </div>
                ))}
              </div>
              <Link
                to="/"
                onClick={onClose}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 py-3 text-sm font-bold text-[var(--text-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                Voltar para meus albuns
                <ArrowRight size={16} weight="bold" />
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function CancelSubscriptionModal({
  open,
  periodEnd,
  cancelling,
  onClose,
  onConfirm,
}: {
  open: boolean
  periodEnd: string | null
  cancelling: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[65] flex items-end justify-center bg-black/72 px-4 pb-4 pt-16 backdrop-blur-sm sm:items-center sm:pb-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-subscription-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--accent-warm-dim)] text-[var(--accent-warm)]">
                <CalendarCheck size={24} weight="fill" />
              </div>
              <div className="min-w-0">
                <h2 id="cancel-subscription-title" className="font-display text-2xl font-bold leading-tight text-[var(--text-primary)]">
                  Cancelar renovacao mensal?
                </h2>
                <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                  A cobranca recorrente sera interrompida no Mercado Pago. Seu Premium continua ativo{periodEnd ? ` ate ${periodEnd}` : ' ate o fim do periodo atual'}.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                disabled={cancelling}
                className="inline-flex flex-1 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] px-4 py-3 text-sm font-bold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                Manter assinatura
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={cancelling}
                className="inline-flex flex-1 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-danger)] px-4 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
              >
                {cancelling ? 'Cancelando...' : 'Cancelar renovacao'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function PremiumPage() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [selectedPlan, setSelectedPlan] = useState<PaidPlanSlug>('premium_lifetime')
  const [status, setStatus] = useState<PaymentStatusResponse | null>(null)
  const [intent, setIntent] = useState<CheckoutIntent | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [loadingIntent, setLoadingIntent] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<PaymentResultResponse | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [challengeUrl, setChallengeUrl] = useState<string | null>(null)
  const [challengePaymentId, setChallengePaymentId] = useState<number | null>(null)
  const [refreshingChallenge, setRefreshingChallenge] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)
  const [showSuccessToast, setShowSuccessToast] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [startingMonthlyCheckout, setStartingMonthlyCheckout] = useState(false)
  const trackedCheckoutRef = useRef<string | null>(null)
  const trackedPurchaseRef = useRef(false)

  const isPremium = Boolean(status?.isPremium)
  const activePlanSlug = status?.plan?.slug as PlanSlug | undefined
  const activePlanStatus = status?.plan?.status
  const currentPeriodEnd = formatPeriod(status?.plan?.currentPeriodEnd)
  const activePlanCopy = getActivePlanCopy(activePlanSlug, currentPeriodEnd, activePlanStatus)
  const ActivePlanIcon = activePlanCopy.icon
  const paymentSucceeded = isSuccessfulResult(result)

  useEffect(() => {
    if (!authLoading && !user) navigate('/login')
  }, [authLoading, navigate, user])

  useEffect(() => {
    if (!user) {
      setLoadingStatus(false)
      return
    }

    let active = true
    setLoadingStatus(true)
    paymentsApi.status()
      .then((data) => {
        if (active) setStatus(data)
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoadingStatus(false)
      })

    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    if (!user || loadingStatus || isPremium) {
      setIntent(null)
      setLoadingIntent(false)
      if (isPremium) {
        setChallengeUrl(null)
        setChallengePaymentId(null)
      }
      return
    }

    let active = true
    setIntent(null)
    setResult(null)
    setChallengeUrl(null)
    setChallengePaymentId(null)
    setError('')
    setLoadingIntent(true)

    const request = selectedPlan === 'premium_monthly'
      ? paymentsApi.createSubscriptionIntent()
      : paymentsApi.createLifetimeIntent()

    request
      .then((data) => {
        if (active) setIntent(data)
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoadingIntent(false)
      })

    return () => {
      active = false
    }
  }, [isPremium, loadingStatus, selectedPlan, user])

  const selectedPlanData = useMemo(
    () => plans.find((plan) => plan.slug === selectedPlan) || plans[0],
    [selectedPlan]
  )

  const checkoutPrice = intent?.plan?.priceFormatted || selectedPlanData.price
  const checkoutAmount = intent?.amount ?? 0
  const shouldShowCheckout = !isPremium && !paymentSucceeded && !challengeUrl

  useEffect(() => {
    if (!intent || isPremium) return
    const trackingKey = `${selectedPlan}:${intent.plan.priceFormatted}`
    if (trackedCheckoutRef.current === trackingKey) return
    trackedCheckoutRef.current = trackingKey
    trackTikTokEvent('InitiateCheckout', {
      content_type: 'product',
      content_ids: [selectedPlan],
      content_name: selectedPlanData.label,
      contents: [
        {
          content_id: selectedPlan,
          content_type: 'product',
          content_name: selectedPlanData.label,
        },
      ],
      currency: 'BRL',
      value: checkoutAmount,
    })
  }, [checkoutAmount, intent, isPremium, selectedPlan, selectedPlanData.label])

  const handleSubmitPayment = async (formData: CardPaymentFormData) => {
    if (!formData.token) throw new Error('Token do cartao nao foi gerado pelo Mercado Pago.')

    if (selectedPlan === 'premium_lifetime') {
      if (!isLifetimeIntent(intent)) throw new Error('Intencao Lifetime nao encontrada.')
      return paymentsApi.processLifetimePayment({
        paymentId: intent.paymentId,
        formData,
      })
    }

    if (!isSubscriptionIntent(intent)) throw new Error('Plano mensal Mercado Pago nao encontrado.')
    const payerEmail = formData.payer?.email
      || (intent.publicKey.startsWith('TEST-') ? `mp-sandbox-${user!.id}@copatracker.app` : undefined)

    return paymentsApi.createSubscription({
      mpPlanId: intent.mpPlanId || undefined,
      cardToken: formData.token,
      paymentMethodId: formData.payment_method_id,
      issuerId: formData.issuer_id,
      payerEmail,
      flow: 'direct_authorized',
    })
  }

  const startMonthlyCheckout = async () => {
    if (!isSubscriptionIntent(intent)) throw new Error('Plano mensal Mercado Pago nao encontrado.')
    if (!user) throw new Error('Usuario nao autenticado.')
    trackTikTokEvent('ClickButton', {
      content_name: 'hosted_monthly_checkout',
      content_type: 'product',
      content_ids: ['premium_monthly'],
      contents: [
        {
          content_id: 'premium_monthly',
          content_type: 'product',
          content_name: 'hosted_monthly_checkout',
        },
      ],
      currency: 'BRL',
      value: checkoutAmount,
    })
    setStartingMonthlyCheckout(true)
    setError('')
    try {
      const subscriptionResult = await paymentsApi.createSubscription({
        payerEmail: user.email,
        flow: 'hosted_redirect',
      })
      setResult(subscriptionResult)
      if (subscriptionResult.checkoutUrl) {
        window.location.assign(subscriptionResult.checkoutUrl)
        return
      }
      const nextStatus = await paymentsApi.status().catch(() => null)
      if (nextStatus) setStatus(nextStatus)
      if (subscriptionResult.success || nextStatus?.isPremium) markPaymentSuccess()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setStartingMonthlyCheckout(false)
    }
  }

  const markPaymentSuccess = useCallback(() => {
    if (!trackedPurchaseRef.current) {
      trackedPurchaseRef.current = true
      trackTikTokEvent('Purchase', {
        content_type: 'product',
        content_ids: [selectedPlan],
        content_name: selectedPlanData.label,
        contents: [
          {
            content_id: selectedPlan,
            content_type: 'product',
            content_name: selectedPlanData.label,
          },
        ],
        currency: 'BRL',
        value: checkoutAmount,
      })
    }
    setShowCelebration(true)
    setShowSuccessToast(true)
  }, [checkoutAmount, selectedPlan, selectedPlanData.label])

  const refreshChallengePayment = useCallback(async () => {
    if (!challengePaymentId) return
    setRefreshingChallenge(true)
    setError('')
    try {
      const paymentResult = await paymentsApi.refreshPayment({ paymentId: challengePaymentId })
      setResult(paymentResult)
      if (paymentResult.challengeUrl && paymentResult.paymentId) {
        setChallengeUrl(paymentResult.challengeUrl)
        setChallengePaymentId(paymentResult.paymentId)
      } else {
        setChallengeUrl(null)
        setChallengePaymentId(null)
      }
      const nextStatus = await paymentsApi.status().catch(() => null)
      if (nextStatus) setStatus(nextStatus)
      if (isSuccessfulResult(paymentResult) || nextStatus?.isPremium) markPaymentSuccess()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setRefreshingChallenge(false)
    }
  }, [challengePaymentId, markPaymentSuccess])

  useEffect(() => {
    if (!challengeUrl || !challengePaymentId) return

    const handleMessage = (event: MessageEvent) => {
      const data = event.data as { status?: unknown } | undefined
      if (data?.status === 'COMPLETE') {
        window.setTimeout(() => {
          void refreshChallengePayment()
        }, 1500)
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [challengePaymentId, challengeUrl, refreshChallengePayment])

  const handleResult = async (paymentResult: PaymentResultResponse) => {
    setResult(paymentResult)
    if (paymentResult.challengeUrl && paymentResult.paymentId) {
      setChallengeUrl(paymentResult.challengeUrl)
      setChallengePaymentId(paymentResult.paymentId)
    } else {
      setChallengeUrl(null)
      setChallengePaymentId(null)
    }
    const nextStatus = await paymentsApi.status().catch(() => null)
    if (nextStatus) setStatus(nextStatus)
    if (isSuccessfulResult(paymentResult) || nextStatus?.isPremium) markPaymentSuccess()
  }

  const handleCancel = async () => {
    setCancelling(true)
    setError('')
    try {
      const cancelResult = await paymentsApi.cancel()
      setResult(cancelResult)
      const nextStatus = await paymentsApi.status().catch(() => null)
      if (nextStatus) setStatus(nextStatus)
      setShowCancelConfirm(false)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setCancelling(false)
    }
  }

  if (authLoading || loadingStatus) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--bg-base)]">
        <LoadingSpinner label="Carregando..." />
      </div>
    )
  }

  if (!user) return null

  return (
    <main className="min-h-[100dvh] overflow-hidden bg-[var(--bg-base)] pb-16 text-[var(--text-primary)]">
      <PaymentToast visible={showSuccessToast} onDismiss={() => setShowSuccessToast(false)} />
      <CelebrationModal open={showCelebration} onClose={() => setShowCelebration(false)} />
      <CancelSubscriptionModal
        open={showCancelConfirm}
        periodEnd={currentPeriodEnd}
        cancelling={cancelling}
        onClose={() => {
          if (!cancelling) setShowCancelConfirm(false)
        }}
        onConfirm={() => void handleCancel()}
      />

      <div className="pointer-events-none fixed inset-0 opacity-60">
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(16,185,129,0.45),transparent)]" />
        <div className="absolute inset-x-0 top-24 h-px bg-[linear-gradient(90deg,transparent,rgba(245,158,11,0.18),transparent)]" />
        <div className="absolute inset-y-0 left-[8%] w-px bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.06),transparent)]" />
        <div className="absolute inset-y-0 right-[12%] w-px bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.05),transparent)]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[rgba(17,17,17,0.78)] text-[var(--text-secondary)] backdrop-blur transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} weight="bold" />
          </Link>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)]/20 bg-[rgba(16,185,129,0.1)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)]">
            <ShieldCheck size={15} weight="fill" />
            Pagamento seguro Mercado Pago
          </div>
        </div>

        <section className="grid gap-6 lg:grid-cols-[1.03fr_0.97fr] lg:items-start">
          <div className="space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28 }}
              className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[rgba(17,17,17,0.82)] p-5 shadow-[var(--shadow-lg)] backdrop-blur sm:p-7"
            >
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)]">
                <Crown size={15} weight="fill" className="text-[var(--accent-warm)]" />
                CopaTracker26 Premium
              </div>

              <h1 className="font-display text-4xl font-bold leading-[1.02] tracking-normal text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
                Complete a Copa sem ficar contando limite.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--text-secondary)] sm:text-base">
                Libere albuns ilimitados, colecao completa e colaboracao para organizar suas figurinhas sem gambiarra.
              </p>

              <div className="mt-6 grid gap-2 sm:grid-cols-3">
                {benefits.map((benefit) => {
                  const Icon = benefit.icon
                  return (
                    <div key={benefit.label} className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] p-3">
                      <Icon size={20} weight="fill" className="text-[var(--accent-primary)]" />
                      <p className="mt-2 text-sm font-bold text-[var(--text-primary)]">{benefit.label}</p>
                      <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">{benefit.description}</p>
                    </div>
                  )
                })}
              </div>
            </motion.div>

            {isPremium ? (
              <motion.section
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06, duration: 0.28 }}
                className="rounded-[var(--radius-xl)] border border-[var(--accent-primary)]/25 bg-[rgba(16,185,129,0.1)] p-5 sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-[var(--shadow-glow-primary)]">
                    <ActivePlanIcon size={29} weight="fill" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 inline-flex items-center rounded-full border border-[var(--accent-primary)]/25 bg-[rgba(16,185,129,0.12)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--accent-primary)]">
                      {activePlanCopy.badge}
                    </div>
                    <h2 className="font-display text-2xl font-bold leading-tight text-[var(--text-primary)]">
                      {activePlanCopy.title}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{activePlanCopy.detail}</p>
                    {result?.status === 'cancelled' && (
                      <p className="mt-3 rounded-[var(--radius-md)] border border-[var(--accent-primary)]/20 bg-[rgba(0,0,0,0.14)] px-3 py-2 text-xs font-semibold leading-5 text-[var(--accent-primary)]">
                        {result.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid gap-2 sm:grid-cols-3">
                  {['Albuns livres', '326+ figurinhas', 'Mais convidados'].map((item) => (
                    <div key={item} className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[rgba(0,0,0,0.18)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)]">
                      <Check size={15} weight="bold" className="text-[var(--accent-primary)]" />
                      {item}
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <Link
                    to="/"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 py-3 text-sm font-bold text-[var(--text-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)]"
                  >
                    Ir para meus albuns
                    <ArrowRight size={16} weight="bold" />
                  </Link>
                  {activePlanSlug === 'premium_monthly' && activePlanStatus === 'active' && (
                    <button
                      type="button"
                      onClick={() => setShowCancelConfirm(true)}
                      disabled={cancelling}
                      className="inline-flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] px-4 py-3 text-sm font-bold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
                    >
                      Cancelar renovacao
                    </button>
                  )}
                </div>
              </motion.section>
            ) : (
              <motion.section
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06, duration: 0.28 }}
                className="grid gap-3 sm:grid-cols-2"
              >
                {plans.map((plan) => {
                  const selected = selectedPlan === plan.slug
                  return (
                    <motion.button
                      key={plan.slug}
                      type="button"
                      onClick={() => setSelectedPlan(plan.slug)}
                      whileTap={{ scale: 0.985 }}
                      className={[
                        'relative min-h-[214px] overflow-hidden rounded-[var(--radius-xl)] border p-4 text-left transition-colors',
                        selected
                          ? 'border-[var(--accent-primary)]/55 bg-[rgba(16,185,129,0.13)]'
                          : 'border-[var(--border-subtle)] bg-[rgba(17,17,17,0.78)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]',
                      ].join(' ')}
                    >
                      {plan.slug === 'premium_lifetime' && (
                        <div className="absolute right-0 top-0 rounded-bl-[var(--radius-md)] bg-[var(--accent-warm)] px-3 py-1.5 text-[10px] font-black uppercase text-[var(--text-inverse)]">
                          Popular
                        </div>
                      )}
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-base font-black text-[var(--text-primary)]">{plan.label}</p>
                          <p className="mt-1 text-xs font-semibold text-[var(--accent-primary)]">{plan.badge}</p>
                        </div>
                        <div className={[
                          'flex h-7 w-7 items-center justify-center rounded-full border',
                          selected ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-inverse)]' : 'border-[var(--border-strong)] text-transparent',
                        ].join(' ')}>
                          <Check size={15} weight="bold" />
                        </div>
                      </div>
                      <div>
                        <span className="font-display text-4xl font-bold text-[var(--text-primary)]">
                          {intent?.plan?.slug === plan.slug ? intent.plan.priceFormatted : plan.price}
                        </span>
                        <span className="ml-2 text-xs font-semibold text-[var(--text-muted)]">{plan.cadence}</span>
                      </div>
                      <p className="mt-3 min-h-[40px] text-sm leading-5 text-[var(--text-secondary)]">{plan.summary}</p>
                      <ul className="mt-4 space-y-2">
                        {plan.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                            <Check size={14} weight="bold" className="text-[var(--accent-primary)]" />
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    </motion.button>
                  )
                })}
              </motion.section>
            )}
          </div>

          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.28 }}
            className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[rgba(17,17,17,0.86)] p-4 shadow-[var(--shadow-lg)] backdrop-blur sm:p-5"
          >
            {isPremium ? (
              <div className="flex min-h-[520px] flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                    <div>
                      <p className="text-sm font-bold text-[var(--text-primary)]">Checkout concluido</p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">Nao ha nada para assinar de novo nesta conta.</p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]">
                      <LockKey size={22} weight="fill" />
                    </div>
                  </div>

                  <div className="py-8 text-center">
                    <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[var(--radius-xl)] border border-[var(--accent-primary)]/25 bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]">
                      <Crown size={44} weight="fill" />
                    </div>
                    <h3 className="mt-5 font-display text-3xl font-bold text-[var(--text-primary)]">Tudo liberado.</h3>
                    <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[var(--text-secondary)]">
                      O Brick fica oculto enquanto sua conta estiver Premium para evitar cobrança duplicada.
                    </p>
                  </div>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] p-4">
                  <div className="flex items-center gap-3">
                    <Sparkle size={20} weight="fill" className="text-[var(--accent-warm)]" />
                    <div>
                      <p className="text-sm font-bold text-[var(--text-primary)]">Estado atual</p>
                      <p className="text-xs text-[var(--text-muted)]">{activePlanCopy.detail}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-5 flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{selectedPlanData.label}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {selectedPlan === 'premium_monthly' ? 'Checkout hospedado Mercado Pago' : 'Cartao de credito, pagamento unico'}
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] px-4 py-3 text-left sm:text-right">
                    <p className="font-display text-3xl font-bold text-[var(--accent-primary)]">{checkoutPrice}</p>
                    <p className="text-xs font-semibold text-[var(--text-muted)]">{selectedPlanData.cadence}</p>
                  </div>
                </div>

                <div className="mb-4 grid grid-cols-3 gap-2 text-xs text-[var(--text-secondary)]">
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] p-2">
                    <ShieldCheck size={17} weight="fill" className="mb-1 text-[var(--accent-primary)]" />
                    Seguro
                  </div>
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] p-2">
                    <CreditCard size={17} weight="fill" className="mb-1 text-[var(--accent-info)]" />
                    Cartao
                  </div>
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] p-2">
                    <LockKey size={17} weight="fill" className="mb-1 text-[var(--accent-warm)]" />
                    3DS
                  </div>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--accent-danger)]/25 bg-[var(--accent-danger-dim)] p-3 text-sm text-[var(--accent-danger)]"
                  >
                    <X size={16} weight="bold" className="mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}

                {result && <ResultNotice result={result} />}

                {challengeUrl && (
                  <div className="mb-4 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)]">
                    <div className="border-b border-[var(--border-subtle)] px-3 py-2">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">Autenticacao do cartao</p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        Conclua a verificacao do banco para finalizar o pagamento.
                      </p>
                    </div>
                    <iframe
                      src={challengeUrl}
                      title="Autenticacao 3DS Mercado Pago"
                      className="h-[520px] w-full bg-white"
                      sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-top-navigation-by-user-activation"
                    />
                    <div className="border-t border-[var(--border-subtle)] p-3">
                      <button
                        type="button"
                        onClick={refreshChallengePayment}
                        disabled={refreshingChallenge}
                        className="inline-flex w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-3 py-2 text-sm font-bold text-[var(--text-inverse)] transition-opacity disabled:opacity-60"
                      >
                        {refreshingChallenge ? 'Verificando...' : 'Ja conclui a autenticacao'}
                      </button>
                    </div>
                  </div>
                )}

                {shouldShowCheckout && loadingIntent ? (
                  <div className="flex min-h-[420px] items-center justify-center">
                    <LoadingSpinner label="Preparando checkout..." />
                  </div>
                ) : shouldShowCheckout && selectedPlan === 'premium_monthly' && isSubscriptionIntent(intent) ? (
                  <div className="space-y-4">
                    <div className="rounded-[var(--radius-lg)] border border-[var(--accent-primary)]/25 bg-[var(--accent-primary-dim)] p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--text-inverse)]">
                          <CalendarCheck size={22} weight="fill" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[var(--text-primary)]">Assinatura mensal pelo Mercado Pago</p>
                          <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                            Voce sera levado para o checkout seguro do Mercado Pago. La ele valida o cartao e o CVV do jeito exigido para recorrencia.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-2 text-xs text-[var(--text-secondary)]">
                      {[
                        'O Mercado Pago coleta e valida os dados do cartao.',
                        'A assinatura volta para o app como pendente ou ativa.',
                        'O Premium aparece automaticamente apos a confirmacao.',
                      ].map((item) => (
                        <div key={item} className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] px-3 py-2">
                          <Check size={15} weight="bold" className="text-[var(--accent-primary)]" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => void startMonthlyCheckout()}
                      disabled={startingMonthlyCheckout}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 py-3 text-sm font-bold text-[var(--text-inverse)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-wait disabled:opacity-65"
                    >
                      {startingMonthlyCheckout ? 'Abrindo Mercado Pago...' : 'Continuar assinatura mensal'}
                      <ArrowRight size={16} weight="bold" />
                    </button>

                    <p className="text-center text-[11px] leading-5 text-[var(--text-muted)]">
                      Se o Mercado Pago demorar para avisar o app, volte para esta tela e aguarde alguns segundos.
                    </p>
                  </div>
                ) : shouldShowCheckout && intent?.publicKey ? (
                  <PaymentBrick
                    key={selectedPlan}
                    publicKey={intent.publicKey}
                    amount={checkoutAmount}
                    payerEmail={intent.publicKey.startsWith('TEST-') ? undefined : user.email}
                    mode={selectedPlan === 'premium_lifetime' ? 'lifetime' : 'monthly'}
                    onSubmitPayment={handleSubmitPayment}
                    onResult={handleResult}
                    onErrorMessage={setError}
                  />
                ) : paymentSucceeded ? (
                  <div className="rounded-[var(--radius-lg)] border border-[var(--accent-primary)]/25 bg-[var(--accent-primary-dim)] p-5 text-center">
                    <CheckCircle size={38} weight="fill" className="mx-auto text-[var(--accent-primary)]" />
                    <p className="mt-3 text-sm font-bold text-[var(--text-primary)]">Pagamento confirmado</p>
                    <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                      Atualizamos seu status. O checkout foi fechado para evitar uma nova cobranca.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] p-4 text-sm text-[var(--text-secondary)]">
                    Checkout indisponivel no momento.
                  </div>
                )}
              </>
            )}
          </motion.section>
        </section>
      </div>
    </main>
  )
}
