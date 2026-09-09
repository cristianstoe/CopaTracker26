import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { and, desc, eq, sql } from 'drizzle-orm'
import { db } from '../db/index.js'
import { payments, plans, subscriptions, users } from '../db/schema.js'
import { env } from '../lib/env.js'
import {
  addMonths,
  centsToAmountString,
  formatPrice,
  generateIdempotencyKey,
  generatePaymentExternalReference,
  getPlanFeatures,
  isPremiumPlan,
  isUserPremium,
  mapPaymentStatus,
  mapSubscriptionStatus,
  sanitizeMpResponse,
  type InternalPaymentStatus,
  type InternalSubscriptionStatus,
  type PlanSlug,
} from '../lib/payments.js'
import {
  cancelPreapproval,
  createMercadoPagoOrder,
  createPendingPreapproval,
  createPreapproval,
  createPreapprovalPlan,
  getAuthorizedPayment,
  getMercadoPagoOrder,
  getMercadoPagoPayment,
  getPreapproval,
  MercadoPagoApiError,
  verifyMercadoPagoWebhookSignature,
} from '../lib/mercadopago.js'
import { requireAuth } from '../plugins/auth.js'

const lifetimeIntentSchema = z.object({
  planSlug: z.literal('premium_lifetime'),
})

const subscriptionIntentSchema = z.object({
  planSlug: z.literal('premium_monthly'),
})

const processPaymentSchema = z.object({
  paymentId: z.number().int().positive(),
  formData: z.object({
    token: z.string().min(1).optional(),
    payment_method_id: z.string().min(1),
    payment_type_id: z.string().min(1),
    installments: z.number().int().positive().optional(),
    issuer_id: z.string().optional(),
    payer: z.object({
      email: z.string().email().optional(),
      identification: z.object({
        type: z.string().optional(),
        number: z.string().optional(),
      }).optional(),
    }).optional(),
  }).passthrough(),
  deviceId: z.string().optional(),
})

const refreshPaymentSchema = z.object({
  paymentId: z.number().int().positive(),
})

const createSubscriptionSchema = z.object({
  mpPlanId: z.string().min(1).optional(),
  cardToken: z.string().min(1).optional(),
  paymentMethodId: z.string().min(1).optional(),
  issuerId: z.string().optional(),
  payerEmail: z.string().email().optional(),
  deviceId: z.string().optional(),
  flow: z.enum(['hosted_redirect', 'direct_authorized']).optional(),
})

type PaymentPlanRow = typeof plans.$inferSelect
type PaymentRow = typeof payments.$inferSelect
type SubscriptionRow = typeof subscriptions.$inferSelect

