import { z } from 'zod'

export const TIPOS_DE_CONTROLE = [
  'chave',
  'knob',
  'botao',
  'botao-protegido',
  'alavanca',
  'punho',
] as const

const texto = z.string().trim().min(1)
const porcentagem = z.number().min(0).max(100)

const esquemaControle = z
  .strictObject({
    id: texto,
    /** Como está gravado no painel. */
    nome: texto,
    tipo: z.enum(TIPOS_DE_CONTROLE),
    /** Centro do controle, em % do painel. */
    x: porcentagem,
    y: porcentagem,
    /**
     * Na ordem do movimento: de cima para baixo, da esquerda para a direita ou no sentido horário.
     * NEUTRO é a posição do meio que não tem nome gravado.
     */
    posicoes: z.array(texto).min(2),
    /** Posição que não trava -> posição para onde ela volta ao soltar. */
    mola: z.record(texto, texto).optional(),
    /** Chave que se move de lado. */
    eixo: z.literal('horizontal').optional(),
    /** Curso da alavanca, em % da altura do painel. */
    curso: porcentagem.optional(),
    /** Lado das posições gravadas na chave e na alavanca; o padrão é a direita. Nenhuma: nada gravado. */
    marcas: z.enum(['esquerda', 'nenhuma']).optional(),
    /** Desenho do punho. O de barra trava girando, como o do parking brake. */
    forma: z.enum(['redondo', 'barra']).optional(),
  })
  .refine((c) => new Set(c.posicoes).size === c.posicoes.length, 'Posição repetida')
  .refine(
    (c) => Object.entries(c.mola ?? {}).flat().every((p) => c.posicoes.includes(p)),
    'Mola com posição inexistente',
  )
  .refine((c) => (c.tipo === 'alavanca') === (c.curso !== undefined), 'Curso é só da alavanca')
  .refine((c) => (c.tipo === 'punho') === (c.forma !== undefined), 'Forma é só do punho')

export const esquemaPainel = z.strictObject({
  id: texto,
  nome: texto,
  regiao: z.enum(['teto', 'console-esquerdo', 'painel-principal', 'pedestal']),
  /** Lugar na cabine. A cabine inteira mede 1500 x 2106. */
  x: z.number().nonnegative(),
  y: z.number().nonnegative(),
  largura: z.number().positive(),
  altura: z.number().positive(),
  /** Posições conferidas pelo piloto no simulador. Só o usuário muda para true. */
  conferido: z.boolean(),
  /** Tamanho dos controles neste painel, para o texto ficar legível ampliado. O padrão é 1. */
  escala: z.number().positive().optional(),
  /** Títulos gravados que juntam controles. x e y são o centro; medidas em % do painel. */
  secoes: z
    .array(z.strictObject({ titulo: texto, x: porcentagem, y: porcentagem, largura: porcentagem }))
    .optional(),
  controles: z.array(esquemaControle).min(1),
})

export type Painel = z.infer<typeof esquemaPainel>
export type Controle = Painel['controles'][number]
