import { type ComponentProps, useMemo, useState } from 'react'
import { CardPayment, initMercadoPago } from '@mercadopago/sdk-react'
import type { CardPaymentFormData, PaymentResultResponse } from '../lib/api'

type CheckoutMode = 'lifetime' | 'monthly'

interface PaymentBrickProps {
  publicKey: string
  amount: number
  payerEmail?: string
  mode: CheckoutMode
  onSubmitPayment: (formData: CardPaymentFormData) => Promise<PaymentResultResponse>
  onResult: (result: PaymentResultResponse) => void
  onErrorMessage: (message: string) => void
}

let initializedPublicKey: string | null = null
type CardPaymentSubmit = ComponentProps<typeof CardPayment>['onSubmit']

function ensureMercadoPagoInitialized(publicKey: string) {
  if (initializedPublicKey === publicKey) return
  initMercadoPago(publicKey, { locale: 'pt-BR' })
  initializedPublicKey = publicKey
}

function getPaymentType(formData: unknown, additionalData: unknown) {
  const cardData = formData as { payment_type_id?: unknown }
  const extraData = additionalData as { paymentTypeId?: unknown } | undefined
  const candidate = extraData?.paymentTypeId || cardData.payment_type_id
  return typeof candidate === 'string' && candidate.length > 0 ? candidate : 'credit_card'
}

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { message?: string; error?: string } }).data
    return data?.message || data?.error || 'Não foi possível processar o pagamento.'
  }
  if (error instanceof Error) return error.message
  return 'Não foi possível processar o pagamento.'
}

export default function PaymentBrick({
  publicKey,
  amount,
  payerEmail,
  mode,
  onSubmitPayment,
  onResult,
  onErrorMessage,
}: PaymentBrickProps) {
  const [ready, setReady] = useState(false)

  ensureMercadoPagoInitialized(publicKey)

  const initialization = useMemo(
    () => ({
      amount,
      payer: payerEmail ? { email: payerEmail } : undefined,
    }),
    [amount, payerEmail]
  )

  const customization = useMemo(
    () => ({
      paymentMethods: {
        minInstallments: 1,
        maxInstallments: 1,
        types: {
          included: ['credit_card' as const],
        },
      },
      visual: {
        hideFormTitle: false,
        style: {
          theme: 'dark',
          customVariables: {
            baseColor: '#10b981',
            borderRadiusMedium: '8px',
          },
        },
      },
    }),
    []
  )

  const handleSubmit: CardPaymentSubmit = async (formData, additionalData) => {
    try {
      const result = await onSubmitPayment({
        ...formData,
        payment_type_id: getPaymentType(formData, additionalData),
      } as CardPaymentFormData)
      onResult(result)
    } catch (error) {
      onErrorMessage(getErrorMessage(error))
      throw error
    }
  }

  return (
    <div className="space-y-3">
      {!ready && (
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] p-4 text-sm text-[var(--text-secondary)]">
          Carregando checkout seguro...
        </div>
      )}
      <div className={ready ? 'block' : 'min-h-[360px]'}>
        <CardPayment
          key={`${mode}-${amount}-${publicKey}`}
          initialization={initialization}
          customization={customization}
          locale="pt-BR"
          onReady={() => setReady(true)}
          onError={(error) => {
            onErrorMessage('Erro ao carregar o checkout do Mercado Pago.')
            console.error('Mercado Pago Brick error:', error)
          }}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  )
}
