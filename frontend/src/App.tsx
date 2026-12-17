import React, { useEffect, useState, useMemo } from 'react';
import { BRAND_CONFIG } from './config/branding';
import {
  Heart,
  ShieldCheck,
  MapPin,
  Truck,
  QrCode,
  Upload,
  CheckCircle2,
  FileText,
  Camera,
  Receipt,
  Search,
  Filter,
  LogIn,
  LogOut,
  PlusCircle,
  Copy,
  Check,
  ExternalLink,
  Building2,
  Send,
  LayoutDashboard,
  Home,
  X,
} from 'lucide-react';

// ============================================================================
// 1. PARAMETRIZAÇÃO DE BRANDING (Fácil alteração futura conforme PRD)
// ============================================================================
const loadDemoState = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(`doe-mais-vida:${key}`);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};

// ============================================================================
// 2. TIPAGENS (TYPESCRIPT)
// ============================================================================
type UserRole = 'VISITANTE' | 'DOADOR' | 'ADMIN_MASTER';

type StatusInstituicao = 'PENDENTE' | 'APROVADA' | 'REPROVADA';
type StatusCampanha = 'ATIVA' | 'META_ATINGIDA' | 'CONCLUIDA';
type ModalidadeDoacao = 'PIX' | 'COLETA' | 'ENTREGA_PRESENCIAL';

interface UserSession {
  id: string;
  nomeCompleto: string;
  email: string;
  whatsapp: string;
  role: UserRole;
  endereco?: string;
}

interface Instituicao {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  enderecoCompleto: string;
  responsavelNome: string;
  responsavelWhatsapp: string;
  status: StatusInstituicao;
  documentos: string[];
}

interface PrestacaoContas {
  resumoExecutivo: string;
  notasFiscais: { titulo: string; url: string; valor: string }[];
  extratosBancarios: { titulo?: string; periodo: string; url: string }[];
  fotosEntrega: string[];
  dataPublicacao: string;
}

interface Campanha {
  id: string;
  instituicaoId: string;
  instituicaoNome: string;
  enderecoInstituicao: string;
  horarioEntrega: string;
  titulo: string;
  descricao: string;
  capaUrl: string;
  categoria: string;
  publicoCausa: string;
  unidadeMeta: string;
  metaTotal: number;
  arrecadadoAtual: number;
  aceitaEntrega: boolean;
  aceitaColeta: boolean;
  aceitaPix: boolean;
  chavePix?: string;
  itensAceitos?: { nome: string; unidade: string }[];
  status: StatusCampanha;
  prestacaoContas?: PrestacaoContas;
}

interface DoacaoRegistro {
  id: string;
  doadorId?: string;
  campanhaId: string;
  campanhaTitulo: string;
  doadorNome: string;
  doadorWhatsapp: string;
  modalidade: ModalidadeDoacao;
  quantidadeOuValor: number;
  unidade: string;
  itens?: { nome: string; quantidade: number; unidade: string }[];
  descricaoItens?: string;
  comprovanteNome?: string;
  enderecoColeta?: string;
  preferenciaTurno?: string;
  status: 'PENDENTE_VALIDACAO' | 'APROVADA' | 'REJEITADA' | 'AGENDADA';
  data: string;
}


// ============================================================================
// 3. DADOS INICIAIS REALISTAS (SEED PARA TESTE IMEDIATO NO VSCODE)
// ============================================================================
const INITIAL_INSTITUICOES: Instituicao[] = [
  {
    id: 'inst-1',
    razaoSocial: 'Associação Lar dos Velhinhos São Vicente',
    nomeFantasia: 'Lar São Vicente de Paulo',
    cnpj: '12.345.678/0001-90',
    enderecoCompleto: 'QNM 18 Conjunto H, Lote 12 - Ceilândia, Brasília - DF',
    responsavelNome: 'Maria Helena Souza',
    responsavelWhatsapp: '(61) 99123-4567',
    status: 'APROVADA',
    documentos: ['Estatuto_Social.pdf', 'Ata_Posse_2026.pdf', 'Comprovante_CEB.pdf'],
  },
  {
    id: 'inst-2',
    razaoSocial: 'Centro de Educação Infantil Semente do Amanhã',
    nomeFantasia: 'Creche Semente do Amanhã',
    cnpj: '98.765.432/0001-10',
    enderecoCompleto: 'Quadra 04 Conjunto C, Casa 22 - Sobradinho, Brasília - DF',
    responsavelNome: 'Carlos Eduardo Lima',
    responsavelWhatsapp: '(61) 99876-5432',
    status: 'APROVADA',
    documentos: ['Estatuto_Creche.pdf', 'Ata_Diretoria.pdf'],
  },
  {
    id: 'inst-3',
    razaoSocial: 'Instituto Recomeçar Apoio e Reabilitação',
    nomeFantasia: 'Clínica Social Recomeçar',
    cnpj: '45.111.222/0001-55',
    enderecoCompleto: 'SHCGN 708 Bloco B - Asa Norte, Brasília - DF',
    responsavelNome: 'Dr. Roberto Mendes',
    responsavelWhatsapp: '(61) 98111-2233',
    status: 'PENDENTE',
    documentos: ['Estatuto_Inst_Recomecar.pdf', 'Alvara_Funcionamento.pdf'],
  },
];

const INITIAL_CAMPANHAS: Campanha[] = [
  {
    id: 'camp-1',
    instituicaoId: 'inst-1',
    instituicaoNome: 'Lar São Vicente de Paulo',
    enderecoInstituicao: 'QNM 18 Conjunto H, Lote 12 - Ceilândia, Brasília - DF',
    horarioEntrega: 'Seg a Sáb, das 08h às 17h',
    titulo: 'Doação para o Lar dos Velhinhos Bezerra',
    descricao:
      'Ajude a garantir mais conforto e cuidado para os idosos atendidos pelo Lar. Sua contribuição será destinada às necessidades mais urgentes da instituição.',
    capaUrl:
      'https://images.unsplash.com/photo-1581579438747-1dc8d17bbce4?auto=format&fit=crop&w=900&q=80',
    categoria: 'Agasalho',
    publicoCausa: 'Asilos de Idosos',
    unidadeMeta: 'itens',
    metaTotal: 100,
    arrecadadoAtual: 72,
    aceitaEntrega: true,
    aceitaColeta: true,
    aceitaPix: true,
    chavePix: 'doacoes@larsaovicente.org.br',
    itensAceitos: [{ nome: 'Dinheiro', unidade: 'R$' }, { nome: 'Leite', unidade: 'litros' }, { nome: 'Fraldas geriátricas', unidade: 'pacotes' }, { nome: 'Agasalhos', unidade: 'peças' }],
    status: 'ATIVA',
  },
  {
    id: 'camp-2',
    instituicaoId: 'inst-2',
    instituicaoNome: 'Creche Semente do Amanhã',
    enderecoInstituicao: 'Quadra 04 Conjunto C, Casa 22 - Sobradinho, Brasília - DF',
    horarioEntrega: 'Seg a Sex, das 07h30 às 18h',
    titulo: 'Alimentação para a Creche Semente do Amanhã',
    descricao:
      'Garanta o café da manhã e o lanche nutritivo de 65 crianças de 1 a 5 anos atendidas em período integral.',
    capaUrl:
      'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=900&q=80',
    categoria: 'Leite',
    publicoCausa: 'Creches',
    unidadeMeta: 'litros',
    metaTotal: 300,
    arrecadadoAtual: 185,
    aceitaEntrega: true,
    aceitaColeta: false,
    aceitaPix: true,
    chavePix: '98.765.432/0001-10',
    itensAceitos: [{ nome: 'Dinheiro', unidade: 'R$' }, { nome: 'Leite', unidade: 'litros' }, { nome: 'Cestas básicas', unidade: 'cestas' }],
    status: 'ATIVA',
  },
  {
    id: 'camp-3',
    instituicaoId: 'inst-1',
    instituicaoNome: 'Lar São Vicente de Paulo',
    enderecoInstituicao: 'QNM 18 Conjunto H, Lote 12 - Ceilândia, Brasília - DF',
    horarioEntrega: 'Concluída',
    titulo: 'Doação de cestas básicas para famílias',
    descricao:
      'Distribuição mensal de cestas básicas completas para 40 famílias em situação de insegurança alimentar acompanhadas pela assistência social.',
    capaUrl:
      'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=900&q=80',
    categoria: 'Cestas Básicas',
    publicoCausa: 'Famílias Vulneráveis',
    unidadeMeta: 'cestas',
    metaTotal: 40,
    arrecadadoAtual: 40,
    aceitaEntrega: false,
    aceitaColeta: false,
    aceitaPix: false,
    itensAceitos: [{ nome: 'Dinheiro', unidade: 'R$' }, { nome: 'Cestas básicas', unidade: 'cestas' }],
    status: 'CONCLUIDA',
    prestacaoContas: {
      resumoExecutivo:
        '100% da meta atingida! Foram adquiridas 40 cestas básicas de 22kg cada no Atacadão Regional e entregues diretamente às famílias cadastradas com assinatura de recebimento.',
      notasFiscais: [
        { titulo: 'NF-e #004892 - Atacadão Alimentos LTDA', url: '#', valor: 'R$ 4.800,00' },
      ],
      extratosBancarios: [
        { titulo: 'Extrato Conta Específica Campanha - Outubro/2026', periodo: '01/10 a 31/10/2026', url: '#' },
      ],
      fotosEntrega: [
        'https://images.unsplash.com/photo-1593113630400-ea4288922497?auto=format&fit=crop&w=600&q=80',
        'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=600&q=80',
      ],
      dataPublicacao: '10/12/2026',
    },
  },
];

