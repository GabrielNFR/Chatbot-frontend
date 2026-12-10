/**
 * Tipos do frontend.
 *
 * `Conversa` e `Mensagem` seguem o modelo do backend (Conversa -> Mensagem).
 * Hoje só `GET /api/conversas` existe; os demais vêm do contrato-alvo.
 */

export type Remetente = 'CLIENTE' | 'CHATBOT' | 'ATENDENTE' | 'SISTEMA'

export type StatusConversa =
  | 'ATIVA'
  | 'AGUARDANDO_ATENDIMENTO_HUMANO'
  | 'EM_ATENDIMENTO_HUMANO'
  | 'ENCERRADA'

export interface ClienteResumo {
  id: number
  nome: string
}

export interface Conversa {
  id: number
  cliente: ClienteResumo
  canal: string
  status: StatusConversa
  iniciadaEm: string
  ultimaInteracaoEm: string
}

export type DesfechoOperacional =
  | 'RESOLVIDO_ASSISTENTE'
  | 'RESOLVIDO_ATENDENTE'
  | 'NAO_RESOLVIDO'

export type StatusPesquisaSatisfacao = 'PENDENTE' | 'RESPONDIDA'

export interface CicloConversa {
  conversaId: number
  desfechoOperacional: DesfechoOperacional | null
  encerradaEm: string | null
  statusPesquisaSatisfacao: StatusPesquisaSatisfacao | null
  pesquisaDisparadaEm: string | null
  notaSatisfacao: number | null
  comentarioSatisfacao: string | null
}

export interface Mensagem {
  id: number
  remetente: Remetente
  conteudo: string
  enviadaEm: string
}

export interface Pagina<T> {
  conteudo: T[]
  pagina: number
  tamanho: number
  totalElementos: number
  totalPaginas: number
}

export type TipoIdentificador = 'CPF' | 'EMAIL' | 'CODIGO'

export interface OpcaoIdentificador {
  tipo: TipoIdentificador
  rotulo: string
  placeholder: string
  ajuda: string
}

export interface Assistente {
  nome: string
  papel: string
}

export interface Acolhimento {
  assistente: Assistente
  mensagens: string[]
  canal: string
  requerIdentificacao: boolean
  identificadores: OpcaoIdentificador[]
}

export interface Identificacao {
  tipo: TipoIdentificador
  valor: string
}

export interface ClienteIdentificado {
  id: number
  nome: string
  cpfMascarado: string
  identificadorUsado: {
    tipo: TipoIdentificador
    valorMascarado: string
  }
}

export type StatusSolicitacao = 'ABERTA' | 'EM_ANALISE' | 'EM_ANDAMENTO' | 'RESOLVIDA' | 'CANCELADA'

/**
 * Resposta de `POST /api/conversas/{id}/solicitacoes` (US 06).
 *
 * O cliente é derivado da conversa no backend e o protocolo é gerado lá — a
 * tela só envia a descrição coletada pelo assistente.
 */
export interface SolicitacaoRegistrada {
  id: number
  protocolo: string
  status: StatusSolicitacao
  abertoEm: string
  prazoPrevisto: string | null
  estimativaRetorno: string
}

export interface Usuario {
  nome: string
  cpfMascarado: string
}

export interface ResumoSolicitacao {
  tipo: string
  areaResponsavel: string
  prioridade: string
  estimativaRetorno: string
}
