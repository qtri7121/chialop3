'use strict';

const PRESET_CATEGORIES = [
  {
    id: 'basic',
    label: 'Cơ bản (Chia hết)',
    items: [
      { dividend: 84, divisor: 4, note: 'Chia hết 2 chữ số' },
      { dividend: 75, divisor: 3, note: 'Có dư ở lượt 1' },
      { dividend: 96, divisor: 4, note: 'Chia hết' },
      { dividend: 639, divisor: 3, note: '3 chữ số chia hết' }
    ]
  },
  {
    id: 'two-digits-first',
    label: 'Lượt đầu lấy 2 chữ số',
    items: [
      { dividend: 425, divisor: 5, note: '4 < 5, lấy 42' },
      { dividend: 168, divisor: 4, note: '1 < 4, lấy 16' },
      { dividend: 258, divisor: 6, note: '2 < 6, lấy 25' },
      { dividend: 1350, divisor: 5, note: '4 chữ số' }
    ]
  },
  {
    id: 'remainder',
    label: 'Phép chia có dư',
    items: [
      { dividend: 127, divisor: 4, note: 'Dư 3' },
      { dividend: 95, divisor: 4, note: 'Dư 3' },
      { dividend: 347, divisor: 6, note: 'Dư 5' },
      { dividend: 2519, divisor: 3, note: '4 chữ số có dư' }
    ]
  },
  {
    id: 'zero-quotient',
    label: 'Có chữ số 0 ở thương',
    items: [
      { dividend: 624, divisor: 3, note: 'Thương 208' },
      { dividend: 816, divisor: 4, note: 'Thương 204' },
      { dividend: 1205, divisor: 4, note: 'Thương 301 dư 1' },
      { dividend: 4028, divisor: 2, note: 'Thương 2014' }
    ]
  }
];

const PHASE_LABELS = {
  divide: 'Bước: Chia',
  multiply: 'Bước: Nhân ngược',
  subtract: 'Bước: Trừ tìm số dư',
  bringDown: 'Bước: Hạ chữ số',
  done: 'Hoàn thành'
};

const state = {
  dividend: 127,
  divisor: 4,
  mode: 'guide',
  activeCategory: 'remainder',
  plan: null,
  currentStepIndex: 0,
  autoTimer: null,
  soundEnabled: true,
  stars: 0,
  practiceInputs: [],
  wrongAttempts: 0,
  focusedInputIdx: 0,
  awardedCurrentProblem: false,
  isTransitioning: false
};

const el = {
  starCount: document.getElementById('star-count'),
  soundToggle: document.getElementById('sound-toggle'),
  soundIcon: document.getElementById('sound-icon'),
  modeGuideBtn: document.getElementById('mode-guide-btn'),
  modePracticeBtn: document.getElementById('mode-practice-btn'),
  customForm: document.getElementById('custom-form'),
  dividendInput: document.getElementById('dividend-input'),
  divisorInput: document.getElementById('divisor-input'),
  randomBtn: document.getElementById('random-btn'),
  mobileRandomBtn: document.getElementById('mobile-random-btn'),
  togglePickerBtn: document.getElementById('toggle-picker-btn'),
  problemPickerArea: document.getElementById('problem-picker-area'),
  formError: document.getElementById('form-error'),
  presetTabs: document.getElementById('preset-tabs'),
  presetList: document.getElementById('preset-list'),
  problemTitle: document.getElementById('problem-title'),
  stepBadge: document.getElementById('step-badge'),
  divisionBoard: document.getElementById('division-board'),
  guidePanel: document.getElementById('guide-panel'),
  guidePhasePill: document.getElementById('guide-phase-pill'),
  guideMessage: document.getElementById('guide-message'),
  prevStepBtn: document.getElementById('prev-step-btn'),
  nextStepBtn: document.getElementById('next-step-btn'),
  autoplayBtn: document.getElementById('autoplay-btn'),
  speedInput: document.getElementById('speed-input'),
  resetGuideBtn: document.getElementById('reset-guide-btn'),
  practicePanel: document.getElementById('practice-panel'),
  practicePhasePill: document.getElementById('practice-phase-pill'),
  practicePrompt: document.getElementById('practice-prompt'),
  practiceFeedback: document.getElementById('practice-feedback'),
  hintBtn: document.getElementById('hint-btn'),
  resetPracticeBtn: document.getElementById('reset-practice-btn'),
  summaryCard: document.getElementById('summary-card'),
  summaryBadge: document.getElementById('summary-badge'),
  summaryResult: document.getElementById('summary-result'),
  summaryVerify: document.getElementById('summary-verify'),
  nextRandomBtn: document.getElementById('next-random-btn'),
  confettiLayer: document.getElementById('confetti-layer')
};