const INITIAL_DOACOES: DoacaoRegistro[] = [
  {
    id: 'doa-101',
    doadorId: 'doador-1',
    campanhaId: 'camp-1',
    campanhaTitulo: 'Inverno Acolhedor & Fraldas Geriátricas',
    doadorNome: 'Fernando Porto',
    doadorWhatsapp: '(61) 99888-7766',
    modalidade: 'PIX',
    quantidadeOuValor: 15,
    unidade: 'itens',
    descricaoItens: 'Transferência Pix equivalente a 15 pacotes de fraldas (R$ 450,00)',
    comprovanteNome: 'comprovante_pix_nubank_15dez.pdf',
    status: 'PENDENTE_VALIDACAO',
    data: '15/12/2026 09:42',
  },
  {
    id: 'doa-102',
    campanhaId: 'camp-1',
    campanhaTitulo: 'Inverno Acolhedor & Fraldas Geriátricas',
    doadorNome: 'Marcos Vinícius',
    doadorWhatsapp: '(61) 98444-1122',
    modalidade: 'COLETA',
    quantidadeOuValor: 12,
    unidade: 'itens',
    descricaoItens: '2 caixas com 12 cobertores novos e agasalhos higienizados',
    enderecoColeta: 'SQN 308 Bloco D Apto 204 - Asa Norte',
    preferenciaTurno: 'Quarta-feira - Período da Manhã (09h às 12h)',
    status: 'AGENDADA',
    data: '14/12/2026 16:15',
  },
];


const ITENS_PREDEFINIDOS = [
  { nome: 'Dinheiro', unidade: 'R$' },
  { nome: 'Leite', unidade: 'litros' },
  { nome: 'Cestas básicas', unidade: 'cestas' },
  { nome: 'Agasalhos', unidade: 'peças' },
  { nome: 'Fraldas', unidade: 'pacotes' },
  { nome: 'Roupas', unidade: 'peças' },
  { nome: 'Materiais de higiene', unidade: 'kits' },
];