export async function paymentRoutes(app: FastifyInstance) {
  app.post('/intent', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const parsed = lifetimeIntentSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'invalid_input', details: parsed.error.flatten() })
    }

    const user = request.user!
    const plan = await getActivePlan(parsed.data.planSlug)
    if (!plan || plan.priceCents === null) {
      return reply.status(404).send({ error: 'plan_not_found' })
    }

    const externalReference = generatePaymentExternalReference(user.id, plan.slug as PlanSlug)
    const idempotencyKey = generateIdempotencyKey()

    const [payment] = await db
      .insert(payments)
      .values({
        userId: user.id,
        planId: plan.id,
        mpExternalReference: externalReference,
        idempotencyKey,
        amountCents: plan.priceCents,
        status: 'pending',
      })
      .returning()

    return reply.status(201).send({
      paymentId: payment.id,
      plan: serializePlan(plan),
      amount: plan.priceCents / 100,
      publicKey: env.MP_PUBLIC_KEY,
      externalReference,
      allowedPaymentMethods: ['credit_card'],
    })
  })

  app.post('/process', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const parsed = processPaymentSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'invalid_input', details: parsed.error.flatten() })
    }

    const user = request.user!
    const [row] = await db
      .select({
        payment: payments,
        plan: plans,
      })
      .from(payments)
      .innerJoin(plans, eq(plans.id, payments.planId))
      .where(and(eq(payments.id, parsed.data.paymentId), eq(payments.userId, user.id)))
      .limit(1)

    if (!row) return reply.status(404).send({ error: 'payment_not_found' })
    if (row.plan.slug !== 'premium_lifetime') {
      return reply.status(400).send({ error: 'invalid_plan_for_lifetime_payment' })
    }
    if (row.payment.status !== 'pending') {
      return reply.send(await serializeExistingPayment(row.payment))
    }

    const { formData } = parsed.data
    if (formData.payment_type_id !== 'credit_card') {
      return reply.status(400).send({ error: 'payment_method_not_supported_yet' })
    }
    if (!formData.token) {
      return reply.status(400).send({ error: 'card_token_required' })
    }

    try {
      const order = await createMercadoPagoOrder({
        externalReference: row.payment.mpExternalReference,
        amount: centsToAmountString(row.payment.amountCents),
        payerEmail: formData.payer?.email || user.email,
        payerCpf: formData.payer?.identification?.number?.replace(/\D/g, ''),
        idempotencyKey: row.payment.idempotencyKey,
        paymentMethod: {
          id: formData.payment_method_id,
          type: formData.payment_type_id,
          token: formData.token,
          installments: formData.installments ?? 1,
        },
      })

      const orderSummary = extractOrderSummary(order)
      const internalStatus = mapPaymentStatus(orderSummary.status, orderSummary.statusDetail)
      const updatedPayment = await updatePaymentFromMp(row.payment.id, {
        status: internalStatus,
        mpOrderId: orderSummary.orderId,
        mpPaymentId: orderSummary.paymentId,
        paymentMethod: formData.payment_type_id,
        paymentMethodId: formData.payment_method_id,
        installments: formData.installments ?? 1,
        rawMpResponse: sanitizeMpResponse(order),
      })

      if (internalStatus === 'approved') {
        await activatePremiumForPayment(updatedPayment, row.plan)
      }

      return reply.send(serializePaymentResponse(updatedPayment, internalStatus, {
        challengeUrl: orderSummary.challengeUrl,
      }))
    } catch (error) {
      logPaymentProviderError(request, error, 'Mercado Pago lifetime payment process failed')
      return handleMercadoPagoError(reply, error)
    }
  })

  app.post('/refresh', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const parsed = refreshPaymentSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'invalid_input', details: parsed.error.flatten() })
    }

    const user = request.user!
    const [row] = await db
      .select({
        payment: payments,
        plan: plans,
      })
      .from(payments)
      .innerJoin(plans, eq(plans.id, payments.planId))
      .where(and(eq(payments.id, parsed.data.paymentId), eq(payments.userId, user.id)))
      .limit(1)

    if (!row) return reply.status(404).send({ error: 'payment_not_found' })
    if (!row.payment.mpOrderId) return reply.status(409).send({ error: 'payment_has_no_order' })

    try {
      const order = await getMercadoPagoOrder(row.payment.mpOrderId)
      const orderSummary = extractOrderSummary(order)
      const internalStatus = mapPaymentStatus(orderSummary.status, orderSummary.statusDetail)
      const updatedPayment = await updatePaymentFromMp(row.payment.id, {
        status: internalStatus,
        mpOrderId: orderSummary.orderId,
        mpPaymentId: orderSummary.paymentId,
        paymentMethod: row.payment.paymentMethod,
        paymentMethodId: row.payment.paymentMethodId,
        installments: row.payment.installments,
        rawMpResponse: sanitizeMpResponse(order),
      })

      if (internalStatus === 'approved') {
        await activatePremiumForPayment(updatedPayment, row.plan)
      }

      return reply.send(serializePaymentResponse(updatedPayment, internalStatus, {
        challengeUrl: orderSummary.challengeUrl,
      }))
    } catch (error) {
      logPaymentProviderError(request, error, 'Mercado Pago lifetime payment refresh failed')
      return handleMercadoPagoError(reply, error)
    }
  })

  app.post('/subscription/intent', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const parsed = subscriptionIntentSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'invalid_input', details: parsed.error.flatten() })
    }

    const plan = await getActivePlan(parsed.data.planSlug)
    if (!plan || plan.priceCents === null) {
      return reply.status(404).send({ error: 'plan_not_found' })
    }

    return reply.send({
      mpPlanId: env.MP_PLAN_MONTHLY_ID || plan.mpPlanId,
      plan: serializePlan(plan),
      amount: plan.priceCents / 100,
      publicKey: env.MP_PUBLIC_KEY,
      checkoutMode: 'hosted_redirect',
    })
  })

  app.post('/subscription/create', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const parsed = createSubscriptionSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'invalid_input', details: parsed.error.flatten() })
    }

    const user = request.user!
    const plan = await getActivePlan('premium_monthly')
    if (!plan || plan.priceCents === null) return reply.status(404).send({ error: 'plan_not_found' })

    const activeSubscription = await getActiveSubscription(user.id)
    if (activeSubscription) {
      return reply.status(409).send({ error: 'subscription_already_active' })
    }

    const externalReference = generatePaymentExternalReference(user.id, 'premium_monthly')

    try {
      const isMercadoPagoTestMode = env.MP_ACCESS_TOKEN.startsWith('TEST-')
      const wantsDirectAuthorized = parsed.data.flow === 'direct_authorized'
        && Boolean(parsed.data.cardToken && parsed.data.mpPlanId)
      const payerEmail = isMercadoPagoTestMode && env.MP_TEST_PAYER_EMAIL
        ? env.MP_TEST_PAYER_EMAIL
        : parsed.data.payerEmail || user.email
      const payerEmailMode = isMercadoPagoTestMode && env.MP_TEST_PAYER_EMAIL
        ? 'configured_test_user'
        : parsed.data.payerEmail
          ? 'provided'
          : 'authenticated_user'

      const createRequestLog = {
        credentialMode: getMercadoPagoCredentialMode(),
        subscriptionMode: wantsDirectAuthorized
          ? isMercadoPagoTestMode
            ? 'authorized_without_plan'
            : 'authorized_with_plan'
          : 'pending_redirect',
        hasCardToken: Boolean(parsed.data.cardToken),
        hasPlanId: Boolean(parsed.data.mpPlanId),
        hasPayerEmail: Boolean(parsed.data.payerEmail),
        payerEmailMode,
        payerEmailDomain: payerEmail.split('@')[1] || 'unknown',
      }

      request.log.warn(createRequestLog, 'Mercado Pago subscription create request')
      console.error(JSON.stringify({
        level: 'warn',
        source: 'payments',
        reqId: request.id,
        msg: 'Mercado Pago subscription create request',
        ...createRequestLog,
      }))

      const preapproval = wantsDirectAuthorized
        ? await createPreapproval({
          planId: isMercadoPagoTestMode ? undefined : parsed.data.mpPlanId,
          reason: 'CopaTracker26 Premium Mensal',
          externalReference,
          payerEmail,
          cardTokenId: parsed.data.cardToken!,
          amount: plan.priceCents / 100,
          currencyId: 'BRL',
        })
        : await createPendingPreapproval({
          reason: 'CopaTracker26 Premium Mensal',
          externalReference,
          payerEmail,
          amount: plan.priceCents / 100,
          currencyId: 'BRL',
        })

      const mpPreapprovalId = getString(preapproval, 'id')
      if (!mpPreapprovalId) {
        logPaymentProviderIssue(request, {
          mpPlanId: parsed.data.mpPlanId,
          paymentMethodId: parsed.data.paymentMethodId,
          response: preapproval,
        }, 'Mercado Pago subscription create returned no preapproval id')
        return reply.status(502).send({ error: 'missing_preapproval_id', response: preapproval })
      }

      const status = mapSubscriptionStatus(getString(preapproval, 'status'))
      const now = new Date()
      const currentPeriodEnd = status === 'active' ? addMonths(now, 1) : null
      const checkoutUrl = getString(preapproval, 'init_point') || getString(preapproval, 'sandbox_init_point')
      if (!wantsDirectAuthorized && !checkoutUrl) {
        logPaymentProviderIssue(request, { response: preapproval }, 'Mercado Pago pending subscription returned no checkout URL')
        return reply.status(502).send({ error: 'missing_checkout_url', response: sanitizeMpResponse(preapproval) })
      }

      const [subscription] = await db
        .insert(subscriptions)
        .values({
          userId: user.id,
          planId: plan.id,
          mpPreapprovalId,
          mpPlanId: wantsDirectAuthorized ? parsed.data.mpPlanId : null,
          status,
          currentPeriodStart: status === 'active' ? now : null,
          currentPeriodEnd,
          paidAt: status === 'active' ? now : null,
        })
        .returning()

      const [payment] = await db
        .insert(payments)
        .values({
          userId: user.id,
          subscriptionId: subscription.id,
          planId: plan.id,
          mpPreapprovalId,
          mpExternalReference: externalReference,
          idempotencyKey: generateIdempotencyKey(),
          amountCents: plan.priceCents,
          status: status === 'active' ? 'approved' : 'pending',
          paymentMethod: wantsDirectAuthorized ? 'credit_card' : null,
          paymentMethodId: parsed.data.paymentMethodId,
          rawMpResponse: sanitizeMpResponse(preapproval),
          processedAt: wantsDirectAuthorized ? now : null,
          paidAt: status === 'active' ? now : null,
        })
        .returning()

      if (status === 'active') {
        await setUserPremium(user.id, subscription.id, currentPeriodEnd)
      }

      return reply.status(201).send({
        success: status === 'active',
        subscriptionId: subscription.id,
        paymentId: payment.id,
        mpPreapprovalId,
        status,
        currentPeriodEnd,
        checkoutUrl,
        message: status === 'active'
          ? 'Assinatura ativa!'
          : checkoutUrl
            ? 'Assinatura criada. Redirecionando para o Mercado Pago.'
            : 'Assinatura criada e aguardando confirmação.',
      })
    } catch (error) {
      logPaymentProviderError(request, error, 'Mercado Pago subscription create failed')
      return handleMercadoPagoError(reply, error)
    }
  })

  app.post('/webhook', async (request, reply) => {
    const body = webhookBodySchema.safeParse(request.body)
    if (!body.success) {
      request.log.warn({ body: request.body }, 'Invalid Mercado Pago webhook payload')
      return reply.send({ received: true })
    }

    const dataId = getWebhookDataId(request, body.data)
    if (env.MP_WEBHOOK_SECRET) {
      const validSignature = verifyMercadoPagoWebhookSignature({
        signatureHeader: request.headers['x-signature'],
        requestIdHeader: request.headers['x-request-id'],
        dataId,
        secret: env.MP_WEBHOOK_SECRET,
      })

      if (!validSignature) {
        return reply.status(401).send({ error: 'invalid_signature' })
      }
    }

    try {
      await processWebhookEvent(body.data, String(dataId || body.data.data?.id || ''))
    } catch (error) {
      request.log.error({ error }, 'Failed to process Mercado Pago webhook')
    }

    return reply.send({ received: true })
  })

  app.get('/status', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const userId = request.user!.id
    const [active] = await db
      .select({
        subscription: subscriptions,
        plan: plans,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(plans.id, subscriptions.planId))
      .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active')))
      .orderBy(desc(subscriptions.createdAt))
      .limit(1)

    if (active) {
      return reply.send({
        plan: serializeStatusPlan(active.plan, active.subscription.status, active.subscription.currentPeriodEnd),
        isPremium: isPremiumPlan(active.plan.slug),
        features: getPlanFeatures(active.plan.slug),
      })
    }

    await syncLatestPendingSubscription(userId).catch((error) => {
      request.log.warn({ error }, 'Failed to sync pending Mercado Pago subscription')
    })

    const [syncedActive] = await db
      .select({
        subscription: subscriptions,
        plan: plans,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(plans.id, subscriptions.planId))
      .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active')))
      .orderBy(desc(subscriptions.createdAt))
      .limit(1)

    if (syncedActive) {
      return reply.send({
        plan: serializeStatusPlan(syncedActive.plan, syncedActive.subscription.status, syncedActive.subscription.currentPeriodEnd),
        isPremium: isPremiumPlan(syncedActive.plan.slug),
        features: getPlanFeatures(syncedActive.plan.slug),
      })
    }

    // Sem subscription ativa: verifica se ainda tem entitlement via planExpiresAt
    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)

    if (userRow && isUserPremium(userRow.planStatus, userRow.planExpiresAt)) {
      const monthlyPlan = await getActivePlan('premium_monthly')
      return reply.send({
        plan: monthlyPlan ? serializeStatusPlan(monthlyPlan, 'cancelled', userRow.planExpiresAt) : null,
        isPremium: true,
        features: getPlanFeatures('premium_monthly'),
        message: 'Sua assinatura foi cancelada. Premium ativo até o fim do período.',
      })
    }

    const freePlan = await getActivePlan('free')
    return reply.send({
      plan: freePlan ? serializeStatusPlan(freePlan, 'active', null) : null,
      isPremium: false,
      features: getPlanFeatures('free'),
    })
  })

  app.post('/cancel', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const userId = request.user!.id
    const [active] = await db
      .select({
        subscription: subscriptions,
        plan: plans,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(plans.id, subscriptions.planId))
      .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active'), eq(plans.slug, 'premium_monthly')))
      .orderBy(desc(subscriptions.createdAt))
      .limit(1)

    if (!active) {
      const [cancelled] = await db
        .select({
          subscription: subscriptions,
          plan: plans,
        })
        .from(subscriptions)
        .innerJoin(plans, eq(plans.id, subscriptions.planId))
        .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'cancelled'), eq(plans.slug, 'premium_monthly')))
        .orderBy(desc(subscriptions.updatedAt))
        .limit(1)

      if (cancelled?.subscription.currentPeriodEnd && isUserPremium('premium', cancelled.subscription.currentPeriodEnd)) {
        return reply.send({
          success: true,
          alreadyCancelled: true,
          status: 'cancelled',
          currentPeriodEnd: cancelled.subscription.currentPeriodEnd,
          message: 'Sua renovação mensal já estava cancelada. Premium segue ativo até o fim do período.',
        })
      }

      return reply.status(404).send({ error: 'active_monthly_subscription_not_found' })
    }

    let providerSubscription: Record<string, unknown> | null = null
    if (active.subscription.mpPreapprovalId) {
      try {
        providerSubscription = await cancelPreapproval(active.subscription.mpPreapprovalId)
      } catch (error) {
        return handleMercadoPagoError(reply, error)
      }
    }

    const now = new Date()
    const currentPeriodEnd = resolvePeriodEndFromPreapproval(providerSubscription, active.subscription.currentPeriodEnd)
      || active.subscription.currentPeriodEnd
      || addMonths(now, 1)

    await db
      .update(subscriptions)
      .set({
        status: 'cancelled',
        cancelledAt: now,
        cancelReason: 'user_requested',
        currentPeriodEnd,
        updatedAt: now,
      })
      .where(eq(subscriptions.id, active.subscription.id))

    await db
      .update(users)
      .set({
        planStatus: 'premium',
        subscriptionId: null,
        planExpiresAt: currentPeriodEnd,
        updatedAt: now,
      })
      .where(eq(users.id, userId))

    return reply.send({
      success: true,
      status: 'cancelled',
      currentPeriodEnd,
      message: 'Sua assinatura será cancelada ao final do período atual.',
    })
  })
}

const webhookBodySchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  type: z.string().optional(),
  action: z.string().optional(),
  data: z.object({
    id: z.union([z.string(), z.number()]).optional(),
  }).optional(),
}).passthrough()

async function getActivePlan(slug: PlanSlug): Promise<PaymentPlanRow | null> {
  const [plan] = await db
    .select()
    .from(plans)
    .where(and(eq(plans.slug, slug), eq(plans.isActive, true)))
    .limit(1)

  return plan ?? null
}

async function getActiveSubscription(userId: string): Promise<SubscriptionRow | null> {
  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active')))
    .limit(1)

  return subscription ?? null
}

function serializePlan(plan: PaymentPlanRow) {
  return {
    slug: plan.slug,
    name: plan.name,
    priceCents: plan.priceCents,
    priceFormatted: formatPrice(plan.priceCents),
    mpPlanId: plan.mpPlanId,
  }
}

function serializeStatusPlan(plan: PaymentPlanRow, status: string, currentPeriodEnd: Date | null) {
  return {
    slug: plan.slug,
    name: plan.name,
    status,
    currentPeriodEnd,
  }
}

async function serializeExistingPayment(payment: PaymentRow) {
  return {
    accepted: payment.status === 'approved',
    status: payment.status,
    paymentId: payment.id,
    mpPaymentId: payment.mpPaymentId,
    mpOrderId: payment.mpOrderId,
    message: payment.status === 'approved' ? 'Pagamento aprovado!' : 'Pagamento já processado.',
  }
}

