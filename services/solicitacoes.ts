import type { SolicitacaoRegistrada } from '@/lib/types'
import { agoraLocal, atraso, solicitacaoMock } from '@/mocks/data'
import { http, USAR_MOCK } from '@/services/http'

/**
 * US 06 — `POST /api/conversas/{id}/solicitacoes`.
 *
 * O backend deriva o cliente da conversa e gera o protocolo, no mesmo princípio
 * do `POST` de mensagem que não aceita remetente: a tela não escolhe em nome de
 * quem a solicitação é aberta. Aqui só vai a descrição coletada pelo assistente.
 */
export async function criarSolicitacao(
  conversaId: number | null,
  descricao: string,
): Promise<SolicitacaoRegistrada> {
  if (conversaId === null) {
    throw new Error('A conversa precisa estar carregada para registrar a solicitação.')
  }

  const texto = descricao.trim()

  if (!texto || texto.length > 1000) {
    throw new Error('A descrição deve ter entre 1 e 1000 caracteres.')
  }

  if (USAR_MOCK) {
    await atraso(900)
    return { ...solicitacaoMock, abertoEm: agoraLocal(), prazoPrevisto: agoraLocal() }
  }

  return http.post<SolicitacaoRegistrada>(
    `/api/conversas/${conversaId}/solicitacoes`,
    { descricao: texto },
  )
}
