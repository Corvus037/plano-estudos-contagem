// Aplicação Interativa do Plano de Estudos (62 Dias · Contagem/MG · Cargo 302)

(function () {
  'use strict';

  const STORAGE_KEY = 'plano_estudos_contagem_302_v1';

  // Estado persistente
  let state = loadState();

  // Estado de interface (filtros / modais)
  const ui = {
    search: '',
    status: 'all',      // all | pending | paid
    discipline: 'all',  // all | esp | por | rlm | inf | cgm | sim
    phase: 'all',       // all | 1 | 2
    collapsedWeeks: new Set(),
    editingNoteDayId: null,
    timerTargetDayId: null
  };

  // Estado do cronômetro 35 / 20 / 5
  const TIMER_STAGES = [
    { label: 'Estudo ativo', minutes: 35, desc: 'Etapa 1: Lei seca grifada, leitura direta do resumo ou teoria objetiva.' },
    { label: 'Questões IBGP', minutes: 20, desc: 'Etapa 2: Resolva 10 a 15 questões do tópico estudado (ou crie itens Certo/Errado).' },
    { label: 'Caderno de Erros', minutes: 5, desc: 'Etapa 3: Anote em 2 ou 3 linhas apenas os erros, prazos e conceitos críticos.' }
  ];

  const timer = {
    stageIndex: 0,
    secondsLeft: TIMER_STAGES[0].minutes * 60,
    running: false,
    intervalId: null
  };

  // Carregar e salvar no localStorage
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          paid: parsed.paid && typeof parsed.paid === 'object' ? parsed.paid : {},
          notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {}
        };
      }
    } catch (e) {
      console.warn('Erro ao ler localStorage:', e);
    }
    return { paid: {}, notes: {} };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Erro ao salvar localStorage:', e);
    }
  }

  // Helpers de data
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
    const exam = new Date(`${EXAM_DATE}T00:00:00`);
    return Math.ceil((exam - today) / (1000 * 60 * 60 * 24));
  }

  function isDayPaid(dayId) {
    return Boolean(state.paid[dayId]);
  }

  function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  }

  // Cálculo de sequência (maior bloco contínuo até o último dia pago no plano)
  function computeStreak() {
    let currentRun = 0;
    let bestRun = 0;
    let lastPaidRun = 0;

    for (const day of STUDY_DAYS) {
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

  // Selecionar o dia em destaque (Hoje se existir e não pago, senão próximo pendente, senão D62)
  function getFocusDay() {
    const todayISO = getLocalTodayISO();
    const todayEntry = STUDY_DAYS.find(d => d.date === todayISO);
    if (todayEntry && !isDayPaid(todayEntry.id)) {
      return { day: todayEntry, mode: 'today' };
    }
    const firstPending = STUDY_DAYS.find(d => !isDayPaid(d.id));
    if (firstPending) {
      return {
        day: firstPending,
        mode: todayEntry && isDayPaid(todayEntry.id) ? 'today-done-next' : 'next'
      };
    }
    return { day: STUDY_DAYS[STUDY_DAYS.length - 1], mode: 'all-done' };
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
    }, 2800);
  }

  // Ação principal: marcar ou desmarcar dia como pago
  function toggleDayPaid(dayId) {
    const day = STUDY_DAYS.find(d => d.id === dayId);
    if (!day) return;

    if (state.paid[dayId]) {
      delete state.paid[dayId];
      saveState();
      renderAll();
      showToast(`${day.id} (${day.displayDate} · ${day.discLabel}) voltou para pendente.`);
    } else {
      state.paid[dayId] = new Date().toISOString();
      saveState();
      renderAll();
      showToast(`✓ ${day.id} (${day.displayDate} · ${day.discLabel}) tá pago!`, true);
    }
  }

  // Renderização geral
  function renderAll() {
    renderHeaderAndKPIs();
    renderFocusCard();
    renderHeatmap();
    renderSchedule();
    renderDisciplineChart();
    renderLawsTable();
  }

  function renderHeaderAndKPIs() {
    const total = STUDY_DAYS.length;
    const paidCount = STUDY_DAYS.filter(d => isDayPaid(d.id)).length;
    const pct = Math.round((paidCount / total) * 100);
    const remaining = total - paidCount;

    // Topbar
    document.getElementById('topbarBarFill').style.width = `${pct}%`;
    document.getElementById('topbarPct').textContent = `${paidCount}/${total} (${pct}%)`;

    // Notes badge
    const notesCount = Object.values(state.notes).filter(v => v && v.trim().length > 0).length;
    document.getElementById('notesCountBadge').textContent = notesCount;

    // Hero numeral
    document.getElementById('heroPaidCount').innerHTML = `${paidCount}<span>/${total} h</span>`;
    document.getElementById('heroPaidSub').textContent =
      paidCount === 0
        ? '62 sessões diárias (8 semanas cheias + 6 dias de reta final) cobrindo 100% do edital vigente.'
        : paidCount === total
          ? 'Parabéns! Você concluiu 100% das 62 horas do plano. Rumo à aprovação!'
          : `Você já pagou ${paidCount} de 62 horas (${pct}%). Faltam ${remaining} sessões para fechar o edital.`;

    // KPIs
    document.getElementById('kpiPaid').textContent = `${paidCount} / ${total}`;
    document.getElementById('kpiPaidPct').textContent = `${pct}% do edital cumprido`;

    const streak = computeStreak();
    document.getElementById('kpiStreak').textContent =
      streak.current === 1 ? '1 dia' : `${streak.current} dias`;
    document.getElementById('kpiStreakSub').textContent =
      streak.best > 0
        ? `Melhor sequência: ${streak.best} ${streak.best === 1 ? 'dia seguido' : 'dias seguidos'}`
        : 'Marque o D01 para iniciar';

    document.getElementById('kpiRemaining').textContent = `${remaining} h`;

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

  function renderFocusCard() {
    const card = document.getElementById('focusCard');
    const eyebrow = document.getElementById('focusEyebrow');
    const dayTag = document.getElementById('focusDayTag');
    const discPill = document.getElementById('focusDiscPill');
    const topic = document.getElementById('focusTopic');
    const btnPaid = document.getElementById('btnFocusTogglePaid');
    const btnTimer = document.getElementById('btnFocusTimer');
    const btnJump = document.getElementById('btnFocusJump');

    const focus = getFocusDay();
    const { day, mode } = focus;

    card.classList.toggle('is-all-done', mode === 'all-done');
    ui.timerTargetDayId = day.id;

    if (mode === 'all-done') {
      eyebrow.textContent = 'Plano 100% Concluído';
      dayTag.textContent = '62 / 62 dias pagos';
      discPill.textContent = 'Edital Fechado';
      topic.innerHTML = '<strong>Excelente trabalho!</strong> Todos os 62 dias de estudo foram pagos. Use o Caderno de Erros para revisões leves até o dia da prova.';
      btnPaid.style.display = 'none';
      btnTimer.style.display = 'none';
      btnJump.textContent = 'Ver cronograma ↓';
      btnJump.onclick = () => document.getElementById('cronograma').scrollIntoView({ behavior: 'smooth' });
      return;
    }

    btnPaid.style.display = '';
    btnTimer.style.display = '';
    btnJump.textContent = 'Ir para o dia ↓';

    if (mode === 'today') {
      eyebrow.textContent = 'Meta de Hoje';
    } else if (mode === 'today-done-next') {
      eyebrow.textContent = 'Hoje tá pago! Próxima meta';
    } else {
      eyebrow.textContent = 'Próxima Sessão Pendente';
    }

    dayTag.textContent = `${day.id} · ${day.displayDate} ${day.weekday}`;
    discPill.textContent = day.discLabel;
    topic.innerHTML = day.html;

    const paid = isDayPaid(day.id);
    btnPaid.textContent = paid ? '✓ Dia pago (desfazer)' : '✓ Marcar dia como pago';
    btnPaid.onclick = () => toggleDayPaid(day.id);
    btnTimer.onclick = () => openTimerModal(day.id);
    btnJump.onclick = () => jumpToDay(day.id);
  }

  function renderHeatmap() {
    const grid = document.getElementById('heatmapGrid');
    const todayISO = getLocalTodayISO();
    const frag = document.createDocumentFragment();

    for (const day of STUDY_DAYS) {
      const paid = isDayPaid(day.id);
      const isToday = day.date === todayISO;
      const hasNote = Boolean(state.notes[day.id] && state.notes[day.id].trim());
      const discInfo = DISCIPLINES[day.disc];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-tile' +
        (paid ? ' is-paid' : '') +
        (isToday ? ' is-today' : '') +
        (hasNote ? ' has-note' : '');
      btn.title = `${day.id} · ${day.displayDate} (${day.weekday}) · ${day.discLabel}${paid ? ' — PAGO ✓' : ' — Pendente'}\n${stripHtml(day.html)}`;
      btn.innerHTML = `
        <span class="day-tile-id">${day.id}</span>
        <span class="day-tile-date">${day.displayDate}</span>
        <span class="day-tile-bar" style="background:${discInfo.color};"></span>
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
    if (ui.discipline !== 'all' && day.disc !== ui.discipline) return false;
    if (ui.phase !== 'all' && String(day.phase) !== ui.phase) return false;

    if (ui.search.trim()) {
      const q = ui.search.trim().toLowerCase();
      const hay = `${day.id} ${day.displayDate} ${day.weekday} ${day.discLabel} ${stripHtml(day.html)} ${state.notes[day.id] || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderSchedule() {
    const container = document.getElementById('scheduleContainer');
    const todayISO = getLocalTodayISO();
    const filteredDays = STUDY_DAYS.filter(matchesFilters);

    document.getElementById('filterCount').textContent =
      filteredDays.length === 1 ? '1 dia exibido' : `${filteredDays.length} dias exibidos`;

    if (filteredDays.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p><strong>Nenhum dia encontrado com os filtros atuais.</strong></p>
          <p style="margin-top:6px;">Tente limpar a busca ou mudar o filtro de status/matéria.</p>
          <button type="button" class="btn btn-sm" id="btnClearFilters" style="margin-top:12px;">Limpar filtros</button>
        </div>
      `;
      document.getElementById('btnClearFilters').addEventListener('click', resetFilters);
      return;
    }

    const phases = [
      {
        num: 1,
        title: 'Fase 1 · Construção de base e legislação urbanística (Dias 1 a 35)',
        subtitle: 'De 23/11/2026 a 27/12/2026'
      },
      {
        num: 2,
        title: 'Fase 2 · Prática de fiscalização, leis ambientais e reta final (Dias 36 a 62)',
        subtitle: 'De 28/12/2026 a 23/01/2027'
      }
    ];

    const frag = document.createDocumentFragment();

    for (const phase of phases) {
      const phaseDaysVisible = filteredDays.filter(d => d.phase === phase.num);
      if (phaseDaysVisible.length === 0) continue;

      const phaseDaysAll = STUDY_DAYS.filter(d => d.phase === phase.num);
      const phasePaid = phaseDaysAll.filter(d => isDayPaid(d.id)).length;

      const phaseSection = document.createElement('div');
      phaseSection.className = 'phase-block';
      phaseSection.id = `fase${phase.num}`;

      phaseSection.innerHTML = `
        <div class="phase-banner">
          <div>
            <h3>${phase.title}</h3>
            <span style="font-size:0.84rem; color:var(--mute);">${phase.subtitle}</span>
          </div>
          <span class="phase-stat">${phasePaid} / ${phaseDaysAll.length} dias pagos</span>
        </div>
      `;

      const phaseWeeks = WEEKS_DATA.filter(w => w.phase === phase.num);
      for (const week of phaseWeeks) {
        const weekVisibleDays = phaseDaysVisible.filter(d => d.week === week.id);
        if (weekVisibleDays.length === 0) continue;

        const weekAllDays = STUDY_DAYS.filter(d => d.week === week.id);
        const weekPaid = weekAllDays.filter(d => isDayPaid(d.id)).length;
        const weekPct = Math.round((weekPaid / weekAllDays.length) * 100);
        const isCollapsed = ui.collapsedWeeks.has(week.id);

        const weekCard = document.createElement('div');
        weekCard.className = 'week-card' + (isCollapsed ? ' is-collapsed' : '');
        weekCard.dataset.weekId = String(week.id);

        const header = document.createElement('div');
        header.className = 'week-header';
        header.innerHTML = `
          <div class="week-header-left">
            <span class="week-chevron" aria-hidden="true">▼</span>
            <span class="week-title">${week.title}</span>
          </div>
          <div class="week-header-right">
            <div class="week-mini-bar">
              <div class="week-mini-fill" style="width:${weekPct}%;"></div>
            </div>
            <span class="week-progress-text ${weekPaid === weekAllDays.length ? 'is-complete' : ''}">
              ${weekPaid}/${weekAllDays.length} pagos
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
              <th>Matéria</th>
              <th>Meta exata da sessão (1 hora)</th>
              <th style="text-align:right;">Ações</th>
            </tr>
          </thead>
          <tbody></tbody>
        `;

        const tbody = table.querySelector('tbody');

        for (const day of weekVisibleDays) {
          const paid = isDayPaid(day.id);
          const isToday = day.date === todayISO;
          const noteText = (state.notes[day.id] || '').trim();

          const tr = document.createElement('tr');
          tr.id = `row-${day.id}`;
          tr.className = (paid ? 'is-paid' : '') + (isToday ? ' is-today' : '');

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
              <span class="disc-badge ${day.disc}">${day.discLabel}</span>
            </td>
            <td class="col-topic">
              <div class="topic-text">${day.html}</div>
              ${paid ? `
                <div class="paid-stamp-row">
                  <span class="paid-pill">✓ DIA PAGO</span>
                  <span class="paid-time">${formatPaidTimestamp(state.paid[day.id])}</span>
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
                  title="Anotar no Caderno de Erros"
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
        phaseSection.appendChild(weekCard);
      }

      frag.appendChild(phaseSection);
    }

    container.innerHTML = '';
    container.appendChild(frag);
  }

  function renderDisciplineChart() {
    const container = document.getElementById('disciplineChart');
    const maxPlanned = 28; // Conhecimentos Específicos
    const order = ['esp', 'por', 'rlm', 'inf', 'cgm', 'sim'];

    const frag = document.createDocumentFragment();
    for (const key of order) {
      const disc = DISCIPLINES[key];
      const days = STUDY_DAYS.filter(d => d.disc === key);
      const done = days.filter(d => isDayPaid(d.id)).length;
      const pctOfDisc = Math.round((done / disc.planned) * 100);
      const plannedWidthPct = (disc.planned / maxPlanned) * 100;
      const doneWidthPct = (done / maxPlanned) * 100;

      const row = document.createElement('div');
      row.className = 'disc-row';
      row.innerHTML = `
        <div>
          <span class="disc-row-label">${disc.label}</span>
          <span class="disc-row-pct">${pctOfDisc}% concluído</span>
        </div>
        <div class="disc-bar-track" title="${disc.label}: ${done} de ${disc.planned}h pagas">
          <div class="disc-bar-planned" style="width:${plannedWidthPct}%; background:${disc.color};"></div>
          <div class="disc-bar-done" style="width:${doneWidthPct}%; background:${disc.color};"></div>
        </div>
        <div class="disc-row-stat">
          ${done}h <span>/ ${disc.planned}h</span>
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
      const doneCount = law.relatedDays.filter(id => isDayPaid(id)).length;
      const totalCount = law.relatedDays.length;
      const allDone = doneCount === totalCount;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${law.sphere}</td>
        <td class="col-law">${law.diploma}</td>
        <td>${law.focus}</td>
        <td>
          <span class="law-progress-badge ${allDone ? 'is-done' : ''}">
            ${allDone ? '✓ ' : ''}${doneCount}/${totalCount} sessões
          </span>
        </td>
      `;
      frag.appendChild(tr);
    }

    tbody.innerHTML = '';
    tbody.appendChild(frag);
  }

  // Ir para um dia específico (limpa filtros se estiver oculto, expande semana e destaca)
  function jumpToDay(dayId) {
    const day = STUDY_DAYS.find(d => d.id === dayId);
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
    ui.discipline = 'all';
    ui.phase = 'all';
    document.getElementById('searchInput').value = '';
    document.getElementById('disciplineFilter').value = 'all';
    document.getElementById('phaseFilter').value = 'all';
    document.querySelectorAll('#statusFilterGroup .pill-btn').forEach(b => {
      b.classList.toggle('is-active', b.dataset.status === 'all');
    });
    renderSchedule();
  }

  // Escape HTML para anotações do usuário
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

  // Modal de Nota por Dia
  function openNoteModal(dayId) {
    const day = STUDY_DAYS.find(d => d.id === dayId);
    if (!day) return;
    ui.editingNoteDayId = dayId;
    document.getElementById('noteModalTitle').textContent = `Caderno de Erros · ${day.id} (${day.displayDate})`;
    document.getElementById('noteModalSubtitle').innerHTML = `<strong>${day.discLabel}:</strong> ${day.html}`;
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

  // Modal do Caderno de Erros Consolidado
  function openNotebookModal() {
    const list = document.getElementById('notebookList');
    const items = STUDY_DAYS.filter(d => state.notes[d.id] && state.notes[d.id].trim());

    if (items.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <p><strong>Seu Caderno de Erros ainda está vazio.</strong></p>
          <p style="margin-top:6px;">Clique em <strong>+ Nota</strong> em qualquer dia do cronograma para registrar prazos, artigos e erros das questões IBGP.</p>
        </div>
      `;
    } else {
      list.innerHTML = items.map(day => `
        <div class="notebook-item">
          <div class="notebook-item-head">
            <div>
              <strong class="mono">${day.id} · ${day.displayDate}</strong>
              <span class="disc-badge ${day.disc}" style="margin-left:6px;">${day.discLabel}</span>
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
          showToast('🎉 Sessão de 1 hora concluída! Já pode marcar o dia como pago!', true);
        }
      }
    }, 1000);
  }

  function openTimerModal(dayId) {
    const focus = dayId
      ? STUDY_DAYS.find(d => d.id === dayId)
      : getFocusDay().day;
    if (focus) {
      ui.timerTargetDayId = focus.id;
      document.getElementById('timerContextDay').textContent =
        `Sessão alvo: ${focus.id} · ${focus.displayDate} (${focus.weekday}) — ${focus.discLabel}`;
    }
    updateTimerUI();
    openModal('timerModal');
  }

  // ===== BACKUP EXPORT / IMPORT / RESET =====
  function exportBackup() {
    const payload = {
      app: 'Plano de Estudos Contagem 302',
      exportedAt: new Date().toISOString(),
      paid: state.paid,
      notes: state.notes
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-plano-contagem-${getLocalTodayISO()}.json`;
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
          paid: parsed.paid || {},
          notes: parsed.notes || {}
        };
        saveState();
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
    if (paidCount === 0 && notesCount === 0) {
      showToast('Não há marcações para zerar.');
      return;
    }
    const ok = window.confirm(
      `Tem certeza que deseja apagar ${paidCount} dia(s) pago(s) e ${notesCount} anotação(ões)? Essa ação não pode ser desfeita (faça backup antes se precisar).`
    );
    if (!ok) return;
    state = { paid: {}, notes: {} };
    saveState();
    renderAll();
    showToast('Todas as marcações foram zeradas.');
  }

  // ===== EVENTOS =====
  function bindEvents() {
    // Delegação no cronograma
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

    document.getElementById('disciplineFilter').addEventListener('change', (e) => {
      ui.discipline = e.target.value;
      renderSchedule();
    });

    document.getElementById('phaseFilter').addEventListener('change', (e) => {
      ui.phase = e.target.value;
      renderSchedule();
    });

    // Expandir / Recolher semanas
    document.getElementById('btnExpandAll').addEventListener('click', () => {
      ui.collapsedWeeks.clear();
      renderSchedule();
    });

    document.getElementById('btnCollapseAll').addEventListener('click', () => {
      WEEKS_DATA.forEach(w => ui.collapsedWeeks.add(w.id));
      renderSchedule();
    });

    // Topbar buttons
    document.getElementById('btnOpenTimer').addEventListener('click', () => openTimerModal());
    document.getElementById('btnOpenNotebook').addEventListener('click', openNotebookModal);

    // Timer controls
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

    // Note modal
    document.getElementById('btnSaveNote').addEventListener('click', saveCurrentNote);
    document.getElementById('btnDeleteNote').addEventListener('click', deleteCurrentNote);

    // Fechar modais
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
        ['timerModal', 'noteModal', 'notebookModal'].forEach(closeModal);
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
  bindEvents();
  renderAll();
})();