function serializePaymentResponse(
  payment: PaymentRow,
  status: InternalPaymentStatus,
  options: { challengeUrl?: string | null } = {}
) {
  const requiresAction = status === 'pending' && Boolean(options.challengeUrl)
  return {
    accepted: status === 'approved',
    requiresAction,
    status,
    paymentId: payment.id,
    mpPaymentId: payment.mpPaymentId,
    mpOrderId: payment.mpOrderId,
    challengeUrl: options.challengeUrl || null,
    message: requiresAction ? 'Confirme a autenticação do cartão para concluir o pagamento.' : getPaymentMessage(status),
  }
}

function getPaymentMessage(status: InternalPaymentStatus): string {
  if (status === 'approved') return 'Pagamento aprovado!'
  if (status === 'pending') return 'Pagamento recebido e aguardando confirmação.'
  if (status === 'cancelled') return 'Pagamento cancelado.'
  if (status === 'refunded') return 'Pagamento estornado.'
  return 'Pagamento recusado.'
}

async function ensureMonthlyPreapprovalPlan(plan: PaymentPlanRow): Promise<string> {
  if (env.MP_PLAN_MONTHLY_ID) {
    await persistPlanMpId(plan.id, env.MP_PLAN_MONTHLY_ID)
    return env.MP_PLAN_MONTHLY_ID
  }

  if (plan.mpPlanId) return plan.mpPlanId

  if (plan.priceCents === null) throw new Error('Monthly plan has no price')

  const response = await createPreapprovalPlan({
    reason: 'CopaTracker26 Premium Mensal',
    amount: plan.priceCents / 100,
    currencyId: 'BRL',
  })
  const mpPlanId = getString(response, 'id')
  if (!mpPlanId) throw new Error('Mercado Pago did not return preapproval plan id')

  await persistPlanMpId(plan.id, mpPlanId)
  return mpPlanId
}

