import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ShieldCheck, Lock, Eye, Trash, HardDrives } from '@phosphor-icons/react'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

export default function PrivacyPage() {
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
            Política de Privacidade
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
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-primary-dim)', color: 'var(--accent-primary)' }}
              >
                <ShieldCheck size={20} weight="fill" />
              </div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                Compromisso com sua Privacidade
              </h2>
            </div>
            <p>
              O CopaTracker26 leva sua privacidade a sério. Esta política explica como coletamos, usamos e protegemos suas informações pessoais. Ao usar nosso serviço, você concorda com as práticas descritas aqui.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-info-dim)', color: 'var(--accent-info)' }}
              >
                <Eye size={20} weight="fill" />
              </div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                Dados que Coletamos
              </h2>
            </div>
            <ul className="space-y-3 list-disc list-inside">
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Dados de cadastro:</strong> nome, endereço de email e hash de senha. Não armazenamos senhas em texto plano.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Dados do álbum:</strong> quais figurinhas você marcou como coladas, faltantes ou repetidas, e em quais álbuns compartilhados participa.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Dados de sessão:</strong> cookies HTTP-only para manter você autenticado de forma segura.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>Dados de pagamento:</strong> quando você adquire o Premium, processamos pagamentos via Mercado Pago. Não armazenamos dados de cartão de crédito em nossos servidores.
              </li>
            </ul>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-warm-dim)', color: 'var(--accent-warm)' }}
              >
                <Lock size={20} weight="fill" />
              </div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                Como Usamos seus Dados
              </h2>
            </div>
            <ul className="space-y-3 list-disc list-inside">
              <li>Para fornecer e melhorar o serviço de acompanhamento de figurinhas.</li>
              <li>Para sincronizar seu progresso entre dispositivos.</li>
              <li>Para processar pagamentos e gerenciar assinaturas Premium.</li>
              <li>Para enviar comunicações importantes sobre sua conta (não enviamos spam).</li>
            </ul>
            <p className="pt-2">
              <strong style={{ color: 'var(--text-primary)' }}>Não vendemos seus dados</strong> para terceiros. Nunca.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-primary-dim)', color: 'var(--accent-primary)' }}
              >
                <HardDrives size={20} weight="fill" />
              </div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                Onde seus Dados ficam Armazenados
              </h2>
            </div>
            <p>
              Seus dados são armazenados em servidores seguros hospedados em provedores de nuvem confiáveis. Utilizamos PostgreSQL como banco de dados com criptografia em trânsito (TLS/SSL) e práticas de segurança atualizadas.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-danger-dim)', color: 'var(--accent-danger)' }}
              >
                <Trash size={20} weight="fill" />
              </div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                Seus Direitos (LGPD)
              </h2>
            </div>
            <p>De acordo com a Lei Geral de Proteção de Dados (LGPD), você tem os seguintes direitos:</p>
            <ul className="space-y-3 list-disc list-inside">
              <li><strong style={{ color: 'var(--text-primary)' }}>Acesso:</strong> solicitar uma cópia de todos os seus dados.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Correção:</strong> atualizar informações incorretas.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Exclusão:</strong> pedir a remoção completa de sua conta e dados (direito ao esquecimento).</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Portabilidade:</strong> receber seus dados em formato legível por máquina.</li>
            </ul>
            <p className="pt-2">
              Para exercer esses direitos, acesse as <span className="cursor-pointer underline" style={{ color: 'var(--accent-primary)' }} onClick={() => navigate('/settings')}>Configurações</span> ou entre em contato conosco.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              Cookies e Tecnologias Semelhantes
            </h2>
            <p>
              Utilizamos cookies estritamente necessários para autenticação e sessão. Não utilizamos cookies de rastreamento de terceiros para publicidade.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              Alterações nesta Política
            </h2>
            <p>
              Podemos atualizar esta política ocasionalmente. Notificaremos sobre mudanças significativas por email ou notificação no app.
            </p>
          </section>

          <section className="glass-card rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              Contato
            </h2>
            <p>
              Dúvidas sobre privacidade? Entre em contato:{' '}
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