function buildDivisionPlan(dividend, divisor) {
  const digits = String(dividend).split('').map(Number);
  const numCols = digits.length;
  const firstEndCol = digits[0] >= divisor ? 0 : 1;
  const turns = [];
  const steps = [];
  let prevRem = 0;

  for (let endCol = firstEndCol; endCol < numCols; endCol++) {
    const turnIndex = turns.length;
    const isFirstTurn = turnIndex === 0;
    const startCol = isFirstTurn ? 0 : (prevRem > 0 ? endCol - 1 : endCol);
    const partial = isFirstTurn
      ? (firstEndCol === 0 ? digits[0] : digits[0] * 10 + digits[1])
      : prevRem * 10 + digits[endCol];

    const qDigit = Math.floor(partial / divisor);
    const product = qDigit * divisor;
    const productDigits = String(product).split('').map(Number);
    const prodStartCol = endCol - productDigits.length + 1;
    const rem = partial - product;
    const underlineStartCol = Math.min(startCol, prodStartCol);

    const turn = {
      turnIndex,
      isFirstTurn,
      startCol,
      endCol,
      prevRem,
      partial,
      qDigit,
      product,
      productDigits,
      prodStartCol,
      rem,
      underlineStartCol,
      hasNextDigit: endCol < numCols - 1,
      nextDigit: endCol < numCols - 1 ? digits[endCol + 1] : null
    };
    turns.push(turn);

    const firstNote = isFirstTurn && firstEndCol === 1
      ? `${digits[0]} nhỏ hơn ${divisor} nên ta lấy ${partial}. `
      : '';

    steps.push({
      type: 'divide',
      turnIndex,
      expected: [qDigit],
      guideText: `${firstNote}Lượt ${turnIndex + 1}: Lấy ${partial} chia ${divisor} được ${qDigit}, viết ${qDigit} vào thương.`,
      practicePrompt: `${firstNote}Lượt ${turnIndex + 1}: ${partial} chia ${divisor} được mấy? Hãy nhập chữ số thương.`,
      hintText: `Bé nhẩm bảng chia ${divisor}: số nào nhân ${divisor} gần ${partial} nhất mà không vượt quá ${partial}? (${qDigit} \u00D7 ${divisor} = ${product})`
    });

    steps.push({
      type: 'multiply',
      turnIndex,
      expected: productDigits,
      guideText: `Nhân ngược: ${qDigit} nhân ${divisor} bằng ${product}, viết ${product} thẳng cột dưới ${partial}.`,
      practicePrompt: `Nhân ngược: ${qDigit} \u00D7 ${divisor} bằng bao nhiêu? Nhập kết quả thẳng cột bên dưới.`,
      hintText: `Bé tính ${qDigit} \u00D7 ${divisor} = ${product}.`
    });

    steps.push({
      type: 'subtract',
      turnIndex,
      expected: [rem],
      guideText: `Trừ: ${partial} trừ ${product} bằng ${rem}, viết ${rem} thẳng hàng đơn vị của ${partial}.`,
      practicePrompt: `Trừ: ${partial} \u2212 ${product} bằng mấy? Nhập số dư vào ô trống.`,
      hintText: `Lấy ${partial} \u2212 ${product} = ${rem}.`
    });

    if (turn.hasNextDigit) {
      const nextPartial = rem * 10 + turn.nextDigit;
      const broughtPhrase = rem === 0
        ? `Hạ ${turn.nextDigit}, được ${nextPartial}.`
        : `Hạ ${turn.nextDigit} (cạnh số ${rem}), được ${nextPartial}.`;

      steps.push({
        type: 'bringDown',
        turnIndex,
        nextTurnIndex: turnIndex + 1,
        nextCol: endCol + 1,
        expected: [turn.nextDigit],
        guideText: broughtPhrase,
        practicePrompt: `Hạ chữ số tiếp theo (${turn.nextDigit}) xuống thẳng cột bên cạnh số ${rem}.`,
        hintText: `Nhìn lên số bị chia ở cột tiếp theo: hạ chữ số ${turn.nextDigit} xuống ô trống.`
      });
    }

    prevRem = rem;
  }

  const quotient = Math.floor(dividend / divisor);
  const finalRemainder = dividend % divisor;

  steps.push({
    type: 'done',
    turnIndex: turns.length - 1,
    expected: [],
    guideText: finalRemainder === 0
      ? `Đã hết chữ số để hạ! Kết quả: ${dividend} : ${divisor} = ${quotient} (phép chia hết).`
      : `Đã hết chữ số để hạ! Kết quả: ${dividend} : ${divisor} = ${quotient} (dư ${finalRemainder}).`,
    practicePrompt: 'Hoàn thành xuất sắc!',
    hintText: ''
  });

  return {
    dividend,
    divisor,
    digits,
    numCols,
    quotient,
    finalRemainder,
    turns,
    steps
  };
}