async function persistPlanMpId(planId: number, mpPlanId: string) {
  await db
    .update(plans)
    .set({ mpPlanId, updatedAt: new Date() })
    .where(eq(plans.id, planId))
}

function extractOrderSummary(order: Record<string, unknown>) {
  const paymentsList = getNestedArray(order, ['transactions', 'payments'])
  const firstPayment = paymentsList[0] as Record<string, unknown> | undefined
  const paymentMethod = firstPayment && typeof firstPayment.payment_method === 'object'
    ? firstPayment.payment_method as Record<string, unknown>
    : undefined
  const transactionSecurity = paymentMethod && typeof paymentMethod.transaction_security === 'object'
    ? paymentMethod.transaction_security as Record<string, unknown>
    : undefined
  const orderStatus = getString(order, 'status')
  const paymentStatus = firstPayment ? getString(firstPayment, 'status') : undefined
  const statusDetail = (firstPayment && getString(firstPayment, 'status_detail')) || getString(order, 'status_detail')

  return {
    orderId: getString(order, 'id') || null,
    paymentId: firstPayment ? getString(firstPayment, 'id') || null : null,
    status: paymentStatus || orderStatus,
    statusDetail,
    challengeUrl: transactionSecurity ? getString(transactionSecurity, 'url') || null : null,
  }
}

