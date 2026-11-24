// Dados completos do Plano de Estudos (62 Dias · 1h/dia)
// Concurso Contagem/MG — Cargo 302 · Fiscal de Atividades Urbanas (Edital 01/2026 · Retificação 03 · IBGP)

const EXAM_DATE = '2027-01-24';

const DISCIPLINES = {
  esp: {
    id: 'esp',
    label: 'Conhecimentos Específicos',
    shortLabel: 'Específicos',
    color: '#1D4ED8',
    textColor: '#1E3A8A',
    bgSoft: '#EFF6FF',
    planned: 28
  },
  por: {
    id: 'por',
    label: 'Língua Portuguesa',
    shortLabel: 'Português',
    color: '#0F766E',
    textColor: '#115E59',
    bgSoft: '#F0FDFA',
    planned: 10
  },
  rlm: {
    id: 'rlm',
    label: 'Raciocínio Lógico',
    shortLabel: 'Rac. Lógico',
    color: '#6D28D9',
    textColor: '#5B21B6',
    bgSoft: '#F5F3FF',
    planned: 10
  },
  inf: {
    id: 'inf',
    label: 'Noções de Informática',
    shortLabel: 'Informática',
    color: '#475569',
    textColor: '#334155',
    bgSoft: '#F1F5F9',
    planned: 6
  },
  cgm: {
    id: 'cgm',
    label: 'Conh. Gerais de Contagem',
    shortLabel: 'Conh. Gerais',
    color: '#B45309',
    textColor: '#92400E',
    bgSoft: '#FFFBEB',
    planned: 5
  },
  sim: {
    id: 'sim',
    label: 'Simulados e Revisão Geral',
    shortLabel: 'Simulados',
    color: '#991B1B',
    textColor: '#991B1B',
    bgSoft: '#FEF2F2',
    planned: 3
  }
};

const LAWS_DATA = [
  {
    id: 'lei-10257',
    sphere: 'Urbanismo Federal',
    diploma: 'Lei nº 10.257/2001',
    focus: '<strong>Estatuto da Cidade:</strong> diretrizes gerais, instrumentos de política urbana, Plano Diretor, usucapião urbano, IPTU progressivo, EIV.',
    relatedDays: ['D01', 'D03', 'D57']
  },
  {
    id: 'lei-6766',
    sphere: 'Urbanismo Federal',
    diploma: 'Lei nº 6.766/1979',
    focus: '<strong>Parcelamento do Solo Urbano:</strong> loteamento vs. desmembramento, requisitos urbanísticos, áreas não edificáveis, aprovação e crimes.',
    relatedDays: ['D05', 'D08', 'D57']
  },
  {
    id: 'lc-362',
    sphere: 'Urbanismo Contagem',
    diploma: 'LC nº 362/2023 + Dec. 1.830 e 1.837/2026',
    focus: '<strong>Plano Diretor de Contagem e regulamentações de 2026:</strong> macrozoneamento, uso e ocupação do solo, parâmetros urbanísticos e parcelamento.',
    relatedDays: ['D10', 'D12', 'D15', 'D57']
  },
  {
    id: 'lc-394',
    sphere: 'Posturas Contagem',
    diploma: 'LC nº 394/2025 + Dec. 1.834/2026',
    focus: '<strong>Código de Posturas e regulamento:</strong> poder de polícia, higiene/sossego, uso de logradouros, comércio ambulante, mobiliário, infrações e multas.',
    relatedDays: ['D17', 'D19', 'D21', 'D58']
  },
  {
    id: 'lc-396',
    sphere: 'Obras Contagem',
    diploma: 'LC nº 396/2025',
    focus: '<strong>Código de Obras:</strong> licenciamento, alvarás, responsabilidades técnicas, execução de obras, vistorias, habite-se, embargos e demolições.',
    relatedDays: ['D22', 'D24', 'D26', 'D58']
  },
  {
    id: 'lc-393',
    sphere: 'Regularização Contagem',
    diploma: 'LC nº 393/2025',
    focus: '<strong>Lei de Regularização de Edificações:</strong> critérios, procedimentos, documentação, contrapartidas e vedações à regularização.',
    relatedDays: ['D29', 'D31', 'D58']
  },
  {
    id: 'lei-6938',
    sphere: 'Meio Ambiente Federal',
    diploma: 'Lei nº 6.938/1981',
    focus: '<strong>Política Nacional do Meio Ambiente (PNMA):</strong> princípios, objetivos, SISNAMA, instrumentos (licenciamento, zoneamento, AIA) e responsabilidade objetiva.',
    relatedDays: ['D45', 'D47', 'D59']
  },
  {
    id: 'lei-9605',
    sphere: 'Meio Ambiente Federal',
    diploma: 'Lei nº 9.605/1998',
    focus: '<strong>Lei de Crimes Ambientais:</strong> responsabilidade penal/administrativa (inclusive pessoa jurídica), crimes contra flora/poluição/ordenamento urbano e infrações.',
    relatedDays: ['D49', 'D50', 'D59']
  },
  {
    id: 'lei-3789',
    sphere: 'Meio Ambiente Contagem',
    diploma: 'Lei Mun. nº 3.789/2003',
    focus: '<strong>Política Municipal do Meio Ambiente de Contagem:</strong> órgãos municipais (COMAC/órgão ambiental), licenciamento local, fiscalização e penalidades.',
    relatedDays: ['D52', 'D54', 'D59']
  }
];

