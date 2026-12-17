import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const app = express();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const JWT_SECRET = process.env.JWT_SECRET || 'doe-mais-vida-secret-mvp';

app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Middleware de Autenticação e RBAC
interface AuthRequest extends Request {
  user?: { id: string; role: string };
}

const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token não fornecido' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido' });
  }
};

const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'ADMIN_MASTER') {
    return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
  }
  next();
};

// ==================== ROTAS PÚBLICAS (VISITANTE) ====================

// Listar campanhas com filtros combináveis (Tipo e Causa)
app.get('/api/campanhas', async (req: Request, res: Response) => {
  const { categoria, publicoCausa, status } = req.query;
  const campanhas = await prisma.campanha.findMany({
    where: {
      ...(categoria ? { categoria: String(categoria) } : {}),
      ...(publicoCausa ? { publicoCausa: String(publicoCausa) } : {}),
      ...(status ? { status: status as any } : { status: { in: ['ATIVA', 'META_ATINGIDA'] } }),
    },
    include: {
      instituicao: { select: { nomeFantasia: true, enderecoCompleto: true, latitude: true, longitude: true } },
      prestacaoContas: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(campanhas);
});

// Vitrine Pública de Transparência (Campanhas Concluídas)
app.get('/api/transparencia', async (_req: Request, res: Response) => {
  const concluidas = await prisma.campanha.findMany({
    where: { status: 'CONCLUIDA' },
    include: {
      instituicao: { select: { nomeFantasia: true } },
      prestacaoContas: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(concluidas);
});

// ==================== AUTENTICAÇÃO & CADASTROS ====================

// Cadastro simplificado de Doador (sem CPF obrigatório no cadastro)
app.post('/api/auth/register', async (req: Request, res: Response) => {
  const { nomeCompleto, whatsapp, email, senha, endereco, bairro, cidade } = req.body;
  const senhaHash = await bcrypt.hash(senha, 10);

  try {
    const user = await prisma.user.create({
      data: { nomeCompleto, whatsapp, email, senhaHash, endereco, bairro, cidade, role: 'DOADOR' },
    });
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id, nomeCompleto: user.nomeCompleto, role: user.role, whatsapp: user.whatsapp } });
  } catch (err) {
    res.status(400).json({ error: 'E-mail já cadastrado ou dados inválidos.' });
  }
});

// Pré-cadastro de Instituição Beneficiada (inicia como PENDENTE)
app.post('/api/instituicoes/pre-cadastro', async (req: Request, res: Response) => {
  const {
    email, senha, razaoSocial, nomeFantasia, cnpj, enderecoCompleto,
    responsavelNome, responsavelWhatsapp, docEstatutoUrl, docAtaUrl, docEnderecoUrl
  } = req.body;

  const senhaHash = await bcrypt.hash(senha, 10);
  const user = await prisma.user.create({
    data: {
      nomeCompleto: responsavelNome,
      whatsapp: responsavelWhatsapp,
      email,
      senhaHash,
      role: 'INSTITUICAO',
      instituicao: {
        create: {
          razaoSocial, nomeFantasia, cnpj, enderecoCompleto,
          responsavelNome, responsavelWhatsapp, docEstatutoUrl, docAtaUrl, docEnderecoUrl,
          status: 'PENDENTE',
        },
      },
    },
    include: { instituicao: true },
  });
  res.status(201).json({ message: 'Pré-cadastro enviado para análise do Admin Master.', user });
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, senha } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(senha, user.senhaHash))) {
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, nomeCompleto: user.nomeCompleto, role: user.role, whatsapp: user.whatsapp } });
});

// ==================== FLUXOS DO DOADOR / VOLUNTÁRIO LOGADO ====================

app.post('/api/doacoes', authenticate, async (req: AuthRequest, res: Response) => {
  const { campanhaId, modalidade, quantidadeOuValor, descricaoItens, comprovantePixUrl, enderecoColeta, preferenciaTurno } = req.body;
  const status = modalidade === 'PIX' ? 'PENDENTE_VALIDACAO' : 'AGENDADA';

  const doacao = await prisma.doacao.create({
    data: {
      campanhaId,
      doadorId: req.user!.id,
      modalidade,
      quantidadeOuValor: Number(quantidadeOuValor),
      descricaoItens,
      comprovantePixUrl,
      enderecoColeta,
      preferenciaTurno,
      status,
    },
  });
  res.status(201).json(doacao);
});