async function updatePaymentFromMp(
  paymentId: number,
  input: {
    status: InternalPaymentStatus
    mpOrderId?: string | null
    mpPaymentId?: string | null
    paymentMethod?: string | null
    paymentMethodId?: string | null
    installments?: number
    rawMpResponse: Record<string, unknown>
  }
): Promise<PaymentRow> {
  const now = new Date()
  const [updatedPayment] = await db
    .update(payments)
    .set({
      status: input.status,
      mpOrderId: input.mpOrderId || undefined,
      mpPaymentId: input.mpPaymentId || undefined,
      paymentMethod: input.paymentMethod || undefined,
      paymentMethodId: input.paymentMethodId || undefined,
      installments: input.installments || 1,
      rawMpResponse: input.rawMpResponse,
      processedAt: now,
      paidAt: input.status === 'approved' ? now : undefined,
      updatedAt: now,
    })
    .where(eq(payments.id, paymentId))
    .returning()

  return updatedPayment
}

async function activatePremiumForPayment(payment: PaymentRow, plan: PaymentPlanRow) {
  const existing = await getActiveSubscription(payment.userId)
  if (existing) {
    await db
      .update(payments)
      .set({ subscriptionId: existing.id, updatedAt: new Date() })
      .where(eq(payments.id, payment.id))
    await setUserPremium(payment.userId, existing.id, existing.currentPeriodEnd)
    return
  }

  const now = new Date()
  const [subscription] = await db
    .insert(subscriptions)
    .values({
      userId: payment.userId,
      planId: plan.id,
      status: 'active',
      paidAt: now,
      currentPeriodStart: now,
    })
    .returning()

  await db
    .update(payments)
    .set({ subscriptionId: subscription.id, updatedAt: now })
    .where(eq(payments.id, payment.id))

  await setUserPremium(payment.userId, subscription.id, null)
}

