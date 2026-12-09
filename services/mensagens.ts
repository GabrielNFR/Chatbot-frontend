import type { Mensagem, Pagina } from '@/lib/types'
import { agoraLocal, atraso, mensagensMock } from '@/mocks/data'
import { http, USAR_MOCK } from '@/services/http'

export async function listarMensagens(
  conversaId: number,
  pagina = 0,
  tamanho = 50,
): Promise<Pagina<Mensagem>> {
  if (USAR_MOCK) {
    await atraso(600)
    return {
      conteudo: pagina === 0 ? mensagensMock : [],
      pagina,
      tamanho,
      totalElementos: mensagensMock.length,
      totalPaginas: 1,
    }
  }
  return http.get<Pagina<Mensagem>>(
    `/api/conversas/${conversaId}/mensagens?page=${pagina}&size=${tamanho}`,
  )
}

/**
 * `POST /api/conversas/{id}/mensagens` — devolve a mensagem da cliente.
 *
 * US 02: com a conversa `ATIVA`, o backend grava em seguida a resposta da
 * assistente (`CHATBOT`), fundamentada na base de diretrizes oficiais. Ela não
 * vem neste retorno; a tela a obtém relendo o histórico com `listarMensagens`.
 */
export async function enviarMensagem(conversaId: number, conteudo: string): Promise<Mensagem> {
  if (USAR_MOCK) {
    await atraso(300)
    const id = Math.max(0, ...mensagensMock.map((mensagem) => mensagem.id)) + 1
    const nova: Mensagem = { id, remetente: 'CLIENTE', conteudo, enviadaEm: agoraLocal() }
    mensagensMock.push(nova, {
      id: id + 1,
      remetente: 'CHATBOT',
      conteudo:
        'Modo demonstração: com a API real, eu respondo com base nas diretrizes oficiais da organização e indico a fonte.',
      enviadaEm: agoraLocal(),
    })
    return nova
  }
  return http.post<Mensagem>(`/api/conversas/${conversaId}/mensagens`, { conteudo })
}

/** POST /api/conversas/{id}/mensagens/atendente */
export async function enviarMensagemAtendente(
  conversaId: number,
  atendenteId: number,
  conteudo: string,
): Promise<Mensagem> {
  return http.post<Mensagem>(
    `/api/conversas/${conversaId}/mensagens/atendente`,
    { atendenteId, conteudo },
  )
}
