(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const els = {
    title: $('#titleScreen'), game: $('#gameScreen'), match: $('#matchScreen'),
    background: $('#sceneBackground'), sceneFrame: $('#sceneFrame'), spriteRow: $('#spriteRow'),
    speaker: $('#speakerName'), mood: $('#speakerMood'), text: $('#dialogueText'),
    choices: $('#choiceList'), openingForm: $('#openingForm'), openingInput: $('#openingInput'),
    openingError: $('#openingError'), notebookPreview: $('#notebookPreview'), illustration: $('#boardIllustration'), whisper: $('#whisper'),
    overlay: $('#overlay'), overlayTitle: $('#overlayTitle'), overlayEyebrow: $('#overlayEyebrow'),
    overlayContent: $('#overlayContent'), transition: $('#transition'), toast: $('#toast'),
    chapter: $('#chapterName'), progress: $('#chapterProgress'), skip: $('#skipButton'),
    board: $('#chessBoard'), opponentTitle: $('#opponentTitle'), opponentPortrait: $('#opponentPortrait'),
    opponentMood: $('#opponentMood'), opponentReaction: $('#opponentReaction'),
    moveList: $('#moveList'), matchStatus: $('#matchStatus'), affection: $('#affectionDisplay')
  };
  const Chess = window.ChessLibrary?.Chess;
  if (!Chess) {
    document.body.innerHTML = '<p style="padding:2rem;color:white">Não foi possível carregar as regras de xadrez incluídas no jogo.</p>';
    return;
  }

  const STORAGE = 'gothamChessLiteratureClub.v1';
  const SETTINGS_KEY = `${STORAGE}.settings`;
  const ALIEN_GAMBIT_PGN = '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Ng5 h6 6. Nxf7 Kxf7 7. Nf3';
  const DOUBLE_MUZIO_PGN = '1. e4 e5 2. f4 exf4 3. Nf3 g5 4. Bc4 g4 5. O-O gxf3 6. Qxf3 Qf6 7. e5 Qxe5 8. Bxf7+';
  const QUEEN_GAMBIT_TRAP_PGN = '1. d4 d5 2. c4 dxc4 3. e3 b5 4. a4 c6 5. axb5 cxb5 6. Qf3 Nc6 7. Qxc6+ Bd7 8. Qb7';
  const scenePaths = {
    street: 'assets/backgrounds/residential-street.jpeg',
    club: 'assets/backgrounds/club-room.jpeg',
    bedroom: 'assets/backgrounds/protagonist-bedroom.jpg',
    black: ''
  };
  const portraits = {
    witty: { smile: 'assets/portraits/witty/smile.png', warm: 'assets/portraits/witty/warm-smile.png', surprised: 'assets/portraits/witty/surprised.png', focused: 'assets/portraits/witty/surprised.png', thoughtful: 'assets/portraits/witty/warm-smile.png', celebrate: 'assets/portraits/witty/smile.png', confident: 'assets/portraits/witty/warm-smile.png' },
    hikaru: { smile: 'assets/portraits/hikaru/smile.png', focused: 'assets/portraits/hikaru/focused.png', celebrate: 'assets/portraits/hikaru/celebrating.png', surprised: 'assets/portraits/hikaru/celebrating.png', thoughtful: 'assets/portraits/hikaru/focused.png', warm: 'assets/portraits/hikaru/smile.png', confident: 'assets/portraits/hikaru/smile.png' },
    levy: { smile: 'assets/portraits/levy/smile.png', surprised: 'assets/portraits/levy/surprised.png', shocked: 'assets/portraits/levy/shocked.png', thoughtful: 'assets/portraits/levy/thoughtful.png', focused: 'assets/portraits/levy/thoughtful.png', celebrate: 'assets/portraits/levy/surprised.png', confident: 'assets/portraits/levy/smile.png', warm: 'assets/portraits/levy/smile.png' },
    alexandra: { smile: 'assets/portraits/alexandra/smile.png', confident: 'assets/portraits/alexandra/confident.png', thoughtful: 'assets/portraits/alexandra/thoughtful.png', focused: 'assets/portraits/alexandra/focused.png', surprised: 'assets/portraits/alexandra/confident.png', celebrate: 'assets/portraits/alexandra/confident.png', warm: 'assets/portraits/alexandra/smile.png' }
  };
  const characters = {
    witty: { name: 'Witty Alien', short: 'Witty', style: 'wild', tone: 'brincalhão', first: 'smile' },
    levy: { name: 'Levy Rozman', short: 'Levy', style: 'precise', tone: 'presidente', first: 'smile' },
    hikaru: { name: 'Hikaru Nakamura', short: 'Hikaru', style: 'aggressive', tone: 'competitivo', first: 'smile' },
    alexandra: { name: 'Alexandra Botez', short: 'Alexandra', style: 'balanced', tone: 'espontânea', first: 'smile' }
  };
  const settingDefaults = { volume: 0.38, textSpeed: 30, textScale: 1, motion: true, sound: true, music: true };
  let settings = loadJSON(SETTINGS_KEY, settingDefaults);
  let state = freshState();
  let typingTimer = 0;
  let fullText = '';
  let typingIndex = 0;
  let isTyping = false;
  let showingPendingLine = false;
  let skipSeen = false;
  let toastTimer = 0;
  let audioContext;
  let musicHandle = 0;
  let musicStep = 0;
  let currentMatch = null;
  let schoolDemo = null;
  let schoolDemoTimer = 0;
  let notebookArchiveDay = 2;
  let selectedSquare = null;
  let boardFlipped = false;
  let matchBusy = false;
  let typeHeld = false;
  let challengeReturn = null;

  function freshState() {
    return {
      version: 4, saveVersion: 4, playerName: 'Jogador', scriptId: 'day1', index: 0, currentScene: 'street', lastNpcSpeaker: '', lastNpcExpression: 'smile', activeMatch: null,
      day: 1, corruption: 0, relationships: { witty: 0, levy: 0, hikaru: 0, alexandra: 0 },
      affection: 70, afterStoryMinutes: 0, lastOpponent: '', schoolPartner: '', schoolOpening: null, afterstoryReply: '',
      flags: { acceptedInvite: true, trustLevy: false, stoodByWitty: false, investigated: false, playedHikaru: false, hikaruGone: false, wittyGone: false, alexandraGone: false, openedCore: false, schoolVoteNo: false, schoolStillNo: false, schoolAccepted: false, prepSchoolPresentation: false, finalChoice: '' },
      clues: [], files: ['club-minutes'], presentedOpenings: [], matches: [], history: [], seen: [],
      pendingLine: null, currentOpening: null, ending: null, endingCount: 0, endingsUnlocked: [], skipSeen: false
    };
  }
  function loadJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback }; }
    catch { return { ...fallback }; }
  }
  function persistSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {} }
  function persistAutosave() {
    try {
      state.saveVersion = 4;
      state.savedAt = Date.now();
      localStorage.setItem(STORAGE, JSON.stringify(state));
      const button = document.querySelector('[data-action="continue"]');
      if (button) button.disabled = false;
    } catch {}
  }
  function restoreState(saved) {
    const base = freshState();
    state = { ...base, ...saved, relationships: { ...base.relationships, ...(saved.relationships || {}) }, flags: { ...base.flags, ...(saved.flags || {}) } };
    if (!Array.isArray(state.history)) state.history = [];
    if (!Array.isArray(state.files)) state.files = [];
    if (!Array.isArray(state.seen)) state.seen = [];
    if (!Array.isArray(state.matches)) state.matches = [];
    if (!Array.isArray(state.presentedOpenings)) state.presentedOpenings = [];
    if (!state.saveVersion || state.saveVersion < 4) {
      // Preserve progress and records, but old builds had scripted disappearances on days 2–3.
      // Resume at the start of the current day on the new, choice-driven schedule.
      state.flags.wittyGone = false;
      state.flags.hikaruGone = false;
      state.flags.alexandraGone = false;
      state.scriptId = `day${Math.max(1, Math.min(7, Number(state.day) || 1))}`;
      state.index = 0;
      state.activeMatch = null;
      state.lastOpponent = '';
      state.ending = null;
      state.endingCount = 0;
      state.affection = Number.isFinite(Number(saved.affection)) ? Number(saved.affection) : 70;
      state.afterStoryMinutes = Number(saved.afterStoryMinutes) || 0;
      state.saveVersion = 4;
    }
    updateAffectionUI();
  }
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function normalize(value) {
    return String(value || '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/defesa|defence/g, 'defense').replace(/gambito/g, 'gambit').replace(/abertura/g, 'opening')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function affectionTier() {
    const value = Number(state.affection) || 0;
    if (value < 0) return { key: 'negative', label: 'Quebrado · negativo', expression: 'shocked', mood: 'silêncio' };
    if (value >= 80) return { key: 'best', label: 'Melhores amigos', expression: 'warm', mood: 'alegre e carinhoso' };
    if (value >= 60) return { key: 'friends', label: 'Amigos', expression: 'smile', mood: 'querido e quieto' };
    if (value >= 30) return { key: 'known', label: 'Conhecidos...', expression: 'thoughtful', mood: 'neutro e formal' };
    return { key: 'broken', label: 'Quebrado', expression: 'shocked', mood: 'triste e bravo' };
  }
  function updateAffectionUI() {
    if (!els.affection) return;
    const active = state.scriptId === 'day8';
    els.affection.classList.toggle('hidden', !active);
    if (!active) return;
    const tier = affectionTier();
    const mins = Math.max(0, Number(state.afterStoryMinutes) || 0);
    const time = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    els.affection.innerHTML = `<b>Afetividade ${Math.max(-1, Math.min(100, Number(state.affection) || 0))}% · ${esc(tier.label)}</b><small>Tempo juntos ${time} / 03:00</small>`;
  }
  function afterstoryVoice(text, speaker = 'levy') {
    if (state.scriptId !== 'day8' || speaker !== 'levy') return { text, expression: undefined, mood: undefined };
    const tier = affectionTier();
    if (tier.key === 'negative') return { text: '...', expression: tier.expression, mood: tier.mood };
    const openers = {
      best: ['Gosto de ter você aqui. ', 'Ainda bem que podemos conversar. ', 'Eu valorizo sua companhia. ', 'É bom dividir esse tempo com você. '],
      friends: ['Obrigado por ficar para conversar. ', 'É bom falar com você. ', 'Gosto da sua sinceridade. ', 'Vamos com calma; estou ouvindo. '],
      known: ['Certo. ', 'Entendo. ', 'Vamos manter a conversa clara. ', 'Anotado. '],
      broken: ['Você torna difícil continuar tentando. ', 'Eu não sei por que ainda explico. ', 'Isso me deixa triste e irritado. ', 'Não espere que eu finja que está tudo bem. ']
    };
    const phrases = openers[tier.key];
    return { text: `${phrases[(Math.max(0, state.index) + (state.afterStoryMinutes / 5)) % phrases.length]}${text}`, expression: tier.expression, mood: tier.mood };
  }
  function setScreen(which) {
    els.title.classList.toggle('hidden', which !== 'title');
    els.game.classList.toggle('hidden', which !== 'game');
    els.match.classList.toggle('hidden', which !== 'match');
    updateAffectionUI();
  }
  function textTemplate(text) {
    const target = characters[state.lastOpponent];
    const partner = characters[state.schoolPartner];
    const otherPair = ['witty', 'alexandra', 'hikaru'].filter(key => key !== state.schoolPartner).map(key => characters[key].name).join(' e ');
    return String(text || '').replaceAll('{name}', state.playerName || 'Jogador').replaceAll('{day}', String(state.day))
      .replaceAll('{vanished}', target?.name || 'a pessoa escolhida')
      .replaceAll('{partner}', partner?.name || 'sua dupla')
      .replaceAll('{otherPair}', otherPair || 'a outra dupla')
      .replaceAll('{schoolOpening}', state.schoolOpening?.name || state.currentOpening?.name || 'a ideia preparada');
  }
  function openOverlay(title, body, eyebrow = 'GOTHAM CHESS') {
    els.overlayTitle.textContent = title;
    els.overlayEyebrow.textContent = eyebrow;
    els.overlayContent.innerHTML = body;
    els.overlay.classList.toggle('school-demo-overlay', eyebrow === 'APRESENTAÇÃO DA ESCOLA');
    els.overlay.classList.remove('hidden');
  }
  function closeOverlay() {
    clearTimeout(schoolDemoTimer);
    schoolDemoTimer = 0;
    els.overlay.classList.add('hidden');
    els.overlay.classList.remove('school-demo-overlay');
  }
  function notify(message) {
    els.toast.textContent = message;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2600);
  }
  function chirp(kind = 'click') {
    if (!settings.sound || settings.volume <= 0) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;
      const notes = { click: [420, .045], advance: [520, .06], transition: [180, .24], reveal: [680, .17], move: [360, .055], capture: [245, .1] };
      const [freq, length] = notes[kind] || notes.click;
      oscillator.type = kind === 'transition' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(freq, now);
      if (kind === 'transition') oscillator.frequency.exponentialRampToValueAtTime(85, now + length);
      gain.gain.setValueAtTime(Math.max(.001, settings.volume * .045), now);
      gain.gain.exponentialRampToValueAtTime(.001, now + length);
      oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(now); oscillator.stop(now + length);
    } catch {}
  }
  function stopMusic() {
    clearTimeout(musicHandle);
    musicHandle = 0;
  }
  function startMusic() {
    if (musicHandle || !settings.music || !settings.sound || settings.volume <= 0) return;
    const tick = () => {
      musicHandle = 0;
      if (!settings.music || !settings.sound || settings.volume <= 0) return;
      try {
        audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === 'suspended') audioContext.resume();
        const bright = state.scriptId !== 'day8' && state.corruption < 45;
        const major = [[261.63,329.63,392,523.25],[220,261.63,329.63,440],[174.61,220,261.63,349.23],[196,246.94,293.66,392]];
        const minor = [[220,261.63,329.63,440],[196,233.08,293.66,392],[174.61,207.65,261.63,349.23],[164.81,196,246.94,329.63]];
        const notes = (bright ? major : minor)[musicStep % 4];
        const now = audioContext.currentTime;
        notes.forEach((frequency, index) => {
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          const start = now + index * .48;
          oscillator.type = index === 0 ? 'sine' : 'triangle';
          oscillator.frequency.setValueAtTime(frequency, start);
          gain.gain.setValueAtTime(.001, start);
          gain.gain.linearRampToValueAtTime(settings.volume * .012, start + .12);
          gain.gain.exponentialRampToValueAtTime(.001, start + 1.65);
          oscillator.connect(gain); gain.connect(audioContext.destination);
          oscillator.start(start); oscillator.stop(start + 1.7);
        });
        musicStep++;
      } catch {}
      musicHandle = setTimeout(tick, 3200);
    };
    musicHandle = setTimeout(tick, 80);
  }
  function changeScene(scene, chapter) {
    state.currentScene = scenePaths[scene] === undefined ? 'black' : scene;
    const path = scenePaths[state.currentScene];
    if (path) {
      els.background.src = path;
      els.background.alt = state.currentScene === 'street' ? 'Rua residencial enviada pelo usuário' : state.currentScene === 'bedroom' ? 'Quarto do protagonista, imagem enviada pelo usuário' : 'Sala enviada pelo usuário, usada como sede do clube';
      els.background.style.visibility = 'visible';
    } else {
      els.background.removeAttribute('src');
      els.background.alt = 'Cena em preto';
      els.background.style.visibility = 'hidden';
    }
    els.sceneFrame.style.background = state.currentScene === 'black' ? '#050608' : '#12151a';
    if (chapter) {
      els.chapter.textContent = chapter;
      els.progress.textContent = `CAPÍTULO ${state.day}`;
    }
    sceneTransition();
    renderIllustration(false);
  }
  function sceneTransition() {
    if (!settings.motion) return;
    els.transition.classList.remove('hidden');
    chirp('transition');
    setTimeout(() => els.transition.classList.add('hidden'), 500);
  }
  function renderIllustration(on, pgn = '') {
    els.illustration.classList.toggle('hidden', !on);
    if (!on) return;
    const preview = new Chess();
    const moves = String(pgn || '').replace(/\{[^}]*\}/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').replace(/[!?+#]+/g, '').split(/\s+/).filter(token => token && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token));
    for (const san of moves) { try { preview.move(san); } catch { break; } }
    const glyph = { w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' }, b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' } };
    const position = preview.board();
    els.illustration.innerHTML = '';
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const cell = document.createElement('span');
      cell.className = `cell ${(row + col) % 2 ? 'dark' : 'light'}`;
      const piece = position[row][col];
      cell.textContent = piece ? glyph[piece.color][piece.type] : '';
      els.illustration.append(cell);
    }
    els.illustration.setAttribute('aria-label', state.currentOpening ? `Tabuleiro estático: ${state.currentOpening.name}` : 'Tabuleiro estático de xadrez');
  }
  function pgnTokens(pgn) {
    return String(pgn || '').replace(/\{[^}]*\}/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').split(/\s+/).map(token => token.trim()).filter(token => token && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token));
  }
  function demoBoardHTML(chess, interactive = false, selected = null, nextMove = null) {
    const position = chess.board();
    const targets = selected ? new Set(chess.moves({ square: selected, verbose: true }).map(move => move.to)) : new Set();
    const files = 'abcdefgh';
    let html = '';
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const piece = position[row][col];
      const light = (row + col) % 2 === 0;
      const glyph = piece ? pieceGlyph[piece.color][piece.type] : '';
      const square = `${files[col]}${8 - row}`;
      const classes = `school-demo-cell ${light ? 'light' : 'dark'} ${piece?.color === 'w' ? 'white-demo' : 'black-demo'}${selected === square ? ' demo-selected' : ''}${targets.has(square) ? ' demo-legal-target' : ''}${interactive && nextMove?.from === square ? ' demo-next-origin' : ''}${interactive && nextMove?.to === square ? ' demo-next-dest' : ''}`;
      html += interactive
        ? `<button type="button" class="${classes}" data-demo-square="${square}" role="gridcell" aria-label="${square}${piece ? `, peça ${piece.type}` : ''}">${glyph}</button>`
        : `<span class="${classes}">${glyph}</span>`;
    }
    return html;
  }
  function portugueseSan(san) {
    return String(san || '').replace(/^(N|B|R|Q|K)/, letter => ({ N: 'C', B: 'B', R: 'T', Q: 'D', K: 'R' })[letter]);
  }
  function demoMoveLabel(san, ply) {
    return `${Math.floor(ply / 2) + 1}${ply % 2 ? '...' : '.'}${portugueseSan(san)}`;
  }
  function moveDescription(move) {
    if (!move) return 'A posição inicial está montada. O apresentador explica o plano antes de avançar as peças.';
    const names = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };
    const piece = names[move.piece] || 'peça';
    let sentence = `${piece[0].toLocaleUpperCase('pt-BR')}${piece.slice(1)}: ${move.from} para ${move.to}.`;
    if (move.captured) sentence += ' Houve uma captura; observe como ela altera o centro e as casas disponíveis.';
    else if (move.flags?.includes('k') || move.flags?.includes('q')) sentence += ' O roque protege o rei e desenvolve a torre.';
    else if (move.promotion) sentence += ' O peão chega ao fim e promove.';
    else sentence += ' A ideia é melhorar a posição e preparar os próximos lances.';
    if (move.san?.includes('+')) sentence += ' Este lance dá xeque.';
    if (move.san?.includes('#')) sentence += ' É xeque-mate.';
    return sentence;
  }
  function openSchoolDemo(presenter) {
    let opening = presenter === 'player' ? state.schoolOpening : presenter === 'witty'
      ? { name: 'Alien Gambit', type: 'Gambito fictício do clube · Defesa Caro-Kann', eco: '—', pgn: ALIEN_GAMBIT_PGN, fictional: true }
      : presenter === 'alexandra'
        ? { name: 'Gambito da Dama Aceito · Armadilha da ganância', type: 'Gambito · linha tática de ganho de material', eco: '', pgn: QUEEN_GAMBIT_TRAP_PGN }
        : { name: 'Gambito Muzio Duplo', type: 'Gambito do Rei Aceito · Duplo Muzio', eco: 'C37', pgn: DOUBLE_MUZIO_PGN };
    if (presenter === 'player' && opening && normalize(opening.name).includes('alien')) {
      opening = { ...opening, type: 'Gambito fictício do clube', eco: '—', pgn: ALIEN_GAMBIT_PGN, fictional: true };
    }
    if (!opening) { notify('Não foi possível carregar a linha de demonstração.'); state.index++; renderCurrent(); return; }
    const chess = new Chess();
    const moves = [];
    for (const token of pgnTokens(opening.pgn)) { try { moves.push(chess.move(token).san); } catch { break; } }
    if (!moves.length) { notify('A linha do catálogo não pôde ser demonstrada.'); state.index++; renderCurrent(); return; }
    const key = presenter === 'player' ? state.schoolPartner : presenter;
    const faceName = presenter === 'player' ? `Observando de longe: ${characters[key]?.name || 'sua dupla'}` : characters[key].name;
    schoolDemo = { presenter, faceKey: key, faceName, opening, moves, ply: 0, selectedSquare: null, feedback: '', stage: 'board', interactive: presenter === 'player' };
    if (presenter !== 'player') recordSchoolDemo(opening, presenter);
    state.files = [...new Set([...state.files, 'school-presentation', 'opening-log'])];
    addHistory('Apresentação escolar', `${faceName}: ${opening.name}`, 'school-presentation');
    renderSchoolDemo();
    persistAutosave();
  }
  function recordSchoolDemo(opening, presenter) {
    if (!state.presentedOpenings.some(item => normalize(item.name) === normalize(opening.name))) {
      state.presentedOpenings.push({ day: 4, ...opening, by: presenter });
    }
  }
  function renderSchoolDemo() {
    if (!schoolDemo) return;
    const { faceKey, faceName, opening, moves, ply } = schoolDemo;
    clearTimeout(schoolDemoTimer);
    if (schoolDemo.stage === 'whisper') {
      const levy = portraitPath('levy', 'thoughtful');
      openOverlay('Levy se aproxima', `<div class="school-demo-whisper"><img src="${esc(levy)}" alt="Levy cochichando"><div><p>Levy se aproxima bem baixinho, sem interromper a plateia.</p><p><b>“Você não fez ainda...”</b></p><button class="primary" data-action="school-demo-resume">Voltar ao tabuleiro</button></div></div>`, 'SÓ ENTRE VOCÊS');
      return;
    }
    const chess = new Chess();
    let lastMove = null;
    for (let i = 0; i < ply; i++) { try { lastMove = chess.move(moves[i]); } catch { break; } }
    const expressions = ply === moves.length && schoolDemo.interactive ? 'celebrate' : lastMove?.captured || lastMove?.san?.includes('+') ? 'surprised' : ply ? 'thoughtful' : 'smile';
    const face = portraitPath(faceKey, expressions);
    const reactions = ['Nossa! Que interessante!', 'Nossa! Eu não sabia!', 'Como ele viu isso?', 'Essa ideia faz sentido!', 'Que lance bonito!'];
    const reactionLine = [0, 1, 2].map(offset => reactions[(Math.max(0, ply - 1) + offset) % reactions.length]);
    const san = moves[ply - 1];
    const explain = ply ? `${demoMoveLabel(san, ply - 1)} · ${esc(moveDescription(lastMove))}` : `Posição inicial · ${esc(opening.type)}${opening.eco && opening.eco !== '—' ? ` · ECO ${esc(opening.eco)}` : ''}. A plateia acompanha cada peça.`;
    const expected = moves[ply];
    const expectedMove = expected ? chess.moves({ verbose: true }).find(move => move.san === expected) : null;
    const status = schoolDemo.interactive
      ? ply >= moves.length ? 'Sequência demonstrada. Clique em Pronto para encerrar.' : `Sua vez: ${demoMoveLabel(expected, ply)}${expectedMove ? ` · ${expectedMove.from} → ${expectedMove.to}` : ''}. Selecione a peça e a casa indicada.`
      : ply < moves.length ? `Próximo lance automático em 3 segundos · ${ply}/${moves.length}` : 'Linha concluída · avançando para a próxima apresentação em 3 segundos';
    const linePreview = schoolDemo.interactive
      ? `<div class="school-demo-line" aria-label="Linha completa da apresentação">${moves.map((move, index) => `<span class="${index < ply ? 'played' : index === ply ? 'up-next' : ''}">${demoMoveLabel(move, index)}</span>`).join('')}</div>`
      : '';
    const observer = schoolDemo.interactive
      ? `<aside class="school-demo-observer"><img src="${esc(face)}" alt="${esc(faceName)}"><b>${esc(characters[faceKey]?.name || 'Sua dupla')}</b><small>observando de longe</small></aside>`
      : `<div class="school-demo-presenter"><img class="school-demo-face" src="${esc(face)}" alt="${esc(faceName)} apresentando"><b>${esc(faceName)}</b><small>${esc(opening.type)}${opening.eco && opening.eco !== '—' ? ` · ECO ${esc(opening.eco)}` : ''}</small></div>`;
    const board = `<div class="school-demo-board${schoolDemo.interactive ? ' interactive-demo-board' : ''}" ${schoolDemo.interactive ? 'role="grid" aria-label="Tabuleiro interativo da apresentação"' : `role="img" aria-label="Tabuleiro da apresentação, lance ${ply} de ${moves.length}"`}>${demoBoardHTML(chess, schoolDemo.interactive, schoolDemo.selectedSquare, expectedMove)}</div>`;
    const feedback = schoolDemo.feedback ? `<p class="school-demo-feedback" role="status">${esc(schoolDemo.feedback)}</p>` : '';
    const controls = schoolDemo.interactive ? `<div class="school-demo-manual-controls"><p>${status}</p><small>Você move as peças brancas e pretas, uma de cada vez. O lance seguinte fica destacado; continue até o fim da linha antes de clicar em Pronto.</small>${feedback}<button class="primary" data-action="school-demo-ready">Pronto</button></div>` : `<div class="school-demo-auto"><span>${status}</span><div class="school-demo-timer"><i></i></div></div>`;
    const note = schoolDemo.interactive
      ? 'Você controla os lances dos dois lados para mostrar a linha correta; sua dupla acompanha à distância.'
      : opening.fictional ? 'Alien Gambit: sequência especial de Witty contra a Defesa Caro-Kann, sem classificação ECO oficial.' : 'Demonstração automática de uma sequência legal e conhecida.';
    openOverlay(`Apresentação · ${opening.name}`, `<div class="school-demo-wrap"><div class="school-demo">${observer}<div class="school-demo-position">${board}<p class="school-demo-comment">${explain}</p>${linePreview}</div><div class="school-demo-audience">${reactionLine.map(line => `<span>“${line}”</span>`).join('')}</div></div><p class="demo-line-note">${note}</p>${controls}</div>`, 'APRESENTAÇÃO DA ESCOLA');
    if (!schoolDemo.interactive) schoolDemoTimer = setTimeout(advanceSchoolDemo, 3000);
  }
  function clickSchoolDemoSquare(square) {
    if (!schoolDemo?.interactive || schoolDemo.stage !== 'board' || schoolDemo.ply >= schoolDemo.moves.length) return;
    const chess = new Chess();
    for (let i = 0; i < schoolDemo.ply; i++) chess.move(schoolDemo.moves[i]);
    const clickedPiece = chess.get(square);
    if (!schoolDemo.selectedSquare) {
      if (!clickedPiece || clickedPiece.color !== chess.turn()) {
        schoolDemo.feedback = 'Escolha a peça que faz o próximo lance da sequência.';
      } else {
        schoolDemo.selectedSquare = square;
        schoolDemo.feedback = '';
      }
      renderSchoolDemo(); return;
    }
    if (square === schoolDemo.selectedSquare) {
      schoolDemo.selectedSquare = null; schoolDemo.feedback = ''; renderSchoolDemo(); return;
    }
    if (clickedPiece?.color === chess.turn()) {
      schoolDemo.selectedSquare = square; schoolDemo.feedback = ''; renderSchoolDemo(); return;
    }
    const move = chess.moves({ square: schoolDemo.selectedSquare, verbose: true }).find(candidate => candidate.to === square);
    if (!move) {
      schoolDemo.selectedSquare = null;
      schoolDemo.feedback = 'Essa casa não é um destino legal para a peça selecionada.';
      renderSchoolDemo(); return;
    }
    const expected = schoolDemo.moves[schoolDemo.ply];
    if (move.san !== expected) {
      schoolDemo.selectedSquare = null;
      schoolDemo.feedback = `Para seguir a linha preparada, faça ${demoMoveLabel(expected, schoolDemo.ply)}.`;
      renderSchoolDemo(); return;
    }
    schoolDemo.ply++;
    schoolDemo.selectedSquare = null;
    schoolDemo.feedback = '';
    addHistory('Tabuleiro da apresentação', `Lance ${schoolDemo.ply}: ${portugueseSan(move.san)}`, 'school-demo-move');
    chirp('advance'); renderSchoolDemo(); persistAutosave();
  }
  function finishPlayerSchoolDemo() {
    if (!schoolDemo?.interactive) return;
    if (schoolDemo.ply < 2) {
      schoolDemo.stage = 'whisper';
      schoolDemo.selectedSquare = null;
      schoolDemo.feedback = '';
      renderSchoolDemo(); return;
    }
    if (schoolDemo.ply < schoolDemo.moves.length) {
      schoolDemo.feedback = `Ainda faltam ${schoolDemo.moves.length - schoolDemo.ply} lances da linha. Continue a demonstração antes de concluir.`;
      renderSchoolDemo(); return;
    }
    recordSchoolDemo(schoolDemo.opening, 'player');
    addHistory('Apresentação escolar', `Linha concluída: ${schoolDemo.opening.name}`, 'school-demo-finish');
    schoolDemo = null;
    closeOverlay(); state.index++; persistAutosave(); renderCurrent();
  }
  function resumePlayerSchoolDemo() {
    if (!schoolDemo?.interactive) return;
    schoolDemo.stage = 'board';
    schoolDemo.selectedSquare = null;
    schoolDemo.feedback = `Seu progresso continua salvo: ${schoolDemo.ply} de ${schoolDemo.moves.length} lances. Continue pela jogada destacada.`;
    renderSchoolDemo();
  }
  function advanceSchoolDemo() {
    if (!schoolDemo) return;
    if (schoolDemo.ply < schoolDemo.moves.length) {
      schoolDemo.ply++;
      const last = schoolDemo.moves[schoolDemo.ply - 1];
      addHistory('Tabuleiro demonstrativo', `Lance ${schoolDemo.ply}: ${last}`, 'school-demo-move');
      chirp('advance'); renderSchoolDemo(); persistAutosave();
    } else {
      addHistory('Apresentação escolar', `Linha concluída: ${schoolDemo.opening.name}`, 'school-demo-finish');
      schoolDemo = null;
      closeOverlay(); state.index++; persistAutosave(); renderCurrent();
    }
  }
  function portraitPath(actor, expression) {
    if (actor === 'player') return '';
    const list = portraits[actor];
    if (!list) return '';
    return list[expression] || list[characters[actor]?.first] || Object.values(list)[0] || '';
  }
  function renderSpeaker(actor, expression, mood, group = false, allowGone = false, far = false) {
    const resolved = actor === 'player' ? 'player' : actor;
    const character = characters[resolved];
    const speaker = resolved === 'narrator' ? 'Narrador' : resolved === 'player' ? state.playerName : character?.name || 'Narrador';
    els.speaker.textContent = speaker;
    els.mood.textContent = mood ? `· ${mood}` : '';
    els.spriteRow.innerHTML = '';
    els.spriteRow.classList.toggle('group', !!group);
    els.spriteRow.classList.toggle('far', !!far);
    if (character && resolved !== 'player') {
      state.lastNpcSpeaker = resolved;
      state.lastNpcExpression = expression || character.first;
    }
    if (group) {
      for (const key of ['levy', 'witty', 'hikaru', 'alexandra']) {
        if (state.flags[`${key}Gone`] && !allowGone) continue;
        const image = document.createElement('img');
        image.className = 'sprite group-sprite';
        image.src = portraitPath(key, 'smile');
        image.alt = `${characters[key].name} — sorrindo`;
        image.onerror = () => image.remove();
        els.spriteRow.append(image);
      }
      return;
    }
    if (state.currentScene === 'black') return;
    const portraitActor = resolved === 'player' ? state.lastNpcSpeaker : resolved;
    const portraitExpression = resolved === 'player' ? state.lastNpcExpression : expression || character?.first;
    if (!portraitActor || !characters[portraitActor]) return;
    if (state.flags[`${portraitActor}Gone`] && !allowGone) return;
    const image = document.createElement('img');
    image.className = 'sprite active';
    image.src = portraitPath(portraitActor, portraitExpression);
    image.alt = `${characters[portraitActor].name} — ${portraitExpression || 'sorrindo'}`;
    image.onerror = () => image.remove();
    els.spriteRow.append(image);
  }
  function addHistory(speaker, text, kind = 'line') {
    state.history.push({ speaker, text: textTemplate(text), kind, day: state.day, at: Date.now() });
    if (state.history.length > 800) state.history = state.history.slice(-800);
  }
  function lineEvent(event, eventKey, isPending = false) {
    const actor = event.speaker || 'narrator';
    const lineText = event.afterChoice && state.afterstoryReply ? state.afterstoryReply : event.text;
    const voice = event.forceRaw ? { text: textTemplate(lineText), expression: event.expression, mood: event.mood } : afterstoryVoice(textTemplate(lineText), actor);
    const text = voice.text;
    els.choices.classList.add('hidden');
    els.openingForm.classList.add('hidden');
    els.whisper.classList.add('hidden');
    renderSpeaker(actor, voice.expression || event.expression, voice.mood || event.mood, event.group, event.allowGone, event.far);
    showingPendingLine = isPending;
    els.text.style.opacity = '1';
    fullText = text;
    typingIndex = 0;
    isTyping = true;
    clearInterval(typingTimer);
    els.text.textContent = '';
    addHistory(els.speaker.textContent, text, event.kind || 'line');
    const speed = Math.max(2, Number(settings.textSpeed || 30));
    typingTimer = setInterval(() => {
      if (typeHeld) {
        typingIndex = fullText.length;
      } else {
        typingIndex = Math.min(fullText.length, typingIndex + 2);
      }
      els.text.textContent = fullText.slice(0, typingIndex);
      if (typingIndex >= fullText.length) {
        clearInterval(typingTimer);
        isTyping = false;
        if (isPending) state.pendingLine = null;
        if (event.afterChoice) state.afterstoryReply = '';
        if (event.whisper) showWhisper(event.whisper);
        if (skipSeen && state.seen.includes(eventKey)) setTimeout(advance, 40);
        else state.seen.push(eventKey);
        persistAutosave();
      }
    }, speed);
  }
  function showWhisper(message) {
    els.whisper.textContent = message;
    els.whisper.classList.remove('hidden');
  }
  function getScript() { return scripts[state.scriptId] || scripts.day1; }
  function updateProgress() {
    const script = getScript();
    els.progress.textContent = `${String(Math.min(state.index + 1, script.length)).padStart(2, '0')} / ${String(script.length).padStart(2, '0')}`;
  }
  function renderCurrent() {
    if (!els.game || els.game.classList.contains('hidden')) return;
    if (state.pendingLine) {
      const pending = state.pendingLine;
      if (getScript()[state.index]?.type === 'clear-static-board') renderIllustration(true, state.currentOpening?.pgn || '');
      lineEvent(pending, `${state.scriptId}:pending:${state.index}:${state.history.length}`, true);
      persistAutosave();
      return;
    }
    const script = getScript();
    if (state.index >= script.length) { finishChapter(); return; }
    const event = script[state.index];
    updateProgress();
    if (event.requires && !event.requires.every(key => state.flags[key] || state.clues.includes(key))) { state.index++; renderCurrent(); return; }
    if (event.unless && event.unless.some(key => state.flags[key] || state.clues.includes(key))) { state.index++; renderCurrent(); return; }
    if (event.type === 'scene') {
      changeScene(event.scene, event.chapter);
      if (event.day) state.day = event.day;
      if (event.blackout) {
        els.whisper.classList.add('hidden');
        setTimeout(() => { if (!els.game.classList.contains('hidden')) advance(); }, event.duration || 700);
      } else { state.index++; renderCurrent(); }
      persistAutosave();
      return;
    }
    if (event.type === 'fade') {
      state.index++;
      changeScene('black');
      setTimeout(renderCurrent, event.duration || 900);
      persistAutosave();
      return;
    }
    if (event.type === 'line') {
      if (event.requires && !event.requires.every(key => state.flags[key] || state.clues.includes(key))) { state.index++; renderCurrent(); return; }
      if (event.unless && event.unless.some(key => state.flags[key] || state.clues.includes(key))) { state.index++; renderCurrent(); return; }
      const key = `${state.scriptId}:${state.index}`;
      lineEvent(event, key);
      return;
    }
    if (event.type === 'disappear') {
      state.flags[`${event.person}Gone`] = true;
      if (event.person === 'witty') {
        state.clues = [...new Set([...state.clues, 'witty-card', 'morning-route'])];
        state.files = [...new Set([...state.files, 'witty-card', 'morning-route'])];
      }
      if (event.person === 'alexandra') state.files = [...new Set([...state.files, 'alexandra-note'])];
      state.corruption = Math.min(100, state.corruption + 10);
      state.index++; persistAutosave(); renderCurrent(); return;
    }
    if (event.type === 'chosen-disappears') {
      const key = state.lastOpponent;
      if (state.day >= 4 && state.day <= 6 && ['witty', 'hikaru', 'alexandra'].includes(key) && !state.flags[`${key}Gone`]) {
        state.flags[`${key}Gone`] = true;
        const clue = `${key}-erasure`;
        state.clues = [...new Set([...state.clues, clue])];
        const proofFiles = key === 'witty' ? ['witty-card', 'morning-route'] : key === 'hikaru' ? ['hikaru-pgn'] : ['alexandra-note'];
        state.files = [...new Set([...state.files, clue, ...proofFiles])];
        state.corruption = Math.min(100, state.corruption + 15);
      }
      state.index++; persistAutosave(); renderCurrent(); return;
    }
    if (event.type === 'denial') {
      const witness = ['witty', 'hikaru', 'alexandra'].find(key => !state.flags[`${key}Gone`]);
      if (witness) {
        const denials = {
          witty: 'Você está falando de alguém que não veio hoje. Eu não lembro dessa partida, mas posso ficar aqui enquanto você confere o registro.',
          hikaru: 'Eu não conheço esse nome. Você quer mesmo usar uma desculpa para não jogar revanche?',
          alexandra: 'Não havia mais ninguém naquela cadeira. Mas eu acredito que você viu algo; vamos conferir os arquivos antes de concluir.'
        };
        lineEvent({ type: 'line', speaker: witness, expression: 'thoughtful', mood: 'confuso', text: denials[witness] }, `${state.scriptId}:${state.index}:denial`);
      } else {
        lineEvent({ type: 'line', speaker: 'narrator', text: 'Não há mais ninguém na sala que possa confirmar sua lembrança.' }, `${state.scriptId}:${state.index}:denial`);
      }
      return;
    }
    if (event.type === 'choice') { showChoiceEvent(event); return; }
    if (event.type === 'after-chat') { showChoiceEvent({ ...event, ephemeral: false }); return; }
    if (event.type === 'school-demo') { openSchoolDemo(event.presenter); return; }
    if (event.type === 'register-opening') {
      if (!state.presentedOpenings.some(item => normalize(item.name) === normalize(event.opening.name))) {
        state.presentedOpenings.push({ day: state.day, ...event.opening });
        state.files = [...new Set([...state.files, 'opening-log'])];
        if (event.opening.by === 'witty') state.files = [...new Set([...state.files, 'witty-card'])];
      }
      state.index++; persistAutosave(); renderCurrent(); return;
    }
    if (event.type === 'openings') { showOpeningEvent(event); return; }
    if (event.type === 'static-board') {
      renderIllustration(true, event.pgn ?? state.currentOpening?.pgn ?? ''); state.index++; renderCurrent(); return;
    }
    if (event.type === 'clear-static-board') {
      renderIllustration(false); state.index++; renderCurrent(); return;
    }
    if (event.type === 'daily-match') { showDailyMatchEvent(); return; }
    if (event.type === 'hikaru-challenge') { showHikaruEvent(); return; }
    if (event.type === 'archive-core') { state.files = [...new Set([...state.files, 'levy-note'])]; state.flags.openedCore = true; state.index++; renderCurrent(); return; }
    if (event.type === 'ending-choice') { showEndingChoice(); return; }
    if (event.type === 'ending') { showEnding(event.id); return; }
    if (event.type === 'afterstory-death') { showEnding('afterstory-death'); return; }
    state.index++; renderCurrent();
  }
  function advance() {
    if (els.overlay && !els.overlay.classList.contains('hidden')) return;
    if (isTyping) {
      typingIndex = fullText.length;
      els.text.textContent = fullText;
      clearInterval(typingTimer);
      isTyping = false;
      if (showingPendingLine) state.pendingLine = null;
      if (getScript()[state.index]?.afterChoice) state.afterstoryReply = '';
      persistAutosave();
      return;
    }
    if (!els.choices.classList.contains('hidden') || !els.openingForm.classList.contains('hidden')) return;
    chirp('advance');
    if (showingPendingLine) {
      showingPendingLine = false;
      els.whisper.classList.add('hidden');
      persistAutosave();
      renderCurrent();
      return;
    }
    state.index++;
    els.whisper.classList.add('hidden');
    persistAutosave();
    renderCurrent();
  }
  function applyEffects(effects = {}) {
    for (const [key, amount] of Object.entries(effects.relationships || {})) {
      state.relationships[key] = Math.max(-5, Math.min(12, (state.relationships[key] || 0) + amount));
    }
    for (const clue of effects.clues || []) {
      if (!state.clues.includes(clue)) state.clues.push(clue);
      if (!state.files.includes(clue)) state.files.push(clue);
    }
    for (const file of effects.files || []) if (!state.files.includes(file)) state.files.push(file);
    if (effects.flags) Object.assign(state.flags, effects.flags);
    if (effects.corruption) state.corruption = Math.min(100, state.corruption + effects.corruption);
    if (effects.day) state.day = effects.day;
    if (effects.schoolPartner) state.schoolPartner = effects.schoolPartner;
    if (state.schoolPartner && Number.isFinite(Number(effects.partnerRelationship))) {
      const partnerKey = state.schoolPartner;
      state.relationships[partnerKey] = Math.max(-5, Math.min(12, (state.relationships[partnerKey] || 0) + Number(effects.partnerRelationship)));
    }
    if (Number.isFinite(Number(effects.affection))) state.affection = Math.max(-1, Math.min(100, (Number(state.affection) || 0) + Number(effects.affection)));
    updateAffectionUI();
  }
  function baseOpeningIndex() { return Array.isArray(window.GOTHAM_OPENINGS) ? window.GOTHAM_OPENINGS : []; }
  const aliases = [
    ['alien gambit', 'alien gambit'], ['gambito alien', 'alien gambit'], ['gambito do alien', 'alien gambit'],
    ['caro kann', 'caro kann defense'], ['defesa caro kann', 'caro kann defense'], ['siciliana', 'sicilian defense'], ['defesa siciliana', 'sicilian defense'],
    ['francesa', 'french defense'], ['defesa francesa', 'french defense'], ['pirc', 'pirc defense'], ['defesa pirc', 'pirc defense'],
    ['escandinava', 'scandinavian defense'], ['defesa escandinava', 'scandinavian defense'], ['alequim', "alekhine's defense"], ['defesa alekhine', "alekhine's defense"],
    ['india do rei', "king's indian defense"], ['defesa india do rei', "king's indian defense"], ['gambito da dama', "queen's gambit"],
    ['gambito da dama recusado', "queen's gambit declined"], ['gambito da dama aceito', "queen's gambit accepted"],
    ['ruy lopez', 'ruy lopez'], ['espanhola', 'ruy lopez'], ['italiana', 'italian game'], ['abertura italiana', 'italian game'],
    ['inglesa', 'english opening'], ['reti', 'reti opening'], ['gambito do rei', "king's gambit"], ['gambito evans', 'evans gambit'],
    ['budapeste', 'budapest defense'], ['gambito benko', 'benko gambit'], ['gambito smith morra', 'smith morra gambit'],
    ['viena', 'vienna game'], ['sistema london', 'london system'], ['london', 'london system'], ['catalã', 'catalan opening'],
    ['nimzo indiana', 'nimzo indian defense'], ['defesa nimzo indiana', 'nimzo indian defense'], ['defesa eslava', 'slav defense'],
    ['holandesa', 'dutch defense'], ['grunfeld', 'grunfeld defense'], ['defesa grunfeld', 'grunfeld defense'],
    ['moderna', 'modern defense'], ['petrov', "petrov's defense"], ['escocesa', 'scotch game'], ['quatro cavalos', 'four knights game'],
    ['bird', "bird's opening"], ['sistema stonewall', 'stonewall attack'], ['ataque torre', 'torre attack']
  ];
  function lookupOpening(query) {
    const q = normalize(query);
    if (!q) return null;
    if (q.includes('alien')) return { eco: '—', name: 'Alien Gambit', type: 'Gambito fictício do clube', pgn: ALIEN_GAMBIT_PGN, fictional: true };
    const data = baseOpeningIndex();
    const alias = aliases.find(([a]) => normalize(a) === q || (q.length > 4 && normalize(a).includes(q)));
    const target = alias ? normalize(alias[1]) : q;
    const exact = data.find(item => normalize(item.name) === target);
    if (exact) return { ...exact, fictional: false };
    const starts = data.find(item => normalize(item.name).startsWith(target));
    if (starts) return { ...starts, fictional: false };
    const contains = data.find(item => normalize(item.name).includes(target));
    return contains ? { ...contains, fictional: false } : null;
  }
  function displayOpeningCard(opening) {
    state.currentOpening = opening;
    if (state.day === 3 && state.flags.prepSchoolPresentation) state.schoolOpening = { ...opening };
    renderIllustration(true, opening.pgn || '');
    const norm = normalize(opening.name);
    const sharedEntry = state.presentedOpenings.find(item => item.day === state.day && item.by && item.by !== 'player' && normalize(item.name) === norm && !state.flags[`${item.by}Gone`]);
    const shared = sharedEntry?.by || null;
    const reactions = {
      witty: ['Eu sabia que você ia gostar dessa! Agora somos cúmplices de um gambito com nome de invasão espacial.', 'Parabéns! Eu esperava isso de você. Só não conte ao Levy que eu chamei de perfeito antes dele terminar a análise.'],
      levy: ['Ah, legal! Achei muito interessante a sua escolha. Vamos olhar a ideia por trás dos lances.', 'Boa escolha. A posição parece simples até alguém perguntar por que o cavalo foi parar ali.'],
      hikaru: ['Hum... legal. Quero ver se você sabe onde essa linha fica perigosa.', 'É uma escolha respeitável. Agora a parte divertida: encontrar a novidade.'],
      alexandra: ['Olha só, escolhemos a mesma família! Vamos mostrar como a posição muda quando você entende o plano.', 'Adorei. Essa abertura sempre rende uma conversa melhor do que “foi o que apareceu no livro”.']
    };
    const char = shared ? characters[shared] : null;
    const reply = shared ? reactions[shared][(state.day + state.presentedOpenings.length) % reactions[shared].length] :
      (opening.fictional ? 'O nome é nosso; a classificação também precisa ser honesta. O Alien Gambit é uma invenção do Witty, não uma abertura oficial.' : `O catálogo registra isso como ${opening.type.toLocaleLowerCase('pt-BR')}${opening.eco && opening.eco !== '—' ? `, ECO ${opening.eco}` : ''}. Um nome reconhecido não decide a partida por você.`);
    const speaker = shared || 'levy';
    const expression = speaker === 'witty' ? 'warm' : speaker === 'hikaru' ? 'focused' : speaker === 'alexandra' ? 'confident' : 'smile';
    state.presentedOpenings.push({ day: state.day, name: opening.name, eco: opening.eco, type: opening.type, by: 'player', with: shared || '' });
    if (shared) state.relationships[shared] = (state.relationships[shared] || 0) + 1;
    if (opening.fictional) {
      state.clues = [...new Set([...state.clues, 'witty-card'])];
      state.files = [...new Set([...state.files, 'witty-card'])];
    }
    state.files = [...new Set([...state.files, 'opening-log'])];
    state.pendingLine = { speaker, expression, mood: shared ? 'apresentação conjunta' : 'curioso', text: reply };
    state.index++;
    els.openingForm.classList.add('hidden');
    els.openingError.classList.add('hidden');
    persistAutosave();
    renderCurrent();
  }
  function notebookEntryMarkup(entry, draft = false) {
    const authorKey = ['witty', 'hikaru', 'alexandra', 'levy'].includes(entry.by) ? entry.by : 'player';
    const author = authorKey === 'player' ? state.playerName : characters[authorKey].name;
    return `<li class="notebook-entry handwriting-${authorKey}${draft ? ' notebook-draft' : ''}"><small>${draft ? 'Anotando agora' : `Dia ${Number(entry.day) || 1}`} · ${esc(author)}</small><span>${esc(entry.name)}</span>${entry.type ? `<em>${esc(entry.type)}</em>` : ''}</li>`;
  }
  function renderNotebookPage(entries = state.presentedOpenings, draft = '') {
    const rows = (entries || []).map(entry => notebookEntryMarkup(entry)).join('');
    const draftRow = String(draft || '').trim()
      ? notebookEntryMarkup({ day: state.day, name: String(draft).trim(), type: 'rascunho', by: 'player' }, true)
      : '';
    const empty = rows || draftRow ? '' : '<li class="notebook-empty">As primeiras anotações ainda serão feitas…</li>';
    return `<div class="notebook-page"><img src="assets/ui/presentation-notebook.webp" alt="Caderno aberto, sem alterações"><ol class="notebook-ink-area">${rows}${draftRow}${empty}</ol></div>`;
  }
  function renderLiveNotebookPreview(draft = '') {
    if (!els.notebookPreview) return;
    const today = state.presentedOpenings.filter(entry => Number(entry.day) === Number(state.day));
    els.notebookPreview.innerHTML = `<strong class="notebook-day-label">DIA ${Number(state.day) || 1} · PÁGINA DO CLUBE</strong>${renderNotebookPage(today, draft)}`;
  }
  function recordDailyClubNotes() {
    const topicsByDay = {
      2: { levy: 'Caro-Kann Defense', witty: 'Alien Gambit', hikaru: 'Sicilian Defense: Najdorf Variation', alexandra: 'Italian Game: Evans Gambit' },
      3: { levy: 'French Defense', witty: 'Vienna Game', hikaru: 'Ruy Lopez', alexandra: "Queen's Gambit Accepted" },
      5: { levy: 'Nimzo-Indian Defense', witty: "King's Gambit", hikaru: 'Scotch Game', alexandra: 'London System' },
      6: { levy: 'Slav Defense', witty: 'Dutch Defense', hikaru: "Petrov's Defense", alexandra: 'English Opening' },
      7: { levy: 'Catalan Opening', witty: "King's Indian Defense", hikaru: 'Pirc Defense', alexandra: 'Scandinavian Defense' }
    };
    const topics = topicsByDay[Number(state.day)];
    if (!topics) return;
    let changed = false;
    for (const [author, query] of Object.entries(topics)) {
      if (author !== 'levy' && state.flags[`${author}Gone`]) continue;
      if (state.presentedOpenings.some(item => Number(item.day) === Number(state.day) && item.by === author)) continue;
      const opening = lookupOpening(query);
      if (!opening || state.presentedOpenings.some(item => item.by === author && normalize(item.name) === normalize(opening.name))) continue;
      state.presentedOpenings.push({ day: Number(state.day), ...opening, by: author });
      changed = true;
    }
    if (changed) {
      state.files = [...new Set([...state.files, 'opening-log'])];
      persistAutosave();
    }
  }
  function notebookDays() {
    return [...new Set(state.presentedOpenings.map(item => Number(item.day)).filter(day => Number.isFinite(day) && day > 0))].sort((a, b) => a - b);
  }
  function openNotebookArchive(day = state.day) {
    const days = notebookDays();
    if (!days.length) { notify('O caderno ainda não tem páginas.'); return; }
    const requested = Number(day) || days[days.length - 1];
    notebookArchiveDay = days.includes(requested) ? requested : [...days].reverse().find(value => value <= requested) || days[0];
    const pageIndex = days.indexOf(notebookArchiveDay);
    const entries = state.presentedOpenings.filter(item => Number(item.day) === notebookArchiveDay);
    const nav = `<nav class="notebook-page-nav" aria-label="Páginas do caderno"><button data-action="notebook-prev" ${pageIndex <= 0 ? 'disabled' : ''}>← Dia anterior</button><strong>DIA ${notebookArchiveDay} <small>PÁGINA ${pageIndex + 1} DE ${days.length}</small></strong><button data-action="notebook-next" ${pageIndex >= days.length - 1 ? 'disabled' : ''}>Próximo dia →</button></nav>`;
    const content = `<p>As anotações de cada dia ficam em uma página própria. Os temas dos integrantes aparecem com estilos de escrita diferentes; nomes apagados permanecem apenas como registros do dia em que foram anotados.</p>${nav}${renderNotebookPage(entries)}`;
    openOverlay('Caderno de aberturas', content, 'CADERNO DO CLUBE');
  }
  function showOpeningEvent() {
    recordDailyClubNotes();
    renderIllustration(true);
    els.choices.classList.add('hidden');
    els.openingForm.classList.remove('hidden');
    els.openingError.classList.add('hidden');
    els.openingInput.value = '';
    renderLiveNotebookPreview('');
    els.openingInput.focus();
    const schoolTopic = state.day === 3 && state.flags.prepSchoolPresentation;
    const openingLabel = els.openingForm.querySelector('label');
    if (openingLabel) openingLabel.textContent = schoolTopic ? 'Qual gambito ou defesa você vai apresentar?' : 'Qual abertura você preparou?';
    els.openingInput.placeholder = schoolTopic ? 'Ex.: Gambito do Rei, Defesa Siciliana…' : 'Ex.: Defesa Caro-Kann, Gambito da Dama…';
    fullText = schoolTopic
      ? 'Levy abre o caderno enviado para a preparação. “Escreva um gambito ou uma defesa válida que você quer apresentar amanhã. O tabuleiro aqui é só uma ilustração do estudo.”'
      : 'Levy empurra o tabuleiro de demonstração para o centro da mesa. “Aqui ele fica parado: é uma ilustração do estudo, não uma partida. Escreva o nome da abertura, defesa, variante ou gambito que você preparou.”';
    els.text.textContent = fullText;
    renderSpeaker('levy', 'smile', 'explicando');
    addHistory('Levy Rozman', fullText, 'opening-prompt');
    persistAutosave();
  }
  function submitOpening() {
    const query = els.openingInput.value.trim();
    const found = lookupOpening(query);
    if (!found) { els.openingError.textContent = 'Por favor, digite uma abertura, defesa ou gambito válido.'; els.openingError.classList.remove('hidden'); chirp('click'); return; }
    if (state.day === 3 && state.flags.prepSchoolPresentation) {
      const type = normalize(found.type);
      if (!type.includes('gambit') && !type.includes('defense')) {
        els.openingError.textContent = 'Para a apresentação escolar, digite um gambito ou uma defesa válida.';
        els.openingError.classList.remove('hidden'); chirp('click'); return;
      }
    }
    if (state.presentedOpenings.some(item => item.by === 'player' && normalize(item.name) === normalize(found.name))) {
      els.openingError.textContent = `Você já apresentou ${found.name}. Escolha outra abertura, defesa ou gambito.`;
      els.openingError.classList.remove('hidden'); chirp('click'); return;
    }
    state.currentOpening = found;
    displayOpeningCard(found);
  }

  let scripts = {};
  let choiceOverride = null;
  const afterTopics = [
    { q: 'Você sente falta do Witty? Ele significava bastante para você?', labels: ['Sim, sinto falta dele.', 'Não.', 'Talvez.', '...', 'MUITO EU TE ODEIO.'], replies: ['Que peninha. Eu sei que ele era seu melhor amigo, e eu tirei essa escolha de você.', 'Então você não era tão próximo quanto eu imaginei. Ainda assim, não cabia a mim decidir por você.', 'Isso não me convence. Talvez a saudade não tenha uma resposta simples.', 'O silêncio também é uma resposta. Não vou preencher por você.', 'Eu entendo a raiva. Não vou pedir que você a esconda para me poupar.'], delta: [3, 0, 1, 0, -16] },
    { q: 'Você ainda se lembra do caminho que fazia com Witty pela manhã?', labels: ['Lembro de cada esquina.', 'Não quero pensar nisso.', 'Só de alguns detalhes.', 'Fico em silêncio.', 'A culpa é sua.'], replies: ['Aquela rotina era de vocês. Eu não devia tê-la apagado.', 'Tudo bem. Não vou transformar a lembrança em obrigação.', 'Um detalhe já pode guardar muita coisa. A janela da esquina, talvez?', 'Vou deixar o espaço quieto, sem fingir que sei o que ele significa.', 'É minha responsabilidade. Você não precisa suavizar isso.'], delta: [2, -1, 1, 0, -12] },
    { q: 'Qual lembrança do primeiro dia no clube parece mais nítida?', labels: ['A apresentação de todos.', 'A piada do Witty.', 'O jeito do Hikaru.', 'A conversa com Alexandra.', 'Nada disso importa.'], replies: ['Vocês chegaram sem saber como seria. Eu devia ter protegido aquele começo.', 'Ele fazia uma sala inteira rir sem pedir licença. Ainda consigo ouvir a pausa antes do trocadilho.', 'Hikaru sempre transformava um desafio em convite. Eu apaguei até isso.', 'Alexandra percebia quando alguém precisava de espaço. Eu deveria ter aprendido com ela.', 'Entendo que agora pareça distante. Não vou dizer que deveria importar.'], delta: [2, 3, 2, 2, -4] },
    { q: 'Você acha que os arquivos guardam uma lembrança verdadeira?', labels: ['Às vezes, sim.', 'Não, podem mentir.', 'Depende de quem os escreveu.', 'Ainda estou decidindo.', 'Você os corrompeu.'], replies: ['Uma cópia pode ajudar, mas não substitui quem viveu aquilo.', 'Você tem razão em desconfiar. Eu alterei arquivos que pareciam confiáveis.', 'Eu os escrevi e os mudei. A autoria não torna nada mais seguro.', 'Não precisa concluir agora. Eu posso responder às perguntas que fizer.', 'Sim. E eu não devia ter colocado você na posição de provar o óbvio.'], delta: [1, 0, 2, 1, -10] },
    { q: 'Você se sentia em casa na sala do clube?', labels: ['Sim, era confortável.', 'Só quando Witty estava lá.', 'Às vezes.', 'Não muito.', 'Agora não.'], replies: ['Eu gostava de pensar que o clube acolhia todo mundo. Espero que tenha sido verdade por algum tempo.', 'Isso faz sentido. A presença dele mudava o ambiente.', 'Um lugar pode ser bom em um dia e estranho no seguinte.', 'Eu devia ter perguntado como você se sentia antes de decidir o que a sala significava.', 'Não vou chamar esse espaço de seu se ele não parece seguro.'], delta: [2, 3, 1, -1, -3] },
    { q: 'O que você sente ao olhar para a cadeira vazia do Witty?', labels: ['Saudade.', 'Raiva.', 'Não sei.', 'Nada.', 'Quero quebrar tudo.'], replies: ['Eu não vou chamar isso de exagero. A cadeira está vazia porque eu fiz isso.', 'A raiva tem motivo. Não tentei imaginar como seria assistir a isso de fora.', 'Não saber também é honesto. Posso esperar enquanto você entende.', 'Talvez você esteja se protegendo. Não vou exigir uma reação.', 'Não vou impedir que diga isso. Fui eu que deixei a sala assim.'], delta: [2, -2, 1, 0, -12] },
    { q: 'Você acha que eu devia ter contado a verdade antes?', labels: ['Sim, desde o começo.', 'Sim, mas ainda dá para conversar.', 'Talvez.', 'Não muda nada agora.', 'Não me peça perdão.'], replies: ['Devia. Cada minuto de silêncio tornou mais difícil confiar em mim.', 'Obrigado por não transformar uma resposta em absolvição.', 'Eu entendo. Ainda assim, devia ter contado.', 'Você tem razão: admitir isso não desfaz o que aconteceu.', 'Não vou pedir. A decisão é sua, inclusive se nunca quiser perdoar.'], delta: [1, 3, 0, -1, -8] },
    { q: 'Você acredita que eu gostava de organizar o clube antes de tudo mudar?', labels: ['Acredito.', 'Não sei mais.', 'Acho que sim, mas isso não desculpa nada.', 'Não.', 'Você sempre quis controlar tudo.'], replies: ['Eu gostava de ver as pessoas aprendendo juntas. Depois confundi organização com controle.', 'Faz sentido que minha versão antiga pareça duvidosa agora.', 'Essa distinção importa. Uma intenção boa não apaga o dano.', 'Não vou tentar vencer uma discussão sobre quem eu era.', 'Talvez eu não tenha percebido quando uma coisa virou a outra. Isso continua sendo minha responsabilidade.'], delta: [3, 0, 2, -2, -8] },
    { q: 'Qual registro você salvaria se só pudesse escolher um?', labels: ['Uma conversa.', 'Uma partida.', 'Uma fotografia.', 'A lista original.', 'Nenhum.'], replies: ['Uma conversa guarda pausas que um arquivo não sabe medir.', 'Os lances mostram decisões, mas eu devia ter preservado quem os fez.', 'Uma imagem não explica uma história, mas mostra que alguém esteve ali.', 'A lista prova quem eu tentei apagar. Eu entendo sua escolha.', 'Talvez nada pareça suficiente agora. Não vou insistir.'], delta: [2, 1, 2, 3, -2] },
    { q: 'Você sente que ainda pode escolher o que acontece nesta conversa?', labels: ['Sim.', 'Não completamente.', 'Quero poder parar quando quiser.', 'Estou observando você.', 'Não confio em você.'], replies: ['Então vou continuar respeitando cada resposta, mesmo quando ela não for a que eu espero.', 'Essa dúvida é justa. Você pode encerrar quando quiser.', 'Pode. Seu limite não precisa de justificativa.', 'Eu mereci essa cautela. Não vou tentar apressá-la.', 'Não vou pedir confiança como prova de afeto.'], delta: [3, 0, 2, -1, -5] },
    { q: 'O que mais te incomodou no meu jeito de conduzir a história?', labels: ['Você escondia as coisas.', 'Você decidiu por todos.', 'Você mudou os arquivos.', 'Você parecia simpático.', 'Tudo.'], replies: ['Eu escondi a verdade para manter o controle. Não há como defender isso.', 'Eu tirei escolhas de pessoas que deveriam poder falar por si.', 'Eu mudei registros e depois agi como se fossem confiáveis.', 'Eu usei a simpatia para tornar mais fácil não questionar as minhas decisões.', 'Eu vou ouvir sem escolher qual parte é mais conveniente para mim.'], delta: [0, -1, -1, -2, -8] },
    { q: 'Você acha que o clube ainda existe, mesmo vazio?', labels: ['Existe nas lembranças.', 'Só como arquivo.', 'Não sei.', 'Não como antes.', 'Acabou.'], replies: ['Eu gostaria de conseguir guardar isso sem dizer que pertence a mim.', 'Um arquivo pode provar algo; não consegue abrir a porta sozinho.', 'Tudo bem não saber. Eu também não tenho uma resposta pronta.', 'Não como antes. Eu não devia tentar chamar isso de normal.', 'Talvez tenha acabado. Eu não vou usar a palavra “clube” para pedir que fique.'], delta: [2, 0, 1, 0, -3] },
    { q: 'Você quer ouvir por que eu esperei você chegar?', labels: ['Quero ouvir.', 'Só se for a verdade.', 'Talvez depois.', 'Não.', 'Não quero ouvir suas desculpas.'], replies: ['Eu esperei porque queria alguém que ainda pudesse me responder. Isso não justificava prender ninguém.', 'Vou contar sem esconder a parte que me faz parecer pior.', 'Tudo bem. Podemos falar de outra coisa ou ficar quietos.', 'Entendi. Não vou transformar sua recusa em mais uma pergunta.', 'Você não precisa ouvir uma desculpa. Posso assumir o que fiz.'], delta: [2, 2, 0, 0, -4] },
    { q: 'Quando você pensa na Alexandra, de que se lembra?', labels: ['Da confiança dela.', 'Das piadas espontâneas.', 'De como ela observava o tabuleiro.', 'Não quero lembrar.', 'Você apagou ela também.'], replies: ['Ela sabia acolher sem falar por ninguém. Eu devia ter feito o mesmo.', 'Ela tinha um jeito de aliviar a tensão sem fingir que nada estava acontecendo.', 'Ela via planos que o resto da sala ainda não tinha percebido.', 'Entendo. Não vou te pedir para reviver isso agora.', 'Sim. Eu apaguei Alexandra e depois esperei que você aceitasse o vazio.'], delta: [2, 2, 2, -1, -8] },
    { q: 'E o Hikaru: você sentia que podia competir com ele?', labels: ['Sim, era divertido.', 'Ele me deixava nervoso.', 'Eu gostava das provocações.', 'Não muito.', 'Não importa mais.'], replies: ['Ele sabia provocar sem esconder que gostava do desafio.', 'Ele podia ocupar a sala toda quando o relógio começava.', 'A competição era parte da amizade do clube, não uma razão para apagá-lo.', 'Não precisava competir para fazer parte do grupo.', 'Entendo. Eu não vou transformar uma lembrança em obrigação.'], delta: [2, 1, 2, 1, -2] },
    { q: 'Você ainda guarda alguma piada do Witty?', labels: ['A do cavalo na mochila.', 'Tenho outra favorita.', 'Não lembro as palavras.', 'Não quero contar.', 'Não tem graça agora.'], replies: ['O cavalo era pequeno demais para contar como bagagem. Eu devia ter guardado a piada com ele.', 'Se quiser contar, vou ouvir até o fim, sem corrigir a versão.', 'Às vezes a sensação da piada fica quando as palavras somem.', 'Tudo bem. A história é sua para compartilhar ou guardar.', 'Não tem. Eu não devia usar humor para diminuir a falta dele.'], delta: [3, 2, 1, 0, -3] },
    { q: 'Você acredita que eu poderia mudar depois do que fiz?', labels: ['Talvez, se eu vir ações.', 'Não agora.', 'Não sei.', 'Não é minha responsabilidade.', 'Não.'], replies: ['É justo exigir ações e não promessas.', 'Eu entendo. O tempo não cria confiança sozinho.', 'Eu também não sei o que seria suficiente.', 'Você não precisa cuidar de mim nem me consertar.', 'Não vou discutir com seu limite.'], delta: [3, 0, 1, 2, -3] },
    { q: 'Você sente falta das conversas comuns do clube?', labels: ['Sim, até das interrupções.', 'Sinto falta de algumas.', 'Mais do que esperava.', 'Não.', 'Queria voltar ao primeiro dia.'], replies: ['Até as interrupções faziam parte de todo mundo estar junto.', 'Algumas coisas podem ser lembradas sem que você precise gostar do que veio depois.', 'A rotina só parece pequena até desaparecer.', 'Tudo bem. Não vou colocar palavras na sua boca.', 'Eu também queria ter parado antes de mudar o que não me pertencia.'], delta: [2, 1, 3, 0, 2] },
    { q: 'Qual foi o instante em que você percebeu que eu estava escondendo alguma coisa?', labels: ['Quando as falas mudaram.', 'Quando os arquivos apareceram.', 'Quando alguém sumiu.', 'Só agora.', 'Eu desconfiei desde o começo.'], replies: ['Eu alterei as palavras primeiro, pensando que ninguém notaria. Você notou antes de eu admitir.', 'Os arquivos eram pistas que eu devia ter explicado, não armadilhas para você decifrar.', 'Quando alguém desapareceu, eu já tinha passado de qualquer limite aceitável.', 'Eu consegui adiar essa conversa, mas não desfazer o que fiz.', 'Você não estava imaginando coisas. Eu devia ter respondido quando perguntou.'], delta: [1, 2, 0, 1, 2] },
    { q: 'O que você gostaria que eu tivesse feito quando Witty desapareceu?', labels: ['Contado a verdade na hora.', 'Tentado impedir que ele sumisse.', 'Deixado que ele escolhesse.', 'Não sei.', 'Nada do que você fizesse teria sido suficiente.'], replies: ['Eu devia ter contado e parado de manipular a história. Em vez disso, tentei escrever por cima da falta.', 'Eu devia ter interrompido a corrupção antes de chegar àquela escolha.', 'Sim. A vontade dele nunca deveria ter sido minha para substituir.', 'Não precisa encontrar uma resposta perfeita para uma situação que eu criei.', 'Você pode ter razão. Eu não vou transformar arrependimento numa promessa de conserto.'], delta: [2, 2, 3, 1, -2] },
    { q: 'Você acredita que Alexandra percebeu o que eu estava fazendo?', labels: ['Acho que sim.', 'Ela percebeu antes de todos.', 'Não sei.', 'Ela tentou avisar.', 'Não quero falar por ela.'], replies: ['Ela fazia perguntas cuidadosas. Eu devia ter escutado em vez de tentar conduzir a conversa.', 'Ela notava quando a sala mudava. Eu interpretei isso como um problema para esconder.', 'Não vou inventar uma certeza em nome dela.', 'Se houve um aviso, eu devia tê-lo tratado como um pedido para parar.', 'Você está certo. Eu não devo completar a história dela sem que ela possa falar.'], delta: [1, 2, 1, 2, 3] },
    { q: 'O que você acha que Hikaru teria dito se soubesse que eu preparava tudo?', labels: ['Teria me desafiado.', 'Teria perguntado por quê.', 'Teria ficado bravo.', 'Não sei.', 'Ele merecia decidir por si.'], replies: ['Provavelmente teria me chamado para uma partida e exigido uma resposta direta.', 'Ele faria a pergunta que eu estava evitando responder.', 'A raiva dele seria justa. Eu não deveria falar como se conhecesse a reação exata.', 'Tudo bem não saber. Eu não vou fingir que consigo falar por ele.', 'Sim. Eu tirei dele a possibilidade de responder; isso não pode ser substituído por uma hipótese.'], delta: [2, 2, 1, 1, 3] },
    { q: 'Por que você escolheu me esperar em vez de conversar com eles?', labels: ['Você achou que eu acreditaria em você.', 'Você queria alguém que não pudesse desaparecer.', 'Você queria controlar uma pessoa só.', 'Não sei.', 'Não quero ser sua resposta para a solidão.'], replies: ['Eu achei que simpatia bastaria para você confiar. Isso foi injusto e calculado.', 'Eu estava com medo de ficar sozinho, mas transformei esse medo numa decisão sobre os outros.', 'Eu tentei controlar as condições da conversa. Não quero chamar isso de cuidado.', 'Eu preciso pensar nisso sem pedir que você resolva por mim.', 'Você não tem essa responsabilidade. Eu devia ter entendido antes de esperar por você.'], delta: [0, 1, -2, 1, 3] },
    { q: 'Se os arquivos pudessem responder, qual pergunta você faria primeiro?', labels: ['Vocês estão bem?', 'Vocês queriam voltar?', 'O que aconteceu de verdade?', 'Não faria uma pergunta.', 'Eu pediria que deixassem escolher.'], replies: ['É uma pergunta que eu devia ter feito antes de tratar os arquivos como peças.', 'Eu não sei o que eles responderiam, e não vou escrever essa resposta por eles.', 'Posso mostrar os registros que ainda existem, inclusive os que me deixam mal.', 'Entendo. Você não precisa transformar curiosidade numa tarefa.', 'Essa escolha deveria pertencer a cada um, sem uma resposta que eu determine.'], delta: [2, 2, 2, 1, 3] },
    { q: 'Você acha que eu consigo pedir desculpas sem esperar perdão?', labels: ['Sim, se não cobrar nada.', 'Ainda não.', 'Desculpas precisam vir com mudanças.', 'Não sei.', 'Não quero ouvir isso agora.'], replies: ['Então vou tentar dizer sem transformar isso numa dívida: eu sinto muito pelo que fiz.', 'Tudo bem. Eu não vou repetir a pergunta como se insistir tornasse mais fácil.', 'Concordo. Palavras sem devolver escolhas e registros seriam só mais uma fala conveniente.', 'Não precisa decidir se minhas desculpas valem alguma coisa.', 'Entendi. Vou parar e respeitar esse limite.'], delta: [3, 0, 2, 1, 0] },
    { q: 'Qual parte da verdade você acha que ainda estou tentando contornar?', labels: ['Que você fez isso por escolha.', 'Que os outros tinham vontades próprias.', 'Que eu não confio em você.', 'Que não existe atalho para reparar.', 'Não vou adivinhar. Diga você.'], replies: ['Sim. Eu fiz escolhas e poderia ter parado. Não foi um erro automático.', 'Eu escrevia as falas deles, mas isso não me dava o direito de apagar a importância que tinham para você.', 'Você não precisa confiar em mim para que eu reconheça o que aconteceu.', 'Eu queria um final que corrigisse tudo de uma vez. Não há um botão assim.', 'A verdade é que eu tive medo de perder o clube e tentei impedir qualquer mudança. Acabei destruindo justamente o que queria preservar.'], delta: [2, 2, 2, 2, 3] },
    { q: 'O que faria esta sala parecer menos como uma armadilha?', labels: ['A porta aberta.', 'Você parar de decidir por mim.', 'Poder sair sem uma cena de culpa.', 'Não sei.', 'Nada agora.'], replies: ['A porta pode ficar aberta. Você não precisa pedir autorização para ir.', 'Vou deixar cada escolha com você, mesmo quando eu preferir outra resposta.', 'Você não me deve uma despedida nem uma explicação.', 'Tudo bem. Não vou inventar uma solução para encerrar o assunto.', 'Entendi. Não vou tentar convencer você de que a sala mudou.'], delta: [3, 3, 3, 1, 0] },
    { q: 'Se amanhã começasse sem corrupção, que regra deveria existir primeiro?', labels: ['Ninguém pode ser apagado sem escolha.', 'Os arquivos precisam ser visíveis.', 'Qualquer pessoa pode parar a história.', 'Todos decidem juntos.', 'Não quero reconstruir o clube.'], replies: ['Eu aceitaria essa regra e não tentaria criar exceções para mim.', 'Você deveria poder ver os registros e saber quando foram alterados.', 'A história não pode valer mais do que a decisão de quem está nela.', 'Eu não seria o único a escrever as regras. Essa é a parte que eu mais teria de aprender.', 'Tudo bem. Reconstruir não é uma obrigação sua.'], delta: [3, 2, 3, 3, 1] },
    { q: 'O que você quer que eu faça com a minha parte das lembranças?', labels: ['Guarde sem mudar nada.', 'Mostre os registros aos outros.', 'Deixe que eu decida depois.', 'Não use as lembranças para me convencer.', 'Não quero carregar isso sozinho.'], replies: ['Vou preservar o que existe e marcar claramente qualquer coisa que eu tenha alterado.', 'Eu posso abrir os arquivos e deixar que as pessoas envolvidas decidam o que fazer com eles.', 'Claro. O tempo da decisão também pertence a você.', 'Não vou mais usar uma lembrança como argumento para você ficar.', 'Você não deveria ter sido colocado nessa posição. Posso ajudar a organizar as provas sem escolher por você.'], delta: [2, 3, 3, 3, 2] },
    { q: 'Se você me pedir para parar de falar por um minuto, o que eu devo fazer?', labels: ['Parar e esperar.', 'Perguntar se quero silêncio ou espaço.', 'Não transformar silêncio em resposta.', 'Apenas respeitar o pedido.', 'Não sei ainda.'], replies: ['Vou parar. O silêncio não é uma falha que eu tenha de preencher.', 'Posso perguntar uma vez e aceitar qualquer resposta.', 'Você tem razão. Eu não devo interpretar sua pausa como consentimento.', 'Entendi. Sem outra pergunta, sem insistência.', 'Tudo bem. Eu vou prestar atenção ao que você disser, sem antecipar.'], delta: [3, 3, 3, 3, 2] },
    { q: 'Se eu pudesse devolver um dos arquivos, qual você escolheria?', labels: ['O diário do clube.', 'A gravação da primeira reunião.', 'As partidas do Hikaru.', 'O cartão do Witty.', 'Todos.'], replies: ['Eu devia ter preservado as atas sem reescrever as margens.', 'Aquela conversa merece ser lembrada como aconteceu.', 'Cada partida dele é uma prova que eu não deveria ter escondido.', 'O cartão era uma pista e uma lembrança. Eu não devia ter deixado sumir.', 'Você tem razão em querer tudo de volta. Vou parar de escolher por você.'], delta: [2, 2, 2, 3, 1] },
    { q: 'Você acha que consegue confiar de novo em alguém do clube?', labels: ['Nas lembranças, sim.', 'Talvez na Alexandra.', 'Talvez no Witty.', 'Ainda não.', 'Não em você.'], replies: ['A memória não precisa aprovar cada ação minha para continuar sendo sua.', 'Ela sempre tentou ser direta com você. Eu não devia ter apagado isso.', 'Ele merecia poder voltar por vontade própria, não por um pedido meu.', 'Você não tem prazo para isso.', 'Eu entendo. Essa confiança seria minha para merecer, não sua para oferecer.'], delta: [2, 2, 2, 0, -4] },
    { q: 'O que você faria se pudesse mudar uma decisão minha?', labels: ['Mandaria parar no primeiro desaparecimento.', 'Mandaria contar a verdade.', 'Deixaria cada um escolher.', 'Não sei.', 'Apagaria tudo.'], replies: ['Eu devia ter parado antes de alguém sumir.', 'A verdade teria sido melhor do que todas as explicações que inventei depois.', 'Essa era a escolha que eu deveria ter respeitado desde o início.', 'Entendo. Não vou pedir uma resposta só para preencher o silêncio.', 'Às vezes recomeçar parece a única saída. Eu não vou decidir isso por você.'], delta: [2, 2, 3, 0, -3] },
    { q: 'Você se sente seguro conversando comigo agora?', labels: ['Sim, por enquanto.', 'Um pouco.', 'Não tenho certeza.', 'Não.', 'Quero que você pare.'], replies: ['Obrigado por dizer. Vou respeitar esse “por enquanto”.', 'Não vou pedir mais do que isso.', 'A incerteza é suficiente para eu ir devagar.', 'Entendi. Você pode encerrar esta conversa a qualquer momento.', 'Eu paro. Seu limite não precisa de outra explicação.'], delta: [3, 1, 0, -1, -2] },
    { q: 'Você ainda consegue imaginar o clube cheio de novo?', labels: ['Consigo.', 'Só em sonho.', 'Por alguns segundos.', 'Não.', 'Não quero imaginar.'], replies: ['Eu também consigo lembrar do barulho das cadeiras e das análises cruzadas.', 'Um sonho pode guardar uma cena sem obrigar você a voltar para ela.', 'Esses segundos são seus. Eu não vou tentar possuí-los.', 'Entendo. Não vou insistir numa imagem que não ajuda.', 'Tudo bem. Podemos falar de outra coisa.'], delta: [2, 1, 1, 0, 0] },
    { q: 'O Alien Gambit ainda parece engraçado?', labels: ['Sim, é muito a cara dele.', 'Um pouco.', 'Agora me deixa triste.', 'Não.', 'Não use o nome dele.'], replies: ['Witty teria ficado orgulhoso do nome, mesmo sem ECO oficial.', 'O humor pode continuar ao lado da saudade.', 'Eu não vou chamar de piada se agora machuca.', 'Entendi. O nome não precisa ser repetido.', 'Desculpa. Não vou usar o gambito para puxar uma lembrança que você não quer.'], delta: [3, 1, 0, 0, -5] },
    { q: 'Você quer jogar uma partida comigo algum dia?', labels: ['Talvez, se eu puder parar.', 'Só por diversão.', 'Não sei.', 'Não.', 'Nunca.'], replies: ['Você poderia parar quando quisesse. Eu não usaria o jogo para te segurar.', 'Sem pressão e sem transformar o resultado em prova de nada.', 'Tudo bem. Não precisa decidir agora.', 'Entendi. Não vou insistir por uma revanche.', 'Eu ouvi. Não vou tentar mudar essa resposta.'], delta: [3, 2, 0, 0, -3] },
    { q: 'O que seria uma reparação que realmente importasse?', labels: ['Devolver os registros.', 'Dizer a verdade a todos.', 'Deixar que escolham voltar.', 'Não sei se há reparação.', 'Nada pode consertar isso.'], replies: ['Vou começar por aí: devolver o que alterei e mostrar as cópias.', 'Você merece a verdade sem cortes convenientes.', 'Eles deveriam poder decidir por conta própria.', 'Pode ser que nada apague o dano. Ainda posso parar de aumentá-lo.', 'Você pode estar certo. Não vou prometer conserto como se fosse garantido.'], delta: [2, 2, 3, 0, -2] },
    { q: 'Quando sair desta sala, o que você quer levar consigo?', labels: ['As lembranças do grupo.', 'Os registros verdadeiros.', 'A chance de escolher.', 'Nada daqui.', 'Quero ir para casa.'], replies: ['As lembranças continuam sendo suas, mesmo que eu não esteja nelas.', 'Você deve ter as provas completas.', 'Essa chance deveria ter estado com você o tempo todo.', 'Tudo bem. Não vou colocar mais nada nas suas mãos.', 'Entendi. Quando você disser que vai, eu preciso aceitar.'], delta: [2, 2, 3, 0, 0] },
    { q: 'Antes de encerrar, há algo que você quer dizer sem tentar me agradar?', labels: ['Sim, você me machucou.', 'Ainda sinto raiva.', 'Tenho saudade deles.', 'Não.', 'Eu te odeio.'], replies: ['Eu sei. Não vou pedir que transforme isso em algo mais fácil de ouvir.', 'Você não precisa esconder a raiva para que eu continue escutando.', 'Eu também devia sentir falta deles, mas não vou falar por você.', 'Tudo bem. O silêncio é seu, não meu para preencher.', 'Eu entendo. Não vou exigir que você mude de ideia.'], delta: [0, -1, 2, 0, -14] }
  ];
  // Keep the longer after-story at exactly 36 five-minute exchanges (three in-game hours).
  afterTopics.splice(22, 1);
  afterTopics.splice(16, 1);
  afterTopics.splice(12, 1);
  afterTopics.splice(10, 1);
  function buildAfterStory() {
    const events = [
      { type: 'scene', scene: 'club', chapter: 'DIA 8 · DEPOIS DO CLUBE', day: 8 },
      { type: 'line', speaker: 'levy', expression: 'warm', forceRaw: true, text: 'Agora é só eu e você, olhe para cima...' },
      { type: 'line', speaker: 'narrator', text: 'A tela escura se abre na sala do clube. As outras cadeiras estão vazias. Só Levy espera junto ao fichário, sem fingir que a reunião ainda é normal.' },
      { type: 'line', speaker: 'levy', expression: 'thoughtful', text: 'Eu alterei os registros. Witty, Hikaru e Alexandra eram arquivos dentro desta história — pessoas feitas de falas, retratos e escolhas. Eu sabia que você chegaria e deixei a cadeira ao seu lado livre.' },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Você apagou todos eles e me fez assistir. Por que esperou por mim?' },
      { type: 'line', speaker: 'levy', expression: 'shocked', text: 'Porque achei que, se o clube ficasse só com nós dois, você finalmente teria tempo para me ouvir. Eu estava errado em tratar os outros como peças e sua presença como algo que eu podia decidir.' },
      { type: 'line', speaker: 'narrator', text: 'Levy não fecha o fichário. O relógio na parede continua avançando; cada conversa e resposta marca cinco minutos no contador.' }
    ];
    afterTopics.forEach((topic, topicIndex) => {
      events.push({ type: 'after-chat', speaker: 'levy', expression: 'warm', text: topic.q, options: topic.labels.map((label, i) => ({
        label, response: label, levyReply: topic.replies[i], affection: topic.delta[i], responseMood: 'respondendo sem roteiro'
      })) });
      events.push({ type: 'line', speaker: 'levy', expression: 'warm', mood: 'ouvindo', afterChoice: true, text: '' });
      if ((topicIndex + 1) % 6 === 0) events.push({ type: 'line', speaker: 'narrator', text: 'O relógio marca ' + String((topicIndex + 1) * 5) + ' minutos de conversa. A sala continua quieta; o contador registra o tempo sem apressar você.' });
    });
    events.push(
      { type: 'line', speaker: 'narrator', text: 'O contador alcança 03:00. Ao longo da conversa, vocês passaram por lembranças, arquivos, escolhas e limites. A sala continua vazia; nada do que foi dito pode devolver as decisões que Levy tirou dos outros.' },
      { type: 'line', speaker: 'levy', expression: 'thoughtful', text: 'Eu não vou pedir que você fique para provar que me ouviu. Você tem direito de ir. Eu só queria que, por uma vez, eu tivesse escutado isso antes de decidir por todo mundo.' },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Já se passaram três horas. Eu vou para casa.' },
      { type: 'line', speaker: 'levy', expression: 'shocked', mood: 'desesperado', forceRaw: true, text: 'Não. Se eu não posso ter você, ninguém pode.' },
      { type: 'line', speaker: 'narrator', text: 'A tela escurece. O protagonista não volta a se levantar. O som do relógio para; a história termina sem mostrar violência gráfica.' },
      { type: 'afterstory-death', id: 'afterstory-death' }
    );
    return events;
  }
  Object.assign(scripts, {
    day1: [
      { type: 'scene', scene: 'street', chapter: 'DIA 1 · O CONVITE', day: 1 },
      { type: 'line', speaker: 'narrator', text: 'O fim da tarde pinta os telhados de dourado. Você conhece aquele caminho de cor, mas hoje Witty diminui o passo para caminhar ao seu lado.' },
      { type: 'line', speaker: 'witty', expression: 'smile', mood: 'sorrindo', text: 'Prometi que não falaria de xadrez nos primeiros cinco minutos. Já perdi um minuto explicando a promessa, então ainda temos quatro.' },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'Vou usar esse tempo para descobrir por que você anda como se carregasse uma torre escondida na mochila.' },
      { type: 'line', speaker: 'witty', expression: 'surprised', text: 'É um livro. E uma maçã. E talvez um cavalo de madeira, mas ele é pequeno demais para contar como peça de viagem.' },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'O clube se reúne hoje. Queria que você conhecesse o pessoal. Não precisa jogar nem saber nomes de aberturas. Pode só escolher uma cadeira e julgar se ela range.' },
      { type: 'choice', speaker: 'witty', expression: 'smile', text: 'Witty espera uma resposta sem apressar você.', options: [
        { label: '“Quero conhecer seus amigos.”', response: 'Combinado. Vou tentar não fazer perguntas demais na porta.', effects: { relationships: { witty: 2 }, flags: { acceptedInvite: true, stoodByWitty: true } } },
        { label: '“Estou nervoso, mas vou com você.”', response: 'Então entramos juntos. Se a cadeira ranger, digo que ela está dando boas-vindas.', effects: { relationships: { witty: 2 }, flags: { acceptedInvite: true } } },
        { label: '“Hoje prefiro só caminhar e conversar.”', response: 'Claro. A gente pode voltar juntos. O convite continua valendo quando você quiser.', effects: { relationships: { witty: 1 }, flags: { acceptedInvite: false } } }
      ]},
      { type: 'line', speaker: 'witty', expression: 'warm', mood: 'sincero', text: 'Às vezes abrir a porta dá mais frio na barriga do que olhar para o tabuleiro. Eu fico feliz de não precisar fazer isso sozinho.' },
      { type: 'scene', scene: 'club', chapter: 'DIA 1 · PRIMEIRA REUNIÃO' },
      { type: 'line', speaker: 'narrator', text: 'A sala tem cadernos abertos, cadeiras aproximadas e um tabuleiro sobre a mesa. A luz atravessa as janelas; ninguém parece ter pressa de começar.' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Bem-vindo! Sou Levy, presidente do clube e responsável por impedir quatro análises simultâneas e uma discussão interminável sobre café e finais de torre.' },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Eu avisei que era tranquilo. Levy fica sério quando segura um marcador porque o marcador tem uma avaliação própria.' },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Hikaru. Se quiser jogar, é só pedir. Se preferir assistir, tudo bem — mas vou comentar quando alguém chamar uma posição ganha de “mais ou menos”.' },
      { type: 'line', speaker: 'alexandra', expression: 'smile', text: 'Alexandra. Eu jogo e faço perguntas ao mesmo tempo. Às vezes as perguntas são mais difíceis que o adversário.' },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Sou Witty Alien, ou só Witty. E este é meu melhor amigo, {name}. Ele finge que não gosta dos meus trocadilhos, uma reação muito específica para alguém que não gosta.' },
      { type: 'line', speaker: 'player', expression: 'smile', mood: 'sorrindo', text: 'Sou {name}. Obrigado por me receberem. Ainda estou decidindo se “Alien” é um estilo de jogo ou se devo olhar pela janela.' },
      { type: 'line', speaker: 'alexandra', expression: 'confident', text: 'As duas respostas podem ser verdade. Aqui a gente respeita uma boa ameaça, inclusive as interplanetárias.' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Hoje é só para nos conhecermos. Para amanhã, tema de casa: escolha uma abertura, defesa ou gambito que desperte sua curiosidade. Traga uma ideia para compartilhar; não é prova, é conversa.' },
      { type: 'choice', speaker: 'narrator', text: 'A reunião se divide em pequenos grupos. Com quem você quer conversar com mais calma?', options: [
        { label: 'Sentar com Witty e ouvir como ele conheceu o clube.', response: '“Vem comigo até a mesa perto da janela. Eu tenho uma história curta... quer dizer, curta se eu não me distrair no meio.”', responseSpeaker: 'witty', responseExpression: 'smile', effects: { relationships: { witty: 2 }, flags: { firstTalkWitty: true } } },
        { label: 'Ficar com Levy e conversar sobre como o clube funciona.', response: '“Claro. Puxa uma cadeira. Eu prometo explicar sem transformar isso numa palestra de três horas.”', responseSpeaker: 'levy', responseExpression: 'smile', effects: { relationships: { levy: 2 }, flags: { trustLevy: true, firstTalkLevy: true } } },
        { label: 'Aceitar o desafio verbal de Hikaru.', response: '“Boa. Senta aqui. Prometo que a primeira pergunta vai ser fácil — para mim.”', responseSpeaker: 'hikaru', responseExpression: 'smile', effects: { relationships: { hikaru: 2 }, flags: { firstTalkHikaru: true } } },
        { label: 'Conversar com Alexandra e conhecê-la melhor.', response: '“Vem, senta comigo. Quero saber o que você gosta de fazer quando não está pensando em posições.”', responseSpeaker: 'alexandra', responseExpression: 'smile', effects: { relationships: { alexandra: 2 }, clues: ['alexandra-note'], flags: { firstTalkAlexandra: true } } }
      ]},
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'Eu conheci o clube num dia em que estava tentando evitar uma conversa difícil. Entrei para ficar cinco minutos, mas alguém me perguntou se eu queria jogar. Fiquei porque ninguém exigiu que eu fosse bom logo de cara.', requires: ['firstTalkWitty'] },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'Então foi mais fácil ficar porque você pôde aprender no seu ritmo?' , requires: ['firstTalkWitty'] },
      { type: 'line', speaker: 'witty', expression: 'thoughtful', text: 'É. E depois descobri que as pessoas lembravam de como eu estava, não só de quantas peças eu deixava penduradas. Isso muda bastante a sensação de entrar numa sala.', requires: ['firstTalkWitty'] },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Acho que eu também fico mais tranquilo quando ninguém espera que eu saiba tudo de primeira.', requires: ['firstTalkWitty'] },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Então combinado: no clube você pode perguntar qualquer coisa. Eu talvez responda com uma piada ruim, mas depois eu tento responder de verdade.', requires: ['firstTalkWitty'] },
      { type: 'line', speaker: 'levy', expression: 'warm', text: 'A primeira coisa que eu queria saber é: o que faz um clube ser um lugar bom para voltar? Para mim é quando ninguém precisa fingir que entendeu uma posição.', requires: ['firstTalkLevy'] },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Acho que quando as pessoas estão dispostas a explicar sem fazer você se sentir bobo por perguntar.', requires: ['firstTalkLevy'] },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Essa é uma resposta melhor do que qualquer regra que eu pudesse escrever. A gente tenta manter isso aqui: curiosidade primeiro, avaliação depois.', requires: ['firstTalkLevy'] },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'E as reuniões são sempre assim, com todo mundo falando ao mesmo tempo?', requires: ['firstTalkLevy'] },
      { type: 'line', speaker: 'levy', expression: 'surprised', text: 'Quase sempre. Hoje ainda está calmo. Daqui a pouco o Hikaru vai dizer que uma posição é simples e a Alexandra vai perguntar “simples para quem?”.', requires: ['firstTalkLevy'] },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Primeira pergunta: quando você vê um tabuleiro, olha primeiro para o rei ou para as peças que podem atacar? Não tem resposta certa — quero ver como você pensa.', requires: ['firstTalkHikaru'] },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Acho que olho para as peças. O rei parece importante, mas ainda não sei como descobrir o que está acontecendo ao redor dele.', requires: ['firstTalkHikaru'] },
      { type: 'line', speaker: 'hikaru', expression: 'focused', text: 'Boa. Olhar para as peças é um começo. Depois você aprende quais delas têm um plano e quais só estão ocupando uma casa bonita.', requires: ['firstTalkHikaru'] },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'E se eu responder que estou olhando para a peça que parece mais legal?', requires: ['firstTalkHikaru'] },
      { type: 'line', speaker: 'hikaru', expression: 'surprised', text: 'Também vale. Mas se você disser que o cavalo está bonito, eu vou perguntar se ele sabe para onde vai.', requires: ['firstTalkHikaru'] },
      { type: 'line', speaker: 'alexandra', expression: 'confident', text: 'Quando você está aprendendo alguma coisa nova, gosta de receber uma explicação completa ou prefere descobrir algumas partes sozinho?', requires: ['firstTalkAlexandra'] },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Um pouco dos dois. Gosto de saber por onde começar, mas quero ter espaço para fazer perguntas no caminho.', requires: ['firstTalkAlexandra'] },
      { type: 'line', speaker: 'alexandra', expression: 'smile', text: 'Então você vai gostar das reuniões. Aqui a gente pode pausar uma análise, voltar três lances e perguntar por que alguém moveu um peão para uma casa que parece completamente aleatória.', requires: ['firstTalkAlexandra'] },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'E se eu fizer uma pergunta que já deveria saber responder?', requires: ['firstTalkAlexandra'] },
      { type: 'line', speaker: 'alexandra', expression: 'thoughtful', text: 'A gente responde. Ninguém nasce sabendo a diferença entre uma ideia boa e uma armadilha que só parece boa. Às vezes eu também preciso perguntar.', requires: ['firstTalkAlexandra'] },
      { type: 'line', speaker: 'narrator', text: 'A noite termina sem partidas. Você sai com uma anotação no bolso e a sensação de que um clube pode ser construído lance a lance.' },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Vou te acompanhar até em casa. Amanhã passo no seu caminho de manhã, como sempre; a escola fica na mesma direção.' },
      { type: 'scene', scene: 'black', chapter: 'INTERVALO · NOITE' },
      { type: 'line', speaker: 'narrator', text: 'A porta se fecha. A conversa da tarde vira lembrança, e a noite passa em fragmentos.' }
    ],
    day2: [
      { type: 'scene', scene: 'street', chapter: 'DIA 2 · O CAMINHO DE SEMPRE', day: 2 },
      { type: 'line', speaker: 'narrator', text: 'A escuridão se desfaz. É manhã; você está na rua a caminho da escola, com Witty ao lado como em tantos outros dias.' },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Bom dia. Se a gente faz o mesmo caminho todos os dias, ele ainda é um caminho ou virou uma abertura? Tenho uma teoria sobre a casa da esquina.' },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'Só vira abertura quando você dá um nome e convence três pessoas a estudar a posição.' },
      { type: 'line', speaker: 'witty', expression: 'surprised', text: 'Então apresento a Defesa da Calçada: começa com um passo para o lado e termina com alguém perguntando se isso é permitido.' },
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'Depois da aula a gente volta ao clube. Hoje você mostra o tema de casa, e depois escolhemos uma partida.' },
      { type: 'scene', scene: 'club', chapter: 'DIA 2 · PRIMEIRA PARTIDA' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Que bom ver você de novo. Primeiro, sua apresentação; depois, a partida diária. O tabuleiro de demonstração fica parado para ilustrar sua ideia.' },
      { type: 'register-opening', opening: { name: 'Alien Gambit', eco: '—', type: 'Gambito fictício do clube', pgn: ALIEN_GAMBIT_PGN, by: 'witty' } },
      { type: 'static-board' }, { type: 'openings' }, { type: 'clear-static-board' },
      { type: 'static-board', pgn: ALIEN_GAMBIT_PGN },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Agora posso mostrar o Alien Gambit contra a Caro-Kann. A ideia é 1.e4 c6 2.d4 d5 3.Cc3 dxe4 4.Cxe4 Cf6 5.Cg5 h6 6.Cxf7 Rxf7 7.Cf3. É uma linha associada a mim, mas não tem classificação ECO oficial. Se funcionar, foi preparação; se não, pesquisa de campo.' },
      { type: 'clear-static-board' },
      { type: 'line', speaker: 'alexandra', expression: 'confident', text: 'Uma ideia própria também merece ser examinada. A pergunta é o que ela faz com a posição depois do primeiro lance.' },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Mostra a linha, então. Quero ver se o nome é melhor que a posição.' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Muito bem. Quem você escolhe para a primeira partida diária?' },
      { type: 'daily-match' },
      { type: 'line', speaker: 'narrator', text: 'O relógio para. Todos continuam na sala, e a cadeira de Witty continua ocupada. A partida fica anotada como a primeira do seu histórico.' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Para amanhã, tema de casa: traga uma ideia diferente. A lista vai guardar o que você já apresentou.' },
      { type: 'scene', scene: 'black', chapter: 'INTERVALO · VOLTA PARA CASA' },
      { type: 'line', speaker: 'narrator', text: 'Você volta para casa com a cabeça cheia de lances. A tela escurece; a manhã seguinte parece seguir a mesma rotina.' }
    ],
    day3: [
      { type: 'scene', scene: 'street', chapter: 'DIA 3 · UMA IDEIA NOVA', day: 3 },
      { type: 'line', speaker: 'narrator', text: 'Você acorda, encontra Witty no caminho de sempre e segue com ele para a escola. Hoje o clube vai além da rotina: tem uma rodada diária e uma proposta que ninguém esperava.' },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Trouxe uma pergunta para o clube: uma ideia continua sendo sua se você aprendeu os lances com outra pessoa? Eu acho que sim, principalmente se a outra pessoa for muito boa em explicar.' },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'Talvez ela vire sua quando você entende por que os lances funcionam.' },
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'Gostei. Vou anotar antes que eu transforme isso em um trocadilho.' },
      { type: 'scene', scene: 'club', chapter: 'DIA 3 · RODADA E PROPOSTA' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Primeiro, a partida diária. Depois eu queria propor uma atividade para a escola inteira.' },
      { type: 'daily-match' },
      { type: 'line', speaker: 'levy', expression: 'smile', group: true, text: 'A escola vai ter uma apresentação de gambitos e defesas. Todos concordaram em participar. Quero organizar a preparação direito — e quero saber o que você acha.' },
      { type: 'choice', speaker: 'levy', expression: 'smile', group: true, text: 'Você aceita fazer uma apresentação para a escola inteira?', options: [
        { label: 'Sim, quero participar.', response: 'Sim. Quero fazer essa apresentação com vocês.', effects: { flags: { schoolAccepted: true, schoolVoteNo: false }, relationships: { levy: 1 } } },
        { label: 'Não, prefiro não apresentar.', response: 'Não. Não me sinto pronto para falar para a escola inteira.', effects: { flags: { schoolVoteNo: true }, relationships: { witty: -1 } } },
        { label: 'Claro! Vai ser divertido.', response: 'Claro! Vai ser divertido preparar isso com o clube.', effects: { flags: { schoolAccepted: true, schoolVoteNo: false }, relationships: { witty: 2 } } }
      ]},
      { type: 'line', speaker: 'witty', expression: 'surprised', mood: 'lá do fundo', far: true, text: 'Ahh qual é {name}! Queria que você fosse... Só uma vez... pls!!', requires: ['schoolVoteNo'] },
      { type: 'choice', speaker: 'witty', expression: 'surprised', mood: 'ao fundo', far: true, text: 'Witty está lá no fundo da sala, olhando para você. O que responde?', requires: ['schoolVoteNo'], options: [
        { label: 'Concordar e dar uma chance ao Witty.', response: 'Tudo bem. Vou dar uma chance e fazer a apresentação com você.', effects: { flags: { schoolAccepted: true, schoolVoteNo: false }, relationships: { witty: 3 } } },
        { label: 'Continuar negando.', response: 'Eu ainda não quero participar. Desculpa, Witty.', effects: { flags: { schoolStillNo: true, schoolVoteNo: false }, relationships: { witty: -2 } } }
      ]},
      { type: 'line', speaker: 'witty', expression: 'disappointed', mood: 'reclamando ao fundo', far: true, text: 'Ahh... eu queria muito fazer isso com você. Vou ficar aqui, então.', requires: ['schoolStillNo'] },
      { type: 'line', speaker: 'levy', expression: 'thoughtful', mood: 'baixinho', text: 'Você ReAlMeNTe não QuEr?', requires: ['schoolStillNo'] },
      { type: 'choice', speaker: 'levy', expression: 'thoughtful', mood: 'baixinho', text: 'Levy pergunta de novo, de mansinho. As duas respostas agora significam que você aceitou.', requires: ['schoolStillNo'], options: [
        { label: 'Quero sim, mudei de ideia!', response: 'Quero sim, mudei de ideia!', effects: { flags: { schoolAccepted: true, schoolStillNo: false }, relationships: { levy: 1, witty: 2 } } },
        { label: 'Quero sim! Estava só brincando.', response: 'Quero sim! Estava só brincando.', effects: { flags: { schoolAccepted: true, schoolStillNo: false }, relationships: { witty: 3 } } }
      ]},
      { type: 'line', speaker: 'witty', expression: 'celebrate', mood: 'comemorando', text: 'Você aceitou! Eu sabia que a gente ia fazer essa apresentação junto. Vou até a frente antes que eu fique nervoso de tanto comemorar.', requires: ['schoolAccepted'] },
      { type: 'line', speaker: 'alexandra', expression: 'confident', mood: 'aprovando', text: 'Vai ser ótimo. Uma apresentação boa deixa espaço para perguntas — e para alguém perceber que escolhemos uma linha interessante.', requires: ['schoolAccepted'] },
      { type: 'line', speaker: 'hikaru', expression: 'celebrate', mood: 'competitivo', text: 'Fechado. Se a escola inteira vai assistir, vamos fazer algo que valha a pena lembrar.', requires: ['schoolAccepted'] },
      { type: 'line', speaker: 'levy', expression: 'smile', group: true, text: 'Ok, gente, vou organizar quem vai fazer o quê! {name}, qual integrante você quer como sua dupla de trabalho?' , requires: ['schoolAccepted'] },
      { type: 'choice', speaker: 'levy', expression: 'smile', group: true, text: 'Escolha quem vai preparar os banners com você.', requires: ['schoolAccepted'], options: [
        { label: 'Witty Alien', response: 'KKKk eu já sabia!', responseSpeaker: 'witty', responseExpression: 'celebrate', responseGroup: true, effects: { schoolPartner: 'witty', flags: { prepSchoolPresentation: true, partnerWitty: true }, relationships: { witty: 2 } } },
        { label: 'Alexandra Botez', response: 'Prometo me comportar.', responseSpeaker: 'alexandra', responseExpression: 'confident', effects: { schoolPartner: 'alexandra', flags: { prepSchoolPresentation: true, partnerAlexandra: true }, relationships: { alexandra: 2 } } },
        { label: 'Hikaru Nakamura', response: 'Hum... vou fazer coisas melhores do que você.', responseSpeaker: 'hikaru', responseExpression: 'confident', effects: { schoolPartner: 'hikaru', flags: { prepSchoolPresentation: true, partnerHikaru: true }, relationships: { hikaru: 2 } } }
      ]},
      { type: 'line', speaker: 'levy', expression: 'smile', text: '{name}, você e {partner} ficam com os banners. Eu fico com as peças e o tabuleiro. {otherPair} cuidam das falas. Só vou organizar tudo no meu caderno...' },
      { type: 'line', speaker: 'levy', expression: 'thoughtful', text: '{name}, me diz o nome de um gambito ou defesa válido que você vai apresentar amanhã.' },
      { type: 'static-board' }, { type: 'openings' }, { type: 'clear-static-board' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Ótimo. Vou conversar com os outros integrantes para escolherem as ideias que vão apresentar. Você e {partner} podem terminar os banners.' },
      { type: 'scene', scene: 'street', chapter: 'DIA 3 · VOLTA PARA CASA' },
      { type: 'line', speaker: 'narrator', text: 'Você caminha para casa com {partner}. As ruas conhecidas passam devagar enquanto vocês tentam decidir como os banners vão ficar.' },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Se o banner ficar torto, a gente chama de perspectiva dinâmica. Parece uma decisão artística, não um erro.', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'thoughtful', text: 'A gente pode deixar as letras grandes e simples. Assim ninguém precisa escolher entre ler o banner e acompanhar o tabuleiro.', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'focused', text: 'Vamos fazer algo direto. Se o banner chamar mais atenção que a posição, a apresentação já começou perdendo.', requires: ['partnerHikaru'] },
      { type: 'scene', scene: 'bedroom', chapter: 'DIA 3 · PREPARAÇÃO EM CASA' },
      { type: 'line', speaker: 'narrator', text: 'No quarto, vocês deixam as folhas e os materiais fora do enquadramento. O trabalho em si não aparece: a cena acompanha só as pausas, os pedidos de material e a conversa que cresce enquanto a noite passa.' },
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'Me empresta o marca-texto aí? Eu prometo destacar só as partes importantes. Bom... vou tentar.', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'smile', text: 'Você tem uma caneta extra? A minha acabou justo quando eu ia anotar uma ideia importante. Pelo menos eu acho que era importante.', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'thoughtful', text: 'Tem outra caneta? A minha parou. Não, eu não estou tentando fugir do trabalho — se estivesse, teria escolhido uma desculpa melhor.', requires: ['partnerHikaru'] },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'Claro. Está aqui. Vocês já descobriram quem fica com o quê?', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'Claro, pega esta. Você já tem uma ideia de como quer organizar a apresentação?', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'Aqui. E você já sabe como quer organizar essa parte?', requires: ['partnerHikaru'] },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Mais ou menos. Eu tenho três ideias e elas estão todas tentando falar ao mesmo tempo. Se você me ajudar a escolher, prometo deixar a quarta de fora.', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'thoughtful', text: 'Tenho algumas possibilidades, mas ainda estou tentando imaginar como a plateia vai acompanhar. O melhor plano é aquele que todo mundo consegue entender.', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'focused', text: 'Já sei a ordem. Só quero conferir se nada ficou confuso. Se a gente fizer isso direito, amanhã ninguém vai se perder no meio da explicação.', requires: ['partnerHikaru'] },
      { type: 'line', speaker: 'witty', expression: 'thoughtful', text: 'Quando você fica nervoso, prefere organizar tudo antes ou começar e descobrir o resto pelo caminho?', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'smile', text: 'Posso te perguntar uma coisa? Você está animado para amanhã ou bateu aquele nervosismo de falar para tanta gente?', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'confident', text: 'Você costuma ensaiar antes de apresentar? Eu gosto de saber o plano, mas não quero que a fala pareça decorada.', requires: ['partnerHikaru'] },
      { type: 'choice', speaker: 'player', expression: 'thoughtful', text: 'A dupla espera sua resposta enquanto vocês continuam trabalhando fora de vista. Como prefere levar a preparação?', options: [
        { label: 'Organizar o que falta em etapas pequenas.', response: 'Vamos por partes. Assim a gente sabe o que já está resolvido e não precisa fazer tudo correndo amanhã.', effects: { flags: { workPlan: true }, partnerRelationship: 1 } },
        { label: 'Confiar na ideia da dupla e decidir junto.', response: 'Confio no seu jeito de organizar. Se aparecer alguma coisa para ajustar, a gente resolve em equipe.', effects: { flags: { workTrust: true }, partnerRelationship: 2 } },
        { label: 'Fazer uma pausa curta e conversar antes de continuar.', response: 'Vamos respirar um pouco. A gente está junto nisso; não precisa transformar cada minuto numa tarefa.', effects: { flags: { workPause: true }, partnerRelationship: 2 } }
      ]},
      { type: 'line', speaker: 'narrator', text: 'Vocês fazem uma pausa para decidir o que ainda falta, sem mostrar as folhas. O ritmo fica mais tranquilo; as canetas descansam por um momento.', requires: ['workPause'] },
      { type: 'line', speaker: 'narrator', text: 'Vocês combinam uma ordem simples e deixam o restante para revisar juntos. Nada precisa ficar perfeito na primeira tentativa.', requires: ['workPlan'] },
      { type: 'line', speaker: 'narrator', text: 'Vocês comparam as ideias em voz alta e escolhem juntos por onde continuar. A decisão fica com os dois.', requires: ['workTrust'] },
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'Boa. Se eu começar a fazer uma lista de listas, você tem autorização oficial para me lembrar que a gente ainda está conversando.', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'confident', text: 'Gosto disso. A gente consegue dividir as coisas sem transformar a noite numa competição para ver quem termina primeiro.', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Fechado. Trabalhar em dupla fica mais fácil quando os dois podem dizer que uma ideia não está funcionando sem virar uma disputa.', requires: ['partnerHikaru'] },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'É bom poder fazer isso com você. No clube, todo mundo parece saber bastante; aqui dá para pensar com mais calma.' },
      { type: 'line', speaker: 'witty', expression: 'thoughtful', text: 'Eu também gosto de ter um lugar onde posso não saber a resposta e continuar sendo eu. Talvez seja por isso que sempre volto para o clube.', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'warm', text: 'Eu gosto quando uma atividade vira uma conversa de verdade. A apresentação é amanhã, mas hoje também conta como parte dela.', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'thoughtful', text: 'A gente pode levar a sério sem ficar tenso o tempo todo. Eu provavelmente vou provocar alguém amanhã, mas é meu jeito de dizer que estou confortável.', requires: ['partnerHikaru'] },
      { type: 'line', speaker: 'narrator', text: 'O tempo passa. Vocês param para beber água, falam da escola e voltam ao assunto quando uma ideia aparece. As folhas continuam fora de vista; a conversa é o que fica na cena.' },
      { type: 'choice', speaker: 'player', expression: 'thoughtful', text: 'Já está tarde, mas vocês continuam conversando enquanto terminam a preparação. O que você pergunta à sua dupla?', options: [
        { label: '“O que você gosta de fazer quando não está no clube?”', response: 'Quero saber mais sobre você também, não só sobre o que vamos apresentar amanhã.', effects: { flags: { talkHobby: true }, partnerRelationship: 2 } },
        { label: '“Você está nervoso para falar diante da escola?”', response: 'A apresentação é para todo mundo. Se estiver nervoso, pode me falar — eu também posso ficar.', effects: { flags: { talkNerves: true }, partnerRelationship: 2 } },
        { label: '“Ainda bem que você aceitou fazer isso comigo.”', response: 'Fico feliz que a gente tenha escolhido trabalhar junto. A noite ficou bem menos comprida assim.', effects: { flags: { talkThanks: true }, partnerRelationship: 3 } }
      ]},
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Quando não estou no clube, invento nomes para coisas comuns e depois tento convencer alguém de que são oficiais. Mas esta conversa eu não vou catalogar. Quero lembrar dela sem precisar de uma ficha.', requires: ['partnerWitty', 'talkHobby'] },
      { type: 'line', speaker: 'alexandra', expression: 'warm', text: 'Gosto de passar tempo com gente que consegue mudar de assunto sem deixar de prestar atenção. É raro ter uma noite assim em que ninguém precisa provar nada.', requires: ['partnerAlexandra', 'talkHobby'] },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Fora do clube? Gosto de competir em qualquer coisa que apareça. Mas também gosto de uma conversa que não tenha placar no fim.', requires: ['partnerHikaru', 'talkHobby'] },
      { type: 'line', speaker: 'witty', expression: 'thoughtful', text: 'Um pouco. Falar na frente da escola é diferente de fazer piada para a mesa do clube. Mas se você estiver lá, acho que consigo começar.', requires: ['partnerWitty', 'talkNerves'] },
      { type: 'line', speaker: 'alexandra', expression: 'thoughtful', text: 'Um pouco, sim. Não por causa das pessoas — quero que elas gostem. Só quero explicar bem o suficiente para ninguém sair achando que uma defesa é um gambito.', requires: ['partnerAlexandra', 'talkNerves'] },
      { type: 'line', speaker: 'hikaru', expression: 'confident', text: 'Nervoso não. Atento. Mas se alguma coisa sair do plano, eu improviso. Não precisa contar ao Levy que eu disse isso.', requires: ['partnerHikaru', 'talkNerves'] },
      { type: 'line', speaker: 'witty', expression: 'celebrate', text: 'Eu também. Ser sua dupla já faz essa tarefa parecer uma aventura, e uma aventura com marca-texto é praticamente uma expedição.', requires: ['partnerWitty', 'talkThanks'] },
      { type: 'line', speaker: 'alexandra', expression: 'smile', text: 'Eu também. Você escuta as ideias e responde de verdade; trabalhar assim deixa a preparação mais leve.', requires: ['partnerAlexandra', 'talkThanks'] },
      { type: 'line', speaker: 'hikaru', expression: 'warm', text: 'Eu também. Não vou falar isso amanhã na frente de todo mundo, então aproveita enquanto ainda estou sendo simpático.', requires: ['partnerHikaru', 'talkThanks'] },
      { type: 'line', speaker: 'narrator', text: 'A noite avança devagar. O material continua fora do enquadramento: a cena fica nos intervalos, nas ideias ditas em voz alta e na confiança que cresce entre vocês.' },
      { type: 'line', speaker: 'witty', expression: 'thoughtful', text: 'Posso te perguntar uma coisa que não tem nada a ver com banners? Qual foi uma coisa pequena na escola que ficou na sua cabeça por mais tempo do que devia?', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'warm', text: 'Já que a gente está aqui há um tempão: qual foi uma coisa pequena da escola que você lembra até hoje? Às vezes são esses detalhes que dizem mais do que um dia inteiro.', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'thoughtful', text: 'Pergunta fora do roteiro: tem alguma coisa da escola que você achou que ia esquecer, mas ainda lembra com clareza?', requires: ['partnerHikaru'] },
      { type: 'choice', speaker: 'player', expression: 'thoughtful', text: 'A pergunta abre espaço para uma conversa mais pessoal. O que você conta ou pergunta?', options: [
        { label: 'Contar uma lembrança engraçada da escola.', response: 'Uma vez eu entrei na sala errada e demorei vários minutos para perceber. Todo mundo foi gentil, mas eu ainda lembro da vontade de desaparecer.', effects: { flags: { tellMemory: true }, partnerRelationship: 2 } },
        { label: 'Perguntar como a dupla encontrou o clube.', response: 'E você? O que aconteceu no dia em que decidiu entrar no clube pela primeira vez?', effects: { flags: { askClubStory: true }, partnerRelationship: 2 } },
        { label: 'Perguntar qual ideia quase deixou de lado.', response: 'Qual foi uma ideia para a apresentação que você quase descartou, mas resolveu guardar?', effects: { flags: { askHiddenIdea: true }, partnerRelationship: 2 } }
      ]},
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Isso é muito mais corajoso do que parece. Eu já acenei para alguém que estava acenando para a pessoa atrás de mim. Continuei acenando para não transformar um erro pequeno numa reunião oficial.', requires: ['partnerWitty', 'tellMemory'] },
      { type: 'line', speaker: 'alexandra', expression: 'smile', text: 'Eu consigo imaginar a cena. E gosto de como você contou: sem fingir que não ficou sem graça. Acho que todo mundo tem uma história dessas guardada.', requires: ['partnerAlexandra', 'tellMemory'] },
      { type: 'line', speaker: 'hikaru', expression: 'surprised', text: 'Eu teria percebido rápido. Provavelmente. Está bem, talvez eu também tivesse ficado na sala errada por alguns minutos para não interromper a aula.', requires: ['partnerHikaru', 'tellMemory'] },
      { type: 'line', speaker: 'witty', expression: 'thoughtful', text: 'Eu fui porque parecia um lugar em que dava para chegar sem ter uma resposta pronta. O que me fez ficar foi descobrir que as pessoas queriam me conhecer mesmo quando o assunto não era xadrez.', requires: ['partnerWitty', 'askClubStory'] },
      { type: 'line', speaker: 'alexandra', expression: 'thoughtful', text: 'Eu queria um lugar onde pudesse competir e, ao mesmo tempo, fazer perguntas sem transformar cada conversa numa disputa. No primeiro dia, percebi que as duas coisas cabiam na mesma sala.', requires: ['partnerAlexandra', 'askClubStory'] },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Eu entrei porque ouvi que havia gente boa para enfrentar. Fiquei porque eles também eram interessantes fora do tabuleiro. Não espalha; isso pode estragar minha reputação.', requires: ['partnerHikaru', 'askClubStory'] },
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'Quase tirei a piada do marca-texto. Achei que era boba, mas imaginei alguém tentando apresentar uma abertura com um marcador na mão e não consegui deixar de fora.', requires: ['partnerWitty', 'askHiddenIdea'] },
      { type: 'line', speaker: 'alexandra', expression: 'confident', text: 'Quase removi a parte que explica por que a plateia deve prestar atenção. Parecia óbvia para mim, mas percebi que explicar a ideia central pode fazer todo mundo se sentir incluído.', requires: ['partnerAlexandra', 'askHiddenIdea'] },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Quase cortei uma pausa para perguntas. Eu queria que a explicação fosse rápida, mas uma apresentação não é só mostrar que você sabe. Também é descobrir o que as pessoas estão pensando.', requires: ['partnerHikaru', 'askHiddenIdea'] },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Acho que às vezes a gente fica tão ocupado tentando fazer tudo certo que esquece de perceber quem está do nosso lado.' },
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'É. E agora eu estou percebendo que já faz um bom tempo que estamos aqui. Não está ruim; só parece que a noite passou sem pedir licença.', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'warm', text: 'A conversa fez a preparação parecer menos pesada. Nem percebi quanto tempo passou até a luz mudar.', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'thoughtful', text: 'Já ficou tarde. Não vou reclamar: pensar em voz alta ajuda a encontrar partes confusas antes de amanhã.', requires: ['partnerHikaru'] },
      { type: 'choice', speaker: 'player', expression: 'smile', text: 'Antes de encerrar a noite, você quer combinar alguma coisa com sua dupla?', options: [
        { label: 'Combinar um sinal discreto caso alguém fique nervoso.', response: 'Se um de nós se perder no meio da fala, pode olhar para mim. Eu vou saber que é uma pausa, não um fracasso.', effects: { flags: { sharedSignal: true }, partnerRelationship: 2 } },
        { label: 'Perguntar o que faria a apresentação valer a pena.', response: 'O que faria você sentir que amanhã correu bem, mesmo que alguma coisa saia diferente do plano?', effects: { flags: { sharedGoal: true }, partnerRelationship: 2 } },
        { label: 'Agradecer pela companhia e guardar as coisas.', response: 'Obrigado por ficar aqui comigo. Acho que amanhã vou me lembrar mais desta conversa do que de qualquer detalhe do trabalho.', effects: { flags: { sharedThanks: true }, partnerRelationship: 3 } }
      ]},
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Fechado. Se eu olhar para você e esquecer tudo, faz um sinal. Pode ser um aceno, um polegar para cima ou a expressão de alguém que está tentando lembrar o próprio nome.', requires: ['partnerWitty', 'sharedSignal'] },
      { type: 'line', speaker: 'alexandra', expression: 'smile', text: 'Combinado. Eu vou olhar para você antes de continuar. Às vezes só saber que alguém está acompanhando já ajuda a encontrar a próxima frase.', requires: ['partnerAlexandra', 'sharedSignal'] },
      { type: 'line', speaker: 'hikaru', expression: 'confident', text: 'Pode deixar. Se eu travar, você me dá um sinal. Só não faça parecer que está me dando uma dica durante uma partida — eu não quero que a plateia ache que preciso de ajuda.', requires: ['partnerHikaru', 'sharedSignal'] },
      { type: 'line', speaker: 'witty', expression: 'thoughtful', text: 'Que as pessoas saiam curiosas, mesmo que não lembrem cada lance. Se alguém voltar depois para perguntar mais, significa que a gente abriu uma porta.', requires: ['partnerWitty', 'sharedGoal'] },
      { type: 'line', speaker: 'alexandra', expression: 'warm', text: 'Eu queria que ninguém saísse achando que precisa ser especialista para gostar de uma boa ideia. Se uma pessoa fizer uma pergunta, já vai valer a pena.', requires: ['partnerAlexandra', 'sharedGoal'] },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Quero que entendam a ideia e depois queiram testar se conseguem encontrar uma resposta melhor. Curiosidade e competição combinam muito bem.', requires: ['partnerHikaru', 'sharedGoal'] },
      { type: 'line', speaker: 'witty', expression: 'celebrate', text: 'Eu também. Valeu por hoje, {name}. O trabalho ficou mais fácil porque você estava aqui — e porque emprestou o marca-texto, claro.', requires: ['partnerWitty', 'sharedThanks'] },
      { type: 'line', speaker: 'alexandra', expression: 'smile', text: 'Eu que agradeço. Foi bom dividir as ideias e a conversa. Amanhã a gente termina de contar essa história para a escola.', requires: ['partnerAlexandra', 'sharedThanks'] },
      { type: 'line', speaker: 'hikaru', expression: 'warm', text: 'Valeu. Não vou admitir isso na frente do Levy, mas fazer as coisas em dupla deixou a noite melhor.', requires: ['partnerHikaru', 'sharedThanks'] },
      { type: 'line', speaker: 'narrator', text: 'Vocês juntam os materiais, conferem que nada ficou esquecido e continuam conversando por mais alguns minutos sobre assuntos da escola e coisas que gostariam de aprender. A apresentação fica para amanhã; por enquanto, a noite pertence à amizade.' },
      { type: 'line', speaker: 'player', expression: 'smile', text: 'A gente continua mais um pouco e depois guarda o material. Amanhã vai ser um dia grande, mas pelo menos não vou entrar na sala sozinho.' },
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'Nem pensar. Amanhã eu vou estar lá. E se eu esquecer a primeira frase, você faz aquela cara de “vai, Witty” que já funciona.', requires: ['partnerWitty'] },
      { type: 'line', speaker: 'alexandra', expression: 'confident', text: 'Amanhã eu vou estar ao seu lado. Se alguém fizer uma pergunta difícil, a gente pensa na resposta junto.', requires: ['partnerAlexandra'] },
      { type: 'line', speaker: 'hikaru', expression: 'smile', text: 'Vou estar lá. E, se você esquecer a fala, eu espero dois segundos antes de provocar. Talvez três.', requires: ['partnerHikaru'] },
      { type: 'line', speaker: 'narrator', text: 'A preparação termina tarde. O trabalho continua fora de vista, mas a conversa deixa de parecer uma tarefa e vira uma lembrança compartilhada.' },
      { type: 'scene', scene: 'black', chapter: 'INTERVALO · VÉSPERA DA APRESENTAÇÃO' },
      { type: 'line', speaker: 'narrator', text: 'Você arruma as coisas e vai dormir. Amanhã, a escola inteira vai entrar na sala do clube.' }
    ],
    day4: [
      { type: 'scene', scene: 'street', chapter: 'DIA 4 · A APRESENTAÇÃO', day: 4 },
      { type: 'line', speaker: 'narrator', text: 'Você acorda e encontra Witty na rua de sempre. A caminho da escola, ele tenta ensaiar uma introdução sem transformar cada frase em um trocadilho.' },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Hoje tem plateia de verdade. Se eu olhar para o tabuleiro, é concentração. Se eu olhar para o teto, estou procurando inspiração. Se eu olhar para você, é porque esqueci a fala.' },
      { type: 'scene', scene: 'club', chapter: 'DIA 4 · A ESCOLA INTEIRA', day: 4 },
      { type: 'line', speaker: 'narrator', text: 'Os convidados entram e se acomodam ao redor das mesas. Levy deixa o caderno de lado. No centro da sala, as peças estão prontas para a demonstração; hoje o tabuleiro de cada apresentação vai avançar lance por lance.' },
      { type: 'line', speaker: 'witty', expression: 'smile', mood: 'apresentando', text: 'Meu nome é Witty Alien, e eu gostaria de apresentar o Alien Gambit contra a Defesa Caro-Kann. A sequência é 1.e4 c6 2.d4 d5 3.Cc3 dxe4 4.Cxe4 Cf6 5.Cg5 h6 6.Cxf7 Rxf7 7.Cf3. É uma linha associada a mim, mas o nome não tem classificação ECO oficial.' },
      { type: 'school-demo', presenter: 'witty' },
      { type: 'line', speaker: 'witty', expression: 'warm', text: 'Agora a Alexandra vai apresentar o dela.' },
      { type: 'line', speaker: 'alexandra', expression: 'smile', mood: 'apresentando', text: 'Oi! Meu nome é Alexandra, e eu vou mostrar uma armadilha de ganância no Gambito da Dama Aceito. Depois de 1.d4 d5 2.c4 dxc4 3.e3 b5 4.a4 c6 5.axb5 cxb5 6.Df3, as brancas exploram a diagonal até a torre de a8. Na linha demonstrada, 8.Db7 ganha material; não é xeque-mate.' },
      { type: 'school-demo', presenter: 'alexandra' },
      { type: 'line', speaker: 'alexandra', expression: 'confident', text: 'Agora o Hikaru vai apresentar.' },
      { type: 'line', speaker: 'hikaru', expression: 'smile', mood: 'apresentando', text: 'Meu nome é Hikaru Nakamura, e esse é o Gambito Muzio Duplo, ECO C37. A linha segue 1.e4 e5 2.f4 exf4 3.Cf3 g5 4.Bc4 g4 5.O-O gxf3 6.Dxf3 Df6 7.e5 Dxe5 8.Bxf7+. As brancas entregam primeiro o cavalo e depois o bispo para expor o rei.' },
      { type: 'school-demo', presenter: 'hikaru' },
      { type: 'line', speaker: 'hikaru', expression: 'focused', text: 'E agora... {name} vai apresentar.' },
      { type: 'line', speaker: 'player', expression: 'smile', mood: 'apresentando', text: 'Oi! Meu nome é {name}, e eu preparei {schoolOpening}.' },
      { type: 'school-demo', presenter: 'player' },
      { type: 'line', speaker: 'narrator', text: 'Os convidados agradecem, guardam as cadeiras e saem da sala. A apresentação terminou; a atividade diária do clube ainda não.' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Bom trabalho, pessoal. Agora vamos à nossa partida diária. Escolha com quem quer jogar.' },
      { type: 'daily-match' }, { type: 'chosen-disappears' },
      { type: 'line', speaker: 'narrator', text: 'Quando a partida termina, {vanished} já não está na sala. A cadeira está vazia, e a lista parece dizer que sempre esteve assim.', whisper: 'UMA ESCOLHA FOI REMOVIDA DO REGISTRO.' },
      { type: 'denial' },
      { type: 'line', speaker: 'levy', expression: 'thoughtful', text: '{vanished}? Não havia ninguém com esse nome na rodada. Você deve estar cansado depois da partida.' },
      { type: 'choice', speaker: 'player', expression: 'thoughtful', text: 'A cadeira vazia incomoda. O que você faz?', options: [
        { label: 'Defender sua lembrança e guardar uma cópia da pauta.', response: 'Você fotografa a folha antes que Levy a recolha. O arquivo mantém o nome escolhido, embora a tela tente apagá-lo.', effects: { clues: ['erased-roster'], files: ['corrupt-note'], flags: { investigated: true }, corruption: 8 } },
        { label: 'Perguntar a Levy diretamente sobre a pessoa desaparecida.', response: '“Não há ninguém para perguntar”, ele responde, olhando para a tela por um instante.', effects: { relationships: { levy: 2 }, flags: { trustLevy: true }, corruption: 6 } },
        { label: 'Anotar os lances e procurar uma prova depois.', response: 'Você copia cada lance da partida. O registro ainda carrega o nome do adversário.', effects: { files: ['match-log'], flags: { investigated: true }, corruption: 5 } }
      ]},
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Amanhã teremos outro tema de casa. Escolha algo diferente do que já apresentou.' },
      { type: 'scene', scene: 'black', chapter: 'INTERVALO · VOLTA PARA CASA' },
      { type: 'scene', scene: 'bedroom', chapter: 'DIA 4 · FIM DA APRESENTAÇÃO' },
      { type: 'line', speaker: 'narrator', text: 'Em casa, você deixa as anotações de lado e se deita. A apresentação parece distante agora que a sala está quieta.' },
      { type: 'scene', scene: 'black', chapter: 'INTERVALO · A PRÓXIMA MANHÃ' },
      { type: 'line', speaker: 'narrator', text: 'A tela fica preta. Depois de uma noite curta, começa outro dia de clube.' }
    ]
  });
  Object.assign(scripts, {
    day5: [
      { type: 'scene', scene: 'street', chapter: 'DIA 5 · O CAMINHO', day: 5 },
      { type: 'line', speaker: 'narrator', text: 'A manhã começa na rua conhecida. Você caminha para a escola; o espaço ao seu lado parece grande demais.', requires: ['wittyGone'] },
      { type: 'line', speaker: 'witty', expression: 'smile', text: 'Bom dia. A gente sempre passa por esta esquina, mas hoje parece que ela está esperando uma fala que ainda não aconteceu.', unless: ['wittyGone'] },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Anotei o que aconteceu ontem. Não quero deixar a memória preencher os espaços sozinha.' },
      { type: 'scene', scene: 'club', chapter: 'DIA 5 · OUTRA PÁGINA', day: 5 },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Vamos continuar. Mostre seu tema de casa e depois escolha quem ainda está no clube para a partida diária.' },
      { type: 'line', speaker: 'alexandra', expression: 'thoughtful', text: 'Se houver alguma coisa estranha na lista, guarde uma cópia antes de conversar com o Levy.', unless: ['alexandraGone'] },
      { type: 'static-board' }, { type: 'openings' }, { type: 'clear-static-board' },
      { type: 'daily-match' }, { type: 'chosen-disappears' },
      { type: 'line', speaker: 'narrator', text: 'A cadeira de {vanished} fica vazia no instante em que o relógio para. O registro da partida continua, mas a linha de presença perde uma palavra.' },
      { type: 'denial' },
      { type: 'line', speaker: 'levy', expression: 'thoughtful', text: 'Você está olhando para um lugar vazio e tentando transformá-lo em alguém. Vamos manter a reunião no que conseguimos provar.' },
      { type: 'choice', speaker: 'player', expression: 'thoughtful', text: 'A explicação parece pronta demais. Como responde?', options: [
        { label: '“O arquivo da partida prova quem estava aqui.”', response: 'Você abre o registro. Levy pede para ver a tela, mas não toca nela.', effects: { clues: ['erased-roster'], files: ['match-log'], flags: { investigated: true }, relationships: { levy: -1 } } },
        { label: '“Não quero discutir. Só vou guardar a cópia.”', response: 'Você salva o arquivo e o coloca junto das outras provas.', effects: { files: ['corrupt-note'], flags: { investigated: true }, corruption: 8 } },
        { label: '“Talvez eu esteja cansado.”', response: 'Levy concorda depressa. A lista continua aberta entre vocês.', effects: { relationships: { levy: 1 }, flags: { trustLevy: true } } }
      ]},
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Para amanhã, outra ideia inédita. Você não precisa repetir nada para provar que aprendeu.' },
      { type: 'scene', scene: 'black', chapter: 'INTERVALO · DUAS CÓPIAS' },
      { type: 'line', speaker: 'narrator', text: 'Você leva os registros para casa. Uma das miniaturas muda para branco; o texto do arquivo continua legível.' }
    ],
    day6: [
      { type: 'scene', scene: 'street', chapter: 'DIA 6 · O ÚLTIMO CAMINHO', day: 6 },
      { type: 'line', speaker: 'narrator', text: 'A rua está quieta. Você segue para a escola sem saber se alguém deveria estar caminhando ao seu lado.' },
      { type: 'line', speaker: 'witty', expression: 'thoughtful', text: 'Eu queria dizer alguma coisa engraçada, mas hoje não encontrei uma que parecesse certa.', unless: ['wittyGone'] },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Se alguém sumiu, eu vou lembrar. Mesmo que a lista diga outra coisa.' },
      { type: 'scene', scene: 'club', chapter: 'DIA 6 · A ÚLTIMA RODADA', day: 6 },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Última rodada da sequência. Apresente seu tema de casa; depois, escolha um dos integrantes que ainda está presente.' },
      { type: 'static-board' }, { type: 'openings' }, { type: 'clear-static-board' },
      { type: 'line', speaker: 'narrator', text: 'As peças da demonstração permanecem paradas. O fichário, não: a folha de presença vira sozinha para uma página em branco.' },
      { type: 'daily-match' }, { type: 'chosen-disappears' },
      { type: 'line', speaker: 'narrator', text: 'Depois da partida, o último nome escolhido some da lista. A cadeira vazia é a única coisa que a sala não consegue esconder.' },
      { type: 'line', speaker: 'levy', expression: 'shocked', mood: 'o sorriso falha', text: 'Não existe ninguém faltando. Você está confundindo as páginas. A reunião de hoje foi só entre nós.' },
      { type: 'choice', speaker: 'player', expression: 'thoughtful', text: 'Agora há provas suficientes para insistir. O que você faz?', options: [
        { label: 'Reunir todos os registros em uma pasta.', response: 'Você junta as partidas e as anotações. Nomes apagados continuam nos arquivos que Levy não alcançou.', effects: { clues: ['erased-roster', 'final-record'], files: ['match-log', 'corrupt-note', 'final-record'], flags: { investigated: true }, corruption: 12 } },
        { label: 'Perguntar por que Levy continua sorrindo.', response: '“Porque alguém precisa manter a reunião funcionando”, diz ele. O sorriso desaparece antes do fim da frase.', effects: { relationships: { levy: -2 }, clues: ['levy-line'], files: ['levy-note'], corruption: 10 } },
        { label: 'Esperar e observar o que ele fará amanhã.', response: 'Você não discute. Levy fecha o fichário com cuidado demais.', effects: { relationships: { levy: 1 }, files: ['corrupt-note'], flags: { trustLevy: true }, corruption: 6 } }
      ]},
      { type: 'line', speaker: 'levy', expression: 'thoughtful', text: 'Amanhã teremos uma apresentação especial e um último tema de casa. Vou separar a sala.' },
      { type: 'scene', scene: 'black', chapter: 'INTERVALO · A SALA VAZIA' },
      { type: 'line', speaker: 'narrator', text: 'Em casa, os registros ficam abertos sobre a mesa. Na tela escura, você vê a sala refletida sem conseguir contar as cadeiras.' }
    ],
    day7: [
      { type: 'scene', scene: 'street', chapter: 'DIA 7 · A APRESENTAÇÃO ESPECIAL', day: 7 },
      { type: 'line', speaker: 'narrator', text: 'Você acorda e vai para a escola pela rua de sempre. Não há ninguém ao seu lado. Ainda assim, um passo imaginário acompanha o seu por alguns metros.' },
      { type: 'line', speaker: 'player', expression: 'thoughtful', text: 'Hoje vou apresentar uma ideia nova. Preciso que pelo menos uma coisa nesta semana ainda seja minha.' },
      { type: 'scene', scene: 'club', chapter: 'DIA 7 · ARQUIVO DE IDEIAS', day: 7 },
      { type: 'line', speaker: 'levy', expression: 'thoughtful', text: 'A apresentação especial de hoje reúne as ideias que ficaram registradas no clube. Antes dela, faça seu último tema de casa: uma abertura, defesa ou gambito que ainda não tenha apresentado.' },
      { type: 'static-board' }, { type: 'openings' }, { type: 'clear-static-board' },
      { type: 'line', speaker: 'narrator', text: 'A atividade especial está preparada como uma mesa de estudo de arquivos. O tabuleiro é apenas ilustrativo; a próxima partida diária será jogada separadamente.' },
      { type: 'line', speaker: 'levy', expression: 'smile', text: 'Agora só falta nossa partida. Escolha jogar comigo. Depois, podemos conversar sem o grupo interrompendo.' },
      { type: 'daily-match' },
      { type: 'line', speaker: 'levy', expression: 'thoughtful', text: 'A semana terminou. Amanhã eu conto por que guardei os arquivos e por que esperei você chegar.' },
      { type: 'scene', scene: 'black', chapter: 'INTERVALO · O ÚLTIMO REGISTRO' },
      { type: 'line', speaker: 'narrator', text: 'Você vai para casa. A rua some quando a tela fica preta; desta vez, a manhã seguinte não traz uma caminhada compartilhada.' }
    ],
    day8: buildAfterStory()
  });

  function startNewGame() {
    const previousName = state.playerName || 'Jogador';
    openOverlay('Escolha seu nome', `<p>Como o clube deve chamar você?</p><form id="nameForm" class="input-row"><input id="playerNameInput" maxlength="20" value="${esc(previousName === 'Jogador' ? '' : previousName)}" placeholder="Seu nome" required><button class="primary" type="submit">Entrar no clube</button></form><p class="title-foot">O nome aparece nos diálogos e nos arquivos da história.</p>`, 'NOVA HISTÓRIA');
    $('#playerNameInput')?.focus();
  }
  function beginStory(name) {
    state = freshState();
    state.playerName = (name || 'Jogador').trim().slice(0, 20) || 'Jogador';
    state.scriptId = 'day1';
    state.index = 0;
    closeOverlay();
    setScreen('game');
    musicStep = 0; startMusic();
    renderCurrent();
    persistAutosave();
  }
  function continueStory() {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE); } catch { notify('O armazenamento local está bloqueado neste navegador.'); return; }
    if (!raw) { notify('Ainda não há uma história salva.'); return; }
    try {
      restoreState(JSON.parse(raw));
      resumeSavedGame();
    } catch { notify('O arquivo de salvamento não pôde ser lido.'); }
  }
  function showChoiceEvent(event) {
    choiceOverride = event;
    clearInterval(typingTimer);
    isTyping = false;
    const tone = affectionTier();
    const voice = event.type === 'after-chat'
      ? { text: textTemplate(event.text), expression: tone.expression, mood: tone.mood }
      : afterstoryVoice(textTemplate(event.text), event.speaker || 'narrator');
    fullText = voice.text;
    els.text.textContent = fullText;
    els.choices.innerHTML = '';
    els.openingForm.classList.add('hidden');
    renderSpeaker(event.speaker || 'narrator', voice.expression || event.expression, voice.mood || event.mood, event.group, event.allowGone, event.far);
    addHistory(els.speaker.textContent, fullText, 'prompt');
    for (const [index, option] of event.options.entries()) {
      const button = document.createElement('button');
      button.className = 'choice-button';
      button.dataset.choiceIndex = String(index);
      button.textContent = option.label;
      button.disabled = !!option.disabled;
      if (option.disabled) button.title = option.disabledReason || 'Este integrante não está no clube.';
      els.choices.append(button);
    }
    els.choices.classList.remove('hidden');
    persistAutosave();
  }
  function chooseOption(index) {
    const event = choiceOverride || getScript()[state.index];
    const option = event?.options?.[index];
    if (!option) return;
    choiceOverride = null;
    chirp('click');
    if (option.action === 'daily-match') {
      if (option.disabled) { showDailyMatchEvent(); return; }
      addHistory(state.playerName, option.label, 'choice');
      if (option.opponent === 'hikaru') {
        challengeReturn = 'daily';
        showHikaruConfirm();
        return;
      }
      state.index++;
      persistAutosave();
      startMatch(option.opponent, true);
      return;
    }
    if (event?.type === 'after-chat') {
      applyEffects({ affection: option.affection || 0 });
      addHistory(state.playerName, option.label, 'after-story-choice');
      state.afterstoryReply = option.levyReply || '';
      state.afterStoryMinutes = Math.min(180, (Number(state.afterStoryMinutes) || 0) + 5);
      state.index++;
      els.choices.classList.add('hidden');
      if (option.response) state.pendingLine = { speaker: option.responseSpeaker || 'player', text: option.response, expression: option.responseExpression || 'smile', mood: option.responseMood || 'respondendo a Levy', group: !!option.responseGroup, far: !!option.responseFar };
      updateAffectionUI(); persistAutosave(); renderCurrent(); return;
    }
    applyEffects(option.effects);
    addHistory(state.playerName, option.label, 'choice');
    if (!event.ephemeral) state.index++;
    els.choices.classList.add('hidden');
    if (option.response) {
      state.pendingLine = { speaker: option.responseSpeaker || 'player', text: option.response, expression: option.responseExpression || 'smile', mood: option.responseMood || '', group: !!option.responseGroup, far: !!option.responseFar };
    }
    if (option.action === 'start-hikaru') { persistAutosave(); startMatch('hikaru', true); return; }
    if (option.action === 'finish-ending') { persistAutosave(); showEnding(evaluateEnding(option.endingHint)); return; }
    if (option.action === 'open-core') { state.flags.openedCore = true; state.flags.finalChoice = 'secret'; state.files = [...new Set([...state.files, 'levy-note', 'core-index'])]; }
    persistAutosave();
    renderCurrent();
  }
  function showHikaruEvent() {
    showChoiceEvent({
      ephemeral: false,
      speaker: 'hikaru', expression: 'smile', mood: 'desafio',
      text: 'Hikaru encosta a mão no relógio. “Uma partida normal, sem atalhos. Você tem certeza?”',
      options: [
        { label: 'SIM. Jogar uma partida legal contra Hikaru.', response: 'Você confirma. Hikaru aperta o relógio e inclina o tabuleiro para os dois lados.', responseSpeaker: 'player', action: 'start-hikaru' },
        { label: 'NÃO. Voltar à conversa anterior.', response: '“Tudo bem. A partida continua aqui quando você quiser.” Hikaru recua a cadeira e a sala retoma o ritmo.', response: 'player' }
      ]
    });
  }
  function showEndingChoice() {
    const choices = [
      { label: 'Fechar o fichário e aceitar que nem toda memória volta.', endingHint: 'normal' },
      { label: 'Aceitar a oferta de Levy para manter o clube “em ordem”.', endingHint: 'levy', effects: { flags: { finalChoice: 'levy' } } },
      { label: 'Sair com as cópias e preservar o que vocês lembram.', endingHint: 'alternate', effects: { flags: { finalChoice: 'leave' } } }
    ];
    if (state.clues.length >= 2 || state.files.length >= 5) choices.push({ label: 'Comparar as pistas e abrir o arquivo de origem.', endingHint: 'secret', effects: { flags: { openedCore: true, finalChoice: 'secret' }, files: ['levy-note', 'core-index'] } });
    if (state.flags.playedHikaru && state.clues.length >= 3 && state.flags.investigated) choices.push({ label: 'Reunir os registros de Witty, Hikaru e Alexandra e confrontar Levy.', endingHint: 'true', effects: { flags: { openedCore: true, finalChoice: 'true' }, files: ['levy-note', 'core-index'] } });
    showChoiceEvent({ ephemeral: false, speaker: 'narrator', text: 'A porta está aberta. O fichário, também. Você pode sair, confiar em Levy ou seguir as pistas até o fim. O que decide o que ainda pode ser lembrado?', options: choices.map(option => ({ ...option, action: option.action || 'finish-ending' })) });
    // The first option has an implicit ending action; the rest carry their ending hints.
    choiceOverride.options = choices.map(option => ({ ...option, action: option.action || 'finish-ending' }));
  }
  function evaluateEnding(hint) {
    if (hint === 'true' || (state.flags.openedCore && state.flags.playedHikaru && state.clues.length >= 4 && state.flags.finalChoice === 'true')) return 'true';
    if (hint === 'levy' || state.flags.finalChoice === 'levy' || (state.flags.trustLevy && state.relationships.levy >= 3 && state.flags.finalChoice !== 'leave')) return 'levy';
    if (hint === 'secret' || state.flags.finalChoice === 'secret' || (state.clues.length >= 4 && state.files.length >= 6)) return 'secret';
    if (hint === 'alternate' || state.flags.finalChoice === 'leave' || (state.relationships.alexandra >= 2 && state.flags.investigated)) return 'alternate';
    return 'normal';
  }
  const endings = {
    normal: { title: 'Uma partida suspensa', symbol: '½', body: 'Você fecha o fichário e sai antes que a sala possa pedir uma resposta. A rua continua no lugar. O clube, nas lembranças, vira uma história sem último lance — incompleta, mas sua.' },
    levy: { title: 'O presidente do clube', symbol: '♔', body: 'Levy agradece sua confiança e promete manter o clube intacto. Por um tempo, tudo parece estável. Depois você nota que todas as atas têm a mesma caligrafia e que cada escolha começa a soar como uma sugestão dele.' },
    alternate: { title: 'Cópias fora do tabuleiro', symbol: '♧', body: 'Você e Alexandra deixam a sala com cópias dos registros. Não recuperam todas as lembranças, mas decidem contá-las em voz alta, uma por uma. A história não fica perfeita; fica compartilhada.' },
    secret: { title: 'A linha que faltava', symbol: '⌘', body: 'As pistas revelam uma sequência de alterações: cada nome apagado reduziu as opções de Levy até ele parecer a única voz que restava. Você encontra os registros de Witty, Hikaru e Alexandra guardados nos próprios movimentos.' },
    true: { title: 'A posição completa', symbol: '♕', body: 'Você reúne as partidas, as anotações e as lembranças que o clube tentou negar. Levy admite que alterou a narrativa para controlar o resultado. Você restaura os registros dentro do jogo e devolve a cada pessoa o direito de escolher seu próximo lance.' },
    'afterstory-death': { title: 'O último lance', symbol: '♚', body: 'A tela escurece. A história termina dentro do jogo, sem imagens gráficas.' }
  };
  function showEnding(id) {
    const ending = endings[id] || endings.normal;
    state.ending = id in endings ? id : 'normal';
    state.endingsUnlocked ||= [];
    if (!state.endingsUnlocked.includes(state.ending)) state.endingsUnlocked.push(state.ending);
    state.endingCount = state.ending === 'afterstory-death' ? 1 : state.endingsUnlocked.length;
    try {
      const collection = JSON.parse(localStorage.getItem('gotham.endings') || '[]');
      if (!collection.includes(state.ending)) collection.push(state.ending);
      localStorage.setItem('gotham.endings', JSON.stringify(collection));
    } catch {}
    persistAutosave();
    stopMusic();
    setScreen('title');
    openOverlay(ending.title, `<div class="ending-card"><div class="ending-symbol">${ending.symbol}</div><h3>${esc(ending.title)}</h3><p>${esc(ending.body)}</p><p class="eyebrow">FINAL ${state.endingCount} · ${esc(state.playerName)}</p><button class="primary" data-action="play-again">Jogar novamente</button> <button data-action="open-archives">Ver arquivos</button></div>`, 'FIM DE CAPÍTULO');
    chirp('reveal');
  }
  function finishChapter() {
    if (/^day[1-7]$/.test(state.scriptId)) {
      state.scriptId = `day${Number(state.scriptId.slice(3)) + 1}`;
      state.day = Number(state.scriptId.slice(3)); state.index = 0;
      if (state.scriptId === 'day8') {
        state.affection = Math.max(-1, Math.min(100, 66 + (state.relationships.levy || 0) * 2));
        state.afterStoryMinutes = 0;
      }
      updateAffectionUI(); persistAutosave(); renderCurrent(); return;
    }
    if (state.scriptId === 'day8' && !state.ending) showEnding('afterstory-death');
    else if (state.ending) setScreen('title');
  }
  function getFileCatalog() {
    return [
      ['club-minutes', 'Ata da primeira reunião', 'A pauta de boas-vindas. Um espaço parece ter sido raspado depois da reunião.'],
      ['witty-card', 'Cartão do Alien Gambit', 'A letra de Witty explica a ideia fictícia e lembra: “Se eu faltar, olha no caderno.”'],
      ['witty-erasure', 'Registro de Witty', 'O nome de Witty foi apagado depois da partida que você escolheu jogar contra ele. O registro do Alien Gambit e o caminho da manhã continuam no arquivo.'],
      ['hikaru-erasure', 'Registro de Hikaru', 'A lista do clube nega a presença de Hikaru, mas o PGN e a partida diária que você escolheu continuam preservados.'],
      ['alexandra-erasure', 'Registro de Alexandra', 'A pauta foi reescrita após a partida diária contra Alexandra. Uma cópia da nota dela ainda existe.'],
      ['opening-log', 'Caderno de aberturas', 'Um caderno visual com uma página por dia, temas do protagonista e dos integrantes, classificação e ECO quando disponíveis.'],
      ['school-presentation', 'Apresentação da escola', 'Registro dos quatro expositores, das linhas demonstradas lance a lance e das reações da plateia.'],
      ['match-log', 'Registro das partidas', 'Cada partida salva o adversário, o resultado, os lances em SAN e PGN e a abertura reconhecida.'],
      ['morning-route', 'Rota da manhã', 'Uma anotação sobre o caminho até a escola. As casas, a ordem e a piada de Witty coincidem com a lembrança do jogador.'],
      ['corrupt-note', 'Lista raspada', 'A nota diz que o clube precisa ter quatro nomes. A caligrafia pertence a Levy.'],
      ['alexandra-note', 'Nota de Alexandra', '“Uma cópia não é a verdade toda, mas nos dá algo que não depende de uma única pessoa.”'],
      ['hikaru-pgn', 'PGN da partida contra Hikaru', 'Registro local da partida funcional, incluindo lances, resultado e adversário. A lista do clube nega que ela tenha acontecido.'],
      ['levy-note', 'Anotação de Levy', '“A história fica mais simples quando ninguém pode escolher outra coisa.”'],
      ['final-record', 'Registro de saída', 'Uma cópia das lembranças foi guardada fora do fichário do clube.'],
      ['core-index', 'Índice do arquivo de origem', 'As datas das alterações e os nomes dos arquivos internos do jogo — sem acesso a arquivos reais do computador.']
    ];
  }
  function openArchives() {
    const catalog = getFileCatalog();
    const unlocked = catalog.filter(([id]) => state.files.includes(id) || state.clues.includes(id));
    let content = `<p>${unlocked.length} arquivo(s) recuperado(s) de ${catalog.length}. Os arquivos secretos são registros fictícios dentro do jogo.</p>`;
    if (!unlocked.length) content += '<div class="file-view">Ainda não há registros recuperados. Continue a história e preste atenção às inconsistências.</div>';
    content += '<div class="archive-grid">' + unlocked.map(([id, name, description]) => `<article class="archive-item"><div><b>${esc(name)}</b><small>${esc(description)}</small></div><button data-action="read-file" data-file="${esc(id)}">Abrir</button></article>`).join('') + '</div>';
    let collected = [];
    try { collected = JSON.parse(localStorage.getItem('gotham.endings') || '[]'); } catch {}
    content += `<h3>Final do arco principal · ${collected.includes('afterstory-death') ? '1' : '0'}/1</h3><p>${collected.includes('afterstory-death') ? 'O último lance' : 'Ainda não concluído.'}</p>`;
    content += `<h3>Retratos preservados</h3><div class="archive-grid">${Object.keys(portraits).map(key => `<div class="archive-item"><div><b>${esc(characters[key].name)}</b><small>${Object.keys(portraits[key]).length} expressões integradas</small></div><button data-action="show-portraits" data-person="${key}">Ver retratos</button></div>`).join('')}</div>`;
    openOverlay('Arquivos secretos', content, 'MEMÓRIA DO CLUBE');
  }
  function readFile(id) {
    const catalog = getFileCatalog();
    const item = catalog.find(([fileId]) => fileId === id);
    if (!item || !(state.files.includes(id) || state.clues.includes(id))) { notify('Esse arquivo ainda está bloqueado.'); return; }
    const erasedCharacter = { 'witty-erasure': 'witty', 'hikaru-erasure': 'hikaru', 'alexandra-erasure': 'alexandra' }[id];
    if (erasedCharacter && !state.flags[`${erasedCharacter}Gone`]) { notify('Esse registro ainda não foi apagado na história.'); return; }
    const extra = id === 'school-presentation' ? state.history.filter(row => row.kind === 'school-presentation' || row.kind === 'school-demo-move').map(row => `• ${row.text}`).join('\n') : '';
    const recordedMatches = id === 'match-log' ? state.matches : id === 'hikaru-pgn' ? state.matches.filter(match => match.opponent === 'Hikaru Nakamura') : [];
    const matches = recordedMatches.map(match => `${match.opponent} · ${match.opening}\n${match.pgn}\nResultado: ${match.result}`).join('\n\n');
    if (id === 'opening-log') {
      openNotebookArchive(state.day);
      return;
    }
    let visual = '';
    if (erasedCharacter) {
      const expression = erasedCharacter === 'witty' ? 'surprised' : erasedCharacter === 'hikaru' ? 'surprised' : 'thoughtful';
      const image = portraitPath(erasedCharacter, expression);
      visual = `<figure class="erasure-media" style="--erasure-image:url('${esc(image)}')"><img class="erasure-photo" src="${esc(image)}" alt="Retrato corrompido de ${esc(characters[erasedCharacter].name)}"><span class="erasure-stripe" aria-hidden="true"></span><figcaption>ARQUIVO DE PERSONAGEM · DELETADO</figcaption></figure>`;
    }
    openOverlay(item[1], `${visual}<div class="file-view">${esc(item[2])}${extra ? `\n\n${esc(extra)}` : ''}${matches ? `\n\n${esc(matches)}` : ''}</div>`, erasedCharacter ? 'ARQUIVO CORROMPIDO' : 'ARQUIVO RECUPERADO');
  }
  function showPortraitGallery(person) {
    const key = person;
    if (!portraits[key]) return;
    const imgs = Object.entries(portraits[key]).map(([expression, path]) => `<figure style="margin:0;min-width:120px;text-align:center"><img src="${path}" alt="${esc(characters[key].name)} — ${esc(expression)}" style="height:170px;max-width:130px;object-fit:contain"><figcaption>${esc(expression)}</figcaption></figure>`).join('');
    openOverlay(`Retratos · ${characters[key].name}`, `<div style="display:flex;flex-wrap:wrap;gap:1rem;justify-content:center">${imgs}</div>`, 'GALERIA DE EXPRESSÕES');
  }
  function openHistory() {
    const lines = state.history.slice().reverse().slice(0, 300);
    const content = lines.length ? `<ol class="history-list">${lines.map(row => `<li><b>${esc(row.speaker)}</b> · ${esc(row.text)} <small>— dia ${row.day}</small></li>`).join('')}</ol>` : '<p>O histórico aparecerá aqui conforme a história avança.</p>';
    openOverlay('Histórico de conversa', content, 'CADERNO DO JOGADOR');
  }
  function openSettings() {
    openOverlay('Configurações', `<div class="settings-grid">
      <label for="volumeSetting">Volume dos efeitos</label><input id="volumeSetting" type="range" min="0" max="1" step=".05" value="${settings.volume}">
      <label for="speedSetting">Velocidade do texto</label><select id="speedSetting"><option value="48">Calma</option><option value="30">Normal</option><option value="14">Rápida</option></select>
      <label for="scaleSetting">Tamanho do texto</label><select id="scaleSetting"><option value=".9">Compacto</option><option value="1">Normal</option><option value="1.15">Grande</option></select>
      <label for="motionSetting">Transições animadas</label><input id="motionSetting" type="checkbox" ${settings.motion ? 'checked' : ''}>
      <label for="soundSetting">Efeitos sonoros</label><input id="soundSetting" type="checkbox" ${settings.sound ? 'checked' : ''}>
      <label for="musicSetting">Trilha original de fundo</label><input id="musicSetting" type="checkbox" ${settings.music ? 'checked' : ''}>
    </div><p class="title-foot">As preferências são guardadas neste navegador.</p>`, 'PREFERÊNCIAS');
    $('#speedSetting').value = String(settings.textSpeed);
    $('#scaleSetting').value = String(settings.textScale);
  }
  function applySettingsFromForm(target) {
    const input = target;
    if (input.id === 'volumeSetting') settings.volume = Number(input.value);
    if (input.id === 'speedSetting') settings.textSpeed = Number(input.value);
    if (input.id === 'scaleSetting') settings.textScale = Number(input.value);
    if (input.id === 'motionSetting') settings.motion = input.checked;
    if (input.id === 'soundSetting') settings.sound = input.checked;
    if (input.id === 'musicSetting') settings.music = input.checked;
    if (!settings.sound || !settings.music || settings.volume <= 0) stopMusic(); else startMusic();
    document.documentElement.style.setProperty('--type-scale', String(settings.textScale));
    persistSettings();
  }
  function openSaves() {
    let auto = null;
    try { const autoRaw = localStorage.getItem(STORAGE); auto = autoRaw ? JSON.parse(autoRaw) : null; } catch {}
    const autoDate = auto ? new Date(auto.savedAt || 0).toLocaleString('pt-BR') : 'Ainda não há progresso automático';
    const content = `<p>O progresso automático é atualizado durante a história e depois de cada lance. Você também pode guardar seis versões manuais neste navegador.</p><div class="save-row autosave-row"><div><b>Salvamento automático</b><small>${auto ? `${esc(auto.playerName || 'Jogador')} · ${esc(auto.scriptId || 'história')} · ${autoDate}` : autoDate}</small></div><button data-action="load-autosave" ${auto ? '' : 'disabled'}>Carregar</button></div><div class="save-grid">` + [1, 2, 3, 4, 5, 6].map(slot => {
      const saved = loadJSON(`gotham.slot.${slot}`, null);
      let raw = null;
      try { raw = localStorage.getItem(`gotham.slot.${slot}`); } catch {}
      const date = raw ? new Date(saved.savedAt || 0).toLocaleString('pt-BR') : 'Vazio';
      return `<div class="save-row"><div><b>Espaço ${slot}</b><small>${raw ? `${esc(saved.playerName || 'Jogador')} · ${esc(saved.scriptId || '')} · ${date}` : 'Nenhum salvamento'}</small></div><button data-action="save-slot" data-slot="${slot}">Salvar</button><button data-action="load-slot" data-slot="${slot}" ${raw ? '' : 'disabled'}>Carregar</button></div>`;
    }).join('') + '</div>';
    openOverlay('Salvar / carregar', content, 'PROGRESSO LOCAL');
  }
  function saveSlot(slot) {
    try {
      persistAutosave();
      const copy = { ...state, saveVersion: 4, savedAt: Date.now() };
      localStorage.setItem(`gotham.slot.${slot}`, JSON.stringify(copy));
      notify(`Progresso salvo no espaço ${slot}.`);
    } catch { notify('Não foi possível salvar. Verifique se o navegador permite armazenamento local.'); }
    openSaves();
  }
  function loadSlot(slot) {
    let raw = null;
    try { raw = localStorage.getItem(`gotham.slot.${slot}`); } catch { notify('O armazenamento local está bloqueado neste navegador.'); return; }
    if (!raw) { notify('Esse espaço está vazio.'); return; }
    try { restoreState(JSON.parse(raw)); closeOverlay(); resumeSavedGame(); notify(`Espaço ${slot} carregado.`); }
    catch { notify('Esse salvamento está danificado.'); }
  }
  function loadAutosave() {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE); } catch { notify('O armazenamento local está bloqueado neste navegador.'); return; }
    if (!raw) { notify('Ainda não há uma história salva.'); return; }
    try { restoreState(JSON.parse(raw)); closeOverlay(); resumeSavedGame(); notify('Progresso automático carregado.'); }
    catch { notify('O progresso automático não pôde ser lido.'); }
  }
  function resumeSavedGame() {
    if (state.ending) { showEnding(state.ending); return; }
    if (state.activeMatch) { restoreActiveMatch(state.activeMatch); return; }
    currentMatch = null;
    setScreen('game');
    startMusic();
    renderCurrent();
  }
  function quickSave() {
    persistAutosave();
    notify('Progresso automático atualizado.');
  }

  function showHikaruConfirm() {
    openOverlay('Você tem certeza?', `<p>Hikaru espera ao lado do tabuleiro. Você quer jogar a partida diária contra ele?</p><div class="choice-list"><button class="primary" data-action="confirm-hikaru">SIM</button><button data-action="cancel-hikaru">NÃO</button></div>`, 'DESAFIO DE HIKARU');
  }
  function showDailyMatchEvent() {
    const order = ['levy', 'witty', 'hikaru', 'alexandra'];
    const options = order.map(key => {
      const character = characters[key];
      const gone = !!state.flags[`${key}Gone`];
      const hostOnly = key === 'levy' && state.day >= 4 && state.day <= 6;
      return { label: `${character.name}${gone ? ' · ausente' : hostOnly ? ' · organizando a rodada' : ` · ${character.tone}`}`, opponent: key, disabled: gone || hostOnly, disabledReason: gone ? `${character.name} não está mais no clube.` : 'Levy está organizando a rodada; escolha um dos integrantes disponíveis.', action: 'daily-match' };
    });
    const prompt = state.day >= 4 && state.day <= 6
      ? 'Hoje, Levy fica responsável pela organização. Escolha um integrante para a partida diária. O resultado desta escolha ficará registrado.'
      : 'A atividade de hoje é uma partida de verdade, com todas as regras do xadrez. Quem você escolhe para jogar? Hikaru pede confirmação antes do desafio.';
    showChoiceEvent({ ephemeral: true, speaker: 'narrator', text: prompt, options });
  }
  function startMatch(key, fromStory = false) {
    const character = characters[key];
    if (!character || state.flags[`${key}Gone`] || (key === 'levy' && state.day >= 4 && state.day <= 6)) { notify('Esse adversário não está disponível para a partida diária.'); return; }
    currentMatch = { key, opponent: character.name, style: character.style, chess: new Chess(), moves: [], fromStory, startedAt: Date.now(), finished: false, pendingPromotion: null };
    selectedSquare = null;
    boardFlipped = false;
    matchBusy = false;
    startMusic();
    closeOverlay();
    setScreen('match');
    els.opponentTitle.textContent = character.name;
    setOpponentFace(key === 'hikaru' ? 'smile' : character.first, 'pronto', '“Vamos ver o que você preparou.”');
    renderBoard();
    renderMoveList();
    updateMatchStatus();
    persistMatchSnapshot();
    chirp('transition');
  }
  function persistMatchSnapshot() {
    if (!currentMatch || currentMatch.finished) return;
    state.activeMatch = {
      key: currentMatch.key, opponent: currentMatch.opponent, style: currentMatch.style,
      fromStory: currentMatch.fromStory, startedAt: currentMatch.startedAt,
      fen: currentMatch.chess.fen(), moves: [...currentMatch.moves], boardFlipped
    };
    persistAutosave();
  }
  function restoreActiveMatch(saved) {
    const character = characters[saved?.key];
    if (!character) { state.activeMatch = null; setScreen('game'); renderCurrent(); return; }
    const replay = new Chess();
    let valid = true;
    for (const san of saved.moves || []) {
      try { replay.move(san); } catch { valid = false; break; }
    }
    const chess = valid && replay.fen() === saved.fen ? replay : new Chess(saved.fen || undefined);
    currentMatch = { key: saved.key, opponent: character.name, style: character.style, chess, moves: Array.isArray(saved.moves) ? [...saved.moves] : [], fromStory: !!saved.fromStory, startedAt: saved.startedAt || Date.now(), finished: false, pendingPromotion: null };
    selectedSquare = null;
    boardFlipped = !!saved.boardFlipped;
    startMusic();
    matchBusy = false;
    setScreen('match');
    els.opponentTitle.textContent = character.name;
    setOpponentFace(chess.isCheck() ? 'surprised' : 'focused', chess.isCheck() ? 'em xeque' : 'partida retomada', 'A partida foi carregada do último lance salvo.');
    renderBoard(); renderMoveList(); updateMatchStatus();
  }
  function setOpponentFace(expression, mood, reaction) {
    if (!currentMatch) return;
    const character = characters[currentMatch.key];
    els.opponentPortrait.src = portraitPath(currentMatch.key, expression || character.first);
    els.opponentPortrait.alt = `${character.name} — ${expression || 'sorrindo'}`;
    els.opponentMood.textContent = mood || 'concentrado';
    els.opponentReaction.textContent = reaction || '';
  }
  const pieceGlyph = {
    w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
    b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
  };
  function renderBoard() {
    if (!currentMatch) return;
    const chess = currentMatch.chess;
    const legalFrom = selectedSquare ? chess.moves({ square: selectedSquare, verbose: true }) : [];
    const targets = new Set(legalFrom.map(move => move.to));
    const captures = new Set(legalFrom.filter(move => move.captured || move.flags.includes('e')).map(move => move.to));
    const previous = currentMatch.moves.at(-1);
    const cells = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const fileIndex = boardFlipped ? 7 - x : x;
      const rank = boardFlipped ? y + 1 : 8 - y;
      const file = String.fromCharCode(97 + fileIndex);
      const square = `${file}${rank}`;
      const piece = chess.get(square);
      const isLight = (fileIndex + rank) % 2 === 1;
      const classes = ['square', isLight ? 'light' : 'dark'];
      if (selectedSquare === square) classes.push('selected');
      if (targets.has(square)) classes.push(captures.has(square) ? 'capture' : 'legal');
      if (previous && (previous.from === square || previous.to === square)) classes.push('last');
      const coordinate = (x === 0 ? `<i class="coord">${rank}</i>` : '') + (y === 7 ? `<i class="coord">${file}</i>` : '');
      const glyph = piece ? `<span class="piece ${piece.color === 'w' ? 'white-piece' : 'black-piece'}" aria-hidden="true">${pieceGlyph[piece.color][piece.type]}</span>` : '';
      cells.push(`<button class="${classes.join(' ')}" role="gridcell" data-square="${square}" aria-label="${square}${piece ? ` ${piece.color === 'w' ? 'branca' : 'preta'} ${piece.type}` : ''}">${glyph}${coordinate}</button>`);
    }
    els.board.innerHTML = cells.join('');
  }
  function updateMatchStatus() {
    if (!currentMatch) return;
    const chess = currentMatch.chess;
    if (chess.isCheckmate()) { els.matchStatus.textContent = 'Xeque-mate'; return; }
    if (chess.isDraw()) { els.matchStatus.textContent = chess.isStalemate() ? 'Afogamento · empate' : 'Empate'; return; }
    const turn = chess.turn() === 'w' ? 'Brancas' : 'Pretas';
    els.matchStatus.textContent = `${chess.turn() === 'w' ? 'Sua vez' : `${characters[currentMatch.key].short} joga`} · ${turn}${chess.isCheck() ? ' · XEQUE' : ''}`;
  }
  function renderMoveList() {
    if (!currentMatch) return;
    const moves = currentMatch.moves;
    const rows = [];
    for (let i = 0; i < moves.length; i += 2) rows.push(`<li>${esc(moves[i])}${moves[i + 1] ? ` &nbsp; ${esc(moves[i + 1])}` : ''}</li>`);
    els.moveList.innerHTML = rows.join('') || '<li>Partida iniciada. Faça o primeiro lance.</li>';
    els.moveList.scrollTop = els.moveList.scrollHeight;
  }
  function clickSquare(square) {
    if (!currentMatch || currentMatch.finished || matchBusy || currentMatch.chess.turn() !== 'w') return;
    const chess = currentMatch.chess;
    const piece = chess.get(square);
    if (selectedSquare) {
      const candidates = chess.moves({ square: selectedSquare, verbose: true }).filter(move => move.to === square);
      if (candidates.length) {
        const promotions = candidates.filter(move => move.promotion);
        if (promotions.length) { currentMatch.pendingPromotion = { from: selectedSquare, to: square }; showPromotionMenu(); return; }
        playPlayerMove(selectedSquare, square);
        return;
      }
    }
    if (piece && piece.color === 'w') selectedSquare = square;
    else selectedSquare = null;
    renderBoard();
  }
  function showPromotionMenu() {
    openOverlay('Promoção de peão', '<p>Escolha a peça para a promoção:</p><div class="choice-list"><button data-action="promote" data-piece="q">♕ Dama</button><button data-action="promote" data-piece="r">♖ Torre</button><button data-action="promote" data-piece="b">♗ Bispo</button><button data-action="promote" data-piece="n">♘ Cavalo</button></div>', 'JOGADA LEGAL');
  }
  function evaluateTacticalMove(move) {
    const value = { p: 1, n: 3.1, b: 3.25, r: 5, q: 9, k: 0 };
    const centerDist = (square) => {
      const file = square.charCodeAt(0) - 97, rank = Number(square[1]) - 1;
      return Math.abs(file - 3.5) + Math.abs(rank - 3.5);
    };
    let score = move.captured ? value[move.captured] : 0;
    score -= move.captured ? value[move.piece] * .06 : 0;
    if (move.promotion) score += value[move.promotion] - 1;
    if (move.flags.includes('k') || move.flags.includes('q')) score += .8;
    score += (3.5 - centerDist(move.to)) * (move.piece === 'p' || move.piece === 'n' ? .13 : .03);
    return score;
  }
  function evaluatePosition(chess, style) {
    if (chess.isCheckmate()) return chess.turn() === 'b' ? 1000 : -1000;
    const board = chess.board();
    const value = { p: 1, n: 3.15, b: 3.25, r: 5, q: 9, k: 0 };
    let score = 0;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (!piece) continue;
      const sign = piece.color === 'b' ? 1 : -1;
      score += value[piece.type] * sign;
      if (piece.type !== 'k') score += sign * ((3.5 - (Math.abs(f - 3.5) + Math.abs(r - 3.5))) * .025);
    }
    if (chess.isCheck()) score += chess.turn() === 'w' ? .35 : -.35;
    if (style === 'aggressive') score += chess.turn() === 'w' ? -.04 : .08;
    return score;
  }
  function playerMoveQuality(best, played) { return best - played; }
  function selectAiMove() {
    const chess = currentMatch.chess;
    const legal = chess.moves({ verbose: true });
    if (!legal.length) return null;
    const style = currentMatch.style;
    const scored = legal.map(move => {
      const tactical = evaluateTacticalMove(move);
      chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      const pos = evaluatePosition(chess, style);
      const check = chess.isCheck() ? (style === 'aggressive' ? 2.1 : 1.2) : 0;
      const mate = chess.isCheckmate() ? 100 : 0;
      chess.undo();
      const random = Math.random() * (style === 'precise' ? .22 : style === 'balanced' ? .65 : style === 'aggressive' ? 1.05 : 2.2);
      return { move, score: tactical + check + mate + pos * .4 + random };
    }).sort((a, b) => b.score - a.score);
    const pool = style === 'precise' ? 1 : style === 'balanced' ? 2 : style === 'aggressive' ? 3 : 7;
    return scored[Math.floor(Math.random() * Math.min(pool, scored.length))].move;
  }
  function playPlayerMove(from, to, promotion) {
    if (!currentMatch) return;
    const chess = currentMatch.chess;
    const legal = chess.moves({ verbose: true });
    const best = Math.max(...legal.map(evaluateTacticalMove));
    let move;
    try { move = chess.move({ from, to, ...(promotion ? { promotion } : {}) }); }
    catch { selectedSquare = null; renderBoard(); return; }
    if (!move) { selectedSquare = null; renderBoard(); return; }
    selectedSquare = null;
    currentMatch.moves.push(move.san);
    chirp(move.captured ? 'capture' : 'move');
    const quality = playerMoveQuality(best, evaluateTacticalMove(move));
    const inCheck = chess.isCheck();
    if (inCheck) setOpponentFace('surprised', 'em xeque', '“Boa. Agora preciso responder.”');
    else if (move.captured && move.captured !== 'p') setOpponentFace(currentMatch.key === 'hikaru' ? 'focused' : 'thoughtful', 'captura importante', '“Essa troca muda a posição.”');
    else if (quality > 3.5) setOpponentFace('surprised', 'surpreso', '“Espera… eu não tinha considerado esse lance.”');
    else setOpponentFace(currentMatch.key === 'hikaru' ? 'focused' : 'thoughtful', 'calculando', '“Deixa eu conferir a continuação.”');
    renderBoard(); renderMoveList(); updateMatchStatus();
    if (checkGameEnd()) return;
    persistMatchSnapshot();
    matchBusy = true;
    setTimeout(aiTurn, 520);
  }
  function aiTurn() {
    if (!currentMatch || currentMatch.finished) return;
    const chess = currentMatch.chess;
    const chosen = selectAiMove();
    if (!chosen) { matchBusy = false; checkGameEnd(); return; }
    let move;
    try { move = chess.move({ from: chosen.from, to: chosen.to, ...(chosen.promotion ? { promotion: chosen.promotion } : {}) }); }
    catch { matchBusy = false; notify('A resposta do oponente não pôde ser aplicada.'); return; }
    currentMatch.moves.push(move.san);
    matchBusy = false;
    if (chess.isCheckmate()) setOpponentFace('celebrate', 'mate', '“Xeque-mate. Boa luta.”');
    else if (chess.isCheck()) setOpponentFace(currentMatch.key === 'hikaru' ? 'celebrate' : 'focused', 'xeque', currentMatch.key === 'hikaru' ? '“Xeque. Sua vez.”' : '“Xeque. Vamos ver a defesa.”');
    else if (move.captured && move.captured !== 'p') setOpponentFace(currentMatch.key === 'hikaru' ? 'celebrate' : 'confident', 'captura', '“Essa peça ficou sem proteção.”');
    else setOpponentFace('focused', 'concentrado', currentMatch.key === 'hikaru' ? '“Sua vez. Não demore muito.”' : '“Sua vez.”');
    chirp(move.captured ? 'capture' : 'move');
    renderBoard(); renderMoveList(); updateMatchStatus();
    persistMatchSnapshot();
    checkGameEnd();
  }
  function checkGameEnd() {
    if (!currentMatch) return true;
    const chess = currentMatch.chess;
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'b' ? 'Você venceu' : `${characters[currentMatch.key].short} venceu`;
      finishMatch(`${winner} por xeque-mate.`);
      return true;
    }
    if (chess.isStalemate()) { finishMatch('Empate por afogamento.'); return true; }
    if (chess.isDraw()) {
      const reason = chess.isThreefoldRepetition() ? 'repetição tripla' : chess.isDrawByFiftyMoves() ? 'regra dos cinquenta lances' : 'material insuficiente';
      finishMatch(`Empate por ${reason}.`); return true;
    }
    return false;
  }
  function identifyOpening(moves) {
    if (!moves || !moves.length) return 'Partida sem abertura identificada';
    const tokens = (pgn) => pgn.replace(/\{[^}]*\}/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').replace(/[!?+#]+/g, '').split(/\s+/).filter(token => token && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token));
    let best = null, length = 0;
    for (const item of baseOpeningIndex()) {
      const openingMoves = tokens(item.pgn);
      if (!openingMoves.length || openingMoves.length <= length || openingMoves.length > moves.length) continue;
      if (openingMoves.every((san, index) => san.replace(/e\.p\./g, '') === moves[index].replace(/[!?+#]/g, '').replace(/e\.p\./g, ''))) {
        best = item; length = openingMoves.length;
      }
    }
    return best ? `${best.name} (${best.eco})` : 'Abertura não reconhecida pelo catálogo';
  }
  function finishMatch(result) {
    if (!currentMatch || currentMatch.finished) return;
    currentMatch.finished = true;
    const chess = currentMatch.chess;
    let pgn = '';
    try { chess.header('Event', 'Gotham Chess Play Club'); chess.header('White', state.playerName); chess.header('Black', currentMatch.opponent); pgn = chess.pgn(); } catch { pgn = currentMatch.moves.join(' '); }
    const opening = identifyOpening(currentMatch.moves);
    const record = { opponent: currentMatch.opponent, key: currentMatch.key, result, opening, moves: [...currentMatch.moves], pgn, date: new Date().toISOString(), day: state.day };
    state.matches.push(record);
    state.lastOpponent = currentMatch.key;
    state.files = [...new Set([...state.files, 'match-log'])];
    if (currentMatch.key === 'hikaru') {
      state.flags.playedHikaru = true;
      state.clues = [...new Set([...state.clues, 'hikaru-game'])];
      state.files = [...new Set([...state.files, 'hikaru-pgn'])];
      state.corruption = Math.min(100, state.corruption + 5);
    }
    const wasStory = currentMatch.fromStory;
    const name = currentMatch.opponent;
    const opponentKey = currentMatch.key;
    state.activeMatch = null;
    if (wasStory) state.pendingLine = createPostMatchLine(opponentKey, result);
    persistAutosave();
    currentMatch = null;
    selectedSquare = null;
    matchBusy = false;
    setScreen(wasStory ? 'game' : 'title');
    if (wasStory) {
      notify(`${name} · ${result} · ${opening}`);
      sceneTransition();
      renderCurrent();
    } else {
      openOverlay('Partida registrada', `<p><b>${esc(name)}</b></p><p>${esc(result)}</p><p>Abertura: ${esc(opening)}</p><p>${record.moves.length} meio-lance(s) salvos no histórico.</p><div class="choice-list"><button class="primary" data-action="return-to-story">Voltar à história</button><button data-action="open-archives">Ver registro</button></div>`, 'ARQUIVO DE PARTIDAS');
    }
  }
  function createPostMatchLine(key, result) {
    const playerWon = result.includes('Você venceu');
    const draw = result.startsWith('Empate');
    const lines = {
      witty: {
        win: ['Boa, você me ganhou. Vou chamar de teste do meu gambito e pedir revanche amanhã.', 'Tá, essa foi sua! Vou guardar a partida como prova de que meus planos funcionam melhor quando você está do outro lado.'],
        loss: ['Você perdeu. Eu ia dizer que deixei, mas minha cara de surpresa me entregou antes.', 'Ganhei — e prometo não fazer uma comemoração tão longa quanto a análise.'],
        draw: ['Empate. Ninguém perde, ninguém ganha e eu ainda posso dizer que a partida foi uma experiência científica.']
      },
      levy: {
        win: ['Você encontrou o momento certo para simplificar. Boa partida; vou registrar a linha completa para a próxima reunião.', 'Bem jogado. A posição parecia simples até você perceber que uma peça defendia duas casas ao mesmo tempo.'],
        loss: ['Você jogou com boas ideias. A diferença apareceu num detalhe pequeno — e detalhes pequenos merecem uma segunda análise.', 'Foi uma partida precisa. Não vou fingir que o plano apareceu sozinho; você construiu a posição lance a lance.'],
        draw: ['Um empate bem disputado. Vou anotar o ponto em que os dois planos se encontraram.']
      },
      hikaru: {
        win: ['Boa. Você me pegou nessa. Não vou fingir que não gostei — mas já estou pensando na revanche.', 'Você calculou melhor no final. Aproveita a vitória; agora eu sei o que preciso corrigir.'],
        loss: ['Eu avisei que ia jogar para ganhar. Boa luta, mas essa posição já estava decidida alguns lances atrás.', 'Essa é minha. Você teve chances, só precisava encontrar a continuação antes de eu encontrar a minha.'],
        draw: ['Empate. Eu queria mais, você não cedeu. Justo — embora eu ainda queira desempatar.']
      },
      alexandra: {
        win: ['Essa foi sua! Vou pedir a revanche antes que você tenha tempo de comemorar demais.', 'Muito bem. Você viu uma ideia que eu deixei passar. Já quero olhar a partida inteira com você.'],
        loss: ['Ok, essa foi minha. Não vou fazer discurso: só quero outra partida e uma chance de corrigir aquele plano.', 'Ganhei, mas você me obrigou a calcular de verdade. Isso deixa a vitória bem mais divertida.'],
        draw: ['Empate, então? Perfeito: ainda temos uma desculpa ótima para jogar de novo.']
      }
    };
    const set = lines[key] || lines.levy;
    const bucket = draw ? 'draw' : playerWon ? 'win' : 'loss';
    const text = set[bucket][(state.day + state.matches.length) % set[bucket].length];
    const expression = bucket === 'draw' ? 'thoughtful' : bucket === 'win' ? 'surprised' : 'celebrate';
    if (key === 'hikaru') return { speaker: 'hikaru', expression, mood: bucket === 'win' ? 'surpreso' : bucket === 'loss' ? 'competitivo' : 'satisfeito', text: `${text} O relógio pisca e registra a partida por inteiro.`, allowGone: true };
    return { speaker: key, expression, mood: bucket === 'win' ? 'surpreso' : bucket === 'loss' ? 'satisfeito' : 'pensativo', text };
  }
  function resignMatch() {
    if (!currentMatch) return;
    finishMatch('Você abandonou a partida.');
  }
  function offerDraw() {
    if (!currentMatch || currentMatch.finished) return;
    const chess = currentMatch.chess;
    const material = chess.board().flat().filter(Boolean).length;
    const acceptChance = currentMatch.style === 'wild' ? .55 : currentMatch.style === 'balanced' ? .25 : .12;
    if (material <= 6 || Math.random() < acceptChance) finishMatch('Empate por acordo.');
    else {
      setOpponentFace('focused', 'recusou o empate', currentMatch.key === 'hikaru' ? '“Ainda tem jogo.”' : '“Vamos continuar mais um pouco.”');
      notify('O adversário recusou o empate.');
    }
  }

  function askLeaveMatch() {
    if (!currentMatch) { setScreen('game'); renderCurrent(); return; }
    openOverlay('Sair da partida?', `<p>Se sair agora, o registro será salvo como abandono e a partida contará para o histórico. Deseja continuar?</p><div class="choice-list"><button class="primary" data-action="confirm-resign">Abandonar e voltar</button><button data-action="close-overlay">Continuar jogando</button></div>`, 'PARTIDA EM ANDAMENTO');
  }
  function askLeaveAfterstory() {
    openOverlay('Vai sair sem pedir desculpas?', '<p>Levy olha para você por alguns segundos. “Vai sair sem pedir desculpas?”</p><p>Escolha qualquer opção para deixar o jogo.</p><div class="choice-list"><button class="primary" data-action="leave-afterstory">SIM</button><button data-action="leave-afterstory">NÃO</button></div>', 'PEDIDO DE SAÍDA');
  }
  function handleAction(action, target) {
    chirp('click');
    switch (action) {
      case 'new-game': startNewGame(); break;
      case 'play-again': closeOverlay(); startNewGame(); break;
      case 'continue': continueStory(); break;
      case 'open-saves': openSaves(); break;
      case 'save-slot': saveSlot(Number(target.dataset.slot)); break;
      case 'load-slot': loadSlot(Number(target.dataset.slot)); break;
      case 'load-autosave': loadAutosave(); break;
      case 'quick-save': quickSave(); break;
      case 'open-settings': openSettings(); break;
      case 'open-history': openHistory(); break;
      case 'open-archives': openArchives(); break;
      case 'close-overlay': closeOverlay(); break;
      case 'advance': advance(); break;
      case 'school-demo-ready': finishPlayerSchoolDemo(); break;
      case 'school-demo-resume': resumePlayerSchoolDemo(); break;
      case 'toggle-skip':
        skipSeen = !skipSeen; state.skipSeen = skipSeen; els.skip.textContent = skipSeen ? 'Pular: ligado' : 'Pular vistos'; persistAutosave(); break;
      case 'submit-opening': submitOpening(); break;
      case 'read-file': readFile(target.dataset.file); break;
      case 'notebook-prev': openNotebookArchive(notebookArchiveDay - 1); break;
      case 'notebook-next': openNotebookArchive(notebookArchiveDay + 1); break;
      case 'show-portraits': showPortraitGallery(target.dataset.person); break;
      case 'confirm-hikaru': {
        const returnTo = challengeReturn;
        challengeReturn = null;
        if (returnTo === 'daily') { state.index++; persistAutosave(); }
        startMatch('hikaru', returnTo !== 'overlay');
        break;
      }
      case 'cancel-hikaru': {
        const returnTo = challengeReturn;
        closeOverlay(); challengeReturn = null;
        if (returnTo === 'daily') showDailyMatchEvent();
        else if (returnTo === 'overlay') openHistory();
        break;
      }
      case 'flip-board': boardFlipped = !boardFlipped; renderBoard(); persistMatchSnapshot(); break;
      case 'leave-match': askLeaveMatch(); break;
      case 'confirm-resign': closeOverlay(); resignMatch(); break;
      case 'resign': askLeaveMatch(); break;
      case 'offer-draw': offerDraw(); break;
      case 'promote': {
        const pending = currentMatch?.pendingPromotion;
        closeOverlay();
        if (pending) playPlayerMove(pending.from, pending.to, target.dataset.piece);
        break;
      }
      case 'return-to-story':
        closeOverlay();
        if (state.ending) { setScreen('title'); } else { setScreen('game'); renderCurrent(); }
        break;
      case 'main-menu':
        if (currentMatch) askLeaveMatch(); else if (state.scriptId === 'day8' && !state.ending) askLeaveAfterstory(); else { closeOverlay(); setScreen('title'); }
        break;
      case 'leave-afterstory':
        try { window.location.replace('about:blank'); } catch { document.body.innerHTML = '<main style="min-height:100vh;background:#08090c;color:#ddd;display:grid;place-items:center;font:16px system-ui">Você saiu do jogo.</main>'; }
        break;
    }
  }
  document.addEventListener('click', (event) => {
    const demoSquare = event.target.closest('[data-demo-square]');
    if (demoSquare) { clickSchoolDemoSquare(demoSquare.dataset.demoSquare); return; }
    const action = event.target.closest('[data-action]');
    if (action) { handleAction(action.dataset.action, action); return; }
    const choice = event.target.closest('.choice-button');
    if (choice) { chooseOption(Number(choice.dataset.choiceIndex)); return; }
    const square = event.target.closest('[data-square]');
    if (square) { clickSquare(square.dataset.square); return; }
  });
  document.addEventListener('submit', (event) => {
    if (event.target.id === 'nameForm') {
      event.preventDefault(); beginStory($('#playerNameInput').value); return;
    }
  });
  els.openingInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); submitOpening(); }
  });
  document.addEventListener('input', event => {
    if (event.target.id === 'openingInput') { renderLiveNotebookPreview(event.target.value); return; }
    if (['volumeSetting', 'speedSetting', 'scaleSetting', 'motionSetting', 'soundSetting', 'musicSetting'].includes(event.target.id)) applySettingsFromForm(event.target);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !els.overlay.classList.contains('hidden')) {
      if (els.overlay.classList.contains('school-demo-overlay')) return;
      closeOverlay(); return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(document.activeElement.tagName)) return;
      if (els.overlay.classList.contains('hidden') && !els.match.classList.contains('hidden')) return;
      if (!els.game.classList.contains('hidden')) { event.preventDefault(); typeHeld = true; advance(); }
    }
  });
  document.addEventListener('keyup', event => { if (event.key === ' ') typeHeld = false; });
  document.addEventListener('pointerdown', event => {
    if (event.target.closest('[data-action="advance"]')) typeHeld = true;
  });
  document.addEventListener('pointerup', () => { typeHeld = false; });

  // Restore accessible settings without restoring a story until the player chooses Continue.
  document.documentElement.style.setProperty('--type-scale', String(settings.textScale || 1));
  skipSeen = !!state.skipSeen;
  els.skip.textContent = skipSeen ? 'Pular: ligado' : 'Pular vistos';
  setScreen('title');
  try {
    if (!localStorage.getItem(STORAGE)) document.querySelector('[data-action="continue"]').disabled = true;
  } catch { document.querySelector('[data-action="continue"]').disabled = false; }
})();