async function setUserPremium(userId: string, subscriptionId: number, planExpiresAt: Date | null) {
  await db
    .update(users)
    .set({
      planStatus: 'premium',
      subscriptionId,
      planExpiresAt,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
}

async function processWebhookEvent(
  event: z.infer<typeof webhookBodySchema>,
  resourceId: string
) {
  const type = event.type || ''
  const action = event.action || ''

  if (!resourceId) return

  if (type === 'payment' || action.startsWith('payment.')) {
    const payment = await getMercadoPagoPayment(resourceId)
    await updateFromPaymentResource(payment)
    return
  }

  if (type === 'order' || action.startsWith('order.')) {
    const order = await getMercadoPagoOrder(resourceId)
    await updateFromOrderResource(order)
    return
  }

  if (type.includes('authorized_payment') || action.includes('authorized_payment')) {
    const authorizedPayment = await getAuthorizedPayment(resourceId)
    await updateFromAuthorizedPaymentResource(authorizedPayment)
    return
  }

  if (type.includes('preapproval') || action.includes('preapproval')) {
    const preapproval = await getPreapproval(resourceId)
    await updateFromPreapprovalResource(preapproval)
  }
}

async function updateFromPaymentResource(resource: Record<string, unknown>) {
  const mpPaymentId = getString(resource, 'id')
  const externalReference = getString(resource, 'external_reference')
  const status = mapPaymentStatus(getString(resource, 'status'), getString(resource, 'status_detail'))

  const localPayment = await findPaymentByMercadoPagoIds({ mpPaymentId, externalReference })
  if (!localPayment) return

  const updated = await updatePaymentFromMp(localPayment.id, {
    status,
    mpPaymentId,
    paymentMethod: getString(resource, 'payment_type_id'),
    paymentMethodId: getString(resource, 'payment_method_id'),
    rawMpResponse: sanitizeMpResponse(resource),
  })

  if (status === 'approved') {
    const plan = await getPlanById(updated.planId)
    if (plan) await activatePremiumForPayment(updated, plan)
  }
}

async function updateFromOrderResource(resource: Record<string, unknown>) {
  const summary = extractOrderSummary(resource)
  const externalReference = getString(resource, 'external_reference')
  const status = mapPaymentStatus(summary.status, summary.statusDetail)
  const localPayment = await findPaymentByMercadoPagoIds({
    mpOrderId: summary.orderId,
    mpPaymentId: summary.paymentId,
    externalReference,
  })
  if (!localPayment) return

  const updated = await updatePaymentFromMp(localPayment.id, {
    status,
    mpOrderId: summary.orderId,
    mpPaymentId: summary.paymentId,
    rawMpResponse: sanitizeMpResponse(resource),
  })

  if (status === 'approved') {
    const plan = await getPlanById(updated.planId)
    if (plan) await activatePremiumForPayment(updated, plan)
  }
}

async function updateFromAuthorizedPaymentResource(resource: Record<string, unknown>) {
  const mpPreapprovalId = getString(resource, 'preapproval_id')
  const externalReference = getString(resource, 'external_reference')
  const paymentResource = getRecord(resource, 'payment')
  const mpPaymentId = paymentResource ? getString(paymentResource, 'id') : undefined
  const status = paymentResource
    ? mapPaymentStatus(getString(paymentResource, 'status'), getString(paymentResource, 'status_detail'))
    : mapPaymentStatus(getString(resource, 'status'), getString(resource, 'summarized'))

  if (!mpPreapprovalId && !externalReference) return

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(
      mpPreapprovalId
        ? eq(subscriptions.mpPreapprovalId, mpPreapprovalId)
        : sql`${subscriptions.id} = ${Number(externalReference?.split('_').at(-1) || 0)}`
    )
    .limit(1)

  if (!subscription) return

  const now = new Date()
  const amountCents = amountToCents(getString(resource, 'transaction_amount')) || 0
  const paymentPayload = {
    status,
    mpPaymentId: mpPaymentId || null,
    paymentMethod: getString(paymentResource || {}, 'payment_type_id') || null,
    paymentMethodId: getString(paymentResource || {}, 'payment_method_id') || null,
    rawMpResponse: sanitizeMpResponse(resource),
  }

  if (mpPaymentId) {
    const existingPayment = await findPaymentByMercadoPagoIds({ mpPaymentId })
    if (existingPayment) {
      await updatePaymentFromMp(existingPayment.id, paymentPayload)
    } else {
      await db
        .insert(payments)
        .values({
          userId: subscription.userId,
          subscriptionId: subscription.id,
          planId: subscription.planId,
          mpPaymentId,
          mpPreapprovalId: mpPreapprovalId || subscription.mpPreapprovalId,
          mpExternalReference: externalReference || `ct26_subscription_${subscription.id}_${Date.now()}`,
          idempotencyKey: generateIdempotencyKey(),
          amountCents,
          status,
          rawMpResponse: sanitizeMpResponse(resource),
          processedAt: now,
          paidAt: status === 'approved' ? now : null,
        })
    }
  }

  if (status === 'approved') {
    const periodStart = parseDateValue(getString(resource, 'debit_date')) || now
    const periodEnd = addMonths(periodStart, 1)

    await db
      .update(subscriptions)
      .set({
        status: 'active',
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        paidAt: subscription.paidAt || now,
        updatedAt: now,
      })
      .where(eq(subscriptions.id, subscription.id))

    await setUserPremium(subscription.userId, subscription.id, periodEnd)
  }
}

async function updateFromPreapprovalResource(resource: Record<string, unknown>) {
  const mpPreapprovalId = getString(resource, 'id')
  const externalReference = getString(resource, 'external_reference')
  const status = mapSubscriptionStatus(getString(resource, 'status'))
  if (!mpPreapprovalId && !externalReference) return

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(
      mpPreapprovalId
        ? eq(subscriptions.mpPreapprovalId, mpPreapprovalId)
        : sql`${subscriptions.id} = ${Number(externalReference?.split('_').at(-1) || 0)}`
    )
    .limit(1)

  if (!subscription) return
  const now = new Date()
  const currentPeriodStart = status === 'active'
    ? subscription.currentPeriodStart || now
    : subscription.currentPeriodStart
  const currentPeriodEnd = resolvePeriodEndFromPreapproval(resource, subscription.currentPeriodEnd)
    || (status === 'active' ? addMonths(now, 1) : subscription.currentPeriodEnd)

  await db
    .update(subscriptions)
    .set({
      status,
      currentPeriodStart,
      currentPeriodEnd,
      paidAt: status === 'active' ? subscription.paidAt || now : subscription.paidAt,
      cancelledAt: status === 'cancelled' ? now : subscription.cancelledAt,
      updatedAt: now,
    })
    .where(eq(subscriptions.id, subscription.id))

  if (status === 'active') {
    if (mpPreapprovalId) {
      await db
        .update(payments)
        .set({
          status: 'approved',
          rawMpResponse: sanitizeMpResponse(resource),
          processedAt: now,
          paidAt: now,
          updatedAt: now,
        })
        .where(eq(payments.mpPreapprovalId, mpPreapprovalId))
    }

    await setUserPremium(subscription.userId, subscription.id, currentPeriodEnd)
  }

  // Se cancelou, sincroniza users: mantém Premium até currentPeriodEnd (Netflix model)
  if (status === 'cancelled') {
    const [stillActive] = await db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, subscription.userId), eq(subscriptions.status, 'active')))
      .limit(1)

    if (!stillActive) {
      await db
        .update(users)
        .set({
          planStatus: 'premium',
          subscriptionId: null,
          planExpiresAt: currentPeriodEnd,
          updatedAt: new Date(),
        })
        .where(eq(users.id, subscription.userId))
    }
  }
}