app.get('/api/minhas-doacoes', authenticate, async (req: AuthRequest, res: Response) => {
  const doacoes = await prisma.doacao.findMany({
    where: { doadorId: req.user!.id },
    include: { campanha: { select: { titulo: true, unidadeMeta: true, status: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(doacoes);
});

app.post('/api/voluntarios', authenticate, async (req: AuthRequest, res: Response) => {
  const { campanhaId, nome, especialidade, registroProfissional, whatsapp, disponibilidade } = req.body;
  const candidatura = await prisma.voluntarioCandidatura.create({
    data: {
      campanhaId,
      userId: req.user!.id,
      nome,
      especialidade,
      registroProfissional,
      whatsapp,
      disponibilidade,
      status: 'PENDENTE',
    },
  });
  res.status(201).json(candidatura);
});

// ==================== PAINEL ADMIN MASTER (ALEXANDRE) ====================

// Aprovar ou reprovar Instituição
app.patch('/api/admin/instituicoes/:id/status', authenticate, requireAdmin, async (req: Request, res: Response) => {
  const { status } = req.body; // 'APROVADA' | 'REPROVADA'
  const inst = await prisma.instituicao.update({
    where: { id: req.params.id },
    data: { status },
  });
  res.json(inst);
});

// Criar Campanha (somente para instituições APROVADAS)
app.post('/api/admin/campanhas', authenticate, requireAdmin, async (req: Request, res: Response) => {
  const instituicao = await prisma.instituicao.findUnique({ where: { id: req.body.instituicaoId } });
  if (!instituicao || instituicao.status !== 'APROVADA') {
    return res.status(400).json({ error: 'Apenas instituições com status Aprovada podem receber campanhas.' });
  }
  const campanha = await prisma.campanha.create({ data: req.body });
  res.status(201).json(campanha);
});

// Validar Comprovante Pix / Baixa Manual na Barra de Progresso
app.patch('/api/admin/doacoes/:id/validar', authenticate, requireAdmin, async (req: Request, res: Response) => {
  const { aprovado } = req.body;
  const doacao = await prisma.doacao.findUnique({ where: { id: req.params.id } });
  if (!doacao) return res.status(404).json({ error: 'Doação não encontrada' });

  const atualizada = await prisma.doacao.update({
    where: { id: doacao.id },
    data: { status: aprovado ? 'APROVADA' : 'REJEITADA' },
  });

  if (aprovado) {
    await prisma.campanha.update({
      where: { id: doacao.campanhaId },
      data: { arrecadadoAtual: { increment: doacao.quantidadeOuValor } },
    });
  }

  res.json(atualizada);
});

// Publicar Prestação de Contas e gerar links de disparo WhatsApp
app.post('/api/admin/campanhas/:id/prestacao-contas', authenticate, requireAdmin, async (req: Request, res: Response) => {
  const { resumoExecutivo, notasFiscaisUrls, extratosUrls, fotosEntregaUrls } = req.body;
  const campanhaId = req.params.id;

  const prestacao = await prisma.prestacaoContas.create({
    data: { campanhaId, resumoExecutivo, notasFiscaisUrls, extratosUrls, fotosEntregaUrls },
  });

  const campanha = await prisma.campanha.update({
    where: { id: campanhaId },
    data: { status: 'CONCLUIDA' },
    include: { doacoes: { include: { doador: true } } },
  });

  // Gera payload/links de disparo WhatsApp para os doadores da campanha
  const notificacoesWhatsApp = campanha.doacoes.map((d) => {
    const fone = d.doador.whatsapp.replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Olá ${d.doador.nomeCompleto}! Obrigado por apoiar a campanha "${campanha.titulo}". A prestação de contas oficial (Notas Fiscais, Extratos e Fotos da Entrega) já está disponível na aba Transparência do aplicativo!`
    );
    return {
      doador: d.doador.nomeCompleto,
      whatsapp: d.doador.whatsapp,
      linkDisparo: `https://wa.me/55${fone}?text=${msg}`,
    };
  });

  res.status(201).json({ prestacao, notificacoesWhatsApp });
});

app.listen(3333, () => console.log('🚀 API Doe + Vida rodando na porta 3333'));