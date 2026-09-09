import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft } from '@phosphor-icons/react'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

export default function TermsPage() {
  const navigate = useNavigate()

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
            Termos de Uso
          </h1>
        </motion.div>

        {/* Content */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="space-y-8 text-sm leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              1. Aceitação dos Termos
            </h2>
            <p>
              Ao acessar e usar o CopaTracker26, você concorda com estes Termos de Uso. Se não concordar com qualquer parte destes termos, não utilize o serviço. O CopaTracker26 é um projeto independente, sem vínculo oficial com a Panini, FIFA ou Coca-Cola.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              2. Descrição do Serviço
            </h2>
            <p>
              O CopaTracker26 é uma ferramenta de acompanhamento de álbuns de figurinhas da Copa do Mundo 2026. Oferecemos funcionalidades para criar álbuns compartilhados, marcar figurinhas coladas, controlar faltantes e organizar repetidas para trocas.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              3. Contas de Usuário
            </h2>
            <p>
              Para usar o serviço, você precisa criar uma conta fornecendo um nome, email e senha. Você é responsável por manter a confidencialidade de sua senha e por todas as atividades que ocorrem em sua conta.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              4. Propriedade Intelectual
            </h2>
            <p>
              Todas as marcas registradas, logotipos e nomes comerciais mencionados no serviço (incluindo, mas não se limitando a, Copa do Mundo, Panini, FIFA e Coca-Cola) são de propriedade de seus respectivos donos. O CopaTracker26 não possui afiliação, endosso ou patrocínio por parte dessas entidades.
            </p>
            <p>
              O design, código e funcionalidades originais do CopaTracker26 são protegidos por direitos autorais. O código-fonte está disponível sob licença MIT no GitHub.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              5. Planos e Pagamentos
            </h2>
            <p>
              Oferecemos planos gratuitos e pagos. Os planos pagos (Premium) são processados via Mercado Pago. Pagamentos são finais, exceto nos casos previstos na política de reembolso (7 dias para assinaturas mensais).
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              6. Conduta do Usuário
            </h2>
            <p>
              Você concorda em não usar o serviço para fins ilegais, não tentar acessar dados de outros usuários sem autorização, não distribuir malware ou tentar comprometer a segurança da plataforma.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              7. Limitação de Responsabilidade
            </h2>
            <p>
              O CopaTracker26 é fornecido "como está", sem garantias de qualquer tipo. Não nos responsabilizamos por perda de dados, lucros cessantes ou danos indiretos resultantes do uso do serviço.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              8. Modificações
            </h2>
            <p>
              Reservamos o direito de modificar estes termos a qualquer momento. Alterações significativas serão comunicadas por email ou notificação no app.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              9. Encerramento
            </h2>
            <p>
              Podemos suspender ou encerrar sua conta se violar estes termos. Você pode encerrar sua conta a qualquer momento através das Configurações do app.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              10. Contato
            </h2>
            <p>
              Dúvidas sobre estes termos? Entre em contato:{' '}
              <a
                href="mailto:cristianstoe@copatracker.app"
                className="underline hover:text-[var(--accent-primary)] transition-colors"
                style={{ color: 'var(--accent-primary)' }}
              >
                cristianstoe@copatracker.app
              </a>
            </p>
          </section>

          <p className="text-xs text-center pt-4" style={{ color: 'var(--text-muted)' }}>
            Última atualização: Maio de 2026
          </p>
        </motion.div>
      </div>
    </div>
  )
}