async function syncLatestPendingSubscription(userId: string) {
  const [pending] = await db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'pending')))
    .orderBy(desc(subscriptions.createdAt))
    .limit(1)

  if (!pending?.mpPreapprovalId) return

  const preapproval = await getPreapproval(pending.mpPreapprovalId)
  await updateFromPreapprovalResource(preapproval)
}

async function findPaymentByMercadoPagoIds(input: {
  mpPaymentId?: string | null
  mpOrderId?: string | null
  externalReference?: string | null
}): Promise<PaymentRow | null> {
  const conditions = [
    input.mpPaymentId ? eq(payments.mpPaymentId, input.mpPaymentId) : undefined,
    input.mpOrderId ? eq(payments.mpOrderId, input.mpOrderId) : undefined,
    input.externalReference ? eq(payments.mpExternalReference, input.externalReference) : undefined,
  ].filter(Boolean)

  if (conditions.length === 0) return null

  const [payment] = await db
    .select()
    .from(payments)
    .where(sql.join(conditions, sql` or `))
    .limit(1)

  return payment ?? null
}

async function getPlanById(planId: number): Promise<PaymentPlanRow | null> {
  const [plan] = await db.select().from(plans).where(eq(plans.id, planId)).limit(1)
  return plan ?? null
}

function getWebhookDataId(request: FastifyRequest, body: z.infer<typeof webhookBodySchema>): string | number | null {
  const query = request.query as Record<string, unknown>
  const queryDataId = query['data.id']
  if (typeof queryDataId === 'string' || typeof queryDataId === 'number') return queryDataId
  return body.data?.id ?? null
}

function getString(resource: Record<string, unknown>, key: string): string | undefined {
  const value = resource[key]
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return undefined
}

function getRecord(resource: Record<string, unknown>, key: string): Record<string, unknown> | null {
  const value = resource[key]
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function parseDateValue(value?: string): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function resolvePeriodEndFromPreapproval(resource: Record<string, unknown> | null, fallback: Date | null): Date | null {
  if (!resource) return fallback
  const nextPaymentDate = parseDateValue(getString(resource, 'next_payment_date'))
  if (nextPaymentDate) return nextPaymentDate

  const summarized = getRecord(resource, 'summarized')
  const lastChargedDate = summarized ? parseDateValue(getString(summarized, 'last_charged_date')) : null
  if (lastChargedDate) return addMonths(lastChargedDate, 1)

  return fallback
}

function amountToCents(value?: string): number {
  if (!value) return 0
  const amount = Number(value)
  if (!Number.isFinite(amount)) return 0
  return Math.round(amount * 100)
}

function getNestedArray(resource: Record<string, unknown>, path: string[]): unknown[] {
  let cursor: unknown = resource
  for (const key of path) {
    if (!cursor || typeof cursor !== 'object') return []
    cursor = (cursor as Record<string, unknown>)[key]
  }
  return Array.isArray(cursor) ? cursor : []
}

function handleMercadoPagoError(reply: { status: (code: number) => { send: (payload: unknown) => void } }, error: unknown) {
  if (error instanceof MercadoPagoApiError) {
    return reply.status(502).send({
      error: 'mercado_pago_error',
      status: error.status,
      details: sanitizeMpResponse(error.response as Record<string, unknown>),
    })
  }

  const message = error instanceof Error ? error.message : 'Unexpected error'
  return reply.status(500).send({ error: 'payment_processing_error', message })
}

function logPaymentProviderError(request: FastifyRequest, error: unknown, message: string) {
  if (error instanceof MercadoPagoApiError) {
    logPaymentProviderIssue(request, {
      status: error.status,
      details: sanitizeMpResponse(error.response as Record<string, unknown>),
    }, message)
    return
  }

  logPaymentProviderIssue(request, {
    error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error,
  }, message)
}

function logPaymentProviderIssue(request: FastifyRequest, data: Record<string, unknown>, message: string) {
  const logData = {
    credentialMode: getMercadoPagoCredentialMode(),
    ...data,
  }

  request.log.error(logData, message)

  // systemd sometimes makes it easier to find plain stderr lines than request-scoped JSON logs.
  console.error(JSON.stringify({
    level: 'error',
    source: 'payments',
    reqId: request.id,
    msg: message,
    ...logData,
  }))
}

function getMercadoPagoCredentialMode() {
  if (env.MP_ACCESS_TOKEN.startsWith('TEST-')) return 'test'
  if (env.MP_ACCESS_TOKEN.startsWith('APP_USR-')) return 'production'
  if (!env.MP_ACCESS_TOKEN) return 'missing'
  return 'unknown'
}
