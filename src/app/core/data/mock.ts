import type {
  Automation,
  Campaign,
  Plan,
  Segment,
  SubSource,
  SubStatus,
  Subscriber,
} from './types'

// Conjuntos Unsplash curados (IDs já verificados no monorepo).
const IMG: Record<string, string[]> = {
  work: [
    '1497366216548-37526070297c',
    '1497366811353-6870744d04b2',
    '1542744173-8e7e53415bb0',
    '1568992687947-868a62a9f521',
    '1521737711867-e3b97375f902',
    '1504384308090-c894fdcc538d',
    '1560264280-88b68371db39',
    '1486312338219-ce68d2c6f44d',
    '1521791136064-7986c2920216',
    '1560472354-b33ff0c44a43',
    '1516321318423-f06f85e504b3',
    '1600880292203-757bb62b4baf',
  ],
  people: [
    '1500648767791-00dcc994a43e',
    '1494790108377-be9c29b29330',
    '1507003211169-0a1dd7228f2d',
    '1438761681033-6461ffad8d80',
    '1633332755192-727a05c4013d',
    '1573496359142-b8d87734a5a2',
  ],
}

function imgHash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

function imgCategory(seed: string): string {
  const s = seed.toLowerCase()
  if (/author|avatar|member|people|person|profile|staff|team|user|leitor|assinante/.test(s)) {
    return 'people'
  }
  return 'work'
}

