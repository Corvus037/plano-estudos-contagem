// Dados do Plano Baseado no PDF de 204 Páginas
// Concurso Contagem/MG — Cargo 302 · Fiscal de Atividades Urbanas (Edital 01/2026 · Retificação 03 · IBGP)
// Período de estudo: 26/11/2026 (Qui) até 23/01/2027 (Sáb) — Prova: 24/01/2027 (Dom)

const PLAN_CONFIG = {
  startDate: '2026-11-26',
  endDate: '2027-01-23',
  examDate: '2027-01-24',
  defaultTotalPages: 204,
  reviewDaysCount: 5 // Usado no modo "Com Revisão Final" (19/01 a 23/01)
};

const WEEKDAY_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// Gera a lista contínua de datas de 26/11/2026 até 23/01/2027 (59 dias)
function buildDateRange(startISO, endISO) {
  const dates = [];
  const cur = new Date(`${startISO}T12:00:00`);
  const end = new Date(`${endISO}T12:00:00`);
  while (cur <= end) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    dates.push({
      iso: `${y}-${m}-${d}`,
      displayDate: `${d}/${m}`,
      weekdayIndex: cur.getDay(),
      weekday: WEEKDAY_PT[cur.getDay()]
    });
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

// Gera o plano completo de dias e semanas para o modo escolhido
// mode: 'constant' (59 dias lendo PDF até 23/01) | 'with-review' (54 dias PDF + 5 dias revisão final)
function generatePdfPlan(totalPages, mode) {
  const allDates = buildDateRange(PLAN_CONFIG.startDate, PLAN_CONFIG.endDate);
  const totalDays = allDates.length; // 59 dias
  const readingDays = mode === 'with-review'
    ? Math.max(1, totalDays - PLAN_CONFIG.reviewDaysCount)
    : totalDays;

  const reviewTitles = [
    'Revisão Geral — Bloco 1: Páginas 1 a 50 + Caderno de Erros',
    'Revisão Geral — Bloco 2: Páginas 51 a 105 + Questões IBGP',
    'Revisão Geral — Bloco 3: Páginas 106 a 155 + Prazos e Leis',
    'Revisão Geral — Bloco 4: Páginas 156 a 204 + Simulado Cronometrado',
    'Véspera Leve: Leitura calma do Caderno de Erros e descanso para a prova (24/01)'
  ];

  // Agrupar semanas começando na segunda-feira (Semana 1 parcial: Qui 26/11 a Dom 29/11)
  const days = [];
  const weeksMap = new Map();
  let weekNum = 1;

  for (let i = 0; i < totalDays; i++) {
    const dt = allDates[i];
    if (i > 0 && dt.weekdayIndex === 1) {
      weekNum += 1;
    }

    const dayNumber = i + 1;
    const id = 'D' + String(dayNumber).padStart(2, '0');

    let isReview = false;
    let startPage = null;
    let endPage = null;
    let pageCount = 0;
    let cumulativePage = totalPages;
    let reviewLabel = '';

    if (i < readingDays) {
      const prev = Math.ceil((i * totalPages) / readingDays);
      const curr = Math.ceil(((i + 1) * totalPages) / readingDays);
      pageCount = curr - prev;
      startPage = prev + 1;
      endPage = curr;
      cumulativePage = curr;
    } else {
      isReview = true;
      const revIdx = i - readingDays;
      reviewLabel = reviewTitles[revIdx] || 'Revisão Geral e Caderno de Erros';
    }

    const isHoliday = dt.displayDate === '25/12' || dt.displayDate === '01/01';
    const holidayLabel = dt.displayDate === '25/12'
      ? 'Natal'
      : dt.displayDate === '01/01'
        ? 'Ano Novo'
        : '';

    const dayObj = {
      id,
      dayNumber,
      date: dt.iso,
      displayDate: dt.displayDate,
      weekday: dt.weekday,
      week: weekNum,
      isReview,
      startPage,
      endPage,
      pageCount,
      cumulativePage,
      cumulativePct: Math.round((cumulativePage / totalPages) * 100),
      reviewLabel,
      isHoliday,
      holidayLabel
    };

    days.push(dayObj);

    if (!weeksMap.has(weekNum)) {
      weeksMap.set(weekNum, {
        id: weekNum,
        days: []
      });
    }
    weeksMap.get(weekNum).days.push(dayObj);
  }

  const weeks = Array.from(weeksMap.values()).map(w => {
    const first = w.days[0];
    const last = w.days[w.days.length - 1];
    const readingInWeek = w.days.filter(d => !d.isReview && d.pageCount > 0);
    const totalWeekPages = readingInWeek.reduce((acc, d) => acc + d.pageCount, 0);
    const weekStartPage = readingInWeek.length > 0 ? readingInWeek[0].startPage : null;
    const weekEndPage = readingInWeek.length > 0 ? readingInWeek[readingInWeek.length - 1].endPage : null;

    let labelSuffix = '';
    if (w.id === 1) labelSuffix = ' — Largada';
    else if (w.id === weeksMap.size) labelSuffix = ' — Reta Final';

    return {
      id: w.id,
      firstDate: `${first.displayDate} (${first.weekday})`,
      lastDate: `${last.displayDate} (${last.weekday})`,
      title: `Semana ${w.id} · ${first.displayDate} (${first.weekday}) a ${last.displayDate} (${last.weekday})${labelSuffix}`,
      shortTitle: `Sem. ${w.id} (${first.displayDate}–${last.displayDate})`,
      totalPages: totalWeekPages,
      startPage: weekStartPage,
      endPage: weekEndPage,
      dayCount: w.days.length,
      days: w.days
    };
  });

  return {
    totalPages,
    totalDays,
    readingDays,
    mode,
    days,
    weeks
  };
}

// Mapa das 11 Leis Específicas (referência rápida de conferência enquanto lê o PDF)
const LAWS_DATA = [
  {
    sphere: 'Urbanismo Federal',
    diploma: 'Lei nº 10.257/2001',
    focus: '<strong>Estatuto da Cidade:</strong> diretrizes gerais, instrumentos de política urbana, Plano Diretor, usucapião urbano, IPTU progressivo, EIV.'
  },
  {
    sphere: 'Urbanismo Federal',
    diploma: 'Lei nº 6.766/1979',
    focus: '<strong>Parcelamento do Solo Urbano:</strong> loteamento vs. desmembramento, requisitos urbanísticos, áreas não edificáveis, aprovação e crimes.'
  },
  {
    sphere: 'Urbanismo Contagem',
    diploma: 'LC nº 362/2023 + Dec. 1.830 e 1.837/2026',
    focus: '<strong>Plano Diretor de Contagem e regulamentações de 2026:</strong> macrozoneamento, uso e ocupação do solo, parâmetros urbanísticos e parcelamento.'
  },
  {
    sphere: 'Posturas Contagem',
    diploma: 'LC nº 394/2025 + Dec. 1.834/2026',
    focus: '<strong>Código de Posturas e regulamento:</strong> poder de polícia, higiene/sossego, uso de logradouros, comércio ambulante, mobiliário, infrações e multas.'
  },
  {
    sphere: 'Obras Contagem',
    diploma: 'LC nº 396/2025',
    focus: '<strong>Código de Obras:</strong> licenciamento, alvarás, responsabilidades técnicas, execução de obras, vistorias, habite-se, embargos e demolições.'
  },
  {
    sphere: 'Regularização Contagem',
    diploma: 'LC nº 393/2025',
    focus: '<strong>Lei de Regularização de Edificações:</strong> critérios, procedimentos, documentação, contrapartidas e vedações à regularização.'
  },
  {
    sphere: 'Meio Ambiente Federal',
    diploma: 'Lei nº 6.938/1981',
    focus: '<strong>Política Nacional do Meio Ambiente (PNMA):</strong> princípios, objetivos, SISNAMA, instrumentos (licenciamento, zoneamento, AIA) e responsabilidade objetiva.'
  },
  {
    sphere: 'Meio Ambiente Federal',
    diploma: 'Lei nº 9.605/1998',
    focus: '<strong>Lei de Crimes Ambientais:</strong> responsabilidade penal/administrativa (inclusive pessoa jurídica), crimes contra flora/poluição/ordenamento urbano e infrações.'
  },
  {
    sphere: 'Meio Ambiente Contagem',
    diploma: 'Lei Mun. nº 3.789/2003',
    focus: '<strong>Política Municipal do Meio Ambiente de Contagem:</strong> órgãos municipais (COMAC/órgão ambiental), licenciamento local, fiscalização e penalidades.'
  }
];
