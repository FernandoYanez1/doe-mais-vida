export type UserRole = 'VISITANTE' | 'DOADOR' | 'INSTITUICAO' | 'ADMIN_MASTER';
export type StatusInstituicao = 'PENDENTE' | 'APROVADA' | 'REPROVADA';
export type StatusCampanha = 'ATIVA' | 'META_ATINGIDA' | 'EM_PRESTACAO' | 'CONCLUIDA';
export type ModalidadeDoacao = 'PIX' | 'COLETA' | 'ENTREGA_PRESENCIAL';

export interface CampaignFilters {
  categoria?: string;
  publicoCausa?: string;
  status?: StatusCampanha;
}

export interface ApiError {
  error: string;
}