function unsplash(id: string, w: number, h: number): string {
  return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`
}

/** URL determinística por seed — capas de edição e avatares. */
export function nlImage(seed: string, w = 960, h = 640): string {
  const ids = IMG[imgCategory(seed)]
  return unsplash(ids[imgHash('nl-' + seed) % ids.length], w, h)
}

const av = (seed: string) => unsplash(IMG.people[imgHash('nl-av-' + seed) % IMG.people.length], 120, 120)

// As datas são relativas ao dia de hoje: assim a campanha agendada continua
// atrasada e a série de crescimento continua cobrindo os últimos 12 meses em
// qualquer momento da demonstração.
function daysAgo(days: number, hour = 9): string {
  const d = new Date()
  d.setHours(hour, 0, 0, 0)
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

function daysAhead(days: number, hour = 9): string {
  return daysAgo(-days, hour)
}

// ---- Quem escreve -------------------------------------------------------

export const AUTHOR = {
  name: 'Helena Prado',
  avatar: av('helena-autora'),
  since: 2021,
}

export const PUBLICATION = {
  name: 'Boletim',
  domain: 'boletim.com',
  senderName: 'Helena, do Boletim',
  senderEmail: 'ola@boletim.com',
  replyTo: 'helena@boletim.com',
  address: 'Rua das Palmeiras, 220 — São Paulo, SP',
}

/** Planos do site público. Os rótulos ficam no i18n; aqui só o número. */
export const PLANS: { id: Plan; price: number; period: 'mes' | 'ano' | null; featured: boolean }[] = [
  { id: 'gratis', price: 0, period: null, featured: false },
  { id: 'mensal', price: 19, period: 'mes', featured: true },
  { id: 'anual', price: 190, period: 'ano', featured: false },
]

/** Depoimentos do site: nome e foto aqui, texto e cargo no i18n. */
export const TESTIMONIALS = [
  { id: 1, key: 't1', name: 'Marina Alves', avatar: av('marina-depoimento') },
  { id: 2, key: 't2', name: 'Caio Ferraz', avatar: av('caio-depoimento') },
  { id: 3, key: 't3', name: 'Larissa Moreira', avatar: av('larissa-depoimento') },
]

/** Linha do tempo da página "Sobre" — o texto de cada marco vem do i18n. */
export const TIMELINE = [
  { key: 'start', year: 2021 },
  { key: 'thousand', year: 2023 },
  { key: 'paid', year: 2024 },
  { key: 'today', year: 2026 },
]

// ---- Assinantes ---------------------------------------------------------

/**
 * Tabela compacta de assinantes:
 * [nome, e-mail, status, plano, tags, origem, entrou há N dias,
 *  cancelou há N dias, aberturas, cliques, última abertura há N dias]
 */
type Row = [
  string,
  string,
  SubStatus,
  Plan,
  string,
  SubSource,
  number,
  number | null,
  number,
  number,
  number | null,
]

const ROWS: Row[] = [
  ['Helena Prado', 'helena.prado@boletim.com', 'ativo', 'anual', 'fundador,produto', 'site', 358, null, 62, 31, 2],
  ['Rafael Nunes', 'rafael.nunes@gmail.com', 'ativo', 'mensal', 'produto,sp', 'site', 352, null, 48, 19, 3],
  ['Marina Alves', 'marina.alves@outlook.com', 'ativo', 'anual', 'design', 'indicacao', 349, null, 55, 24, 4],
  ['Caio Ferraz', 'caio.ferraz@empresa.com.br', 'ativo', 'gratis', 'produto', 'site', 344, null, 33, 9, 8],
  ['Julia Sampaio', 'julia.sampaio@uol.com.br', 'cancelado', 'gratis', 'design', 'site', 340, 96, 12, 2, 101],
  ['Bruno Tavares', 'bruno.tavares@gmail.com', 'ativo', 'mensal', 'dev,rj', 'indicacao', 336, null, 44, 21, 5],
  ['Larissa Moreira', 'larissa.moreira@me.com', 'ativo', 'anual', 'produto,fundador', 'evento', 331, null, 51, 27, 2],
  ['Diego Campos', 'diego.campos@protonmail.com', 'ativo', 'gratis', 'dev', 'site', 327, null, 29, 6, 12],
  ['Patrícia Rocha', 'patricia.rocha@gmail.com', 'ativo', 'gratis', 'design,sp', 'importado', 323, null, 26, 5, 16],
  ['Vitor Assis', 'vitor.assis@empresa.com.br', 'rejeitado', 'gratis', 'dev', 'importado', 319, null, 1, 0, 300],
  ['Camila Braga', 'camila.braga@outlook.com', 'ativo', 'mensal', 'produto', 'site', 314, null, 41, 17, 6],
  ['Eduardo Lima', 'eduardo.lima@gmail.com', 'ativo', 'gratis', 'dev', 'site', 310, null, 24, 4, 21],
  ['Renata Vieira', 'renata.vieira@uol.com.br', 'ativo', 'gratis', 'design', 'indicacao', 305, null, 31, 11, 9],
  ['Thiago Barros', 'thiago.barros@me.com', 'cancelado', 'mensal', 'produto', 'site', 301, 74, 18, 6, 80],
  ['Aline Cardoso', 'aline.cardoso@gmail.com', 'ativo', 'anual', 'fundador', 'evento', 296, null, 47, 22, 3],
  ['Gustavo Pinto', 'gustavo.pinto@empresa.com.br', 'ativo', 'gratis', 'dev,rj', 'site', 292, null, 22, 7, 18],
  ['Fernanda Dias', 'fernanda.dias@outlook.com', 'ativo', 'mensal', 'design,sp', 'indicacao', 288, null, 38, 15, 4],
  ['Rodrigo Menezes', 'rodrigo.menezes@gmail.com', 'ativo', 'gratis', 'produto', 'importado', 283, null, 19, 3, 27],
  ['Beatriz Coelho', 'beatriz.coelho@me.com', 'ativo', 'gratis', 'design', 'site', 279, null, 27, 8, 11],
  ['André Fonseca', 'andre.fonseca@protonmail.com', 'ativo', 'anual', 'dev,fundador', 'indicacao', 275, null, 43, 20, 2],
  ['Sofia Machado', 'sofia.machado@gmail.com', 'ativo', 'gratis', 'produto,sp', 'site', 270, null, 25, 6, 14],
  ['Leonardo Peixoto', 'leonardo.peixoto@uol.com.br', 'cancelado', 'gratis', 'dev', 'importado', 266, 132, 7, 1, 140],
  ['Isabela Ramos', 'isabela.ramos@outlook.com', 'ativo', 'mensal', 'design', 'evento', 261, null, 36, 14, 5],
  ['Marcelo Queiroz', 'marcelo.queiroz@empresa.com.br', 'ativo', 'gratis', 'produto', 'site', 257, null, 21, 5, 19],
  ['Tatiane Duarte', 'tatiane.duarte@gmail.com', 'ativo', 'gratis', 'design,rj', 'indicacao', 252, null, 28, 10, 7],
  ['Felipe Andrade', 'felipe.andrade@me.com', 'ativo', 'mensal', 'dev', 'site', 248, null, 34, 13, 6],
  ['Carolina Xavier', 'carolina.xavier@gmail.com', 'ativo', 'gratis', 'produto', 'site', 243, null, 20, 4, 23],
  ['Henrique Bastos', 'henrique.bastos@protonmail.com', 'rejeitado', 'gratis', 'dev', 'importado', 239, null, 0, 0, null],
  ['Priscila Nogueira', 'priscila.nogueira@outlook.com', 'ativo', 'anual', 'fundador,sp', 'evento', 234, null, 39, 18, 3],
  ['Otávio Cunha', 'otavio.cunha@uol.com.br', 'ativo', 'gratis', 'produto', 'site', 230, null, 17, 3, 30],
  ['Débora Antunes', 'debora.antunes@gmail.com', 'ativo', 'mensal', 'design', 'indicacao', 225, null, 32, 12, 4],
  ['Ricardo Salles', 'ricardo.salles@empresa.com.br', 'ativo', 'gratis', 'dev,rj', 'site', 221, null, 18, 4, 25],
  ['Manuela Freitas', 'manuela.freitas@me.com', 'ativo', 'gratis', 'design', 'evento', 216, null, 23, 7, 13],
  ['Vinícius Amaral', 'vinicius.amaral@gmail.com', 'cancelado', 'gratis', 'produto', 'importado', 212, 55, 9, 2, 62],
  ['Luiza Teixeira', 'luiza.teixeira@outlook.com', 'ativo', 'anual', 'produto,fundador', 'indicacao', 207, null, 37, 16, 2],
  ['Fábio Rezende', 'fabio.rezende@protonmail.com', 'ativo', 'gratis', 'dev', 'site', 203, null, 15, 3, 28],
  ['Natália Guedes', 'natalia.guedes@gmail.com', 'ativo', 'mensal', 'design,sp', 'site', 198, null, 30, 12, 5],
  ['Alexandre Pires', 'alexandre.pires@uol.com.br', 'ativo', 'gratis', 'produto', 'importado', 194, null, 13, 2, 34],
  ['Bianca Moura', 'bianca.moura@me.com', 'ativo', 'gratis', 'design', 'site', 189, null, 22, 8, 10],
  ['Sérgio Lacerda', 'sergio.lacerda@empresa.com.br', 'ativo', 'mensal', 'dev,rj', 'evento', 185, null, 27, 11, 6],
  ['Cristina Paiva', 'cristina.paiva@gmail.com', 'ativo', 'gratis', 'produto', 'indicacao', 180, null, 19, 5, 17],
  ['Danilo Vasques', 'danilo.vasques@outlook.com', 'rejeitado', 'gratis', 'dev', 'importado', 176, null, 2, 0, 170],
  ['Elisa Correia', 'elisa.correia@gmail.com', 'ativo', 'anual', 'design,fundador', 'evento', 171, null, 33, 15, 3],
  ['Murilo Bittencourt', 'murilo.bittencourt@me.com', 'ativo', 'gratis', 'produto', 'site', 167, null, 16, 3, 22],
  ['Roberta Siqueira', 'roberta.siqueira@uol.com.br', 'ativo', 'mensal', 'design', 'site', 162, null, 25, 10, 4],
  ['Igor Sampaio', 'igor.sampaio@protonmail.com', 'cancelado', 'mensal', 'dev', 'site', 158, 41, 11, 3, 48],
  ['Vanessa Aguiar', 'vanessa.aguiar@gmail.com', 'ativo', 'gratis', 'produto,sp', 'indicacao', 153, null, 18, 6, 12],
  ['Lucas Portela', 'lucas.portela@empresa.com.br', 'ativo', 'gratis', 'dev', 'site', 149, null, 14, 2, 26],
  ['Simone Rangel', 'simone.rangel@outlook.com', 'ativo', 'anual', 'fundador', 'evento', 144, null, 29, 14, 2],
  ['Antônio Meireles', 'antonio.meireles@gmail.com', 'ativo', 'gratis', 'produto', 'importado', 140, null, 10, 1, 44],
  ['Paula Brandão', 'paula.brandao@me.com', 'ativo', 'mensal', 'design,rj', 'site', 135, null, 24, 9, 5],
  ['Guilherme Sá', 'guilherme.sa@uol.com.br', 'ativo', 'gratis', 'dev', 'indicacao', 131, null, 15, 4, 15],
  ['Letícia Vargas', 'leticia.vargas@gmail.com', 'ativo', 'gratis', 'design', 'site', 126, null, 17, 5, 9],
  ['Nelson Ribas', 'nelson.ribas@protonmail.com', 'cancelado', 'gratis', 'produto', 'importado', 122, 33, 5, 0, 40],
  ['Adriana Falcão', 'adriana.falcao@outlook.com', 'ativo', 'mensal', 'produto,sp', 'evento', 117, null, 21, 8, 4],
  ['Emerson Britto', 'emerson.britto@empresa.com.br', 'ativo', 'gratis', 'dev', 'site', 113, null, 12, 2, 20],
  ['Yasmin Castro', 'yasmin.castro@gmail.com', 'ativo', 'anual', 'design,fundador', 'indicacao', 108, null, 26, 12, 3],
  ['Fernando Leal', 'fernando.leal@me.com', 'ativo', 'gratis', 'produto', 'site', 104, null, 13, 3, 18],
  ['Michele Prates', 'michele.prates@uol.com.br', 'ativo', 'gratis', 'design', 'site', 99, null, 16, 6, 7],
  ['Rogério Bandeira', 'rogerio.bandeira@gmail.com', 'ativo', 'mensal', 'dev,rj', 'evento', 95, null, 19, 7, 5],
  ['Clarice Monteiro', 'clarice.monteiro@outlook.com', 'ativo', 'gratis', 'produto', 'indicacao', 90, null, 14, 4, 11],
  ['Wagner Estrela', 'wagner.estrela@protonmail.com', 'rejeitado', 'gratis', 'dev', 'importado', 86, null, 0, 0, null],
  ['Amanda Perez', 'amanda.perez@gmail.com', 'ativo', 'gratis', 'design,sp', 'site', 81, null, 15, 5, 8],
  ['Joaquim Serra', 'joaquim.serra@empresa.com.br', 'ativo', 'mensal', 'produto', 'site', 77, null, 17, 6, 4],
  ['Elaine Bezerra', 'elaine.bezerra@me.com', 'ativo', 'gratis', 'dev', 'indicacao', 72, null, 11, 2, 19],
  ['Sandro Vilela', 'sandro.vilela@uol.com.br', 'cancelado', 'gratis', 'produto', 'importado', 68, 24, 4, 0, 31],
  ['Milena Arruda', 'milena.arruda@gmail.com', 'ativo', 'anual', 'design,fundador', 'evento', 63, null, 18, 9, 2],
  ['Otto Kessler', 'otto.kessler@outlook.com', 'ativo', 'gratis', 'dev,rj', 'site', 59, null, 9, 2, 14],
  ['Rosana Padilha', 'rosana.padilha@gmail.com', 'ativo', 'mensal', 'produto', 'indicacao', 54, null, 14, 5, 4],
  ['Cássio Vidal', 'cassio.vidal@protonmail.com', 'ativo', 'gratis', 'design', 'site', 50, null, 10, 3, 10],
  ['Talita Marinho', 'talita.marinho@me.com', 'ativo', 'gratis', 'produto,sp', 'site', 45, null, 11, 4, 6],
  ['Everton Godoy', 'everton.godoy@empresa.com.br', 'ativo', 'gratis', 'dev', 'importado', 41, null, 6, 1, 24],
  ['Bruna Cordeiro', 'bruna.cordeiro@gmail.com', 'ativo', 'mensal', 'design', 'evento', 36, null, 12, 5, 3],
  ['Silvio Mendonça', 'silvio.mendonca@uol.com.br', 'cancelado', 'gratis', 'produto', 'site', 32, 9, 3, 0, 15],
  ['Kelly Bonfim', 'kelly.bonfim@outlook.com', 'ativo', 'gratis', 'design,rj', 'indicacao', 29, null, 8, 3, 5],
  ['Ivan Lustosa', 'ivan.lustosa@gmail.com', 'ativo', 'gratis', 'dev', 'site', 26, null, 5, 1, 12],
  ['Nádia Rebello', 'nadia.rebello@me.com', 'ativo', 'anual', 'fundador,sp', 'evento', 23, null, 10, 6, 2],
  ['Tomás Aleixo', 'tomas.aleixo@protonmail.com', 'ativo', 'gratis', 'produto', 'site', 21, null, 6, 2, 7],
  ['Verônica Sales', 'veronica.sales@gmail.com', 'ativo', 'gratis', 'design', 'indicacao', 18, null, 7, 3, 4],
  ['Alan Quintela', 'alan.quintela@empresa.com.br', 'ativo', 'mensal', 'dev', 'site', 16, null, 8, 4, 3],
  ['Heloísa Drummond', 'heloisa.drummond@outlook.com', 'ativo', 'gratis', 'produto', 'site', 14, null, 5, 2, 6],
  ['Norberto Cabral', 'norberto.cabral@uol.com.br', 'rejeitado', 'gratis', 'dev', 'importado', 12, null, 0, 0, null],
  ['Priscilla Feitosa', 'priscilla.feitosa@gmail.com', 'ativo', 'gratis', 'design,sp', 'indicacao', 11, null, 4, 1, 5],
  ['Alberto Nazário', 'alberto.nazario@me.com', 'ativo', 'gratis', 'produto', 'site', 9, null, 3, 1, 4],
  ['Giovana Sarti', 'giovana.sarti@gmail.com', 'ativo', 'mensal', 'design', 'evento', 8, null, 4, 2, 2],
  ['Ubiratan Melo', 'ubiratan.melo@protonmail.com', 'ativo', 'gratis', 'dev,rj', 'site', 7, null, 2, 0, 6],
  ['Dandara Lopes', 'dandara.lopes@outlook.com', 'ativo', 'gratis', 'produto', 'indicacao', 6, null, 3, 1, 3],
  ['Ezequiel Roso', 'ezequiel.roso@empresa.com.br', 'cancelado', 'gratis', 'dev', 'importado', 5, 2, 1, 0, 4],
  ['Sabrina Klein', 'sabrina.klein@gmail.com', 'ativo', 'anual', 'fundador,design', 'site', 4, null, 2, 1, 2],
  ['Matheus Vergara', 'matheus.vergara@uol.com.br', 'ativo', 'gratis', 'produto,sp', 'site', 2, null, 1, 0, 2],
]

export const SUBSCRIBERS: Subscriber[] = ROWS.map((r, i) => ({
  id: i + 1,
  name: r[0],
  email: r[1],
  avatar: av(r[1]),
  status: r[2],
  plan: r[3],
  tags: r[4] ? r[4].split(',') : [],
  source: r[5],
  joinedAt: daysAgo(r[6], 11),
  canceledAt: r[7] === null ? null : daysAgo(r[7], 16),
  opens: r[8],
  clicks: r[9],
  lastOpenAt: r[10] === null ? null : daysAgo(r[10], 8),
}))

// ---- Segmentos ----------------------------------------------------------

export const SEGMENTS: Segment[] = [
  {
    id: 1,
    name: 'Quem apoia',
    color: '#465fff',
    conditions: [
      { field: 'plano', operator: 'diferente', value: 'gratis' },
      { field: 'status', operator: 'igual', value: 'ativo' },
    ],
  },
  {
    id: 2,
    name: 'Leitores engajados',
    color: '#12b76a',
    conditions: [
      { field: 'abriu', operator: 'ultimos-dias', value: '30' },
      { field: 'status', operator: 'igual', value: 'ativo' },
    ],
  },
  {
    id: 3,
    name: 'Chegaram esta semana',
    color: '#f79009',
    conditions: [{ field: 'inscricao', operator: 'ultimos-dias', value: '7' }],
  },
  {
    id: 4,
    name: 'Time de produto',
    color: '#0ba5ec',
    conditions: [
      { field: 'tags', operator: 'contem', value: 'produto' },
      { field: 'status', operator: 'igual', value: 'ativo' },
    ],
  },
  {
    id: 5,
    name: 'Veio de evento',
    color: '#f04438',
    conditions: [{ field: 'origem', operator: 'igual', value: 'evento' }],
  },
]

// ---- Campanhas ----------------------------------------------------------
// As métricas são gravadas em números absolutos (enviados, abertos, cliques,
// cancelamentos, rejeições). Toda taxa é calculada em `query.ts` — nenhuma
// porcentagem mora aqui.

export const CAMPAIGNS: Campaign[] = [
  {
    id: 1,
    slug: 'a-lista-vale-mais-que-o-trafego',
    title: 'A lista vale mais que o tráfego',
    subject: 'A lista vale mais que o tráfego',
    preheader: 'Por que 300 e-mails valem mais do que 30 mil visitas que passam e somem.',
    subjectB: null,
    status: 'enviada',
    segmentId: null,
    scheduledAt: null,
    sentAt: daysAgo(168, 9),
    sent: 24,
    opened: 15,
    clicked: 5,
    unsubscribed: 0,
    bounced: 1,
    series: 'Edição semanal',
    tags: ['audiencia', 'estrategia'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Passei três anos otimizando título de post para o buscador. No mês em que o algoritmo mudou, metade do tráfego evaporou em uma tarde. A lista de e-mail não mudou uma linha.',
      },
      {
        type: 'heading',
        text: 'O que uma lista tem que uma audiência alugada não tem',
      },
      {
        type: 'list',
        items: [
          'Você fala com a pessoa sem intermediário decidindo se ela merece ver.',
          'A caixa de entrada não tem feed infinito competindo pela atenção.',
          'Se a plataforma cair amanhã, você exporta um CSV e continua.',
        ],
      },
      {
        type: 'quote',
        text: 'Tráfego é aluguel. Lista é escritura.',
      },
      {
        type: 'paragraph',
        text: 'Não estou dizendo para abandonar o resto. Estou dizendo para tratar cada visita como uma chance de virar endereço, e cada endereço como alguém que pode cancelar a qualquer momento — porque pode.',
      },
      {
        type: 'button',
        label: 'Assinar o Boletim',
        href: '/assinar',
      },
    ],
  },
  {
    id: 2,
    slug: 'o-primeiro-mil',
    title: 'O primeiro mil',
    subject: 'O primeiro mil assinantes é o mais caro',
    preheader: 'Sem truque, sem sorteio: como saíram os primeiros mil endereços.',
    subjectB: null,
    status: 'enviada',
    segmentId: null,
    scheduledAt: null,
    sentAt: daysAgo(154, 9),
    sent: 29,
    opened: 17,
    clicked: 6,
    unsubscribed: 1,
    bounced: 0,
    series: 'Edição semanal',
    tags: ['audiencia'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Levei catorze meses para chegar aos primeiros mil. Depois, seis meses para os mil seguintes. A parte difícil não é escalar: é começar sem nenhum leitor para indicar você.',
      },
      {
        type: 'image',
        seed: 'edicao-primeiro-mil',
        text: 'A planilha em que eu anotava, à mão, de onde vinha cada inscrição.',
      },
      {
        type: 'heading',
        text: 'As três fontes que realmente trouxeram gente',
      },
      {
        type: 'list',
        items: [
          'Um texto longo publicado em um fórum onde eu já respondia há anos.',
          'Duas edições escritas junto com outra newsletter do mesmo tamanho.',
          'O rodapé da assinatura de e-mail — sem graça, mas constante.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Nenhuma delas escala. Todas dependem de aparecer onde as pessoas já estavam conversando sobre o assunto.',
      },
    ],
  },
  {
    id: 3,
    slug: 'escrever-para-uma-pessoa-so',
    title: 'Escrever para uma pessoa só',
    subject: 'Escreva para uma pessoa, não para uma lista',
    preheader: 'O truque mais barato para melhorar o texto de qualquer edição.',
    subjectB: null,
    status: 'enviada',
    segmentId: 2,
    scheduledAt: null,
    sentAt: daysAgo(133, 7),
    sent: 34,
    opened: 21,
    clicked: 8,
    unsubscribed: 1,
    bounced: 1,
    series: 'Edição semanal',
    tags: ['escrita'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Toda vez que eu escrevo "pessoal" ou "galera", o texto fica pior. A caixa de entrada é um lugar de uma pessoa só, e ninguém abre um e-mail para se sentir parte de uma multidão.',
      },
      {
        type: 'heading',
        text: 'Escolha um leitor de verdade',
      },
      {
        type: 'paragraph',
        text: 'Eu tenho um nome na cabeça quando escrevo: uma leitora que trabalha com produto, tem pouco tempo e desconfia de conselho fácil. Se a frase não convence ela, corto.',
      },
      {
        type: 'quote',
        text: 'Se você não sabe para quem está escrevendo, o texto sai no tom de comunicado interno.',
      },
      {
        type: 'list',
        items: [
          'Troque "vocês" por "você" e leia em voz alta.',
          'Corte a primeira frase — quase sempre ela é aquecimento.',
          'Responda a uma pergunta que alguém realmente te fez esta semana.',
        ],
      },
      {
        type: 'divider',
      },
      {
        type: 'link',
        label: 'O guia de estilo que eu uso há três anos',
        href: 'https://boletim.com/guia-de-estilo',
        text: 'Seis páginas com as regras que eu aplico antes de apertar enviar.',
      },
    ],
  },
  {
    id: 4,
    slug: 'sete-assuntos-que-salvaram-uma-edicao',
    title: 'Sete assuntos que salvaram uma edição',
    subject: 'Sete assuntos que salvaram uma edição ruim',
    preheader: 'O assunto não conserta o texto, mas decide se ele vai ser lido.',
    subjectB: 'A edição era mediana. O assunto salvou.',
    status: 'enviada',
    segmentId: null,
    scheduledAt: null,
    sentAt: daysAgo(112, 18),
    sent: 41,
    opened: 22,
    clicked: 7,
    unsubscribed: 2,
    bounced: 0,
    series: 'Edição semanal',
    tags: ['escrita', 'metricas'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Testei duas versões de assunto nesta edição. A diferença de abertura foi de nove pontos — mais do que qualquer mudança que eu fiz no corpo do texto no semestre inteiro.',
      },
      {
        type: 'heading',
        text: 'O que funcionou',
      },
      {
        type: 'list',
        items: [
          'Assunto curto o bastante para caber no celular sem cortar.',
          'Uma promessa concreta em vez de uma pergunta retórica.',
          'Nenhum emoji — na minha lista, eles derrubam a abertura.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Uma ressalva importante: assunto bom com texto ruim compra uma abertura e perde um leitor. O teste A/B mede a primeira coisa, não a segunda.',
      },
      {
        type: 'button',
        label: 'Ver o relatório completo',
        href: '/app/relatorios',
      },
    ],
  },
  {
    id: 5,
    slug: 'o-arquivo-e-o-produto',
    title: 'O arquivo é o produto',
    subject: 'O seu arquivo é o produto, não o e-mail de hoje',
    preheader: 'Edições antigas continuam trazendo gente nova — se estiverem publicadas.',
    subjectB: null,
    status: 'enviada',
    segmentId: null,
    scheduledAt: null,
    sentAt: daysAgo(91, 9),
    sent: 48,
    opened: 29,
    clicked: 11,
    unsubscribed: 1,
    bounced: 1,
    series: 'Fundo de arquivo',
    tags: ['estrategia'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Metade das inscrições deste mês veio de três edições publicadas no ano passado. O e-mail de hoje conversa com quem já está aqui; o arquivo conversa com quem ainda não chegou.',
      },
      {
        type: 'image',
        seed: 'edicao-arquivo',
        text: 'A página de arquivo, agrupada por mês, é a segunda mais visitada do site.',
      },
      {
        type: 'heading',
        text: 'Três coisas que eu mudei no arquivo',
      },
      {
        type: 'list',
        items: [
          'Cada edição virou uma página com endereço próprio e resumo legível.',
          'Agrupei por mês, porque é assim que as pessoas lembram do que leram.',
          'Coloquei a caixa de assinatura no fim de cada edição, não só na home.',
        ],
      },
      {
        type: 'quote',
        text: 'Uma newsletter sem arquivo público é um livro que só existe na estante de quem já comprou.',
      },
      {
        type: 'link',
        label: 'Todas as edições publicadas',
        href: '/edicoes',
        text: 'O arquivo completo, com busca e filtro por série.',
      },
    ],
  },
  {
    id: 6,
    slug: 'como-eu-cobro-por-uma-newsletter',
    title: 'Como eu cobro por uma newsletter',
    subject: 'Como eu cobro por uma newsletter (e o que eu erraria de novo)',
    preheader: 'Números abertos do primeiro ano de plano pago.',
    subjectB: 'Os números do meu primeiro ano cobrando',
    status: 'enviada',
    segmentId: null,
    scheduledAt: null,
    sentAt: daysAgo(70, 12),
    sent: 55,
    opened: 36,
    clicked: 16,
    unsubscribed: 2,
    bounced: 0,
    series: 'Edição semanal',
    tags: ['dinheiro', 'metricas'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Demorei dois anos para pedir dinheiro. Quando pedi, a conversão foi menor do que eu esperava e a receita, maior — porque quem apoia costuma escolher o plano anual.',
      },
      {
        type: 'heading',
        text: 'O que eu faria igual',
      },
      {
        type: 'list',
        items: [
          'Manter a edição semanal aberta e cobrar pelo material extra.',
          'Oferecer o plano anual com desconto claro, sem letra miúda.',
          'Escrever um e-mail de agradecimento pessoal para cada assinante pago.',
        ],
      },
      {
        type: 'heading',
        text: 'O que eu faria diferente',
      },
      {
        type: 'paragraph',
        text: 'Eu esperaria menos. A parte difícil não era o preço: era eu me convencer de que valia. Os primeiros vinte apoiadores já estavam prontos para pagar meses antes de eu perguntar.',
      },
      {
        type: 'button',
        label: 'Conhecer os planos',
        href: '/assinar',
      },
    ],
  },
  {
    id: 7,
    slug: 'entregabilidade-sem-misterio',
    title: 'Entregabilidade sem mistério',
    subject: 'Entregabilidade sem mistério',
    preheader: 'SPF, DKIM e a lista de higiene que eu rodo todo mês.',
    subjectB: null,
    status: 'enviada',
    segmentId: 4,
    scheduledAt: null,
    sentAt: daysAgo(56, 7),
    sent: 61,
    opened: 33,
    clicked: 12,
    unsubscribed: 1,
    bounced: 2,
    series: 'Edição semanal',
    tags: ['tecnico'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Entregabilidade parece assunto de especialista até você entender que são três registros no DNS e uma rotina de limpeza. Depois disso, vira manutenção.',
      },
      {
        type: 'heading',
        text: 'O mínimo que precisa estar configurado',
      },
      {
        type: 'list',
        items: [
          'SPF autorizando o serviço que envia em nome do seu domínio.',
          'DKIM assinando cada mensagem com a chave do domínio.',
          'DMARC em modo de relatório antes de endurecer a política.',
        ],
      },
      {
        type: 'quote',
        text: 'Endereço que nunca abriu em seis meses não é assinante: é peso morto que derruba a sua reputação.',
      },
      {
        type: 'paragraph',
        text: 'Todo mês eu removo os endereços que rejeitaram duas vezes seguidas e marco como inativo quem não abre há seis meses. A lista encolhe e a taxa de abertura sobe — é a mesma matemática, com um denominador honesto.',
      },
      {
        type: 'link',
        label: 'Checklist de entregabilidade',
        href: 'https://boletim.com/entregabilidade',
        text: 'A lista de verificação que eu rodo antes de cada envio grande.',
      },
    ],
  },
  {
    id: 8,
    slug: 'uma-pauta-que-se-escreve-sozinha',
    title: 'Uma pauta que se escreve sozinha',
    subject: 'Uma pauta que se escreve sozinha',
    preheader: 'Como eu nunca mais sentei na frente de uma página em branco.',
    subjectB: null,
    status: 'enviada',
    segmentId: null,
    scheduledAt: null,
    sentAt: daysAgo(35, 9),
    sent: 68,
    opened: 41,
    clicked: 15,
    unsubscribed: 2,
    bounced: 1,
    series: 'Edição semanal',
    tags: ['escrita', 'rotina'],
    blocks: [
      {
        type: 'paragraph',
        text: 'A pauta não nasce na hora de escrever. Ela nasce nas respostas dos leitores, nas dúvidas repetidas e nas coisas que eu explico três vezes na mesma semana.',
      },
      {
        type: 'image',
        seed: 'edicao-pauta',
        text: 'O caderno onde as ideias esperam a vez. Nem metade vira edição.',
      },
      {
        type: 'heading',
        text: 'O ciclo de quatro passos',
      },
      {
        type: 'list',
        items: [
          'Captura: qualquer ideia entra, sem julgamento, com uma frase só.',
          'Espera: nada é escrito na semana em que foi anotado.',
          'Prova: se eu não consigo resumir em duas linhas, não está pronto.',
          'Corte: no fim, tiro 20% do texto — sempre melhora.',
        ],
      },
      {
        type: 'paragraph',
        text: 'A parte que mais me ajudou foi a espera. Ideia boa continua boa em uma semana; ideia empolgante quase sempre esfria sozinha.',
      },
      {
        type: 'divider',
      },
      {
        type: 'button',
        label: 'Ler as edições anteriores',
        href: '/edicoes',
      },
    ],
  },
  {
    id: 9,
    slug: 'cem-edicoes',
    title: 'O que eu aprendi em cem edições',
    subject: 'Cem edições depois',
    preheader: 'O balanço honesto: o que funcionou, o que eu abandonei.',
    subjectB: 'O que eu aprendi escrevendo cem edições',
    status: 'enviada',
    segmentId: null,
    scheduledAt: null,
    sentAt: daysAgo(21, 21),
    sent: 74,
    opened: 39,
    clicked: 13,
    unsubscribed: 1,
    bounced: 0,
    series: 'Especial',
    tags: ['bastidores'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Cem edições é pouco para dar conselho e o suficiente para reconhecer padrão. Este é o balanço, com as partes que não saíram como eu esperava.',
      },
      {
        type: 'heading',
        text: 'O que eu manteria',
      },
      {
        type: 'list',
        items: [
          'Um dia fixo de envio, mesmo em semana ruim.',
          'Assinar com o meu nome e responder pessoalmente cada resposta.',
          'Publicar o arquivo aberto, sem muro.',
        ],
      },
      {
        type: 'heading',
        text: 'O que eu abandonei',
      },
      {
        type: 'list',
        items: [
          'Seção de links soltos: dava trabalho e ninguém clicava.',
          'Edição extra no meio da semana — cansou a lista e a mim.',
          'Enviar às segundas de manhã: a caixa de entrada está cheia demais.',
        ],
      },
      {
        type: 'quote',
        text: 'Constância vence intensidade. Cem edições medianas entregues valem mais que dez perfeitas e abandonadas.',
      },
    ],
  },
  {
    id: 10,
    slug: 'segmentar-nao-e-dividir',
    title: 'Segmentar não é dividir',
    subject: 'Segmentar não é dividir a lista em pedaços',
    preheader: 'Segmento é uma pergunta sobre as pessoas, não uma gaveta.',
    subjectB: null,
    status: 'enviada',
    segmentId: 1,
    scheduledAt: null,
    sentAt: daysAgo(7, 9),
    sent: 78,
    opened: 50,
    clicked: 21,
    unsubscribed: 1,
    bounced: 1,
    series: 'Edição semanal',
    tags: ['metricas', 'estrategia'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Segmento não é uma pasta onde você guarda gente. É uma pergunta que a lista responde toda vez que você faz: quem abriu nos últimos trinta dias? Quem chegou por indicação e ainda não clicou em nada?',
      },
      {
        type: 'heading',
        text: 'Três segmentos que valem o trabalho',
      },
      {
        type: 'list',
        items: [
          'Quem apoia: merece o material extra antes de todo mundo.',
          'Engajados dos últimos 30 dias: o público de qualquer pedido.',
          'Sumidos há seis meses: candidatos à sequência de reengajamento.',
        ],
      },
      {
        type: 'quote',
        text: 'Se o segmento não muda o que você vai escrever, ele não precisa existir.',
      },
      {
        type: 'paragraph',
        text: 'O erro comum é criar quinze segmentos e enviar a mesma coisa para todos. A conta só fecha quando o recorte muda o texto.',
      },
      {
        type: 'link',
        label: 'Como eu monto um segmento',
        href: '/app/segmentos',
        text: 'O construtor de condições, com a contagem atualizando enquanto você mexe.',
      },
    ],
  },
  {
    id: 11,
    slug: 'cinco-ferramentas-que-eu-uso',
    title: 'Cinco ferramentas que eu realmente uso',
    subject: 'Cinco ferramentas que eu realmente uso',
    preheader: 'Sem lista de cinquenta apps: só o que abre todo dia.',
    subjectB: null,
    status: 'agendada',
    segmentId: null,
    scheduledAt: daysAhead(2, 9),
    sentAt: null,
    sent: 0,
    opened: 0,
    clicked: 0,
    unsubscribed: 0,
    bounced: 0,
    series: 'Edição semanal',
    tags: ['rotina'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Toda newsletter de ferramenta lista quarenta aplicativos que o autor abriu uma vez. Esta lista tem cinco, e eu abro todos antes do café.',
      },
      {
        type: 'list',
        items: [
          'Um editor de texto sem nenhuma barra de formatação.',
          'Uma planilha com a pauta e a data de cada envio.',
          'Um leitor de RSS, para não depender do que o feed decide mostrar.',
          'A caixa de entrada de respostas dos leitores, separada do resto.',
          'Um cronômetro de 50 minutos, que é o meu bloco de escrita.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Se alguma delas sumisse amanhã, eu trocaria por outra parecida em uma tarde. É esse o ponto: nenhuma é insubstituível, e nenhuma escreve por mim.',
      },
    ],
  },
  {
    id: 12,
    slug: 'o-boletim-de-meio-de-mes',
    title: 'O boletim de meio de mês',
    subject: 'O que eu li e guardei neste mês',
    preheader: 'Seis leituras que sobreviveram à segunda lida.',
    subjectB: null,
    status: 'agendada',
    segmentId: 2,
    // Data no passado com a campanha ainda agendada: a tela mostra "atrasada".
    scheduledAt: daysAgo(3, 9),
    sentAt: null,
    sent: 0,
    opened: 0,
    clicked: 0,
    unsubscribed: 0,
    bounced: 0,
    series: 'Fundo de arquivo',
    tags: ['leituras'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Guardo tudo que leio em uma pasta e volto no fim do mês. O que ainda parece bom na segunda leitura entra aqui; o resto some sem cerimônia.',
      },
      {
        type: 'heading',
        text: 'As leituras do mês',
      },
      {
        type: 'list',
        items: [
          'Um ensaio sobre por que produto bom envelhece devagar.',
          'Um relato de migração de banco de dados contado sem heroísmo.',
          'Uma entrevista antiga que envelheceu melhor do que a maioria.',
        ],
      },
      {
        type: 'link',
        label: 'A pasta pública de leituras',
        href: 'https://boletim.com/leituras',
        text: 'Tudo que entrou na pasta, inclusive o que não virou edição.',
      },
    ],
  },
  {
    id: 13,
    slug: 'a-economia-de-uma-newsletter-paga',
    title: 'A economia de uma newsletter paga',
    subject: 'Quanto custa manter uma newsletter paga',
    preheader: 'Custo por envio, imposto e o que sobra no fim do mês.',
    subjectB: null,
    status: 'rascunho',
    segmentId: null,
    scheduledAt: null,
    sentAt: null,
    sent: 0,
    opened: 0,
    clicked: 0,
    unsubscribed: 0,
    bounced: 0,
    series: 'Especial',
    tags: ['dinheiro'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Rascunho: abrir a planilha de custos do ano e explicar cada linha, incluindo a parte chata de imposto e taxa de pagamento.',
      },
      {
        type: 'list',
        items: ['Custo por mil envios', 'Taxa do meio de pagamento', 'Imposto e contador'],
      },
    ],
  },
  {
    id: 14,
    slug: 'entrevista-com-quem-cancelou',
    title: 'Entrevista com quem cancelou',
    subject: 'Eu liguei para quem cancelou a assinatura',
    preheader: 'Cinco conversas com quem saiu — e o que elas ensinaram.',
    subjectB: null,
    status: 'rascunho',
    segmentId: null,
    scheduledAt: null,
    sentAt: null,
    sent: 0,
    opened: 0,
    clicked: 0,
    unsubscribed: 0,
    bounced: 0,
    series: null,
    tags: ['bastidores', 'metricas'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Rascunho: transcrever as cinco conversas e separar o que é reclamação de frequência do que é reclamação de conteúdo.',
      },
    ],
  },
  {
    id: 15,
    slug: 'o-guia-de-boas-vindas',
    title: 'O guia de boas-vindas',
    subject: 'Bem-vinda ao Boletim — comece por aqui',
    preheader: 'As três edições que explicam o resto.',
    subjectB: null,
    status: 'rascunho',
    segmentId: 3,
    scheduledAt: null,
    sentAt: null,
    sent: 0,
    opened: 0,
    clicked: 0,
    unsubscribed: 0,
    bounced: 0,
    series: null,
    tags: ['onboarding'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Rascunho da primeira mensagem da sequência de boas-vindas: apresentar a publicação em três parágrafos e indicar as edições de entrada.',
      },
      {
        type: 'button',
        label: 'Ler a edição de estreia',
        href: '/edicao/a-lista-vale-mais-que-o-trafego',
      },
    ],
  },
  {
    id: 16,
    slug: 'numeros-abertos-de-2026',
    title: 'Números abertos de 2026',
    subject: 'Os números abertos do Boletim em 2026',
    preheader: 'Assinantes, receita, abertura e o que eu errei.',
    subjectB: null,
    status: 'rascunho',
    segmentId: null,
    scheduledAt: null,
    sentAt: null,
    sent: 0,
    opened: 0,
    clicked: 0,
    unsubscribed: 0,
    bounced: 0,
    series: 'Especial',
    tags: ['metricas', 'dinheiro'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Rascunho: publicar o relatório anual com os números crus, do jeito que eu gostaria de ter lido quando comecei.',
      },
      {
        type: 'image',
        seed: 'edicao-numeros-abertos',
        text: 'Sugestão de capa para a edição de balanço.',
      },
    ],
  },
]

// ---- Automações ---------------------------------------------------------

export const AUTOMATIONS: Automation[] = [
  {
    id: 1,
    name: 'Boas-vindas em três atos',
    trigger: 'inscricao',
    active: true,
    steps: [
      {
        id: 1,
        waitDays: 0,
        campaignTitle: 'Bem-vinda ao Boletim',
        subject: 'Você está dentro — comece por aqui',
        sent: 88,
        opened: 71,
      },
      {
        id: 2,
        waitDays: 3,
        campaignTitle: 'As três edições de entrada',
        subject: 'Se você só ler três edições, leia estas',
        sent: 82,
        opened: 54,
      },
      {
        id: 3,
        waitDays: 7,
        campaignTitle: 'Me conta o que você faz',
        subject: 'Uma pergunta rápida (é sério, é rápida)',
        sent: 76,
        opened: 41,
      },
    ],
  },
  {
    id: 2,
    name: 'Obrigada por apoiar',
    trigger: 'plano-pago',
    active: true,
    steps: [
      {
        id: 1,
        waitDays: 0,
        campaignTitle: 'Obrigada, de verdade',
        subject: 'Obrigada por apoiar o Boletim',
        sent: 29,
        opened: 27,
      },
      {
        id: 2,
        waitDays: 14,
        campaignTitle: 'O material extra de apoiador',
        subject: 'O arquivo completo e as anotações de bastidor',
        sent: 27,
        opened: 21,
      },
    ],
  },
  {
    id: 3,
    name: 'Reengajar quem sumiu',
    trigger: 'tag',
    active: false,
    steps: [
      {
        id: 1,
        waitDays: 0,
        campaignTitle: 'Faz tempo que a gente não se fala',
        subject: 'Ainda quer receber o Boletim?',
        sent: 34,
        opened: 12,
      },
      {
        id: 2,
        waitDays: 5,
        campaignTitle: 'A melhor edição do semestre',
        subject: 'Se for para ler uma só, que seja esta',
        sent: 31,
        opened: 9,
      },
      {
        id: 3,
        waitDays: 10,
        campaignTitle: 'Última chamada',
        subject: 'Vou tirar o seu e-mail da lista',
        sent: 28,
        opened: 7,
      },
    ],
  },
]
