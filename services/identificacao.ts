import { mascararIdentificador, mensagemErroFormato, normalizarIdentificador, validarIdentificador } from '@/lib/identificacao'
import type { Acolhimento, ClienteIdentificado, Identificacao, TipoIdentificador } from '@/lib/types'
import { acolhimentoMock, atraso, clientesMock } from '@/mocks/data'
import { ErroHttp, http, USAR_MOCK } from '@/services/http'


export type MotivoErroIdentificacao = 'NAO_ENCONTRADO' | 'FORMATO' | 'INDISPONIVEL'

export class ErroIdentificacao extends Error {
  constructor(readonly motivo: MotivoErroIdentificacao, mensagem: string) {
    super(mensagem)
    this.name = 'ErroIdentificacao'
  }
}


/** `GET /api/acolhimento` — saudação da persona e identificadores aceitos (US 01). */
export async function obterAcolhimento(): Promise<Acolhimento> {
  if (USAR_MOCK) {
    await atraso(500)
    return acolhimentoMock
  }

  try {
    return await http.get<Acolhimento>('/api/acolhimento')
  } catch {
    throw new ErroIdentificacao(
      'INDISPONIVEL',
      'O acolhimento não está disponível agora. Tente novamente em instantes.',
    )
  }
}

function mensagemNaoEncontrado(tipo: TipoIdentificador): string {
  switch (tipo) {
    case 'CPF':
      return 'Não encontrei um cadastro com esse CPF. Confira os números ou tente outro identificador.'
    case 'EMAIL':
      return 'Não encontrei um cadastro com esse e-mail. Confira o endereço ou tente outro identificador.'
    case 'CODIGO':
      return 'Esse código de acesso não foi reconhecido. Confira o código ou tente outro identificador.'
  }
}

function mensagemFormatoInvalido(tipo: TipoIdentificador): string {
  switch (tipo) {
    case 'CPF':
      return mensagemErroFormato('CPF_INVALIDO', tipo)
    case 'EMAIL':
      return mensagemErroFormato('EMAIL_INVALIDO', tipo)
    case 'CODIGO':
      return mensagemErroFormato('CODIGO_INVALIDO', tipo)
  }
}

function clientePorIdentificador(tipo: TipoIdentificador, valor: string) {
  return clientesMock.find((cliente) => {
    switch (tipo) {
      case 'CPF':
        return cliente.cpf === valor
      case 'EMAIL':
        return cliente.email.toLowerCase() === valor
      case 'CODIGO':
        return cliente.codigo.toUpperCase() === valor
      default:
        return false
    }
  })
}

/**
 * `POST /api/identificacao` (US 01).
 *
 * A validação de formato roda também no cliente, para dar retorno imediato; o
 * servidor revalida de qualquer forma. O backend responde `404` para cadastro
 * inexistente e `400` para formato recusado, e é por esses status que a tela
 * escolhe a mensagem.
 */
export async function identificarUsuaria({ tipo, valor }: Identificacao): Promise<ClienteIdentificado> {
  const normalizado = normalizarIdentificador(tipo, valor)
  const erro = validarIdentificador(tipo, normalizado)

  if (erro) {
    throw new ErroIdentificacao('FORMATO', mensagemErroFormato(erro, tipo))
  }

  if (USAR_MOCK) {
    await atraso(700)
    const cliente = clientePorIdentificador(tipo, normalizado)

    if (!cliente) {
      throw new ErroIdentificacao('NAO_ENCONTRADO', mensagemNaoEncontrado(tipo))
    }

    return {
      id: cliente.id,
      nome: cliente.nome,
      cpfMascarado: mascararIdentificador('CPF', cliente.cpf),
      identificadorUsado: {
        tipo,
        valorMascarado: mascararIdentificador(tipo, normalizado),
      },
    }
  }

  try {
    return await http.post<ClienteIdentificado>('/api/identificacao', { tipo, valor: normalizado })
  } catch (causa) {
    if (causa instanceof ErroHttp && causa.status === 404) {
      throw new ErroIdentificacao('NAO_ENCONTRADO', mensagemNaoEncontrado(tipo))
    }

    if (causa instanceof ErroHttp && causa.status === 400) {
      throw new ErroIdentificacao('FORMATO', mensagemFormatoInvalido(tipo))
    }

    throw new ErroIdentificacao(
      'INDISPONIVEL',
      'Não foi possível validar sua identificação agora. Tente novamente em instantes.',
    )
  }
}
