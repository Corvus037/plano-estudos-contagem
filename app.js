// Aplicação Interativa do Plano do PDF (204 Páginas · 26/11/2026 a 23/01/2027 · Contagem/MG Cargo 302)

(function () {
  'use strict';

  const STORAGE_KEY = 'plano_pdf_204_contagem_v2';

  // Estado persistente
  let state = loadState();
  let plan = generatePdfPlan(PLAN_CONFIG.defaultTotalPages, state.mode);

  // Estado de interface
  const ui = {
    search: '',
    status: 'all', // all | pending | paid
    week: 'all',   // all | 1..9
    collapsedWeeks: new Set(),
    editingNoteDayId: null,
    timerTargetDayId: null
  };

  // Cronômetro 35 · 20 · 5
  const TIMER_STAGES = [
    { label: 'Leitura do PDF', minutes: 35, desc: 'Etapa 1: Leitura ativa das páginas do dia grifando prazos, exceções e conceitos-chave.' },
    { label: 'Questões / Revisão', minutes: 20, desc: 'Etapa 2: Resolva questões IBGP do assunto lido ou teste sua memória com perguntas rápidas.' },
    { label: 'Anotações', minutes: 5, desc: 'Etapa 3: Anote no botão + Nota o capítulo lido e qualquer ponto que precisa revisar.' }
  ];

  const timer = {
    stageIndex: 0,
    secondsLeft: TIMER_STAGES[0].minutes * 60,
    running: false,
    intervalId: null
  };

  function clampPage(val) {
    const num = parseInt(val, 10);
    if (Number.isNaN(num) || num < 0) return 0;
    if (num > PLAN_CONFIG.defaultTotalPages) return PLAN_CONFIG.defaultTotalPages;
    return num;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          mode: parsed.mode === 'with-review' ? 'with-review' : 'constant',
          currentPage: clampPage(parsed.currentPage || 0),
          paid: parsed.paid && typeof parsed.paid === 'object' ? parsed.paid : {},
          notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {}
        };
      }
    } catch (e) {
      console.warn('Erro ao ler localStorage:', e);
    }
    return { mode: 'constant', currentPage: 0, paid: {}, notes: {} };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Erro ao salvar localStorage:', e);
    }
  }

  function getLocalTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatPaidTimestamp(isoString) {
    if (!isoString) return '';
    try {
      const dt = new Date(isoString);
      const day = String(dt.getDate()).padStart(2, '0');
      const month = String(dt.getMonth() + 1).padStart(2, '0');
      const hh = String(dt.getHours()).padStart(2, '0');
      const mm = String(dt.getMinutes()).padStart(2, '0');
      return `em ${day}/${month} às ${hh}:${mm}`;
    } catch {
      return '';
    }
  }

  function getDaysUntilExam() {
    const todayStr = getLocalTodayISO();
    const today = new Date(`${todayStr}T00:00:00`);
    const exam = new Date(`${PLAN_CONFIG.examDate}T00:00:00`);
    return Math.ceil((exam - today) / (1000 * 60 * 60 * 24));
  }

  function isDayPaid(dayId) {
    return Boolean(state.paid[dayId]);
  }

  // Verifica se o usuário parou no meio deste dia (página atual dentro do intervalo sem fechar o dia)
  function isDayPartiallyRead(day) {
    if (day.isReview || isDayPaid(day.id)) return false;
    return state.currentPage >= day.startPage && state.currentPage < day.endPage;
  }

  // Calcula o total real de páginas lidas (dias pagos + eventual progresso parcial do marcador)
  function computePagesRead() {
    let sum = 0;
    for (const day of plan.days) {
      if (day.isReview) continue;
      if (isDayPaid(day.id)) {
        sum += day.pageCount;
      } else if (isDayPartiallyRead(day)) {
        sum += (state.currentPage - day.startPage + 1);
      }
    }
    return Math.min(plan.totalPages, Math.max(sum, state.currentPage));
  }

  // Sincroniza state.currentPage a partir dos dias pagos (quando usuário marca/desmarca manualmente)
  function syncCurrentPageFromPaidDays() {
    let highestContiguous = 0;
    let highestAny = 0;
    let contiguousBroken = false;
    for (const day of plan.days) {
      if (day.isReview) continue;
      if (isDayPaid(day.id)) {
        highestAny = Math.max(highestAny, day.endPage);
        if (!contiguousBroken) {
          highestContiguous = day.endPage;
        }
      } else {
        contiguousBroken = true;
      }
    }
    state.currentPage = highestContiguous > 0 ? highestContiguous : highestAny;
  }

  // Aplica a página informada pelo usuário ("Parei na página X") e marca/atualiza todos os dias concluídos
  function applyStoppedPage(rawPage, silent = false) {
    const page = clampPage(rawPage);
    const nowIso = new Date().toISOString();
    state.currentPage = page;

    let completedDays = 0;
    let partialDay = null;

    for (const day of plan.days) {
      if (day.isReview) continue;
      if (page >= day.endPage) {
        if (!state.paid[day.id]) {
          state.paid[day.id] = nowIso;
        }
        completedDays += 1;
      } else {
        delete state.paid[day.id];
        if (page >= day.startPage && page < day.endPage) {
          partialDay = day;
        }
      }
    }

    saveState();
    renderAll();

    if (!silent) {
      if (page === 0) {
        showToast('Marcador zerado (página 0).');
      } else if (page >= plan.totalPages) {
        showToast(`🎉 Página ${plan.totalPages}/${plan.totalPages} salva! Todos os ${completedDays} dias de leitura foram pagos!`, true);
      } else if (partialDay) {
        const left = partialDay.endPage - page;
        showToast(
          `✓ Salvo na pág. ${page}! ${completedDays} ${completedDays === 1 ? 'dia pago' : 'dias pagos'} e faltam ${left} ${left === 1 ? 'pág' : 'págs'} em ${partialDay.id}.`,
          true
        );
      } else {
        showToast(
          `✓ Salvo na pág. ${page}! ${completedDays} ${completedDays === 1 ? 'dia marcado' : 'dias marcados'} como concluído.`,
          true
        );
      }
    }
  }

  // Calcula status de avanço (Adiantado / Em dia / Atrasado) em relação à data de hoje
  function computePaceStatus(pagesRead, paidReadingDaysCount) {
    const todayISO = getLocalTodayISO();
    const readingDays = plan.days.filter(d => !d.isReview);

    if (pagesRead >= plan.totalPages) {
      return {
        kind: 'ahead',
        badge: '🎉 PDF 100% concluído!',
        summary: `Você já leu todas as ${plan.totalPages} páginas (${paidReadingDaysCount} dias de leitura pagos).`
      };
    }

    // Encontrar qual dia corresponde a hoje (ou antes do início / depois do fim)
    const todayIdx = readingDays.findIndex(d => d.date === todayISO);
    const firstDate = readingDays[0].date;
    const lastDate = readingDays[readingDays.length - 1].date;

    if (todayISO < firstDate) {
      return {
        kind: pagesRead > 0 ? 'ahead' : 'neutral',
        badge: pagesRead > 0 ? `🚀 +${pagesRead} págs adiantado` : 'Pronto para começar em 26/11',
        summary: pagesRead > 0
          ? `Você parou na página ${pagesRead} (${paidReadingDaysCount} dias já pagos antes mesmo da largada!).`
          : 'Digite abaixo em qual página você parou para marcar seus dias concluídos automaticamente.'
      };
    }

    const expectedDay = todayIdx >= 0
      ? readingDays[todayIdx]
      : (todayISO > lastDate ? readingDays[readingDays.length - 1] : readingDays[0]);
    const expectedDayNumber = todayIdx >= 0 ? todayIdx + 1 : readingDays.length;
    const prevExpectedPages = todayIdx > 0 ? readingDays[todayIdx - 1].cumulativePage : 0;
    const targetTodayPages = expectedDay.cumulativePage;

    const diffPages = pagesRead - targetTodayPages;
    const diffDays = paidReadingDaysCount - expectedDayNumber;

    if (diffPages > 0) {
      const aheadDaysText = diffDays > 0
        ? ` · ${diffDays} ${diffDays === 1 ? 'dia adiantado' : 'dias adiantados'}`
        : '';
      return {
        kind: 'ahead',
        badge: `🚀 +${diffPages} págs adiantado${aheadDaysText}`,
        summary: `Parou na página ${pagesRead}/${plan.totalPages} (${paidReadingDaysCount} dias concluídos — acima da meta de hoje, pág. ${targetTodayPages}).`
      };
    }

    if (diffPages === 0) {
      return {
        kind: 'ontrack',
        badge: '✓ Em dia com o plano!',
        summary: `Parou na página ${pagesRead}/${plan.totalPages} (${paidReadingDaysCount} dias concluídos). Meta de hoje batida!`
      };
    }

    // pagesRead < targetTodayPages
    if (pagesRead >= prevExpectedPages) {
      const leftToday = targetTodayPages - pagesRead;
      return {
        kind: 'neutral',
        badge: `📖 Faltam ${leftToday} ${leftToday === 1 ? 'pág' : 'págs'} p/ meta de hoje`,
        summary: pagesRead === 0
          ? `Meta de hoje (${expectedDay.displayDate}): ler até a página ${targetTodayPages}.`
          : `Parou na página ${pagesRead}/${plan.totalPages} (${paidReadingDaysCount} ${paidReadingDaysCount === 1 ? 'dia concluído' : 'dias concluídos'}). Leia até a pág. ${targetTodayPages} hoje.`
      };
    }

    const behindPages = prevExpectedPages - pagesRead;
    const behindDays = Math.max(1, (expectedDayNumber - 1) - paidReadingDaysCount);
    return {
      kind: 'behind',
      badge: `⚠️ ${behindPages} págs atrás (${behindDays} ${behindDays === 1 ? 'dia' : 'dias'})`,
      summary: `Parou na página ${pagesRead}/${plan.totalPages} (${paidReadingDaysCount} dias concluídos). Veja o ritmo atualizado no painel para alcançar o cronograma.`
    };
  }

  function computeStreak() {
    let currentRun = 0;
    let bestRun = 0;
    let lastPaidRun = 0;

    for (const day of plan.days) {
      if (isDayPaid(day.id)) {
        currentRun += 1;
        if (currentRun > bestRun) bestRun = currentRun;
        lastPaidRun = currentRun;
      } else {
        currentRun = 0;
      }
    }
    return { current: lastPaidRun, best: bestRun };
  }

  function getFocusDay() {
    const todayISO = getLocalTodayISO();
    const firstPending = plan.days.find(d => !isDayPaid(d.id));
    if (!firstPending) {
      return { day: plan.days[plan.days.length - 1], mode: 'all-done' };
    }
    const todayEntry = plan.days.find(d => d.date === todayISO);
    if (todayEntry && todayEntry.id === firstPending.id) {
      return { day: todayEntry, mode: 'today' };
    }
    if (todayEntry && isDayPaid(todayEntry.id)) {
      return { day: firstPending, mode: 'today-done-next' };
    }
    return { day: firstPending, mode: 'next' };
  }

  function formatDayTargetText(day) {
    if (day.isReview) {
      return day.reviewLabel;
    }
    if (day.pageCount === 1) {
      return `Ler Página ${day.startPage} (1 página)`;
    }
    return `Ler Páginas ${day.startPage} a ${day.endPage} (${day.pageCount} páginas)`;
  }

  function formatDayShortMeta(day) {
    if (day.isReview) return 'Revisão';
    return day.pageCount === 1 ? '1 página' : `${day.pageCount} páginas`;
  }

  // Toast
  let toastTimeout = null;
  function showToast(message, isPaidStyle = false) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.className = 'toast is-visible' + (isPaidStyle ? ' is-paid' : '');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.classList.remove('is-visible');
    }, 3200);
  }

  function toggleDayPaid(dayId) {
    const day = plan.days.find(d => d.id === dayId);
    if (!day) return;

    const tag = day.isReview
      ? `${day.id} (${day.displayDate} · Revisão)`
      : `${day.id} (${day.displayDate} · Págs. ${day.startPage}–${day.endPage})`;

    if (state.paid[dayId]) {
      delete state.paid[dayId];
      if (!day.isReview) {
        syncCurrentPageFromPaidDays();
      }
      saveState();
      renderAll();
      showToast(`${tag} voltou para pendente.`);
    } else {
      state.paid[dayId] = new Date().toISOString();
      if (!day.isReview && day.endPage > state.currentPage) {
        state.currentPage = day.endPage;
      }
      saveState();
      renderAll();
      showToast(`✓ ${tag} tá pago!`, true);
    }
  }

  function switchPlanMode(newMode) {
    if (newMode !== 'constant' && newMode !== 'with-review') return;
    if (state.mode === newMode) return;
    state.mode = newMode;
    plan = generatePdfPlan(PLAN_CONFIG.defaultTotalPages, state.mode);
    // Resincroniza dias pagos de leitura com base na página atual salva
    if (state.currentPage > 0) {
      applyStoppedPage(state.currentPage, true);
    } else {
      saveState();
      renderAll();
    }
    populateWeekFilter();
    showToast(
      newMode === 'with-review'
        ? 'Modo alterado: PDF termina em 18/01 + 5 dias de revisão final.'
        : 'Modo alterado: ritmo constante de 3 a 4 páginas/dia até 23/01.',
      true
    );
  }

  function populateWeekFilter() {
    const sel = document.getElementById('weekFilter');
    const prev = ui.week;
    sel.innerHTML = '<option value="all">Todas as semanas</option>' +
      plan.weeks.map(w => {
        const rangeTxt = w.startPage ? ` · Págs. ${w.startPage}–${w.endPage}` : ' · Revisão';
        return `<option value="${w.id}">Semana ${w.id} (${w.firstDate.split(' ')[0]}–${w.lastDate.split(' ')[0]})${rangeTxt}</option>`;
      }).join('');
    sel.value = prev;
  }

  function renderAll() {
    renderHeaderAndKPIs();
    renderFocusCard();
    renderBookmarkBar();
    renderStrategyBar();
    renderHeatmap();
    renderSchedule();
    renderWeeklyChart();
    renderLawsTable();
  }

  function renderHeaderAndKPIs() {
    const totalPages = plan.totalPages;
    const totalDays = plan.totalDays;
    const pagesRead = computePagesRead();
    const pagesPct = Math.round((pagesRead / totalPages) * 100);
    const remainingPages = Math.max(0, totalPages - pagesRead);

    const paidDaysCount = plan.days.filter(d => isDayPaid(d.id)).length;
    const remainingReadingDays = plan.days.filter(d => !d.isReview && !isDayPaid(d.id)).length;

    // Topbar
    document.getElementById('topbarBarFill').style.width = `${pagesPct}%`;
    document.getElementById('topbarPct').textContent = `${pagesRead}/${totalPages} págs (${pagesPct}%)`;
    document.getElementById('topbarPageBadge').textContent = String(pagesRead);

    // Notes badge
    const notesCount = Object.values(state.notes).filter(v => v && v.trim().length > 0).length;
    document.getElementById('notesCountBadge').textContent = notesCount;

    // Hero
    document.getElementById('heroPagesCount').innerHTML = `${pagesRead}<span>/${totalPages} págs</span>`;
    if (pagesRead === 0) {
      const avg = (totalPages / plan.readingDays).toFixed(1).replace('.', ',');
      document.getElementById('heroPagesSub').textContent =
        `Média de ${avg} páginas por dia (alternando entre 3 e 4 páginas/dia) em ${plan.readingDays} dias de leitura para fechar 100% do PDF.`;
    } else if (remainingPages === 0) {
      document.getElementById('heroPagesSub').textContent =
        'Parabéns! Você leu todas as 204 páginas do PDF! Agora é foco total em revisão e confiança para a prova.';
    } else {
      document.getElementById('heroPagesSub').textContent =
        `Você já leu ${pagesRead} de ${totalPages} páginas (${pagesPct}%). Faltam ${remainingPages} páginas para fechar o PDF.`;
    }

    // KPIs
    document.getElementById('kpiPages').textContent = `${pagesRead} / ${totalPages}`;
    document.getElementById('kpiPagesPct').textContent = `${pagesPct}% do PDF concluído`;

    const streak = computeStreak();
    document.getElementById('kpiPaidDays').textContent = `${paidDaysCount} / ${totalDays}`;
    document.getElementById('kpiStreakSub').textContent =
      streak.best > 0
        ? `Sequência: ${streak.current} ${streak.current === 1 ? 'dia' : 'dias'} (melhor: ${streak.best})`
        : 'Marque o D01 (26/11) para iniciar';

    document.getElementById('kpiRemainingPages').textContent = `${remainingPages} págs`;
    if (remainingPages === 0) {
      document.getElementById('kpiRequiredPace').textContent = 'PDF 100% finalizado! ✓';
    } else if (remainingReadingDays > 0) {
      const pace = (remainingPages / remainingReadingDays).toFixed(1).replace('.', ',');
      const endLabel = state.mode === 'with-review' ? '18/01' : '23/01';
      document.getElementById('kpiRequiredPace').textContent =
        `Ritmo necessário: ${pace} págs/dia até ${endLabel}`;
    } else {
      document.getElementById('kpiRequiredPace').textContent = 'Reta final de leitura';
    }

    const daysLeft = getDaysUntilExam();
    const countdownEl = document.getElementById('kpiCountdown');
    if (daysLeft > 0) {
      countdownEl.textContent = `${daysLeft} ${daysLeft === 1 ? 'dia' : 'dias'}`;
    } else if (daysLeft === 0) {
      countdownEl.textContent = 'É hoje!';
    } else {
      countdownEl.textContent = 'Realizada';
    }
  }

  function renderBookmarkBar() {
    const pagesRead = computePagesRead();
    const paidReadingDaysCount = plan.days.filter(d => !d.isReview && isDayPaid(d.id)).length;
    const pace = computePaceStatus(pagesRead, paidReadingDaysCount);

    const input = document.getElementById('inlinePageInput');
    if (document.activeElement !== input) {
      input.value = pagesRead > 0 ? String(pagesRead) : '';
    }

    document.getElementById('bookmarkSummary').textContent = pace.summary;

    const badge = document.getElementById('paceStatusBadge');
    badge.textContent = pace.badge;
    badge.className = 'pace-badge' +
      (pace.kind === 'ahead' ? ' is-ahead' :
       pace.kind === 'ontrack' ? ' is-ontrack' :
       pace.kind === 'behind' ? ' is-behind' : '');
  }

  function renderFocusCard() {
    const card = document.getElementById('focusCard');
    const eyebrow = document.getElementById('focusEyebrow');
    const dayTag = document.getElementById('focusDayTag');
    const countPill = document.getElementById('focusCountPill');
    const topic = document.getElementById('focusTopic');
    const btnPaid = document.getElementById('btnFocusTogglePaid');
    const btnBookmark = document.getElementById('btnFocusBookmark');
    const btnTimer = document.getElementById('btnFocusTimer');

    const focus = getFocusDay();
    const { day, mode } = focus;

    card.classList.toggle('is-all-done', mode === 'all-done');
    ui.timerTargetDayId = day.id;

    if (mode === 'all-done') {
      eyebrow.textContent = 'Plano 100% Concluído';
      dayTag.textContent = `204 / 204 páginas · ${plan.totalDays}/${plan.totalDays} dias pagos`;
      countPill.textContent = 'PDF Fechado ✓';
      topic.innerHTML = '<strong>Excelente trabalho!</strong> Você fechou todas as 204 páginas do PDF no prazo. Use o Caderno de Notas para revisar os pontos-chave até a prova.';
      btnPaid.style.display = 'none';
      btnTimer.style.display = 'none';
      btnBookmark.textContent = '📍 Ajustar página';
      btnBookmark.onclick = openBookmarkModal;
      return;
    }

    btnPaid.style.display = '';
    btnTimer.style.display = '';
    btnBookmark.textContent = '📍 Colocar página onde parei';
    btnBookmark.onclick = openBookmarkModal;

    if (mode === 'today') {
      eyebrow.textContent = 'Meta de Hoje';
    } else if (mode === 'today-done-next') {
      eyebrow.textContent = 'Hoje tá pago! Próxima meta';
    } else {
      eyebrow.textContent = 'Próximo Dia Pendente';
    }

    dayTag.textContent = `${day.id} · ${day.displayDate} ${day.weekday}`;
    countPill.textContent = formatDayShortMeta(day);

    if (day.isReview) {
      topic.innerHTML = `<strong>${day.reviewLabel}</strong>`;
    } else if (isDayPartiallyRead(day)) {
      const nextP = state.currentPage + 1;
      const left = day.endPage - state.currentPage;
      topic.innerHTML = `Você parou na <strong>página ${state.currentPage}</strong> — continue da <strong>página ${nextP} até a ${day.endPage}</strong> (faltam ${left} ${left === 1 ? 'página' : 'páginas'} para pagar este dia).`;
    } else {
      topic.innerHTML = `<strong>Páginas ${day.startPage} a ${day.endPage}</strong> do PDF (${day.pageCount} páginas) — ao concluir, você chega na página <strong>${day.cumulativePage} de ${plan.totalPages}</strong> (${day.cumulativePct}%).`;
    }

    const paid = isDayPaid(day.id);
    btnPaid.textContent = paid ? '✓ Dia pago (desfazer)' : '✓ Marcar dia como pago';
    btnPaid.onclick = () => toggleDayPaid(day.id);
    btnTimer.onclick = () => openTimerModal(day.id);
  }

  function renderStrategyBar() {
    const desc = document.getElementById('strategyDesc');
    if (state.mode === 'with-review') {
      desc.textContent = 'Termina as 204 páginas em 18/01 (54 dias, maioria 4 págs/dia) e reserva 19/01 a 23/01 (5 dias) só para revisão geral.';
    } else {
      desc.textContent = 'Ritmo constante até a véspera da prova: 59 dias lendo 3 a 4 páginas/dia, fechando a página 204 em 23/01.';
    }

    document.querySelectorAll('.strategy-toggle .pill-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.mode === state.mode);
    });
  }

  function renderHeatmap() {
    const grid = document.getElementById('heatmapGrid');
    const todayISO = getLocalTodayISO();
    const frag = document.createDocumentFragment();

    for (const day of plan.days) {
      const paid = isDayPaid(day.id);
      const partial = isDayPartiallyRead(day);
      const isToday = day.date === todayISO;
      const hasNote = Boolean(state.notes[day.id] && state.notes[day.id].trim());

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-tile' +
        (paid ? ' is-paid' : '') +
        (partial ? ' is-partial' : '') +
        (isToday ? ' is-today' : '') +
        (hasNote ? ' has-note' : '') +
        (day.isReview ? ' is-review-tile' : '');

      const titleDesc = day.isReview
        ? day.reviewLabel
        : `Páginas ${day.startPage} a ${day.endPage} (${day.pageCount} págs)` +
          (partial ? ` — Parou na pág. ${state.currentPage}` : '');
      btn.title = `${day.id} · ${day.displayDate} (${day.weekday})${paid ? ' — PAGO ✓' : partial ? ' — Em andamento' : ' — Pendente'}\n${titleDesc}`;
      btn.innerHTML = `
        <span class="day-tile-id">${day.id}</span>
        <span class="day-tile-date">${day.displayDate}</span>
        <span class="day-tile-pages">${day.isReview ? 'REV' : day.pageCount + 'p'}</span>
      `;
      btn.addEventListener('click', () => jumpToDay(day.id));
      frag.appendChild(btn);
    }

    grid.innerHTML = '';
    grid.appendChild(frag);
  }

  function matchesFilters(day) {
    if (ui.status === 'paid' && !isDayPaid(day.id)) return false;
    if (ui.status === 'pending' && isDayPaid(day.id)) return false;
    if (ui.week !== 'all' && String(day.week) !== ui.week) return false;

    if (ui.search.trim()) {
      const q = ui.search.trim().toLowerCase();
      const numeric = /^\d+$/.test(q) ? Number(q) : null;
      if (numeric !== null && !day.isReview && numeric >= day.startPage && numeric <= day.endPage) {
        return true;
      }
      const hay = `${day.id} ${day.displayDate} ${day.weekday} ${formatDayTargetText(day)} ${day.holidayLabel} ${state.notes[day.id] || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderSchedule() {
    const container = document.getElementById('scheduleContainer');
    const todayISO = getLocalTodayISO();
    const filteredDays = plan.days.filter(matchesFilters);

    document.getElementById('filterCount').textContent =
      filteredDays.length === 1 ? '1 dia exibido' : `${filteredDays.length} dias exibidos`;

    if (filteredDays.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>Nenhum dia encontrado com os filtros atuais.</strong></p>
          <p style="margin-top:6px;">Tente limpar a busca ou mudar o filtro de status/semana.</p>
          <button type="button" class="btn btn-sm" id="btnClearFilters" style="margin-top:12px;">Limpar filtros</button>
        </div>
      `;
      document.getElementById('btnClearFilters').addEventListener('click', resetFilters);
      return;
    }

    const frag = document.createDocumentFragment();

    for (const week of plan.weeks) {
      const weekVisibleDays = filteredDays.filter(d => d.week === week.id);
      if (weekVisibleDays.length === 0) continue;

      const weekPaidDays = week.days.filter(d => isDayPaid(d.id)).length;
      const weekPct = Math.round((weekPaidDays / week.dayCount) * 100);
      const isCollapsed = ui.collapsedWeeks.has(week.id);

      const weekCard = document.createElement('div');
      weekCard.className = 'week-card' + (isCollapsed ? ' is-collapsed' : '');
      weekCard.dataset.weekId = String(week.id);

      const weekPagesBadge = week.startPage
        ? `<span class="week-pages-meta">Págs. ${week.startPage}–${week.endPage} (${week.totalPages} págs)</span>`
        : '<span class="week-pages-meta">Revisão Final</span>';

      const header = document.createElement('div');
      header.className = 'week-header';
      header.innerHTML = `
        <div class="week-header-left">
          <span class="week-chevron" aria-hidden="true">▼</span>
          <span class="week-title">${week.title}</span>
          ${weekPagesBadge}
        </div>
        <div class="week-header-right">
          <div class="week-mini-bar">
            <div class="week-mini-fill" style="width:${weekPct}%;"></div>
          </div>
          <span class="week-progress-text ${weekPaidDays === week.dayCount ? 'is-complete' : ''}">
            ${weekPaidDays}/${week.dayCount} pagos
          </span>
        </div>
      `;
      header.addEventListener('click', () => {
        if (ui.collapsedWeeks.has(week.id)) {
          ui.collapsedWeeks.delete(week.id);
        } else {
          ui.collapsedWeeks.add(week.id);
        }
        weekCard.classList.toggle('is-collapsed');
      });

      const body = document.createElement('div');
      body.className = 'week-body table-wrap';

      const table = document.createElement('table');
      table.className = 'schedule-table';
      table.innerHTML = `
        <thead>
          <tr>
            <th class="col-check">Pago</th>
            <th>Dia / Data</th>
            <th>Meta</th>
            <th>Páginas do PDF para ler no dia</th>
            <th style="text-align:right;">Ações</th>
          </tr>
        </thead>
        <tbody></tbody>
      `;

      const tbody = table.querySelector('tbody');

      for (const day of weekVisibleDays) {
        const paid = isDayPaid(day.id);
        const partial = isDayPartiallyRead(day);
        const isToday = day.date === todayISO;
        const noteText = (state.notes[day.id] || '').trim();

        const tr = document.createElement('tr');
        tr.id = `row-${day.id}`;
        tr.className = (paid ? 'is-paid' : '') + (partial ? ' is-in-progress' : '') + (isToday ? ' is-today' : '');

        const topicHtml = day.isReview
          ? `<div class="topic-text"><span class="pdf-range-main">${day.reviewLabel}</span></div>`
          : `<div class="topic-text">
               <span class="pdf-range-main">Páginas ${day.startPage} a ${day.endPage}</span>
               <span class="pdf-range-sub">acumulado: ${day.cumulativePage}/${plan.totalPages} (${day.cumulativePct}%)</span>
               ${day.isHoliday ? `<span class="holiday-tag">${day.holidayLabel}</span>` : ''}
             </div>`;

        const partialLeft = partial ? day.endPage - state.currentPage : 0;

        tr.innerHTML = `
          <td class="col-check">
            <button
              type="button"
              class="check-btn ${paid ? 'is-checked' : ''}"
              aria-label="${paid ? 'Desmarcar' : 'Marcar'} ${day.id} como pago"
              aria-pressed="${paid}"
              data-action="toggle"
              data-id="${day.id}"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="4 10.5 8 14.5 16 6"></polyline>
              </svg>
            </button>
          </td>
          <td class="col-day">
            ${day.id} · ${day.displayDate} ${day.weekday}
            ${isToday ? '<span class="today-badge">Hoje</span>' : ''}
          </td>
          <td class="col-disc">
            <span class="pages-pill ${day.isReview ? 'is-review' : ''}">${formatDayShortMeta(day)}</span>
          </td>
          <td class="col-topic">
            ${topicHtml}
            ${paid ? `
              <div class="paid-stamp-row">
                <span class="paid-pill">✓ DIA PAGO</span>
                <span class="paid-time">${formatPaidTimestamp(state.paid[day.id])}</span>
              </div>
            ` : partial ? `
              <div class="paid-stamp-row">
                <span class="progress-pill">📖 PAROU NA PÁG. ${state.currentPage} (falta${partialLeft === 1 ? '' : 'm'} ${partialLeft} ${partialLeft === 1 ? 'pág' : 'págs'})</span>
              </div>
            ` : ''}
            ${noteText ? `<div class="note-preview">${escapeHtml(noteText)}</div>` : ''}
          </td>
          <td class="col-actions">
            <div class="row-actions-wrap">
              <button
                type="button"
                class="btn btn-sm ${paid ? 'btn-paid-outline' : 'btn-paid'}"
                data-action="toggle"
                data-id="${day.id}"
              >
                ${paid ? '✓ Pago' : 'Marcar pago'}
              </button>
              <button
                type="button"
                class="btn btn-sm ${noteText ? '' : 'btn-ghost'}"
                data-action="note"
                data-id="${day.id}"
                title="Anotar assunto lido ou erros"
              >
                ${noteText ? '📝 Nota' : '+ Nota'}
              </button>
            </div>
          </td>
        `;

        tbody.appendChild(tr);
      }

      body.appendChild(table);
      weekCard.appendChild(header);
      weekCard.appendChild(body);
      frag.appendChild(weekCard);
    }

    container.innerHTML = '';
    container.appendChild(frag);
  }

  function renderWeeklyChart() {
    const container = document.getElementById('weeklyChart');
    const maxWeekPages = Math.max(...plan.weeks.map(w => w.totalPages), 1);

    const frag = document.createDocumentFragment();
    for (const week of plan.weeks) {
      const donePages = week.days.reduce((acc, d) => {
        if (d.isReview) return acc;
        if (isDayPaid(d.id)) return acc + d.pageCount;
        if (isDayPartiallyRead(d)) return acc + (state.currentPage - d.startPage + 1);
        return acc;
      }, 0);

      const planned = week.totalPages;
      const pctOfWeek = planned > 0 ? Math.round((donePages / planned) * 100) : 0;
      const plannedWidthPct = planned > 0 ? (planned / maxWeekPages) * 100 : 12;
      const doneWidthPct = planned > 0 ? (donePages / maxWeekPages) * 100 : 0;

      const row = document.createElement('div');
      row.className = 'disc-row';
      row.innerHTML = `
        <div>
          <span class="disc-row-label">${week.shortTitle}</span>
          <span class="disc-row-pct">${week.startPage ? `Págs. ${week.startPage}–${week.endPage} (${pctOfWeek}%)` : 'Revisão geral'}</span>
        </div>
        <div class="disc-bar-track" title="${week.shortTitle}: ${donePages} de ${planned} páginas lidas">
          <div class="disc-bar-planned" style="width:${plannedWidthPct}%; background:#1D4ED8;"></div>
          <div class="disc-bar-done" style="width:${doneWidthPct}%; background:#059669;"></div>
        </div>
        <div class="disc-row-stat">
          ${planned > 0 ? `${donePages} <span>/ ${planned} págs</span>` : 'Revisão'}
        </div>
      `;
      frag.appendChild(row);
    }

    container.innerHTML = '';
    container.appendChild(frag);
  }

  function renderLawsTable() {
    const tbody = document.getElementById('lawsTableBody');
    const frag = document.createDocumentFragment();

    for (const law of LAWS_DATA) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${law.sphere}</td>
        <td class="col-law">${law.diploma}</td>
        <td>${law.focus}</td>
      `;
      frag.appendChild(tr);
    }

    tbody.innerHTML = '';
    tbody.appendChild(frag);
  }

  function jumpToDay(dayId) {
    const day = plan.days.find(d => d.id === dayId);
    if (!day) return;

    if (!matchesFilters(day)) {
      resetFilters();
    }
    if (ui.collapsedWeeks.has(day.week)) {
      ui.collapsedWeeks.delete(day.week);
      renderSchedule();
    }

    const row = document.getElementById(`row-${dayId}`);
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      row.classList.remove('is-flash');
      void row.offsetWidth;
      row.classList.add('is-flash');
    }
  }

  function resetFilters() {
    ui.search = '';
    ui.status = 'all';
    ui.week = 'all';
    document.getElementById('searchInput').value = '';
    document.getElementById('weekFilter').value = 'all';
    document.querySelectorAll('#statusFilterGroup .pill-btn').forEach(b => {
      b.classList.toggle('is-active', b.dataset.status === 'all');
    });
    renderSchedule();
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ===== MODAIS =====
  function openModal(id) {
    const el = document.getElementById(id);
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
  }

  // Modal: "Em qual página parei?"
  function updateBookmarkPreview(rawValue) {
    const box = document.getElementById('bookmarkPreviewBox');
    const page = clampPage(rawValue);
    const readingDays = plan.days.filter(d => !d.isReview);
    const completed = readingDays.filter(d => page >= d.endPage);
    const partial = readingDays.find(d => page >= d.startPage && page < d.endPage);
    const pct = Math.round((page / plan.totalPages) * 100);
    const pace = computePaceStatus(page, completed.length);

    if (page === 0) {
      box.innerHTML = 'Página <strong>0</strong>: todos os dias de leitura ficarão como <strong>pendentes</strong>.';
      return;
    }

    const lastCompleted = completed[completed.length - 1];
    let html = `<strong>Página ${page} de ${plan.totalPages} (${pct}%)</strong> · ${pace.badge}<br>`;

    if (completed.length > 0) {
      html += `• Marca automaticamente <strong>${completed.length} ${completed.length === 1 ? 'dia concluído' : 'dias concluídos'}</strong> (de <strong>D01</strong> até <strong>${lastCompleted.id} · ${lastCompleted.displayDate}</strong>).`;
    } else {
      html += '• Nenhum dia fechado por completo ainda.';
    }

    if (partial) {
      const left = partial.endPage - page;
      html += `<br>• Em <strong>${partial.id} (${partial.displayDate})</strong>, registra que você parou na pág. ${page} (faltam ${left} ${left === 1 ? 'pág' : 'págs'} até a pág. ${partial.endPage}).`;
    }
    box.innerHTML = html;
  }

  function openBookmarkModal() {
    const input = document.getElementById('modalPageInput');
    const cur = computePagesRead();
    input.value = String(cur);
    updateBookmarkPreview(cur);
    openModal('bookmarkModal');
    setTimeout(() => {
      input.focus();
      input.select();
    }, 50);
  }

  function openNoteModal(dayId) {
    const day = plan.days.find(d => d.id === dayId);
    if (!day) return;
    ui.editingNoteDayId = dayId;
    document.getElementById('noteModalTitle').textContent = `Anotação · ${day.id} (${day.displayDate})`;
    document.getElementById('noteModalSubtitle').innerHTML = `<strong>${formatDayTargetText(day)}</strong>`;
    document.getElementById('noteTextarea').value = state.notes[dayId] || '';
    document.getElementById('btnDeleteNote').style.display = state.notes[dayId] ? '' : 'none';
    openModal('noteModal');
    setTimeout(() => document.getElementById('noteTextarea').focus(), 50);
  }

  function saveCurrentNote() {
    if (!ui.editingNoteDayId) return;
    const text = document.getElementById('noteTextarea').value.trim();
    if (text) {
      state.notes[ui.editingNoteDayId] = text;
      showToast(`Anotação salva em ${ui.editingNoteDayId}.`, true);
    } else {
      delete state.notes[ui.editingNoteDayId];
      showToast(`Anotação de ${ui.editingNoteDayId} removida.`);
    }
    saveState();
    renderAll();
    closeModal('noteModal');
  }

  function deleteCurrentNote() {
    if (!ui.editingNoteDayId) return;
    delete state.notes[ui.editingNoteDayId];
    saveState();
    renderAll();
    closeModal('noteModal');
    showToast(`Anotação de ${ui.editingNoteDayId} apagada.`);
  }

  function openNotebookModal() {
    const list = document.getElementById('notebookList');
    const items = plan.days.filter(d => state.notes[d.id] && state.notes[d.id].trim());

    if (items.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <p><strong>Seu Caderno de Notas ainda está vazio.</strong></p>
          <p style="margin-top:6px;">Clique em <strong>+ Nota</strong> em qualquer dia para anotar o assunto daquelas páginas do PDF ou erros de questões.</p>
        </div>
      `;
    } else {
      list.innerHTML = items.map(day => `
        <div class="notebook-item">
          <div class="notebook-item-head">
            <div>
              <strong class="mono">${day.id} · ${day.displayDate}</strong>
              <span class="pages-pill ${day.isReview ? 'is-review' : ''}" style="margin-left:6px;">
                ${day.isReview ? 'Revisão' : `Págs. ${day.startPage}–${day.endPage}`}
              </span>
            </div>
            <button type="button" class="btn btn-sm" data-edit-note="${day.id}">Editar</button>
          </div>
          <div class="notebook-item-body">${escapeHtml(state.notes[day.id])}</div>
        </div>
      `).join('');

      list.querySelectorAll('[data-edit-note]').forEach(btn => {
        btn.addEventListener('click', () => {
          closeModal('notebookModal');
          openNoteModal(btn.dataset.editNote);
        });
      });
    }

    openModal('notebookModal');
  }

  // ===== CRONÔMETRO 35 · 20 · 5 =====
  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.55);
    } catch {
      // Ignorar se áudio estiver bloqueado
    }
  }

  function updateTimerUI() {
    const stage = TIMER_STAGES[timer.stageIndex];
    const mm = String(Math.floor(timer.secondsLeft / 60)).padStart(2, '0');
    const ss = String(timer.secondsLeft % 60).padStart(2, '0');

    document.getElementById('timerDisplay').textContent = `${mm}:${ss}`;
    document.getElementById('timerStageDesc').textContent = stage.desc;
    document.getElementById('btnTimerStartPause').textContent = timer.running ? '⏸ Pausar' : '▶ Iniciar';

    document.querySelectorAll('.timer-stage-btn').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.stage) === timer.stageIndex);
    });
  }

  function stopTimerInterval() {
    if (timer.intervalId) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
    timer.running = false;
  }

  function setTimerStage(index) {
    stopTimerInterval();
    timer.stageIndex = index;
    timer.secondsLeft = TIMER_STAGES[index].minutes * 60;
    updateTimerUI();
  }

  function toggleTimerRun() {
    if (timer.running) {
      stopTimerInterval();
      updateTimerUI();
      return;
    }

    timer.running = true;
    updateTimerUI();

    timer.intervalId = setInterval(() => {
      if (timer.secondsLeft > 0) {
        timer.secondsLeft -= 1;
        updateTimerUI();
      } else {
        playChime();
        if (timer.stageIndex < TIMER_STAGES.length - 1) {
          timer.stageIndex += 1;
          timer.secondsLeft = TIMER_STAGES[timer.stageIndex].minutes * 60;
          updateTimerUI();
          showToast(`Etapa concluída! Avançando para: ${TIMER_STAGES[timer.stageIndex].label}.`, true);
        } else {
          stopTimerInterval();
          updateTimerUI();
          showToast('🎉 Sessão concluída! Já pode marcar o dia como pago!', true);
        }
      }
    }, 1000);
  }

  function openTimerModal(dayId) {
    const focus = dayId
      ? plan.days.find(d => d.id === dayId)
      : getFocusDay().day;
    if (focus) {
      ui.timerTargetDayId = focus.id;
      document.getElementById('timerContextDay').textContent =
        `Meta alvo: ${focus.id} · ${focus.displayDate} (${focus.weekday}) — ${formatDayTargetText(focus)}`;
    }
    updateTimerUI();
    openModal('timerModal');
  }

  // ===== BACKUP EXPORT / IMPORT / RESET =====
  function exportBackup() {
    const payload = {
      app: 'Plano PDF 204 Páginas Contagem 302',
      exportedAt: new Date().toISOString(),
      mode: state.mode,
      currentPage: state.currentPage,
      paid: state.paid,
      notes: state.notes
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-pdf-204-contagem-${getLocalTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exportado em JSON!', true);
  }

  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed.paid !== 'object') {
          throw new Error('Formato inválido');
        }
        state = {
          mode: parsed.mode === 'with-review' ? 'with-review' : 'constant',
          currentPage: clampPage(parsed.currentPage || 0),
          paid: parsed.paid || {},
          notes: parsed.notes || {}
        };
        plan = generatePdfPlan(PLAN_CONFIG.defaultTotalPages, state.mode);
        if (state.currentPage === 0 && Object.keys(state.paid).length > 0) {
          syncCurrentPageFromPaidDays();
        }
        saveState();
        populateWeekFilter();
        renderAll();
        showToast('Backup importado com sucesso!', true);
      } catch {
        showToast('Arquivo inválido. Selecione um backup .json gerado por este site.');
      }
    };
    reader.readAsText(file);
  }

  function resetAllProgress() {
    const paidCount = Object.keys(state.paid).length;
    const notesCount = Object.keys(state.notes).length;
    if (paidCount === 0 && notesCount === 0 && state.currentPage === 0) {
      showToast('Não há marcações para zerar.');
      return;
    }
    const ok = window.confirm(
      `Tem certeza que deseja apagar ${paidCount} dia(s) pago(s), a página salva (${state.currentPage}) e ${notesCount} anotação(ões)? Essa ação não pode ser desfeita.`
    );
    if (!ok) return;
    state.currentPage = 0;
    state.paid = {};
    state.notes = {};
    saveState();
    renderAll();
    showToast('Todas as marcações foram zeradas.');
  }

  // ===== EVENTOS =====
  function bindEvents() {
    document.getElementById('scheduleContainer').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === 'toggle') {
        toggleDayPaid(id);
      } else if (action === 'note') {
        openNoteModal(id);
      }
    });

    // Barra inline "Onde parei no PDF"
    document.getElementById('inlineBookmarkForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('inlinePageInput').value;
      applyStoppedPage(val);
    });

    // Modal "Em qual página parei?"
    document.getElementById('btnOpenBookmark').addEventListener('click', openBookmarkModal);
    document.getElementById('modalPageInput').addEventListener('input', (e) => {
      updateBookmarkPreview(e.target.value);
    });
    document.querySelectorAll('[data-bump]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('modalPageInput');
        const nextVal = clampPage((parseInt(input.value, 10) || 0) + Number(btn.dataset.bump));
        input.value = String(nextVal);
        updateBookmarkPreview(nextVal);
      });
    });
    document.getElementById('modalBookmarkForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('modalPageInput').value;
      applyStoppedPage(val);
      closeModal('bookmarkModal');
    });

    // Estratégia
    document.querySelectorAll('.strategy-toggle .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => switchPlanMode(btn.dataset.mode));
    });

    // Busca e filtros
    document.getElementById('searchInput').addEventListener('input', (e) => {
      ui.search = e.target.value;
      renderSchedule();
    });

    document.querySelectorAll('#statusFilterGroup .pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.status = btn.dataset.status;
        document.querySelectorAll('#statusFilterGroup .pill-btn').forEach(b => {
          b.classList.toggle('is-active', b === btn);
        });
        renderSchedule();
      });
    });

    document.getElementById('weekFilter').addEventListener('change', (e) => {
      ui.week = e.target.value;
      renderSchedule();
    });

    // Expandir / Recolher semanas
    document.getElementById('btnExpandAll').addEventListener('click', () => {
      ui.collapsedWeeks.clear();
      renderSchedule();
    });

    document.getElementById('btnCollapseAll').addEventListener('click', () => {
      plan.weeks.forEach(w => ui.collapsedWeeks.add(w.id));
      renderSchedule();
    });

    // Topbar
    document.getElementById('btnOpenTimer').addEventListener('click', () => openTimerModal());
    document.getElementById('btnOpenNotebook').addEventListener('click', openNotebookModal);

    // Timer
    document.querySelectorAll('.timer-stage-btn').forEach(btn => {
      btn.addEventListener('click', () => setTimerStage(Number(btn.dataset.stage)));
    });
    document.getElementById('btnTimerStartPause').addEventListener('click', toggleTimerRun);
    document.getElementById('btnTimerReset').addEventListener('click', () => setTimerStage(timer.stageIndex));
    document.getElementById('btnTimerNext').addEventListener('click', () => {
      const next = (timer.stageIndex + 1) % TIMER_STAGES.length;
      setTimerStage(next);
    });
    document.getElementById('btnTimerMarkPaid').addEventListener('click', () => {
      stopTimerInterval();
      updateTimerUI();
      if (ui.timerTargetDayId && !isDayPaid(ui.timerTargetDayId)) {
        toggleDayPaid(ui.timerTargetDayId);
      } else if (ui.timerTargetDayId) {
        showToast(`${ui.timerTargetDayId} já está marcado como pago ✓`, true);
      }
      closeModal('timerModal');
    });

    // Notas
    document.getElementById('btnSaveNote').addEventListener('click', saveCurrentNote);
    document.getElementById('btnDeleteNote').addEventListener('click', deleteCurrentNote);

    // Modais
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['bookmarkModal', 'timerModal', 'noteModal', 'notebookModal'].forEach(closeModal);
      }
    });

    // Backup
    document.getElementById('btnExportBackup').addEventListener('click', exportBackup);
    document.getElementById('importBackupInput').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) importBackup(file);
      e.target.value = '';
    });
    document.getElementById('btnResetProgress').addEventListener('click', resetAllProgress);
  }

  // Inicialização
  populateWeekFilter();
  bindEvents();
  renderAll();
})();