const WEEKS_DATA = [
  {
    id: 1,
    phase: 1,
    title: 'Semana 1 · 23/11 (Seg) a 29/11 (Dom) — Fundamentos Urbanísticos, Texto e Base Numérica',
    shortTitle: 'Semana 1 · 23/11–29/11'
  },
  {
    id: 2,
    phase: 1,
    title: 'Semana 2 · 30/11 (Seg) a 06/12 (Dom) — Plano Diretor de Contagem e Proporções',
    shortTitle: 'Semana 2 · 30/11–06/12'
  },
  {
    id: 3,
    phase: 1,
    title: 'Semana 3 · 07/12 (Seg) a 13/12 (Dom) — Decretos de 2026 e Código de Posturas',
    shortTitle: 'Semana 3 · 07/12–13/12'
  },
  {
    id: 4,
    phase: 1,
    title: 'Semana 4 · 14/12 (Seg) a 20/12 (Dom) — Código de Obras, Sintaxe e Lógica Proposicional',
    shortTitle: 'Semana 4 · 14/12–20/12'
  },
  {
    id: 5,
    phase: 1,
    title: 'Semana 5 · 21/12 (Seg) a 27/12 (Dom) — Regularização de Edificações e Simulado de Meio de Caminho',
    shortTitle: 'Semana 5 · 21/12–27/12'
  },
  {
    id: 6,
    phase: 2,
    title: 'Semana 6 · 28/12 (Seg) a 03/01 (Dom) — Urbanismo Prático, Rotinas Administrativas e Redes',
    shortTitle: 'Semana 6 · 28/12–03/01'
  },
  {
    id: 7,
    phase: 2,
    title: 'Semana 7 · 04/01 (Seg) a 10/01 (Dom) — Georreferenciamento e Legislação Ambiental Federal',
    shortTitle: 'Semana 7 · 04/01–10/01'
  },
  {
    id: 8,
    phase: 2,
    title: 'Semana 8 · 11/01 (Seg) a 17/01 (Dom) — Fechamento do Edital (Ambiental Municipal, Combinatória e IA)',
    shortTitle: 'Semana 8 · 11/01–17/01'
  },
  {
    id: 9,
    phase: 2,
    title: 'Semana 9 (Reta Final) · 18/01 (Seg) a 23/01 (Sáb) — Revisão Cirúrgica e Simulado Final',
    shortTitle: 'Semana 9 · 18/01–23/01'
  }
];