let audioCtx = null;
function playTone(type) {
  if (!state.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const playNote = (freq, start, dur, wave = 'sine', gainVal = 0.08) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(gainVal, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + dur);
    };

    if (type === 'ok') {
      playNote(523.25, now, 0.12);
      playNote(659.25, now + 0.08, 0.16);
    } else if (type === 'wrong') {
      playNote(220, now, 0.16, 'triangle', 0.09);
      playNote(185, now + 0.1, 0.18, 'triangle', 0.08);
    } else if (type === 'win') {
      playNote(523.25, now, 0.14);
      playNote(659.25, now + 0.11, 0.14);
      playNote(783.99, now + 0.22, 0.16);
      playNote(1046.5, now + 0.34, 0.3);
    }
  } catch (_) {
    // Ignore audio errors
  }
}

function launchConfetti() {
  const colors = ['#2563eb', '#f59e0b', '#16a34a', '#ec4899', '#8b5cf6', '#06b6d4'];
  el.confettiLayer.innerHTML = '';
  for (let i = 0; i < 48; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.45}s`;
    piece.style.animationDuration = `${1.4 + Math.random() * 0.9}s`;
    el.confettiLayer.appendChild(piece);
  }
  setTimeout(() => {
    el.confettiLayer.innerHTML = '';
  }, 2600);
}

function stopAutoPlay() {
  if (state.autoTimer) {
    clearInterval(state.autoTimer);
    state.autoTimer = null;
  }
  el.autoplayBtn.textContent = '\u25B6\uFE0F Tự động chạy';
}

function toggleAutoPlay() {
  if (state.autoTimer) {
    stopAutoPlay();
    return;
  }
  if (state.currentStepIndex >= state.plan.steps.length - 1) {
    state.currentStepIndex = 0;
    render();
  }
  el.autoplayBtn.textContent = '\u23F8\uFE0F Tạm dừng';
  const speed = Number(el.speedInput.value) || 1500;
  state.autoTimer = setInterval(() => {
    if (state.currentStepIndex < state.plan.steps.length - 1) {
      state.currentStepIndex += 1;
      render();
    } else {
      stopAutoPlay();
      playTone('win');
    }
  }, speed);
}

function setProblem(dividend, divisor) {
  stopAutoPlay();
  state.dividend = dividend;
  state.divisor = divisor;
  state.plan = buildDivisionPlan(dividend, divisor);
  state.currentStepIndex = 0;
  state.wrongAttempts = 0;
  state.awardedCurrentProblem = false;
  state.isTransitioning = false;
  resetPracticeInputs();

  el.dividendInput.value = dividend;
  el.divisorInput.value = divisor;
  el.formError.textContent = '';

  renderPresets();
  render();
}

function resetPracticeInputs() {
  const step = state.plan.steps[state.currentStepIndex];
  state.practiceInputs = new Array(step ? step.expected.length : 0).fill('');
  state.focusedInputIdx = 0;
  state.wrongAttempts = 0;
  hidePracticeFeedback();
}

function showPracticeFeedback(text, kind) {
  el.practiceFeedback.textContent = text;
  el.practiceFeedback.className = `practice-feedback show is-${kind}`;
}

function hidePracticeFeedback() {
  el.practiceFeedback.textContent = '';
  el.practiceFeedback.className = 'practice-feedback';
}

function renderPresets() {
  el.presetTabs.innerHTML = '';
  PRESET_CATEGORIES.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `preset-tab ${cat.id === state.activeCategory ? 'active' : ''}`;
    btn.textContent = cat.label;
    btn.addEventListener('click', () => {
      state.activeCategory = cat.id;
      renderPresets();
    });
    el.presetTabs.appendChild(btn);
  });

  const activeCat = PRESET_CATEGORIES.find((c) => c.id === state.activeCategory) || PRESET_CATEGORIES[0];
  el.presetList.innerHTML = '';
  activeCat.items.forEach((item) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    const isCurrent = item.dividend === state.dividend && item.divisor === state.divisor;
    chip.className = `preset-chip ${isCurrent ? 'active' : ''}`;
    chip.textContent = `${item.dividend} : ${item.divisor}`;
    chip.title = item.note;
    chip.addEventListener('click', () => {
      setProblem(item.dividend, item.divisor);
      setMobilePickerOpen(false);
    });
    el.presetList.appendChild(chip);
  });
}

function getTurnVisibility(turnIdx) {
  const stepIdx = state.currentStepIndex;
  const steps = state.plan.steps;

  const isRevealed = (type) => {
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      if (s.turnIndex === turnIdx && s.type === type) {
        return state.mode === 'guide' ? i <= stepIdx : i < stepIdx;
      }
    }
    return false;
  };

  return {
    quotient: isRevealed('divide'),
    product: isRevealed('multiply'),
    remainder: isRevealed('subtract'),
    bringDown: isRevealed('bringDown')
  };
}

function renderBoard() {
  const plan = state.plan;
  const activeStep = plan.steps[state.currentStepIndex];
  const activeTurn = plan.turns[activeStep.turnIndex];

  el.divisionBoard.innerHTML = '';

  const leftPane = document.createElement('div');
  leftPane.className = 'left-pane';

  const rightPane = document.createElement('div');
  rightPane.className = 'right-pane';

  const dividendRow = document.createElement('div');
  dividendRow.className = 'grid-row';

  for (let col = 0; col < plan.numCols; col++) {
    const cell = document.createElement('div');
    cell.className = 'digit-cell';
    cell.textContent = String(plan.digits[col]);

    if (
      activeStep.turnIndex === 0 &&
      (activeStep.type === 'divide' || activeStep.type === 'subtract') &&
      col >= activeTurn.startCol &&
      col <= activeTurn.endCol
    ) {
      cell.classList.add('hl-dividend');
    }

    if (activeStep.type === 'bringDown' && col === activeStep.nextCol) {
      cell.classList.add('hl-source');
    }

    dividendRow.appendChild(cell);
  }
  leftPane.appendChild(dividendRow);

  plan.turns.forEach((turn, tIdx) => {
    const vis = getTurnVisibility(tIdx);
    const isCurrentTurn = activeStep.turnIndex === tIdx;
    const isNextTurn = activeStep.turnIndex === tIdx + 1;

    const showProductRow =
      vis.product ||
      (state.mode === 'practice' && isCurrentTurn && activeStep.type === 'multiply') ||
      vis.remainder;

    const prodRow = document.createElement('div');
    prodRow.className = 'grid-row';

    for (let col = 0; col < plan.numCols; col++) {
      const cell = document.createElement('div');
      cell.className = 'digit-cell';

      const inProdCols = col >= turn.prodStartCol && col <= turn.endCol;
      const isPracticeMultiplyHere =
        state.mode === 'practice' &&
        isCurrentTurn &&
        activeStep.type === 'multiply' &&
        inProdCols;

      if (inProdCols && (vis.product || isPracticeMultiplyHere) && col === turn.prodStartCol) {
        const minus = document.createElement('span');
        minus.className = 'minus-mark';
        minus.textContent = '\u2212';
        cell.appendChild(minus);
      }

      if (isPracticeMultiplyHere) {
        const inputIdx = col - turn.prodStartCol;
        cell.appendChild(createDigitInput(inputIdx));
      } else if (inProdCols && vis.product) {
        const pDigit = turn.productDigits[col - turn.prodStartCol];
        cell.appendChild(document.createTextNode(String(pDigit)));
        if (isCurrentTurn && (activeStep.type === 'multiply' || activeStep.type === 'subtract')) {
          cell.classList.add('hl-product');
        }
      } else {
        cell.classList.add('is-empty');
      }

      if ((vis.product || isPracticeMultiplyHere) && col >= turn.underlineStartCol && col <= turn.endCol) {
        cell.classList.add('sub-line');
      }

      prodRow.appendChild(cell);
    }
    leftPane.appendChild(prodRow);

    const remRow = document.createElement('div');
    remRow.className = 'grid-row';

    for (let col = 0; col < plan.numCols; col++) {
      const cell = document.createElement('div');
      cell.className = 'digit-cell';

      const isRemCol = col === turn.endCol;
      const isBringCol = turn.hasNextDigit && col === turn.endCol + 1;

      const isPracticeSubtractHere =
        state.mode === 'practice' &&
        isCurrentTurn &&
        activeStep.type === 'subtract' &&
        isRemCol;

      const isPracticeBringHere =
        state.mode === 'practice' &&
        isCurrentTurn &&
        activeStep.type === 'bringDown' &&
        isBringCol;

      if (isPracticeSubtractHere) {
        cell.appendChild(createDigitInput(0));
      } else if (isRemCol && vis.remainder) {
        cell.textContent = String(turn.rem);
        if (turn.rem === 0 && turn.hasNextDigit && vis.bringDown) {
          cell.classList.add('is-zero-pad');
        }
        if (isCurrentTurn && activeStep.type === 'subtract') {
          cell.classList.add('hl-remainder');
        } else if (
          isNextTurn &&
          (activeStep.type === 'divide' || activeStep.type === 'subtract') &&
          turn.rem > 0
        ) {
          cell.classList.add('hl-dividend');
        } else if (activeStep.type === 'done' && !turn.hasNextDigit) {
          cell.classList.add('hl-remainder');
        }
      } else if (isPracticeBringHere) {
        const arrow = document.createElement('span');
        arrow.className = 'bring-arrow';
        arrow.textContent = '\u2193';
        cell.appendChild(arrow);
        cell.appendChild(createDigitInput(0));
      } else if (isBringCol && vis.bringDown) {
        cell.textContent = String(turn.nextDigit);
        if (isCurrentTurn && activeStep.type === 'bringDown') {
          const arrow = document.createElement('span');
          arrow.className = 'bring-arrow';
          arrow.textContent = '\u2193';
          cell.appendChild(arrow);
          cell.classList.add('hl-dividend');
        } else if (isNextTurn && (activeStep.type === 'divide' || activeStep.type === 'subtract')) {
          cell.classList.add('hl-dividend');
        }
      } else {
        cell.classList.add('is-empty');
      }

      remRow.appendChild(cell);
    }

    if (
      vis.remainder ||
      vis.bringDown ||
      (state.mode === 'practice' &&
        isCurrentTurn &&
        (activeStep.type === 'subtract' || activeStep.type === 'bringDown')) ||
      showProductRow
    ) {
      leftPane.appendChild(remRow);
    }
  });

  const divisorRow = document.createElement('div');
  divisorRow.className = 'grid-row divisor-row';

  const quotientCount = plan.turns.length;
  for (let i = 0; i < quotientCount; i++) {
    const cell = document.createElement('div');
    cell.className = 'digit-cell';
    if (i === 0) {
      cell.textContent = String(plan.divisor);
      if (activeStep.type === 'divide' || activeStep.type === 'multiply') {
        cell.classList.add('hl-divisor');
      }
    } else {
      cell.classList.add('is-empty');
    }
    divisorRow.appendChild(cell);
  }
  rightPane.appendChild(divisorRow);

  const quotientRow = document.createElement('div');
  quotientRow.className = 'grid-row quotient-row';

  plan.turns.forEach((turn, tIdx) => {
    const vis = getTurnVisibility(tIdx);
    const cell = document.createElement('div');
    cell.className = 'digit-cell';

    const isPracticeDivideHere =
      state.mode === 'practice' &&
      activeStep.turnIndex === tIdx &&
      activeStep.type === 'divide';

    if (isPracticeDivideHere) {
      cell.appendChild(createDigitInput(0));
    } else if (vis.quotient) {
      cell.textContent = String(turn.qDigit);
      if (activeStep.turnIndex === tIdx && (activeStep.type === 'divide' || activeStep.type === 'multiply')) {
        cell.classList.add('hl-quotient');
      }
    } else {
      cell.classList.add('is-empty');
    }

    quotientRow.appendChild(cell);
  });
  rightPane.appendChild(quotientRow);

  el.divisionBoard.appendChild(leftPane);
  el.divisionBoard.appendChild(rightPane);

  const totalBoardCols = plan.numCols + plan.turns.length;
  if (window.innerWidth <= 480 && totalBoardCols >= 7) {
    el.divisionBoard.style.setProperty('--cell-size', '34px');
  } else {
    el.divisionBoard.style.removeProperty('--cell-size');
  }

  if (state.mode === 'practice' && activeStep.type !== 'done') {
    const inputs = el.divisionBoard.querySelectorAll('.digit-input');
    const target = inputs[state.focusedInputIdx] || inputs[0];
    if (target) {
      updateFocusedInputVisual(inputs, state.focusedInputIdx);
      if (!isTouchDevice()) {
        requestAnimationFrame(() => target.focus());
      }
    }
  }
}

function isTouchDevice() {
  return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
}

function updateFocusedInputVisual(inputs, activeIdx) {
  inputs.forEach((inp, idx) => {
    inp.classList.toggle('is-focused', idx === activeIdx);
  });
}

function setMobilePickerOpen(open) {
  if (!el.problemPickerArea || !el.togglePickerBtn) return;
  el.problemPickerArea.classList.toggle('is-collapsed-mobile', !open);
  el.togglePickerBtn.setAttribute('aria-expanded', String(open));
  el.togglePickerBtn.innerHTML = open ? '&#x1F4DA; Thu gọn &#x25B4;' : '&#x1F4DA; Chọn bài &#x25BE;';
}

function createDigitInput(inputIdx) {
  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 1;
  input.className = 'digit-input';
  input.dataset.idx = String(inputIdx);
  input.value = state.practiceInputs[inputIdx] || '';
  input.setAttribute('aria-label', `Ô nhập chữ số ${inputIdx + 1}`);

  if (isTouchDevice()) {
    input.readOnly = true;
    input.inputMode = 'none';
    input.addEventListener('click', () => {
      state.focusedInputIdx = inputIdx;
      const inputs = el.divisionBoard.querySelectorAll('.digit-input');
      updateFocusedInputVisual(inputs, inputIdx);
    });
  } else {
    input.inputMode = 'numeric';
    input.addEventListener('focus', () => {
      state.focusedInputIdx = inputIdx;
      input.select();
    });
  }

  input.addEventListener('input', (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    const digit = raw ? raw.slice(-1) : '';
    e.target.value = digit;
    handleDigitEntry(inputIdx, digit);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      handleBackspace(inputIdx);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      verifyPracticeStep();
    }
  });

  return input;
}

function handleDigitEntry(inputIdx, digit) {
  if (state.isTransitioning) return;
  const activeStep = state.plan.steps[state.currentStepIndex];
  if (!activeStep || activeStep.type === 'done') return;

  state.practiceInputs[inputIdx] = digit;
  hidePracticeFeedback();

  const inputs = el.divisionBoard.querySelectorAll('.digit-input');
  inputs.forEach((inp) => inp.classList.remove('is-wrong'));

  if (!digit) return;

  if (inputIdx < activeStep.expected.length - 1) {
    state.focusedInputIdx = inputIdx + 1;
    updateFocusedInputVisual(inputs, state.focusedInputIdx);
    const nextInp = inputs[state.focusedInputIdx];
    if (nextInp && !isTouchDevice()) nextInp.focus();
  }

  if (state.practiceInputs.every((v) => v !== '')) {
    verifyPracticeStep();
  }
}

function handleBackspace(fromIdx) {
  if (state.isTransitioning) return;
  const inputs = el.divisionBoard.querySelectorAll('.digit-input');
  let targetIdx = typeof fromIdx === 'number' ? fromIdx : state.focusedInputIdx;

  if (!state.practiceInputs[targetIdx] && targetIdx > 0) {
    targetIdx -= 1;
  }
  state.practiceInputs[targetIdx] = '';
  state.focusedInputIdx = targetIdx;
  updateFocusedInputVisual(inputs, targetIdx);
  if (inputs[targetIdx]) {
    inputs[targetIdx].value = '';
    inputs[targetIdx].classList.remove('is-wrong');
    if (!isTouchDevice()) inputs[targetIdx].focus();
  }
  hidePracticeFeedback();
}

function verifyPracticeStep() {
  if (state.isTransitioning) return;
  const activeStep = state.plan.steps[state.currentStepIndex];
  if (!activeStep || activeStep.type === 'done') return;

  if (state.practiceInputs.some((v) => v === '')) {
    showPracticeFeedback('Bé hãy nhập đủ chữ số vào ô trống nhé!', 'hint');
    return;
  }

  const expectedStr = activeStep.expected.join('');
  const actualStr = state.practiceInputs.join('');
  const inputs = el.divisionBoard.querySelectorAll('.digit-input');

  if (actualStr === expectedStr) {
    state.isTransitioning = true;
    inputs.forEach((inp) => {
      inp.classList.remove('is-wrong');
      inp.classList.add('is-correct');
    });
    showPracticeFeedback('Chính xác! Giỏi quá! \u{1F31F}', 'success');
    playTone('ok');

    setTimeout(() => {
      state.isTransitioning = false;
      state.currentStepIndex += 1;
      resetPracticeInputs();

      const nextStep = state.plan.steps[state.currentStepIndex];
      if (nextStep && nextStep.type === 'done' && !state.awardedCurrentProblem) {
        state.stars += 1;
        state.awardedCurrentProblem = true;
        el.starCount.textContent = String(state.stars);
        playTone('win');
        launchConfetti();
      }
      render();
    }, 360);
  } else {
    state.wrongAttempts += 1;
    playTone('wrong');
    inputs.forEach((inp) => {
      inp.classList.remove('is-wrong');
      void inp.offsetWidth;
      inp.classList.add('is-wrong');
    });

    if (state.wrongAttempts >= 2) {
      showPracticeFeedback(`Chưa đúng rồi! Gợi ý: ${activeStep.hintText}`, 'hint');
    } else {
      showPracticeFeedback('Chưa đúng rồi, bé tính cẩn thận lại nhé!', 'error');
    }
  }
}

function renderPanels() {
  const plan = state.plan;
  const activeStep = plan.steps[state.currentStepIndex];
  const totalSteps = plan.steps.length;

  el.problemTitle.textContent = `Phép tính: ${plan.dividend} : ${plan.divisor}`;
  el.stepBadge.textContent =
    activeStep.type === 'done'
      ? 'Hoàn thành!'
      : `Bước ${state.currentStepIndex + 1} / ${totalSteps - 1}`;

  const isGuide = state.mode === 'guide';
  el.modeGuideBtn.classList.toggle('active', isGuide);
  el.modeGuideBtn.setAttribute('aria-selected', String(isGuide));
  el.modePracticeBtn.classList.toggle('active', !isGuide);
  el.modePracticeBtn.setAttribute('aria-selected', String(!isGuide));

  el.guidePanel.classList.toggle('hidden', !isGuide);
  el.practicePanel.classList.toggle('hidden', isGuide);

  if (isGuide) {
    el.guidePhasePill.textContent = PHASE_LABELS[activeStep.type] || '';
    el.guideMessage.textContent = activeStep.guideText;
    el.prevStepBtn.disabled = state.currentStepIndex === 0;
    el.nextStepBtn.disabled = state.currentStepIndex >= totalSteps - 1;

    document.querySelectorAll('.rule-steps span[data-rule]').forEach((node) => {
      node.classList.toggle('active-rule', node.dataset.rule === activeStep.type);
    });
  } else {
    el.practicePhasePill.textContent = PHASE_LABELS[activeStep.type] || '';
    el.practicePrompt.textContent = activeStep.practicePrompt;
  }

  const isDone = activeStep.type === 'done';
  el.summaryCard.classList.toggle('hidden', !isDone);
  if (isDone) {
    el.summaryBadge.textContent =
      state.mode === 'practice' ? '\u{1F3C6} Bé làm đúng hết rồi!' : '\u{1F389} Hoàn thành phép chia!';

    const remText = plan.finalRemainder === 0 ? '(chia hết)' : `(dư ${plan.finalRemainder})`;
    el.summaryResult.textContent = `${plan.dividend} : ${plan.divisor} = ${plan.quotient} ${remText}`;

    const verifyStr =
      plan.finalRemainder === 0
        ? `Thử lại: ${plan.quotient} \u00D7 ${plan.divisor} = ${plan.dividend}`
        : `Thử lại: ${plan.quotient} \u00D7 ${plan.divisor} + ${plan.finalRemainder} = ${plan.dividend}`;
    el.summaryVerify.textContent = verifyStr;
  }
}

function render() {
  renderBoard();
  renderPanels();
}

function generateRandomProblem() {
  const level = Math.floor(Math.random() * 4);
  const divisor = 2 + Math.floor(Math.random() * 8);
  let dividend;

  if (level === 0) {
    dividend = 12 + Math.floor(Math.random() * 87);
  } else if (level === 1) {
    dividend = 105 + Math.floor(Math.random() * 880);
  } else if (level === 2) {
    const q1 = 1 + Math.floor(Math.random() * Math.max(1, Math.floor(9 / divisor)));
    const q3 = 1 + Math.floor(Math.random() * 8);
    const rem = Math.floor(Math.random() * divisor);
    dividend = (q1 * 100 + q3) * divisor + rem;
    if (dividend < 100 || dividend > 9999) dividend = 624;
  } else {
    dividend = 1000 + Math.floor(Math.random() * 3500);
  }
  return { dividend, divisor };
}

function bindEvents() {
  el.modeGuideBtn.addEventListener('click', () => {
    if (state.mode === 'guide') return;
    stopAutoPlay();
    state.mode = 'guide';
    state.currentStepIndex = 0;
    render();
  });

  el.modePracticeBtn.addEventListener('click', () => {
    if (state.mode === 'practice') return;
    stopAutoPlay();
    state.mode = 'practice';
    state.currentStepIndex = 0;
    state.awardedCurrentProblem = false;
    resetPracticeInputs();
    render();
  });

  el.customForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const dividend = Number(el.dividendInput.value);
    const divisor = Number(el.divisorInput.value);

    if (!Number.isInteger(dividend) || dividend < 10 || dividend > 9999) {
      el.formError.textContent = 'Số bị chia phải là số nguyên từ 10 đến 9999 nhé!';
      return;
    }
    if (!Number.isInteger(divisor) || divisor < 1 || divisor > 9) {
      el.formError.textContent = 'Số chia phải là số có 1 chữ số (từ 1 đến 9) nhé!';
      return;
    }
    setProblem(dividend, divisor);
    setMobilePickerOpen(false);
  });

  el.randomBtn.addEventListener('click', () => {
    const p = generateRandomProblem();
    setProblem(p.dividend, p.divisor);
  });

  if (el.mobileRandomBtn) {
    el.mobileRandomBtn.addEventListener('click', () => {
      const p = generateRandomProblem();
      setProblem(p.dividend, p.divisor);
    });
  }

  if (el.togglePickerBtn) {
    el.togglePickerBtn.addEventListener('click', () => {
      const isCollapsed = el.problemPickerArea.classList.contains('is-collapsed-mobile');
      setMobilePickerOpen(isCollapsed);
    });
  }

  el.nextRandomBtn.addEventListener('click', () => {
    const p = generateRandomProblem();
    setProblem(p.dividend, p.divisor);
  });

  el.prevStepBtn.addEventListener('click', () => {
    stopAutoPlay();
    if (state.currentStepIndex > 0) {
      state.currentStepIndex -= 1;
      render();
    }
  });

  el.nextStepBtn.addEventListener('click', () => {
    stopAutoPlay();
    if (state.currentStepIndex < state.plan.steps.length - 1) {
      state.currentStepIndex += 1;
      if (state.currentStepIndex === state.plan.steps.length - 1) {
        playTone('win');
      }
      render();
    }
  });

  el.autoplayBtn.addEventListener('click', toggleAutoPlay);

  el.speedInput.addEventListener('change', () => {
    if (state.autoTimer) {
      stopAutoPlay();
      toggleAutoPlay();
    }
  });

  el.resetGuideBtn.addEventListener('click', () => {
    stopAutoPlay();
    state.currentStepIndex = 0;
    render();
  });

  el.hintBtn.addEventListener('click', () => {
    const activeStep = state.plan.steps[state.currentStepIndex];
    if (activeStep && activeStep.hintText) {
      showPracticeFeedback(`\u{1F4A1} Gợi ý: ${activeStep.hintText}`, 'hint');
    }
  });

  el.resetPracticeBtn.addEventListener('click', () => {
    state.currentStepIndex = 0;
    state.awardedCurrentProblem = false;
    resetPracticeInputs();
    render();
  });

  el.soundToggle.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    el.soundIcon.textContent = state.soundEnabled ? '\u{1F50A}' : '\u{1F507}';
    el.soundToggle.setAttribute('aria-pressed', String(state.soundEnabled));
  });

  document.querySelectorAll('.keypad .key-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.mode !== 'practice' || state.isTransitioning) return;
      const key = btn.dataset.key;
      const action = btn.dataset.action;

      if (key !== undefined) {
        const inputs = el.divisionBoard.querySelectorAll('.digit-input');
        const idx = Math.min(state.focusedInputIdx, inputs.length - 1);
        if (inputs[idx]) {
          inputs[idx].value = key;
          handleDigitEntry(idx, key);
        }
      } else if (action === 'backspace') {
        handleBackspace();
      } else if (action === 'check') {
        verifyPracticeStep();
      }
    });
  });
}

bindEvents();
setProblem(127, 4);