// ============================================================================
// 4. COMPONENTE PRINCIPAL
// ============================================================================
export default function App() {
  // Estado de Autenticação / Sessão
  const [user, setUser] = useState<UserSession | null>(() => loadDemoState('user', null));
  const [activeTab, setActiveTab] = useState<'vitrine' | 'transparencia' | 'minhas-doacoes' | 'admin'>('vitrine');

  // Dados da Plataforma
  const [instituicoes, setInstituicoes] = useState<Instituicao[]>(() => loadDemoState('instituicoes', INITIAL_INSTITUICOES));
  const [campanhas, setCampanhas] = useState<Campanha[]>(() => loadDemoState('campanhas', INITIAL_CAMPANHAS));
  const [doacoes, setDoacoes] = useState<DoacaoRegistro[]>(() => loadDemoState('doacoes', INITIAL_DOACOES));

  useEffect(() => { localStorage.setItem('doe-mais-vida:user', JSON.stringify(user)); }, [user]);
  useEffect(() => { localStorage.setItem('doe-mais-vida:instituicoes', JSON.stringify(instituicoes)); }, [instituicoes]);
  useEffect(() => { localStorage.setItem('doe-mais-vida:campanhas', JSON.stringify(campanhas)); }, [campanhas]);
  useEffect(() => { localStorage.setItem('doe-mais-vida:doacoes', JSON.stringify(doacoes)); }, [doacoes]);

  // Filtros Combináveis (Seção 4.1 do PRD)
  const [filtroInstituicao, setFiltroInstituicao] = useState('Todas');
  const [buscaTexto, setBuscaTexto] = useState('');
  const [buscaTransparencia, setBuscaTransparencia] = useState('');

  // Modais
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'LOGIN' | 'CADASTRO_DOADOR' | 'CADASTRO_INSTITUICAO'>('LOGIN');
  const [campanhaSelecionadaDoacao, setCampanhaSelecionadaDoacao] = useState<Campanha | null>(null);
  const [campanhaPrestacaoModal, setCampanhaPrestacaoModal] = useState<Campanha | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  // Filtragem de Campanhas Ativas
  const campanhasAtivasFiltradas = useMemo(() => {
    return campanhas.filter((c) => {
      if (c.status === 'CONCLUIDA') return false;
      const matchBusca =
        c.titulo.toLowerCase().includes(buscaTexto.toLowerCase()) ||
        c.instituicaoNome.toLowerCase().includes(buscaTexto.toLowerCase()) ||
        (c.itensAceitos || []).some((item) => item.nome.toLowerCase().includes(buscaTexto.toLowerCase()));
      const matchInstituicao = filtroInstituicao === 'Todas' || c.instituicaoNome === filtroInstituicao;
      return matchInstituicao && matchBusca;
    });
  }, [campanhas, filtroInstituicao, buscaTexto]);

  const campanhasConcluidas = useMemo(
    () => campanhas.filter((c) => c.status === 'CONCLUIDA' && `${c.titulo} ${c.instituicaoNome}`.toLowerCase().includes(buscaTransparencia.toLowerCase())),
    [campanhas, buscaTransparencia]
  );
  const minhasDoacoes = useMemo(
    () => doacoes.filter((doacao) => doacao.doadorId ? doacao.doadorId === user?.id : doacao.doadorNome === user?.nomeCompleto),
    [doacoes, user]
  );

  // Ações Rápidas de Demonstração (Simulação de Perfis)
  const loginRapido = (role: UserRole) => {
    if (role === 'ADMIN_MASTER') {
      setUser({
        id: 'admin-1',
        nomeCompleto: 'Alexandre (Admin Master)',
        email: 'alexandre@doemaisvida.org.br',
        whatsapp: '(61) 99999-0001',
        role: 'ADMIN_MASTER',
      });
      setActiveTab('admin');
      notify('Logado como Administrador Master (Alexandre)');
    } else if (role === 'DOADOR') {
      setUser({
        id: 'doador-1',
        nomeCompleto: 'Fernando Porto',
        email: 'fernando@email.com',
        whatsapp: '(61) 99888-7766',
        role: 'DOADOR',
        endereco: 'Asa Norte, Brasília - DF',
      });
      setActiveTab('vitrine');
      notify('Bem-vindo de volta, Fernando!');
    }
    setShowAuthModal(false);
  };

  const handleLogout = () => {
    setUser(null);
    setActiveTab('vitrine');
    notify('Você saiu da sua conta. Modo Visitante ativado.');
  };

  // ==========================================================================
  // HANDLERS ADMIN MASTER
  // ==========================================================================
  const handleStatusInstituicao = (id: string, novoStatus: StatusInstituicao) => {
    setInstituicoes((prev) =>
      prev.map((inst) => (inst.id === id ? { ...inst, status: novoStatus } : inst))
    );
    notify(
      novoStatus === 'APROVADA'
        ? 'Instituição aprovada! Agora ela pode receber campanhas.'
        : 'Cadastro da instituição reprovado.'
    );
  };

  const handleValidarPix = (doacao: DoacaoRegistro, aprovado: boolean) => {
    setDoacoes((prev) =>
      prev.map((d) =>
        d.id === doacao.id ? { ...d, status: aprovado ? 'APROVADA' : 'REJEITADA' } : d
      )
    );

    if (aprovado) {
      setCampanhas((prev) =>
        prev.map((c) => {
          if (c.id !== doacao.campanhaId) return c;
          const novoTotal = c.arrecadadoAtual + doacao.quantidadeOuValor;
          return {
            ...c,
            arrecadadoAtual: novoTotal,
            status: novoTotal >= c.metaTotal ? 'META_ATINGIDA' : c.status,
          };
        })
      );
      notify(`Comprovante Pix validado! +${doacao.quantidadeOuValor} ${doacao.unidade} somados à barra de progresso.`);
    } else {
      notify('Comprovante Pix rejeitado.');
    }
  };


  return (
    <div
      className="min-h-screen flex flex-col font-sans text-slate-800 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0"
      style={{ backgroundColor: BRAND_CONFIG.colors.warmBeige }}
    >
      {/* TOAST DE FEEDBACK */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 max-w-md bg-[#0C2D57] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-fade-in border border-sky-300/30">
          <CheckCircle2 className="w-5 h-5 text-orange-400 shrink-0" />
          <p className="text-sm font-medium">{toastMessage}</p>
        </div>
      )}

      {/* ====================================================================
          HEADER SUPERIOR (RESPONSIVO DESKTOP & MOBILE)
      ==================================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-sky-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 md:h-20 flex items-center justify-between gap-4">
          {/* Logo & Branding Parametrizado */}
          <div
            onClick={() => setActiveTab('vitrine')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="h-11 md:h-14 flex items-center">
              <img
                src={BRAND_CONFIG.logoUrl}
                alt={BRAND_CONFIG.appName}
                className="h-full w-auto object-contain"
                onError={(e) => {
                  // Fallback elegante caso a imagem ainda não tenha sido salva em public/logo.png
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <div className="hidden flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-[#0C2D57] flex items-center justify-center text-white shadow-sm">
                  <Heart className="w-6 h-6 text-orange-400 fill-orange-400" />
                </div>
                <span className="text-xl font-extrabold tracking-tight text-[#0C2D57]">
                  Doe <span className="text-orange-500">+Vida</span>
                </span>
              </div>
            </div>
            <span className="hidden lg:inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-sky-50 text-[#0C2D57] border border-sky-200">
              {BRAND_CONFIG.tagline}
            </span>
          </div>

          {/* Navegação Desktop */}
          <nav className="hidden md:flex items-center gap-2">
            <button
              onClick={() => setActiveTab('vitrine')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                activeTab === 'vitrine'
                  ? 'bg-[#E8F2FA] text-[#0C2D57]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Home className="w-4 h-4" />
              Campanhas Ativas
            </button>

            <button
              onClick={() => setActiveTab('transparencia')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                activeTab === 'transparencia'
                  ? 'bg-[#E8F2FA] text-[#0C2D57]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Transparência & Concluídas
            </button>

            {user?.role === 'DOADOR' && (
              <button
                onClick={() => setActiveTab('minhas-doacoes')}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                  activeTab === 'minhas-doacoes'
                    ? 'bg-[#E8F2FA] text-[#0C2D57]'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Heart className="w-4 h-4 text-orange-500" />
                Minhas Doações
              </button>
            )}

            {user?.role === 'ADMIN_MASTER' && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                  activeTab === 'admin'
                    ? 'bg-[#0C2D57] text-white shadow-sm'
                    : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Painel Admin Master
              </button>
            )}
          </nav>

          {/* Ações de Login / Perfil */}
          <div className="flex items-center gap-2">
            {!user ? (
              <button
                onClick={() => {
                  setAuthMode('LOGIN');
                  setShowAuthModal(true);
                }}
                className="bg-[#0C2D57] hover:bg-[#143d73] text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar / Cadastrar</span>
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-bold text-[#0C2D57]">{user.nomeCompleto}</p>
                  <p className="text-[11px] text-slate-500">
                    {user.role === 'ADMIN_MASTER' ? 'Administrador Master' : 'Doador Verificado'}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sair"
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ====================================================================
          CONTEÚDO PRINCIPAL
      ==================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 md:py-8">
        {/* ------------------------------------------------------------------
            ABA 1: VITRINE DE CAMPANHAS ATIVAS (VISITANTE & LOGADO)
        ------------------------------------------------------------------ */}
        {activeTab === 'vitrine' && (
          <div className="space-y-6">
            {/* Hero Banner Acolhedor (Azul Claro & Bege) */}
            <section className="rounded-3xl bg-gradient-to-r from-[#0C2D57] via-[#134078] to-[#1B5299] text-white p-6 md:p-10 shadow-md relative overflow-hidden">
              <div className="max-w-2xl space-y-4 relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-sky-100 text-xs font-semibold backdrop-blur-sm">
                  <ShieldCheck className="w-4 h-4 text-orange-400" />
                  100% das instituições auditadas documentalmente
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                  {user ? `Olá, ${user.nomeCompleto.split(' ')[0]}! Vamos fazer o bem hoje?` : 'Uma causa pode mudar muitas vidas. Escolha a sua.'}
                </h1>
                <p className="text-sky-100 text-sm sm:text-base leading-relaxed">
                  Encontre uma campanha, escolha os itens e quantidades que deseja doar e acompanhe cada etapa com transparência.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => setActiveTab('transparencia')}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-5 py-3 rounded-xl shadow transition flex items-center gap-2"
                  >
                    <Receipt className="w-4 h-4" />
                    Acompanhar resultados
                  </button>
                  {!user && (
                    <button
                      onClick={() => {
                        setAuthMode('CADASTRO_INSTITUICAO');
                        setShowAuthModal(true);
                      }}
                      className="bg-white/15 hover:bg-white/25 text-white font-semibold text-sm px-5 py-3 rounded-xl transition flex items-center gap-2"
                    >
                      <Building2 className="w-4 h-4" />
                      Sou uma instituição
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Barra de Filtros Combináveis (Seção 4.1 do PRD) */}
            <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-sky-100 space-y-4">
              <div className="flex flex-col md:flex-row gap-3 justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={buscaTexto}
                    onChange={(e) => setBuscaTexto(e.target.value)}
                    placeholder="Busque uma causa ou instituição"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8F4EC]/70 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0C2D57]"
                  />
                </div>

              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                <Filter className="w-4 h-4 text-[#0C2D57] shrink-0" />
                {['Todas', ...Array.from(new Set(campanhas.filter((c) => c.status !== 'CONCLUIDA').map((c) => c.instituicaoNome)))].map((nome) => (
                  <button
                    key={nome}
                    onClick={() => setFiltroInstituicao(nome)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                      filtroInstituicao === nome
                        ? 'bg-[#0C2D57] text-white shadow-sm'
                        : 'bg-[#F8F4EC] text-slate-700 hover:bg-sky-100'
                    }`}
                  >
                    {nome === 'Todas' ? 'Todas as instituições' : nome}
                  </button>
                ))}
              </div>
            </section>

            {/* Grid de Campanhas */}
            {campanhasAtivasFiltradas.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-sky-100">
                <p className="text-slate-500 font-medium">
                  Nenhuma campanha ativa encontrada para os filtros selecionados.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {campanhasAtivasFiltradas.map((camp) => {
                  const percentual = Math.min(
                    100,
                    Math.round((camp.arrecadadoAtual / camp.metaTotal) * 100)
                  );

                  return (
                    <article
                      key={camp.id}
                      className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition border border-sky-100 flex flex-col"
                    >
                      {/* Foto de Capa + Badges */}
                      <div className="relative h-48 bg-slate-200">
                        <img
                          src={camp.capaUrl}
                          alt={camp.titulo}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        </div>
                      </div>

                      {/* Corpo do Card */}
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <ShieldCheck className="w-4 h-4 shrink-0" />
                            <span>{camp.instituicaoNome}</span>
                          </div>
                          <h2 className="text-lg font-extrabold text-[#0C2D57] leading-snug">
                            {camp.titulo}
                          </h2>
                          <p className="text-sm text-slate-600 line-clamp-3">{camp.descricao}</p>
                          <div className="flex flex-wrap gap-1.5 pt-2">
                            {(camp.itensAceitos || []).map((item) => (
                              <span key={`${item.nome}-${item.unidade}`} className="rounded-full bg-[#E8F2FA] px-2.5 py-1 text-[11px] font-semibold text-[#0C2D57]">
                                {item.nome}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Barra de Progresso em Tempo Real */}
                        <div className="space-y-2 pt-2">
                          <div className="flex justify-between items-end text-xs font-bold">
                            <span className="text-[#0C2D57]">{percentual}% concluído</span>
                            <span className="text-slate-500">
                              {camp.arrecadadoAtual} de {camp.metaTotal} {camp.unidadeMeta}
                            </span>
                          </div>
                          <div className="w-full h-3 bg-[#E8F2FA] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#0C2D57] to-orange-500 rounded-full transition-all duration-500"
                              style={{ width: `${percentual}%` }}
                            />
                          </div>

                          {/* Modalidades Habilitadas */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {camp.aceitaPix && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                                Pix
                              </span>
                            )}
                            {camp.aceitaColeta && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                Coleta em Casa
                              </span>
                            )}
                            {camp.aceitaEntrega && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                Entrega Local
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Botões de Ação */}
                        <div className="pt-2 space-y-2">
                          <button
                            onClick={() => {
                              if (!user) {
                                notify('Faça login ou cadastre-se rapidamente para registrar sua doação.');
                                setAuthMode('CADASTRO_DOADOR');
                                setShowAuthModal(true);
                                return;
                              }
                              setCampanhaSelecionadaDoacao(camp);
                            }}
                            className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2"
                          >
                            <Heart className="w-4 h-4 fill-white" />
                            Quero Doar
                          </button>

                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------
            ABA 2: VITRINE PÚBLICA DE TRANSPARÊNCIA (VISITANTE & LOGADO)
        ------------------------------------------------------------------ */}
        {activeTab === 'transparencia' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
              <h1 className="text-2xl font-extrabold text-[#0C2D57]">
                    Transparência que você pode acompanhar
                  </h1>
                  <p className="text-sm text-slate-600">
                    Veja o que foi arrecadado, como cada doação foi usada e os registros das entregas. Aberto para todos.
                  </p>
                </div>
              </div>
              <label className="relative mt-4 block">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={buscaTransparencia} onChange={(e) => setBuscaTransparencia(e.target.value)} placeholder="Buscar por causa ou instituição" className="min-h-12 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 text-sm" />
              </label>
            </div>

            <div className="space-y-6">
              {campanhasConcluidas.length === 0 && (
                <div className="rounded-3xl border border-dashed border-emerald-200 bg-white p-8 text-center sm:p-12">
                  <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" />
                  <h2 className="mt-3 text-lg font-extrabold text-[#0C2D57]">{buscaTransparencia ? 'Nenhuma prestação encontrada' : 'As prestações publicadas aparecerão aqui'}</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{buscaTransparencia ? 'Tente buscar por outro nome de causa ou instituição.' : 'Assim que uma campanha concluir e tiver seus comprovantes publicados, qualquer pessoa poderá conferir os resultados nesta página.'}</p>
                  {buscaTransparencia ? <button onClick={() => setBuscaTransparencia('')} className="mt-5 min-h-11 rounded-xl bg-[#0C2D57] px-5 text-sm font-bold text-white">Limpar busca</button> : <button onClick={() => setActiveTab('vitrine')} className="mt-5 min-h-11 rounded-xl bg-[#0C2D57] px-5 text-sm font-bold text-white">Conhecer as causas</button>}
                </div>
              )}
              {campanhasConcluidas.map((camp) => (
                <div
                  key={camp.id}
                  className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-5"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 mb-2">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Prestação publicada • {camp.prestacaoContas?.dataPublicacao}
                      </span>
                      <h2 className="text-xl font-extrabold text-[#0C2D57]">{camp.titulo}</h2>
                      <p className="text-sm text-slate-500 font-medium">{camp.instituicaoNome}</p>
                    </div>
                    <div className="bg-[#F8F4EC] px-4 py-3 rounded-2xl text-right">
                      <p className="text-xs text-slate-500">Resultado Final</p>
                      <p className="text-lg font-extrabold text-[#0C2D57]">
                        {camp.arrecadadoAtual} / {camp.metaTotal} {camp.unidadeMeta} ({Math.min(100, Math.round((camp.arrecadadoAtual / camp.metaTotal) * 100))}%)
                      </p>
                    </div>
                  </div>

                  {camp.prestacaoContas && (
                    <>
                      <p className="text-sm text-slate-700 bg-sky-50/70 p-4 rounded-2xl border border-sky-100">
                        {camp.prestacaoContas.resumoExecutivo}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* 1. Notas Fiscais */}
                        <div className="p-4 rounded-2xl bg-[#F8F4EC] space-y-3">
                          <h3 className="text-sm font-bold text-[#0C2D57] flex items-center gap-2">
                            <Receipt className="w-4 h-4 text-orange-500" />
                            1. Notas Fiscais
                          </h3>
                          {camp.prestacaoContas.notasFiscais.map((nf, i) => (
                            <a
                              key={i}
                              href={nf.url}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-bold text-slate-800">{nf.titulo}</p>
                                <p className="text-emerald-700 font-semibold">{nf.valor}</p>
                              </div>
                              <ExternalLink className="w-4 h-4 text-[#0C2D57]" />
                            </a>
                          ))}
                        </div>

                        {/* 2. Extratos Bancários */}
                        <div className="p-4 rounded-2xl bg-[#F8F4EC] space-y-3">
                          <h3 className="text-sm font-bold text-[#0C2D57] flex items-center gap-2">
                            <FileText className="w-4 h-4 text-sky-600" />
                            2. Extratos Bancários
                          </h3>
                          {camp.prestacaoContas.extratosBancarios.map((ext, i) => (
                            <a
                              key={i}
                              href={ext.url}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-bold text-slate-800">{ext.titulo || ext.periodo}</p>
                                <p className="text-slate-500">{ext.periodo}</p>
                              </div>
                              <ExternalLink className="w-4 h-4 text-[#0C2D57]" />
                            </a>
                          ))}
                        </div>

                        {/* 3. Fotos Reais da Entrega */}
                        <div className="p-4 rounded-2xl bg-[#F8F4EC] space-y-3">
                          <h3 className="text-sm font-bold text-[#0C2D57] flex items-center gap-2">
                            <Camera className="w-4 h-4 text-emerald-600" />
                            3. Fotos Reais da Entrega
                          </h3>
                          <div className="grid grid-cols-2 gap-2">
                            {camp.prestacaoContas.fotosEntrega.map((foto, i) => (
                              <a key={i} href={foto} target="_blank" rel="noreferrer" aria-label="Abrir foto da entrega">
                                <img src={foto} alt="Entrega realizada" className="h-32 w-full object-cover rounded-xl border border-white shadow-sm" loading="lazy" />
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------
            ABA 3: MINHAS DOAÇÕES (USUÁRIO LOGADO)
        ------------------------------------------------------------------ */}
        {activeTab === 'minhas-doacoes' && user && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-sky-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0C2D57]">Minhas Contribuições</h1>
                <p className="text-sm text-slate-600">
                  Acompanhe o status da validação dos seus comprovantes e o andamento das metas.
                </p>
              </div>
              <div className="px-4 py-2 rounded-2xl bg-[#E8F2FA] text-[#0C2D57] text-xs font-bold">
                Notificações ativas no WhatsApp: {user.whatsapp}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {minhasDoacoes.map((d) => (
                <div
                  key={d.id}
                  className="bg-white rounded-2xl p-5 border border-sky-100 shadow-sm space-y-3"
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#E8F2FA] text-[#0C2D57]">
                      {d.modalidade.replace('_', ' ')}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        d.status === 'APROVADA'
                          ? 'bg-emerald-100 text-emerald-800'
                          : d.status === 'REJEITADA'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {d.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="font-bold text-[#0C2D57]">{d.campanhaTitulo}</h3>
                  <p className="text-sm text-slate-600">
                    Contribuição: <strong>{d.quantidadeOuValor} {d.unidade}</strong>
                  </p>
                  {d.descricaoItens && (
                    <p className="text-xs text-slate-500 bg-[#F8F4EC] p-2.5 rounded-xl">
                      {d.descricaoItens}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400">Registrado em {d.data}</p>
                </div>
              ))}
              {minhasDoacoes.length === 0 && <div className="md:col-span-2 rounded-3xl border border-dashed border-sky-200 bg-white p-8 text-center"><Heart className="mx-auto mb-3 h-8 w-8 text-orange-500" /><h2 className="font-bold text-[#0C2D57]">Sua primeira doação começa com uma causa</h2><p className="mt-1 text-sm text-slate-500">Explore as campanhas e escolha como quer ajudar.</p><button onClick={() => setActiveTab('vitrine')} className="mt-4 min-h-11 rounded-xl bg-[#0C2D57] px-5 text-sm font-bold text-white">Ver causas</button></div>}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------
            ABA 4: PAINEL ADMINISTRATIVO MASTER (ALEXANDRE)
        ------------------------------------------------------------------ */}
        {activeTab === 'admin' && user?.role === 'ADMIN_MASTER' && (
          <AdminMasterPanel
            instituicoes={instituicoes}
            campanhas={campanhas}
            doacoes={doacoes}
            onStatusInstituicao={handleStatusInstituicao}
            onValidarPix={handleValidarPix}
            onCriarCampanha={(nova) => {
              setCampanhas((prev) => [nova, ...prev]);
              notify('Nova campanha publicada na vitrine com sucesso!');
            }}
            onAbrirPrestacaoContas={(camp) => setCampanhaPrestacaoModal(camp)}
          />
        )}
      </main>

      {/* ====================================================================
          BARRA DE NAVEGAÇÃO INFERIOR (MOBILE-FIRST APP EXPERIENCE)
      ==================================================================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-sky-100 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex justify-around items-center z-40 shadow-lg">
        <button
          onClick={() => setActiveTab('vitrine')}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[11px] font-bold ${
            activeTab === 'vitrine' ? 'text-[#0C2D57] bg-[#E8F2FA]' : 'text-slate-500'
          }`}
        >
          <Home className="w-5 h-5" />
          Campanhas
        </button>

        <button
          onClick={() => setActiveTab('transparencia')}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[11px] font-bold ${
            activeTab === 'transparencia' ? 'text-[#0C2D57] bg-[#E8F2FA]' : 'text-slate-500'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          Transparência
        </button>

        {user?.role === 'DOADOR' && (
          <button
            onClick={() => setActiveTab('minhas-doacoes')}
            className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[11px] font-bold ${
              activeTab === 'minhas-doacoes' ? 'text-[#0C2D57] bg-[#E8F2FA]' : 'text-slate-500'
            }`}
          >
            <Heart className="w-5 h-5" />
            Minhas Doações
          </button>
        )}

        {user?.role === 'ADMIN_MASTER' && (
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[11px] font-bold ${
              activeTab === 'admin' ? 'text-white bg-[#0C2D57]' : 'text-orange-600'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            Admin
          </button>
        )}
      </nav>

      {/* ====================================================================
          MODAIS INTERATIVOS (DOAÇÃO, VOLUNTÁRIO, LOGIN/CADASTRO, PRESTAÇÃO)
      ==================================================================== */}
      {showAuthModal && (
        <AuthModal
          mode={authMode}
          setMode={setAuthMode}
          onClose={() => setShowAuthModal(false)}
          onLoginRapido={loginRapido}
          onRegisterDoador={(novoUser) => {
            setUser(novoUser);
            setShowAuthModal(false);
            notify(`Cadastro concluído! Bem-vindo(a), ${novoUser.nomeCompleto}.`);
          }}
          onRegisterInstituicao={(novaInst) => {
            setInstituicoes((prev) => [novaInst, ...prev]);
            setShowAuthModal(false);
            notify('Pré-cadastro institucional enviado! Aguarde a aprovação documental do Admin Master.');
          }}
        />
      )}

      {campanhaSelecionadaDoacao && user && (
        <DoacaoModal
          campanha={campanhaSelecionadaDoacao}
          user={user}
          onClose={() => setCampanhaSelecionadaDoacao(null)}
          onConfirmarDoacao={(novaDoacao) => {
            setDoacoes((prev) => [novaDoacao, ...prev]);
            setCampanhaSelecionadaDoacao(null);
            notify(
              novaDoacao.modalidade === 'PIX'
                ? 'Comprovante Pix enviado! Assim que o Admin Master validar, a barra de progresso será atualizada.'
                : 'Doação registrada com sucesso! Nossa equipe acompanhará seu atendimento.'
            );
          }}
        />
      )}

      {campanhaPrestacaoModal && (
        <PrestacaoContasModal
          campanha={campanhaPrestacaoModal}
          doadoresDaCampanha={doacoes.filter((d) => d.campanhaId === campanhaPrestacaoModal.id)}
          onClose={() => setCampanhaPrestacaoModal(null)}
          onPublicar={(prestacao) => {
            setCampanhas((prev) =>
              prev.map((c) =>
                c.id === campanhaPrestacaoModal.id
                  ? { ...c, status: 'CONCLUIDA', prestacaoContas: prestacao }
                  : c
              )
            );
            setCampanhaPrestacaoModal(null);
            notify('Prestação de contas publicada na vitrine pública e alertas WhatsApp gerados!');
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// 5. MODAL DE DOAÇÃO (3 MODALIDADES CONFIGURÁVEIS POR CAMPANHA - SEÇÃO 4.2)
// ============================================================================
function DoacaoModal({
  campanha,
  user,
  onClose,
  onConfirmarDoacao,
}: {
  campanha: Campanha;
  user: UserSession;
  onClose: () => void;
  onConfirmarDoacao: (d: DoacaoRegistro) => void;
}) {
  const defaultMod: ModalidadeDoacao = campanha.aceitaPix
    ? 'PIX'
    : campanha.aceitaColeta
    ? 'COLETA'
    : 'ENTREGA_PRESENCIAL';

  const [modalidade, setModalidade] = useState<ModalidadeDoacao>(defaultMod);
  const [quantidades, setQuantidades] = useState<Record<string, number>>({});
  const [descricaoItens, setDescricaoItens] = useState('');
  const [comprovanteNome, setComprovanteNome] = useState('');
  const [enderecoColeta, setEnderecoColeta] = useState(user.endereco || '');
  const [preferenciaTurno, setPreferenciaTurno] = useState('Quinta-feira - Manhã (09h às 12h)');
  const [pixCopiado, setPixCopiado] = useState(false);
  const itensDisponiveis = [...(campanha.itensAceitos || ITENS_PREDEFINIDOS)];
  if (campanha.aceitaPix && !itensDisponiveis.some((item) => item.nome === 'Dinheiro')) {
    itensDisponiveis.push(ITENS_PREDEFINIDOS[0]);
  }

  const copiarChavePix = () => {
    if (campanha.chavePix) {
      navigator.clipboard.writeText(campanha.chavePix);
      setPixCopiado(true);
      setTimeout(() => setPixCopiado(false), 3000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const itens = itensDisponiveis
      .filter((item) => modalidade === 'PIX' ? item.nome === 'Dinheiro' : item.nome !== 'Dinheiro')
      .map((item) => ({ ...item, quantidade: quantidades[item.nome] || 0 }))
      .filter((item) => item.quantidade > 0);
    if (itens.length === 0) return;
    const total = itens.reduce((sum, item) => sum + item.quantidade, 0);
    onConfirmarDoacao({
      id: `doa-${Date.now()}`,
      doadorId: user.id,
      campanhaId: campanha.id,
      campanhaTitulo: campanha.titulo,
      doadorNome: user.nomeCompleto,
      doadorWhatsapp: user.whatsapp,
      modalidade,
      quantidadeOuValor: total,
      unidade: modalidade === 'PIX' ? 'R$' : 'itens',
      itens,
      descricaoItens: itens.map((item) => `${item.quantidade} ${item.unidade} de ${item.nome}`).join(', '),
      comprovanteNome: modalidade === 'PIX' ? comprovanteNome || 'comprovante_pix.jpg' : undefined,
      enderecoColeta: modalidade === 'COLETA' ? enderecoColeta : undefined,
      preferenciaTurno: modalidade === 'COLETA' ? preferenciaTurno : undefined,
      status: modalidade === 'PIX' ? 'PENDENTE_VALIDACAO' : 'AGENDADA',
      data: new Date().toLocaleString('pt-BR'),
    });
  };

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    campanha.enderecoInstituicao
  )}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 p-0 backdrop-blur-sm sm:flex sm:items-center sm:justify-center sm:p-4">
      <div className="my-0 max-h-[100dvh] w-full space-y-5 overflow-y-auto rounded-none border border-sky-100 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:my-8 sm:max-h-[92dvh] sm:max-w-lg sm:rounded-3xl sm:p-6">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-xs font-bold text-orange-600 uppercase">Registrar Doação</span>
            <h2 className="text-xl font-extrabold text-[#0C2D57]">{campanha.titulo}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Seletor de Modalidade (Apenas as habilitadas na campanha) */}
        <div className="grid grid-cols-3 gap-2">
          {campanha.aceitaPix && (
            <button
              type="button"
              onClick={() => { setModalidade('PIX'); setQuantidades({}); }}
              className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${
                modalidade === 'PIX'
                  ? 'bg-[#0C2D57] text-white border-[#0C2D57]'
                  : 'bg-[#F8F4EC] text-slate-700 border-slate-200'
              }`}
            >
              <QrCode className="w-5 h-5" />
              <span className="text-xs font-bold">Via Pix</span>
            </button>
          )}
          {campanha.aceitaColeta && (
            <button
              type="button"
              onClick={() => { setModalidade('COLETA'); setQuantidades({}); }}
              className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${
                modalidade === 'COLETA'
                  ? 'bg-[#0C2D57] text-white border-[#0C2D57]'
                  : 'bg-[#F8F4EC] text-slate-700 border-slate-200'
              }`}
            >
              <Truck className="w-5 h-5" />
              <span className="text-xs font-bold">Coleta</span>
            </button>
          )}
          {campanha.aceitaEntrega && (
            <button
              type="button"
              onClick={() => { setModalidade('ENTREGA_PRESENCIAL'); setQuantidades({}); }}
              className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1.5 ${
                modalidade === 'ENTREGA_PRESENCIAL'
                  ? 'bg-[#0C2D57] text-white border-[#0C2D57]'
                  : 'bg-[#F8F4EC] text-slate-700 border-slate-200'
              }`}
            >
              <MapPin className="w-5 h-5" />
              <span className="text-xs font-bold">Entrega Local</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="space-y-3 rounded-2xl bg-[#F8FAFC] p-4">
            <div><h3 className="font-bold text-[#0C2D57]">O que você quer doar?</h3><p className="text-xs text-slate-500">Você pode escolher mais de um item e informar as quantidades.</p></div>
            {itensDisponiveis.filter((item) => modalidade === 'PIX' ? item.nome === 'Dinheiro' : item.nome !== 'Dinheiro').map((item) => (
              <label key={item.nome} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2">
                <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-800">{item.nome}</span><span className="text-xs text-slate-500">{item.unidade}</span></span>
                <input type="number" min={0} step={item.unidade === 'R$' ? 1 : 1} inputMode="numeric" aria-label={`Quantidade de ${item.nome}`} placeholder="0" value={quantidades[item.nome] || ''} onChange={(e) => setQuantidades((current) => ({ ...current, [item.nome]: Math.max(0, Number(e.target.value)) }))} className="min-h-10 w-24 rounded-lg border border-slate-200 px-3 text-right text-sm font-bold text-[#0C2D57]" />
              </label>
            ))}
            <p className="text-xs font-semibold text-slate-500">{Object.values(quantidades).filter((value) => value > 0).length} item(ns) na sua doação</p>
          </section>

          {/* MODALIDADE 1: PIX (MVP SEM GATEWAY + UPLOAD COMPROVANTE) */}
          {modalidade === 'PIX' && (
            <div className="p-4 rounded-2xl bg-[#E8F2FA] border border-sky-200 space-y-3">
              <p className="text-xs font-bold text-[#0C2D57]">
                1. Copie a Chave Pix oficial da campanha e transfira pelo seu banco:
              </p>
              <div className="flex items-center justify-between bg-white px-3 py-2.5 rounded-xl border border-sky-200">
                <code className="text-xs font-bold text-slate-800 truncate">
                  {campanha.chavePix || 'pix@doemaisvida.org.br'}
                </code>
                <button
                  type="button"
                  onClick={copiarChavePix}
                  className="ml-2 px-3 py-1.5 rounded-lg bg-[#0C2D57] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                >
                  {pixCopiado ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {pixCopiado ? 'Copiado!' : 'Copiar'}
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0C2D57] mb-1">
                  2. Anexe o comprovante Pix (Imagem ou PDF):
                </label>
                <label className="flex items-center justify-center gap-2 w-full p-3 rounded-xl border-2 border-dashed border-sky-400 bg-white cursor-pointer hover:bg-sky-50 transition text-xs font-semibold text-[#0C2D57]">
                  <Upload className="w-4 h-4 text-orange-500" />
                  <span>{comprovanteNome || 'Selecionar arquivo do comprovante'}</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    required
                    className="hidden"
                    onChange={(e) => setComprovanteNome(e.target.files?.[0]?.name || '')}
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODALIDADE 2: LOGÍSTICA DE COLETA */}
          {modalidade === 'COLETA' && (
            <div className="p-4 rounded-2xl bg-[#F8F4EC] border border-amber-200 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Endereço completo para retirada
                </label>
                <input
                  type="text"
                  required
                  value={enderecoColeta}
                  onChange={(e) => setEnderecoColeta(e.target.value)}
                  placeholder="Rua, Quadra, Número, Bairro..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descrição e volume dos itens
                </label>
                <input
                  type="text"
                  required
                  value={descricaoItens}
                  onChange={(e) => setDescricaoItens(e.target.value)}
                  placeholder="Ex: 2 sacolas grandes de agasalhos e 3 pacotes de fraldas"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Preferência de dia e turno
                </label>
                <select
                  value={preferenciaTurno}
                  onChange={(e) => setPreferenciaTurno(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm"
                >
                  <option>Segunda a Sexta - Manhã (08h às 12h)</option>
                  <option>Segunda a Sexta - Tarde (14h às 18h)</option>
                  <option>Sábado - Manhã (08h às 12h)</option>
                </select>
              </div>
            </div>
          )}

          {/* MODALIDADE 3: ENTREGA PRESENCIAL */}
          {modalidade === 'ENTREGA_PRESENCIAL' && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
              <div className="text-xs space-y-1">
                <p className="font-bold text-emerald-900">Endereço da Instituição:</p>
                <p className="text-emerald-800">{campanha.enderecoInstituicao}</p>
                <p className="font-semibold text-emerald-700 pt-1">
                  Horário de recebimento: {campanha.horarioEntrega}
                </p>
              </div>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition"
              >
                <MapPin className="w-4 h-4" />
                Abrir Rota no Google Maps / Waze
              </a>
            </div>
          )}

          <button
            type="submit"
            disabled={!itensDisponiveis.some((item) => (modalidade === 'PIX' ? item.nome === 'Dinheiro' : item.nome !== 'Dinheiro') && (quantidades[item.nome] || 0) > 0)}
            className="min-h-12 w-full rounded-xl bg-orange-500 text-sm font-bold text-white shadow-md transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {modalidade === 'PIX' ? 'Enviar comprovante e confirmar doação' : 'Confirmar doação'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 7. MODAL DE AUTENTICAÇÃO E CADASTROS (DOADOR SEM CPF & INSTITUIÇÃO)
// ============================================================================
function AuthModal({
  mode,
  setMode,
  onClose,
  onLoginRapido,
  onRegisterDoador,
  onRegisterInstituicao,
}: {
  mode: 'LOGIN' | 'CADASTRO_DOADOR' | 'CADASTRO_INSTITUICAO';
  setMode: (m: 'LOGIN' | 'CADASTRO_DOADOR' | 'CADASTRO_INSTITUICAO') => void;
  onClose: () => void;
  onLoginRapido: (r: UserRole) => void;
  onRegisterDoador: (u: UserSession) => void;
  onRegisterInstituicao: (i: Instituicao) => void;
}) {
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [endereco, setEndereco] = useState('');

  // Campos Instituição
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [cnpj, setCnpj] = useState('');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl my-8">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-extrabold text-[#0C2D57]">
            {mode === 'LOGIN' && 'Acessar Plataforma'}
            {mode === 'CADASTRO_DOADOR' && 'Cadastro Rápido de Doador'}
            {mode === 'CADASTRO_INSTITUICAO' && 'Pré-Cadastro de Instituição'}
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Atalhos de Teste Rápido (MVP) */}
        <div className="p-3.5 rounded-2xl bg-[#E8F2FA] border border-sky-200 space-y-2">
          <p className="text-[11px] font-bold text-[#0C2D57] uppercase">
            Acesso Rápido para Demonstração (1 Clique):
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onLoginRapido('DOADOR')}
              className="py-2 px-3 rounded-xl bg-white hover:bg-sky-50 text-[#0C2D57] font-bold text-xs border border-sky-200 shadow-sm"
            >
              Entrar como Doador
            </button>
            <button
              type="button"
              onClick={() => onLoginRapido('ADMIN_MASTER')}
              className="py-2 px-3 rounded-xl bg-[#0C2D57] hover:bg-[#143d73] text-white font-bold text-xs shadow-sm"
            >
              Entrar como Admin
            </button>
          </div>
        </div>

        {/* Abas de Alternância */}
        <div className="flex gap-1 bg-[#F8F4EC] p-1 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode('LOGIN')}
            className={`flex-1 py-2 rounded-lg ${mode === 'LOGIN' ? 'bg-white text-[#0C2D57] shadow-sm' : 'text-slate-500'}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('CADASTRO_DOADOR')}
            className={`flex-1 py-2 rounded-lg ${mode === 'CADASTRO_DOADOR' ? 'bg-white text-[#0C2D57] shadow-sm' : 'text-slate-500'}`}
          >
            Sou Doador
          </button>
          <button
            type="button"
            onClick={() => setMode('CADASTRO_INSTITUICAO')}
            className={`flex-1 py-2 rounded-lg ${mode === 'CADASTRO_INSTITUICAO' ? 'bg-white text-[#0C2D57] shadow-sm' : 'text-slate-500'}`}
          >
            Instituição
          </button>
        </div>

        {mode === 'LOGIN' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onLoginRapido(email.includes('admin') ? 'ADMIN_MASTER' : 'DOADOR');
            }}
            className="space-y-3"
          >
            <input
              type="email"
              required
              placeholder="Seu e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              required
              placeholder="Sua senha"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm"
            >
              Entrar
            </button>
          </form>
        )}

        {mode === 'CADASTRO_DOADOR' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onRegisterDoador({
                id: `user-${Date.now()}`,
                nomeCompleto: nome,
                whatsapp,
                email,
                role: 'DOADOR',
                endereco,
              });
            }}
            className="space-y-3"
          >
            <p className="text-[11px] text-slate-500">
              * Não solicitamos CPF no cadastro inicial para agilizar sua doação.
            </p>
            <input
              type="text"
              required
              placeholder="Nome Completo *"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="tel"
              required
              placeholder="WhatsApp (para receber prestação de contas) *"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="email"
              required
              placeholder="E-mail *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              required
              placeholder="Criar Senha *"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              placeholder="Bairro / Cidade (opcional)"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm"
            >
              Concluir Cadastro
            </button>
          </form>
        )}

        {mode === 'CADASTRO_INSTITUICAO' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onRegisterInstituicao({
                id: `inst-${Date.now()}`,
                razaoSocial,
                nomeFantasia,
                cnpj,
                enderecoCompleto: endereco,
                responsavelNome: nome,
                responsavelWhatsapp: whatsapp,
                status: 'PENDENTE',
                documentos: ['Estatuto_Social.pdf', 'Ata_Eleicao.pdf', 'Comprovante_Endereco.pdf'],
              });
            }}
            className="space-y-3"
          >
            <input
              type="text"
              required
              placeholder="Razão Social *"
              value={razaoSocial}
              onChange={(e) => setRazaoSocial(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Nome Fantasia *"
              value={nomeFantasia}
              onChange={(e) => setNomeFantasia(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="CNPJ *"
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Endereço Completo da Sede *"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Nome do Responsável Legal *"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="tel"
              required
              placeholder="WhatsApp do Responsável *"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-[#0C2D57]">
              <strong>Anexo Documental:</strong> Estatuto, Ata e Comprovante de Endereço serão enviados para auditoria do Admin Master.
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#0C2D57] text-white font-bold text-sm"
            >
              Enviar para Aprovação
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 8. PAINEL ADMINISTRATIVO MASTER (ALEXANDRE - SEÇÃO 2.1 DO PRD)
// ============================================================================
function AdminMasterPanel({
  instituicoes,
  campanhas,
  doacoes,
  onStatusInstituicao,
  onValidarPix,
  onCriarCampanha,
  onAbrirPrestacaoContas,
}: {
  instituicoes: Instituicao[];
  campanhas: Campanha[];
  doacoes: DoacaoRegistro[];
  onStatusInstituicao: (id: string, s: StatusInstituicao) => void;
  onValidarPix: (d: DoacaoRegistro, aprovado: boolean) => void;
  onCriarCampanha: (c: Campanha) => void;
  onAbrirPrestacaoContas: (c: Campanha) => void;
}) {
  const [subTab, setSubTab] = useState<'resumo' | 'pix' | 'instituicoes' | 'campanhas' | 'coletas' | 'prestacao'>('resumo');

  // Form Nova Campanha
  const [titulo, setTitulo] = useState('');
  const [instId, setInstId] = useState(instituicoes.find((i) => i.status === 'APROVADA')?.id || '');
  const [itensAceitos, setItensAceitos] = useState<{ nome: string; unidade: string }[]>([ITENS_PREDEFINIDOS[0], ITENS_PREDEFINIDOS[1]]);
  const [itemPersonalizado, setItemPersonalizado] = useState('');
  const [unidadePersonalizada, setUnidadePersonalizada] = useState('unidades');
  const [metaTotal, setMetaTotal] = useState(50);
  const [unidadeMeta, setUnidadeMeta] = useState('cestas');
  const [descricao, setDescricao] = useState('');
  const [chavePix, setChavePix] = useState('doacoes@doemaisvida.org.br');
  const [aceitaPix, setAceitaPix] = useState(true);
  const [aceitaColeta, setAceitaColeta] = useState(true);
  const [aceitaEntrega, setAceitaEntrega] = useState(true);

  const instituicoesAprovadas = instituicoes.filter((i) => i.status === 'APROVADA');
  const pixPendentes = doacoes.filter((d) => d.modalidade === 'PIX' && d.status === 'PENDENTE_VALIDACAO');
  const coletasAgendadas = doacoes.filter((d) => d.modalidade === 'COLETA');

  const handleCreateCampaignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const inst = instituicoesAprovadas.find((i) => i.id === instId);
    if (!inst) return;

    onCriarCampanha({
      id: `camp-${Date.now()}`,
      instituicaoId: inst.id,
      instituicaoNome: inst.nomeFantasia,
      enderecoInstituicao: inst.enderecoCompleto,
      horarioEntrega: 'Seg a Sex, das 08h às 17h',
      titulo,
      descricao,
      capaUrl:
        'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?auto=format&fit=crop&w=900&q=80',
      categoria: 'Causa',
      publicoCausa: titulo,
      itensAceitos,
      unidadeMeta,
      metaTotal,
      arrecadadoAtual: 0,
      aceitaEntrega,
      aceitaColeta,
      aceitaPix,
      chavePix,
      status: 'ATIVA',
    });

    setTitulo('');
    setDescricao('');
    setItensAceitos([ITENS_PREDEFINIDOS[0], ITENS_PREDEFINIDOS[1]]);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho Operacional */}
      <div className="bg-[#0C2D57] text-white rounded-3xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
            Governança & Curadoria Centralizada
          </span>
          <h1 className="text-2xl font-extrabold">Painel Administrativo Master</h1>
          <p className="text-xs text-sky-200 mt-1">
            Auditoria de instituições, validação manual de Pix, roteirização de coletas e prestação de contas.
          </p>
        </div>

        {/* KPIs Rápidos */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="bg-white/10 px-4 py-2.5 rounded-2xl">
            <p className="text-xl font-extrabold text-orange-400">{pixPendentes.length}</p>
            <p className="text-[11px] text-sky-100">Pix p/ Validar</p>
          </div>
          <div className="bg-white/10 px-4 py-2.5 rounded-2xl">
            <p className="text-xl font-extrabold text-amber-300">
              {instituicoes.filter((i) => i.status === 'PENDENTE').length}
            </p>
            <p className="text-[11px] text-sky-100">Inst. Pendentes</p>
          </div>
          <div className="bg-white/10 px-4 py-2.5 rounded-2xl">
            <p className="text-xl font-extrabold text-emerald-300">{coletasAgendadas.length}</p>
            <p className="text-[11px] text-sky-100">Ordens Coleta</p>
          </div>
        </div>
      </div>

      {/* Sub-navegação do Painel Admin */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { id: 'resumo', label: 'Visão geral' },
          { id: 'pix', label: `Doações Pix (${pixPendentes.length})` },
          { id: 'instituicoes', label: `Instituições (${instituicoes.filter((i) => i.status === 'PENDENTE').length})` },
          { id: 'coletas', label: `Coletas (${coletasAgendadas.length})` },
          { id: 'campanhas', label: 'Campanhas' },
          { id: 'prestacao', label: 'Prestação de contas' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id as any)}
            className={`min-h-12 rounded-xl px-3 py-2.5 text-xs font-bold leading-tight transition ${
              subTab === tab.id
                ? 'bg-[#0C2D57] text-white shadow-sm'
                : 'bg-white text-slate-700 border border-sky-100 hover:bg-sky-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'resumo' && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Doações Pix aguardando', value: pixPendentes.length, tab: 'pix' as const, hint: 'Revisar comprovantes' },
            { label: 'Instituições para revisar', value: instituicoes.filter((i) => i.status === 'PENDENTE').length, tab: 'instituicoes' as const, hint: 'Analisar documentos' },
            { label: 'Coletas registradas', value: coletasAgendadas.length, tab: 'coletas' as const, hint: 'Organizar retiradas' },
            { label: 'Campanhas em andamento', value: campanhas.filter((c) => c.status !== 'CONCLUIDA').length, tab: 'campanhas' as const, hint: 'Gerenciar campanhas' },
          ].map((item) => (
            <button key={item.label} onClick={() => setSubTab(item.tab)} className="rounded-3xl border border-sky-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="text-sm font-semibold text-slate-500">{item.label}</p>
              <p className="mt-2 text-3xl font-extrabold text-[#0C2D57]">{item.value}</p>
              <p className="mt-3 text-xs font-bold text-orange-600">{item.hint} →</p>
            </button>
          ))}
          <div className="sm:col-span-2 xl:col-span-4 rounded-3xl border border-sky-100 bg-white p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-[#0C2D57]">Atividade recente</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {doacoes.slice(0, 4).map((d) => <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span className="font-semibold text-slate-700">{d.doadorNome} · {d.campanhaTitulo}</span><span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-[#0C2D57]">{d.status.replaceAll('_', ' ')}</span></div>)}
              {doacoes.length === 0 && <p className="py-3 text-sm text-slate-500">As novas doações aparecerão aqui.</p>}
            </div>
          </div>
        </section>
      )}

      {/* 1. AUDITORIA DE COMPROVANTES PIX */}
      {subTab === 'pix' && (
        <div className="bg-white rounded-3xl p-6 border border-sky-100 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-[#0C2D57]">
            Validação de Comprovantes Pix (Baixa Manual na Meta)
          </h2>
          {doacoes.filter((d) => d.modalidade === 'PIX').length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum comprovante Pix enviado ainda.</p>
          ) : (
            <div className="space-y-3">
              {doacoes
                .filter((d) => d.modalidade === 'PIX')
                .map((d) => (
                  <div
                    key={d.id}
                    className="p-4 rounded-2xl bg-[#F8F4EC] border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#0C2D57]">{d.doadorNome}</span>
                        <span className="text-xs text-slate-500">({d.doadorWhatsapp})</span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            d.status === 'APROVADA'
                              ? 'bg-emerald-100 text-emerald-800'
                              : d.status === 'REJEITADA'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {d.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">
                        Campanha: <strong>{d.campanhaTitulo}</strong> • Crédito informado:{' '}
                        <strong>
                          {d.quantidadeOuValor} {d.unidade}
                        </strong>
                      </p>
                      <p className="text-xs text-sky-800 font-semibold flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" />
                        Arquivo anexado: {d.comprovanteNome}
                      </p>
                    </div>

                    {d.status === 'PENDENTE_VALIDACAO' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onValidarPix(d, true)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Confirmar Crédito & Somar Meta
                        </button>
                        <button
                          onClick={() => onValidarPix(d, false)}
                          className="px-3 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold"
                        >
                          Rejeitar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* 2. APROVAÇÃO DE INSTITUIÇÕES */}
      {subTab === 'instituicoes' && (
        <div className="bg-white rounded-3xl p-6 border border-sky-100 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-[#0C2D57]">
            Curadoria Documental de Instituições
          </h2>
          <div className="space-y-3">
            {instituicoes.map((inst) => (
              <div
                key={inst.id}
                className="p-4 rounded-2xl bg-[#F8F4EC] border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-[#0C2D57]">{inst.nomeFantasia}</h3>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        inst.status === 'APROVADA'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inst.status === 'REPROVADA'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inst.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    CNPJ: {inst.cnpj} • Responsável: {inst.responsavelNome} ({inst.responsavelWhatsapp})
                  </p>
                  <p className="text-xs text-slate-500">{inst.enderecoCompleto}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {inst.documentos.map((doc, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded bg-white border border-slate-200 text-sky-800 font-medium"
                      >
                        📄 {doc}
                      </span>
                    ))}
                  </div>
                </div>

                {inst.status === 'PENDENTE' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => onStatusInstituicao(inst.id, 'APROVADA')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                    >
                      Aprovar Instituição
                    </button>
                    <button
                      onClick={() => onStatusInstituicao(inst.id, 'REPROVADA')}
                      className="px-3 py-2 rounded-xl bg-red-100 text-red-700 text-xs font-bold hover:bg-red-200"
                    >
                      Reprovar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. CRIAR CAMPANHA & PUBLICAR PRESTAÇÃO DE CONTAS */}
      {subTab === 'campanhas' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Formulário Criação */}
          <form
            onSubmit={handleCreateCampaignSubmit}
            className="bg-white rounded-3xl p-6 border border-sky-100 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[#0C2D57] flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-orange-500" />
              Publicar Nova Campanha
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Instituição Beneficiada (Somente Aprovadas)
              </label>
              <select
                required
                value={instId}
                onChange={(e) => setInstId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                {instituicoesAprovadas.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.nomeFantasia} ({i.cnpj})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Título da Campanha</label>
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex: Campanha do Agasalho Solidário"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <fieldset className="rounded-2xl border border-sky-100 bg-[#F8FAFC] p-4">
              <legend className="px-1 text-sm font-bold text-[#0C2D57]">O que esta causa aceita</legend>
              <p className="mb-3 text-xs text-slate-500">Escolha opções conhecidas ou adicione uma opção própria.</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ITENS_PREDEFINIDOS.map((item) => {
                  const checked = itensAceitos.some((aceito) => aceito.nome === item.nome);
                  return <label key={item.nome} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"><input type="checkbox" checked={checked} onChange={() => setItensAceitos((current) => checked ? current.filter((aceito) => aceito.nome !== item.nome) : [...current, item])} />{item.nome}</label>;
                })}
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input value={itemPersonalizado} onChange={(e) => setItemPersonalizado(e.target.value)} placeholder="Outro item aceito" className="min-h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm" />
                <input value={unidadePersonalizada} onChange={(e) => setUnidadePersonalizada(e.target.value)} placeholder="Unidade" className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm sm:w-32" />
                <button type="button" disabled={!itemPersonalizado.trim()} onClick={() => { setItensAceitos((current) => [...current, { nome: itemPersonalizado.trim(), unidade: unidadePersonalizada.trim() || 'unidades' }]); setItemPersonalizado(''); }} className="min-h-11 rounded-xl bg-[#0C2D57] px-4 text-sm font-bold text-white disabled:opacity-40">Adicionar</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{itensAceitos.map((item) => <span key={item.nome} className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-[#0C2D57]">{item.nome} · {item.unidade}</span>)}</div>
            </fieldset>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Meta Numérica</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={metaTotal}
                  onChange={(e) => setMetaTotal(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Unidade</label>
                <input
                  type="text"
                  required
                  value={unidadeMeta}
                  onChange={(e) => setUnidadeMeta(e.target.value)}
                  placeholder="cestas, litros, peças..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Descrição</label>
              <textarea
                rows={3}
                required
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            {/* Flags Booleanas de Recebimento */}
            <div className="p-3.5 rounded-2xl bg-[#E8F2FA] space-y-2">
              <p className="text-xs font-bold text-[#0C2D57]">Modalidades Habilitadas:</p>
              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aceitaPix}
                    onChange={(e) => setAceitaPix(e.target.checked)}
                  />
                  Aceita Pix
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aceitaColeta}
                    onChange={(e) => setAceitaColeta(e.target.checked)}
                  />
                  Aceita Coleta
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aceitaEntrega}
                    onChange={(e) => setAceitaEntrega(e.target.checked)}
                  />
                  Aceita Entrega Presencial
                </label>
              </div>
              {aceitaPix && (
                <input
                  type="text"
                  value={chavePix}
                  onChange={(e) => setChavePix(e.target.value)}
                  placeholder="Chave Pix da campanha"
                  className="w-full mt-2 px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs"
                />
              )}
            </div>


            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm"
            >
              Publicar Campanha na Vitrine
            </button>
          </form>

          {/* Lista de Campanhas para Encerramento & Prestação de Contas */}
          <div className="bg-white rounded-3xl p-6 border border-sky-100 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-[#0C2D57]">
              Campanhas publicadas
            </h2>
            <div className="space-y-3">
              {campanhas.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl bg-[#F8F4EC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white text-[#0C2D57]">
                      {c.status}
                    </span>
                    <h3 className="font-bold text-sm text-[#0C2D57] mt-1">{c.titulo}</h3>
                    <p className="text-xs text-slate-600">
                      Arrecadado: {c.arrecadadoAtual} / {c.metaTotal} {c.unidadeMeta}
                    </p>
                  </div>
                  {c.status === 'CONCLUIDA' ? (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Publicada
                    </span>
                  ) : <span className="text-xs font-bold text-slate-500">Em andamento</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'prestacao' && (
        <section className="rounded-3xl border border-sky-100 bg-white p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-xl font-extrabold text-[#0C2D57]">Prestações de contas</h2>
            <p className="mt-1 text-sm text-slate-500">Publique comprovantes e resultados para quem apoiou cada causa.</p>
          </div>
          <div className="space-y-3">
            {campanhas.filter((c) => c.status !== 'CONCLUIDA').map((c) => (
              <article key={c.id} className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-[#F8F4EC]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div><span className="text-xs font-semibold text-emerald-700">{c.instituicaoNome}</span><h3 className="mt-1 font-bold text-[#0C2D57]">{c.titulo}</h3><p className="mt-1 text-xs text-slate-500">{c.arrecadadoAtual} de {c.metaTotal} {c.unidadeMeta} · prestação ainda não publicada</p></div>
                <button onClick={() => onAbrirPrestacaoContas(c)} className="min-h-11 shrink-0 rounded-xl bg-[#0C2D57] px-4 py-2.5 text-sm font-bold text-white">Publicar prestação</button>
              </article>
            ))}
            {campanhas.every((c) => c.status === 'CONCLUIDA') && <p className="py-8 text-center text-sm text-slate-500">Todas as campanhas já têm prestação publicada.</p>}
          </div>
        </section>
      )}

      {/* 4. LOGÍSTICA DE COLETA */}
      {subTab === 'coletas' && (
        <div className="bg-white rounded-3xl p-6 border border-sky-100 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold text-[#0C2D57]">
            Ordens de Coleta em Domicílio (Equipe Própria / Voluntária)
          </h2>
          <div className="space-y-3">
            {coletasAgendadas.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-[#F8F4EC] border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-bold text-sm text-[#0C2D57]">
                    {c.doadorNome} • {c.doadorWhatsapp}
                  </p>
                  <p className="text-xs text-slate-700">
                    <strong>Endereço:</strong> {c.enderecoColeta}
                  </p>
                  <p className="text-xs text-slate-700">
                    <strong>Itens:</strong> {c.descricaoItens} ({c.quantidadeOuValor} {c.unidade})
                  </p>
                  <p className="text-xs font-semibold text-orange-700">
                    Turno Preferencial: {c.preferenciaTurno}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    c.enderecoColeta || ''
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#0C2D57] text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                >
                  <MapPin className="w-4 h-4" />
                  Roteirizar no Maps
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}

// ============================================================================
// 9. MODAL DE PUBLICAÇÃO DE PRESTAÇÃO DE CONTAS + DISPARO WHATSAPP (SEÇÃO 4.4)
// ============================================================================
function PrestacaoContasModal({
  campanha,
  doadoresDaCampanha,
  onClose,
  onPublicar,
}: {
  campanha: Campanha;
  doadoresDaCampanha: DoacaoRegistro[];
  onClose: () => void;
  onPublicar: (p: PrestacaoContas) => void;
}) {
  const [resumo, setResumo] = useState(
    'Recursos integralmente aplicados na aquisição dos itens da campanha. Notas fiscais, extratos bancários e registros fotográficos da entrega auditados.'
  );
  const [nfTitulo, setNfTitulo] = useState('NF-e #009124 - Fornecedor Credenciado');
  const [nfValor, setNfValor] = useState('R$ 3.500,00');
  const [nfUrl, setNfUrl] = useState('');
  const [extratoUrl, setExtratoUrl] = useState('');
  const [fotoUrl, setFotoUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onPublicar({
      resumoExecutivo: resumo,
      notasFiscais: [{ titulo: nfTitulo, url: nfUrl, valor: nfValor }],
      extratosBancarios: [
        { titulo: 'Extrato bancário da campanha', periodo: 'Período Completo da Campanha', url: extratoUrl },
      ],
      fotosEntrega: [fotoUrl],
      dataPublicacao: new Date().toLocaleDateString('pt-BR'),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl my-8">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-extrabold text-[#0C2D57]">
            Publicar Prestação de Contas
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Resumo Executivo da Entrega
            </label>
            <textarea
              rows={3}
              required
              value={resumo}
              onChange={(e) => setResumo(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nota Fiscal</label>
              <input
                type="text"
                required
                value={nfTitulo}
                onChange={(e) => setNfTitulo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Valor da NF</label>
              <input
                type="text"
                required
                value={nfValor}
                onChange={(e) => setNfValor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

            <div className="space-y-3 rounded-2xl bg-[#F8FAFC] p-4">
              <p className="text-xs font-bold text-[#0C2D57]">Links públicos das evidências</p>
              <label className="block text-xs font-semibold text-slate-600">Nota fiscal
                <input type="url" required value={nfUrl} onChange={(e) => setNfUrl(e.target.value)} placeholder="https://link-da-nota-fiscal" className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-slate-600">Extrato bancário
                <input type="url" required value={extratoUrl} onChange={(e) => setExtratoUrl(e.target.value)} placeholder="https://link-do-extrato" className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-slate-600">Foto da entrega
                <input type="url" required value={fotoUrl} onChange={(e) => setFotoUrl(e.target.value)} placeholder="https://link-da-foto" className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" />
              </label>
              <p className="text-[11px] text-slate-500">Use links compartilháveis. Os comprovantes ficam visíveis publicamente após a publicação.</p>
            </div>

          {/* Preview de Disparo Automático WhatsApp */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
            <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5" />
              Notificação WhatsApp ({doadoresDaCampanha.length} doador(es) vinculado(s)):
            </p>
            {doadoresDaCampanha.map((d) => {
              const msg = encodeURIComponent(
                `Olá ${d.doadorNome}! A prestação de contas da campanha "${campanha.titulo}" já está disponível com Notas Fiscais, Extratos e Fotos da Entrega!`
              );
              return (
                <div key={d.id} className="flex items-center justify-between text-xs bg-white p-2 rounded-xl">
                  <span>{d.doadorNome} ({d.doadorWhatsapp})</span>
                  <a
                    href={`https://wa.me/55${d.doadorWhatsapp.replace(/\D/g, '')}?text=${msg}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-700 font-bold underline"
                  >
                    Testar Envio
                  </a>
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
          >
            Publicar na Vitrine & Encerrar Campanha
          </button>
        </form>
      </div>
    </div>
  );
}