const STUDY_DAYS = [
  // Semana 1
  { id: 'D01', date: '2026-11-23', displayDate: '23/11', weekday: 'Seg', week: 1, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Estatuto da Cidade (Lei 10.257/2001) — Parte 1:</strong> diretrizes gerais (arts. 1º–3º) e instrumentos da política urbana (art. 4º).' },
  { id: 'D02', date: '2026-11-24', displayDate: '24/11', weekday: 'Ter', week: 1, phase: 1, disc: 'por', discLabel: 'Português', html: 'Compreensão e interpretação de textos; gêneros e tipos textuais; variação linguística (questões IBGP).' },
  { id: 'D03', date: '2026-11-25', displayDate: '25/11', weekday: 'Qua', week: 1, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Estatuto da Cidade (Lei 10.257/2001) — Parte 2:</strong> IPTU progressivo, usucapião especial urbano, direito de superfície/preempção, EIV e Plano Diretor.' },
  { id: 'D04', date: '2026-11-26', displayDate: '26/11', weekday: 'Qui', week: 1, phase: 1, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Conjuntos numéricos (N, Z, Q, R), operações, decimais, valor absoluto, primos, múltiplos, divisores, MMC e MDC.' },
  { id: 'D05', date: '2026-11-27', displayDate: '27/11', weekday: 'Sex', week: 1, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Parcelamento do Solo Urbano (Lei 6.766/1979) — Parte 1:</strong> loteamento vs. desmembramento, requisitos urbanísticos e vedações (arts. 1º–17).' },
  { id: 'D06', date: '2026-11-28', displayDate: '28/11', weekday: 'Sáb', week: 1, phase: 1, disc: 'cgm', discLabel: 'Conh. Gerais', html: '<strong>Atlas de Contagem (Caps. I e II):</strong> Símbolos (Brasão, Bandeira, Hino), origens coloniais (1716), emancipações (1911/1948), Cidade Industrial e Greve de 1968.' },
  { id: 'D07', date: '2026-11-29', displayDate: '29/11', weekday: 'Dom', week: 1, phase: 1, disc: 'inf', discLabel: 'Informática', html: 'Windows 10 e 11: janelas, barra de tarefas, Explorador de Arquivos, gestão de pastas, área de transferência e configurações essenciais.' },

  // Semana 2
  { id: 'D08', date: '2026-11-30', displayDate: '30/11', weekday: 'Seg', week: 2, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Parcelamento do Solo (Lei 6.766/1979) — Parte 2:</strong> registro do loteamento, contratos, regularização e disposições penais (arts. 18–55).' },
  { id: 'D09', date: '2026-12-01', displayDate: '01/12', weekday: 'Ter', week: 2, phase: 1, disc: 'por', discLabel: 'Português', html: 'Significação das palavras; coesão e coerência; articulação textual (operadores sequenciais e expressões referenciais).' },
  { id: 'D10', date: '2026-12-02', displayDate: '02/12', weekday: 'Qua', week: 2, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Plano Diretor de Contagem (LC 362/2023) — Parte 1:</strong> princípios, objetivos, função social e estrutura do ordenamento territorial.' },
  { id: 'D11', date: '2026-12-03', displayDate: '03/12', weekday: 'Qui', week: 2, phase: 1, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Razões e proporções, grandezas direta e inversamente proporcionais, regra de três simples e composta.' },
  { id: 'D12', date: '2026-12-04', displayDate: '04/12', weekday: 'Sex', week: 2, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Plano Diretor de Contagem (LC 362/2023) — Parte 2:</strong> macrozoneamento, zoneamento, uso e ocupação do solo e instrumentos urbanísticos locais.' },
  { id: 'D13', date: '2026-12-05', displayDate: '05/12', weekday: 'Sáb', week: 2, phase: 1, disc: 'cgm', discLabel: 'Conh. Gerais', html: '<strong>Atlas de Contagem (Caps. III e IV):</strong> 8 Regionais Administrativas (LC 060/2009), limites, relevo, clima Cwb, bacias hidrográficas e Vargem das Flores.' },
  { id: 'D14', date: '2026-12-06', displayDate: '06/12', weekday: 'Dom', week: 2, phase: 1, disc: 'por', discLabel: 'Português', html: 'Classes de palavras (substantivo, adjetivo, pronome, preposição, conjunção) e processos de formação de palavras + revisão do Caderno de Erros.' },

  // Semana 3
  { id: 'D15', date: '2026-12-07', displayDate: '07/12', weekday: 'Seg', week: 3, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Plano Diretor (LC 362/2023) — Parte 3 + Decretos Municipais nº 1.830 e nº 1.837/2026:</strong> ocupação do solo, parâmetros e regulamentações de 2026.' },
  { id: 'D16', date: '2026-12-08', displayDate: '08/12', weekday: 'Ter', week: 3, phase: 1, disc: 'por', discLabel: 'Português', html: 'Verbos: flexão, conjugação, vozes verbais e correlação entre tempos e modos verbais.' },
  { id: 'D17', date: '2026-12-09', displayDate: '09/12', weekday: 'Qua', week: 3, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Código de Posturas (LC 394/2025) — Parte 1:</strong> poder de polícia municipal, higiene pública, sossego, ordem e uso de logradouros públicos.' },
  { id: 'D18', date: '2026-12-10', displayDate: '10/12', weekday: 'Qui', week: 3, phase: 1, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Porcentagem, grandezas e medidas (tempo, comprimento, capacidade, massa) e média aritmética simples e ponderada.' },
  { id: 'D19', date: '2026-12-11', displayDate: '11/12', weekday: 'Sex', week: 3, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Código de Posturas (LC 394/2025) — Parte 2:</strong> licenciamento de atividades econômicas, comércio ambulante, mobiliário urbano, publicidade e eventos.' },
  { id: 'D20', date: '2026-12-12', displayDate: '12/12', weekday: 'Sáb', week: 3, phase: 1, disc: 'inf', discLabel: 'Informática', html: 'Microsoft 365 e Google Workspace: documentos, planilhas (fórmulas básicas), apresentações, integração e colaboração em equipe.' },
  { id: 'D21', date: '2026-12-13', displayDate: '13/12', weekday: 'Dom', week: 3, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Código de Posturas (LC 394/2025) — Parte 3 + Decreto nº 1.834/2026:</strong> fiscalização, notificações, autos de infração, multas, interdição e recursos.' },

  // Semana 4
  { id: 'D22', date: '2026-12-14', displayDate: '14/12', weekday: 'Seg', week: 4, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Código de Obras (LC 396/2025) — Parte 1:</strong> normas gerais, direitos e responsabilidades (proprietário, responsável técnico, Município) e licenciamento.' },
  { id: 'D23', date: '2026-12-15', displayDate: '15/12', weekday: 'Ter', week: 4, phase: 1, disc: 'por', discLabel: 'Português', html: 'Estrutura da oração e do período (aspectos sintáticos e semânticos) + concordância verbal e nominal.' },
  { id: 'D24', date: '2026-12-16', displayDate: '16/12', weekday: 'Qua', week: 4, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Código de Obras (LC 396/2025) — Parte 2:</strong> alvará de construção, projetos, canteiro, calçamentos, tapumes, execução e acessibilidade.' },
  { id: 'D25', date: '2026-12-17', displayDate: '17/12', weekday: 'Qui', week: 4, phase: 1, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Equações do 1º grau, sistemas de equações do 1º grau e função do 1º grau (resolução de problemas).' },
  { id: 'D26', date: '2026-12-18', displayDate: '18/12', weekday: 'Sex', week: 4, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Código de Obras (LC 396/2025) — Parte 3:</strong> vistorias, certidão de baixa/habite-se, infrações, embargo, interdição e demolição.' },
  { id: 'D27', date: '2026-12-19', displayDate: '19/12', weekday: 'Sáb', week: 4, phase: 1, disc: 'cgm', discLabel: 'Conh. Gerais', html: '<strong>Atlas de Contagem (Cap. V):</strong> Patrimônio material (12 bens tombados e decretos), bens imateriais (Arturos, Congado, Capoeira, Ciganos, Folia de Reis) e Educação Patrimonial.' },
  { id: 'D28', date: '2026-12-20', displayDate: '20/12', weekday: 'Dom', week: 4, phase: 1, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Noções de lógica matemática: proposições simples e compostas, conectivos lógicos e tabelas-verdade.' },

  // Semana 5
  { id: 'D29', date: '2026-12-21', displayDate: '21/12', weekday: 'Seg', week: 5, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Lei de Regularização de Edificações (LC 393/2025) — Parte 1:</strong> requisitos, tipos de irregularidades regularizáveis e vedações.' },
  { id: 'D30', date: '2026-12-22', displayDate: '22/12', weekday: 'Ter', week: 5, phase: 1, disc: 'por', discLabel: 'Português', html: 'Regência verbal e nominal + emprego do sinal indicativo da crase + colocação pronominal.' },
  { id: 'D31', date: '2026-12-23', displayDate: '23/12', weekday: 'Qua', week: 5, phase: 1, disc: 'esp', discLabel: 'Específicos', html: '<strong>Lei de Regularização de Edificações (LC 393/2025) — Parte 2:</strong> procedimentos administrativos, prazos, contrapartidas/taxas e efeitos da regularização.' },
  { id: 'D32', date: '2026-12-24', displayDate: '24/12', weekday: 'Qui', week: 5, phase: 1, disc: 'inf', discLabel: 'Informática', html: 'Hardware e software (arquitetura, componentes, periféricos, armazenamento) + conceitos básicos de bancos de dados.' },
  { id: 'D33', date: '2026-12-25', displayDate: '25/12', weekday: 'Sex', week: 5, phase: 1, disc: 'cgm', discLabel: 'Conh. Gerais', html: '<em>Sessão leve de Natal:</em> revisão por flashcards do resumo do Atlas de Contagem + noções de cidadania e realidade socioambiental.' },
  { id: 'D34', date: '2026-12-26', displayDate: '26/12', weekday: 'Sáb', week: 5, phase: 1, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Negação de proposições, equivalências e implicações lógicas (Leis de De Morgan e equivalências da condicional) e quantificadores.' },
  { id: 'D35', date: '2026-12-27', displayDate: '27/12', weekday: 'Dom', week: 5, phase: 1, disc: 'sim', discLabel: 'Simulado 1', html: '<strong>Simulado Diagnóstico (30 questões mistas em 45 min + 15 min de correção):</strong> Português, RLM, Informática, Atlas e Leis Urbanísticas já estudadas.' },

  // Semana 6
  { id: 'D36', date: '2026-12-28', displayDate: '28/12', weekday: 'Seg', week: 6, phase: 2, disc: 'esp', discLabel: 'Específicos', html: 'Desenvolvimento sustentável e planejamento urbano; noções de ocupação, uso do solo, zoneamento e licenciamento de obras e atividades.' },
  { id: 'D37', date: '2026-12-29', displayDate: '29/12', weekday: 'Ter', week: 6, phase: 2, disc: 'por', discLabel: 'Português', html: 'Pontuação, acentuação gráfica e ortografia oficial (regras mais cobradas pela IBGP).' },
  { id: 'D38', date: '2026-12-30', displayDate: '30/12', weekday: 'Qua', week: 6, phase: 2, disc: 'esp', discLabel: 'Específicos', html: 'Procedimentos administrativos em obras, loteamentos, calçamentos e logradouros; atendimento/orientação ao cidadão; recebimento e tramitação de requerimentos.' },
  { id: 'D39', date: '2026-12-31', displayDate: '31/12', weekday: 'Qui', week: 6, phase: 2, disc: 'inf', discLabel: 'Informática', html: 'Redes de computadores: internet e intranet, protocolos, navegadores, pesquisa/busca e computação/armazenamento em nuvem.' },
  { id: 'D40', date: '2027-01-01', displayDate: '01/01', weekday: 'Sex', week: 6, phase: 2, disc: 'cgm', discLabel: 'Conh. Gerais', html: '<em>Sessão leve de Ano Novo:</em> atualidades de Contagem (economia, mobilidade, saúde, educação, meio ambiente, turismo e inovações) + revisão do Caderno de Erros.' },
  { id: 'D41', date: '2027-01-02', displayDate: '02/01', weekday: 'Sáb', week: 6, phase: 2, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Argumentação lógica (premissas, conclusões, validade), diagramas lógicos e teoria/operações com conjuntos (união, interseção, diferença, complementar).' },
  { id: 'D42', date: '2027-01-03', displayDate: '03/01', weekday: 'Dom', week: 6, phase: 2, disc: 'esp', discLabel: 'Específicos', html: 'Fiscalização e controle administrativo; vistorias e diligências (finalidade e procedimentos); elaboração de relatórios, registros e expedientes administrativos.' },

  // Semana 7
  { id: 'D43', date: '2027-01-04', displayDate: '04/01', weekday: 'Seg', week: 7, phase: 2, disc: 'esp', discLabel: 'Específicos', html: 'Noções de <strong>georreferenciamento</strong> e <strong>registro imobiliário</strong> aplicadas às rotinas administrativas e de fiscalização urbana.' },
  { id: 'D44', date: '2027-01-05', displayDate: '05/01', weekday: 'Ter', week: 7, phase: 2, disc: 'por', discLabel: 'Português', html: 'Figuras de linguagem e figuras de sintaxe + bateria de interpretação de textos no padrão IBGP.' },
  { id: 'D45', date: '2027-01-06', displayDate: '06/01', weekday: 'Qua', week: 7, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>Política Nacional do Meio Ambiente (Lei 6.938/1981) — Parte 1:</strong> conceitos, princípios, objetivos e estrutura do SISNAMA (arts. 1º–8º).' },
  { id: 'D46', date: '2027-01-07', displayDate: '07/01', weekday: 'Qui', week: 7, phase: 2, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Sequências lógicas (números, letras, palavras, figuras) + problemas de associação lógica e verdades e mentiras.' },
  { id: 'D47', date: '2027-01-08', displayDate: '08/01', weekday: 'Sex', week: 7, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>PNMA (Lei 6.938/1981) — Parte 2:</strong> instrumentos (zoneamento, AIA, licenciamento, penalidades), Cadastro Técnico e responsabilidade ambiental objetiva.' },
  { id: 'D48', date: '2027-01-09', displayDate: '09/01', weekday: 'Sáb', week: 7, phase: 2, disc: 'inf', discLabel: 'Informática', html: 'Segurança da informação (malwares, engenharia social, antivírus, firewall, senhas, nuvem, ética digital, Certificados Digitais) + sistemas e tipos de backup.' },
  { id: 'D49', date: '2027-01-10', displayDate: '10/01', weekday: 'Dom', week: 7, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>Lei de Crimes Ambientais (Lei 9.605/1998) — Parte 1:</strong> aplicação da pena, responsabilidade da pessoa jurídica, atenuantes/agravantes e crimes contra fauna/flora.' },

  // Semana 8
  { id: 'D50', date: '2027-01-11', displayDate: '11/01', weekday: 'Seg', week: 8, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>Lei de Crimes Ambientais (Lei 9.605/1998) — Parte 2:</strong> crimes de poluição, crimes contra o <strong>ordenamento urbano e patrimônio cultural</strong>, administração ambiental e infrações administrativas (arts. 54–76).' },
  { id: 'D51', date: '2027-01-12', displayDate: '12/01', weekday: 'Ter', week: 8, phase: 2, disc: 'por', discLabel: 'Português', html: 'Revisão por bateria de questões IBGP: sintaxe, concordância, regência, crase e pontuação.' },
  { id: 'D52', date: '2027-01-13', displayDate: '13/01', weekday: 'Qua', week: 8, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>Política Municipal do Meio Ambiente de Contagem (Lei 3.789/2003) — Parte 1:</strong> princípios, objetivos, sistema municipal, licenciamento e controle ambiental local.' },
  { id: 'D53', date: '2027-01-14', displayDate: '14/01', weekday: 'Qui', week: 8, phase: 2, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Análise combinatória (Princípio Fundamental da Contagem, arranjos, permutações e combinações).' },
  { id: 'D54', date: '2027-01-15', displayDate: '15/01', weekday: 'Sex', week: 8, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>Política Municipal do Meio Ambiente (Lei 3.789/2003) — Parte 2:</strong> fiscalização municipal, infrações ambientais, sanções, multas e processos administrativos.' },
  { id: 'D55', date: '2027-01-16', displayDate: '16/01', weekday: 'Sáb', week: 8, phase: 2, disc: 'inf', discLabel: 'Informática', html: '<strong>Inteligência Artificial</strong> (conceitos, assistentes virtuais, IA generativa, recursos em produtividade, limitações e uso responsável) + revisão geral de Informática.' },
  { id: 'D56', date: '2027-01-17', displayDate: '17/01', weekday: 'Dom', week: 8, phase: 2, disc: 'rlm', discLabel: 'Rac. Lógico', html: 'Probabilidade em espaços amostrais finitos + revisão de questões de lógica sequencial e conjuntos.' },

  // Semana 9 (Reta Final)
  { id: 'D57', date: '2027-01-18', displayDate: '18/01', weekday: 'Seg', week: 9, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>Revisão Turbo Urbanismo:</strong> Estatuto da Cidade + Lei 6.766/79 + Plano Diretor (LC 362/23 e Decs. 1.830/1.837 de 2026) — prazos, competências e definições.' },
  { id: 'D58', date: '2027-01-19', displayDate: '19/01', weekday: 'Ter', week: 9, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>Revisão Turbo Posturas, Obras e Regularização:</strong> LC 394/25 (+ Dec. 1.834/26), LC 396/25 e LC 393/25 — alvarás, embargos, interdições e multas.' },
  { id: 'D59', date: '2027-01-20', displayDate: '20/01', weekday: 'Qua', week: 9, phase: 2, disc: 'esp', discLabel: 'Específicos', html: '<strong>Revisão Turbo Ambiental e Fiscalização:</strong> Leis 6.938/81, 9.605/98 e 3.789/03 + vistorias, relatórios e georreferenciamento.' },
  { id: 'D60', date: '2027-01-21', displayDate: '21/01', weekday: 'Qui', week: 9, phase: 2, disc: 'por', discLabel: 'Português', html: '<strong>Revisão Final de Português + RLM (30 min cada):</strong> só erros do Caderno de Erros e fórmulas-chave (porcentagem, equivalências, combinatória, crase e concordância).' },
  { id: 'D61', date: '2027-01-22', displayDate: '22/01', weekday: 'Sex', week: 9, phase: 2, disc: 'sim', discLabel: 'Simulado 2', html: '<strong>Simulado Final Cronometrado:</strong> prova completa simulando o ritmo real do domingo (foco em gestão de tempo e estratégia de chute consciente).' },
  { id: 'D62', date: '2027-01-23', displayDate: '23/01', weekday: 'Sáb', week: 9, phase: 2, disc: 'sim', discLabel: 'Revisão Véspera', html: '<strong>Véspera leve (máx. 1h):</strong> leitura calma do Caderno de Erros, datas/decretos do Atlas de Contagem e separação de documentos/caneta. Descanso total à noite para a prova de domingo, <strong>24/01/2027</strong>.' }
];
