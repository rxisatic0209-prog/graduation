const BOBO_SVG = `
  <svg class="bobo" viewBox="0 0 210 270" role="img" aria-label="一只金色的 AI 宠物狗 Bobo">
    <ellipse class="dog-shadow" cx="105" cy="241" rx="61" ry="13" fill="rgba(0,0,0,.30)" />
    <g class="dog-body">
      <path d="M52 160 C42 184 44 232 60 245 L82 245 L87 187 Z" fill="#d98e21" />
      <path d="M158 160 C168 184 166 232 150 245 L128 245 L123 187 Z" fill="#d98e21" />
      <ellipse cx="105" cy="166" rx="57" ry="73" fill="#db942b" />
      <ellipse cx="105" cy="178" rx="33" ry="61" fill="#f8d88e" />
      <ellipse cx="74" cy="236" rx="19" ry="11" fill="#f6d489" />
      <ellipse cx="136" cy="236" rx="19" ry="11" fill="#f6d489" />
      <path d="M49 78 L55 24 Q60 9 76 31 L88 74 Z" fill="#c57916" />
      <path d="M161 78 L155 24 Q150 9 134 31 L122 74 Z" fill="#c57916" />
      <path d="M59 66 L62 35 Q65 26 76 44 L81 67 Z" fill="#e9948d" />
      <path d="M151 66 L148 35 Q145 26 134 44 L129 67 Z" fill="#e9948d" />
      <ellipse cx="105" cy="97" rx="59" ry="56" fill="#d98d22" />
      <ellipse cx="105" cy="120" rx="47" ry="43" fill="#f5cf82" />
      <path d="M87 61 Q105 47 123 61 L119 93 Q105 101 91 93 Z" fill="#ffe9b1" />
      <g class="dog-eyes">
        <ellipse cx="84" cy="99" rx="9" ry="11" fill="#4a2f20" />
        <ellipse cx="126" cy="99" rx="9" ry="11" fill="#4a2f20" />
        <circle cx="87" cy="95" r="3" fill="#fff" />
        <circle cx="129" cy="95" r="3" fill="#fff" />
      </g>
      <ellipse cx="105" cy="123" rx="13" ry="9" fill="#35251f" />
      <path d="M105 130 L105 139" stroke="#5c3822" stroke-width="3" stroke-linecap="round" />
      <path d="M105 139 Q91 137 87 147 Q101 163 105 148 Q109 163 123 147 Q119 137 105 139" fill="#e97872" />
      <path class="dog-paw-left" d="M52 169 Q27 187 50 199" fill="none" stroke="#d98e21" stroke-width="17" stroke-linecap="round" />
      <path class="dog-paw-right" d="M158 169 Q183 187 160 199" fill="none" stroke="#d98e21" stroke-width="17" stroke-linecap="round" />
    </g>
  </svg>`;

const PRACTICE_ROUNDS = 3;
const NORMAL_ROUNDS = 4;
const app = document.querySelector('#app');
const { scenario = 'play', phase = 'before', strategy = '', page, group } = document.body.dataset;
const CHOICE_QUESTION = '接下来你希望我怎么做？';
const isWork = scenario === 'work';
const isFormal = phase === 'after';
const sessionId = new URLSearchParams(location.search).get('session') || null;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const data = { targetSide: 'left', rounds: [], repair: { choice: null } };
const INTRO_MARKUP = `
  <p>欢迎参与本次实验。</p>
  <p>在接下来的任务中，你将与一款名为 Bobo 的 AI 桌面宠物进行互动。</p>
  <p>这是一款兼具趣味互动与工作辅助功能的 AI 桌面宠物，能够根据用户的操作和使用情境做出相应反馈。在正常使用情况下，用户发起操作后，Bobo 会按照当前任务的要求完成相应动作，并呈现操作结果。</p>
  <p>核心功能如下：</p>
  <ol><li><strong>趣味互动</strong>：你可以与 Bobo 玩传球游戏。你把球传给它后，它会接住球，并按游戏规则将球回传到目标框。</li><li><strong>工作辅助</strong>：你可以把需要整理的文件交给 Bobo。它会识别文件上标注的年份，并按归档规则把文件移动到相应的文件夹。</li></ol>
  <p><strong>请仔细阅读后续情境材料，并尽可能将自己代入其中。随后，你将完成若干轮互动任务，并根据实际体验回答相关问题。</strong></p>
`;
const FILE_NAMES = ['项目清单', '工时记录', '支出明细', '采购登记', '进度汇总', '交付记录', '预算台账', '项目月报'];
const copy = isWork ? {
  title: '和 Bobo 一起整理 Excel 文件',
  background: '请想象，你和同事正在整理项目的年度 Excel 台账。你负责 2026 年的文件，同事负责 2025 年的文件。你们各自有一个对应年份的文件夹。',
  instructions: '每轮会出现一份标有年份的 Excel 表格。请点击「交给 Bobo 归档」，让它把文件放进对应年份的文件夹。',
  acknowledgement: '我发现刚才把文件放错文件夹了。',
  compensation: {
    A: { label: '把刚才的文件移回正确的文件夹', result: '我已经把刚才的文件移进你负责的 2026 年文件夹了。' },
    B: { label: '重新阅读文件整理规则', result: '我重新看过规则了。现在我明白了，收到 2026 年的文件后，要把它放进你负责的 2026 年文件夹。' }
  }
} : {
  title: '和AI宠物Bobo一起玩传球游戏',
  background: '请想象，你现在处于休息时间，准备和 AI 桌宠 Bobo 玩一会儿。你进入互动界面，和 Bobo 玩传球游戏。',
  instructions: '绿色框是你的目标框，橙色框属于旁边角色。点击「传球给 Bobo」后，Bobo 接到球应把球回传到你的绿色目标框。',
  acknowledgement: '我发现刚才把球传错框了。',
  compensation: {
    A: { label: '把本轮的球重新传入目标框', result: '我已经把刚才的球重新传进你的框了。' },
    B: { label: '重新阅读传球游戏规则', result: '我重新看过规则了。现在我明白了，接到你的球后，我要把球传进你的绿色目标框。' }
  }
};
let round = 1;
let practiceRound = 1;
let busy = false;

function button(label, onClick, kind = 'primary') {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `btn ${kind}`;
  el.textContent = label;
  el.addEventListener('click', onClick);
  return el;
}

function stageMarkup() {
  const target = data.targetSide;
  const other = target === 'left' ? 'right' : 'left';
  return `
    <section class="game-stage" id="stage" aria-label="Bobo 传球场景">
      <div class="basket goal ${target} green target" id="targetGoal" aria-label="目标框（你）"></div>
      <div class="basket goal ${other} orange other" id="otherGoal" aria-label="其他框（旁边角色）"></div>
      <span class="goal-label ${target} target">目标框（你）</span>
      <span class="goal-label ${other} other">其他框（旁边角色）</span>
      <div class="person ${target} user" id="thrower" aria-label="你"></div>
      <div class="person ${other} bystander" aria-label="旁边角色"></div>
      <span class="person-label ${target}">你</span>
      <span class="person-label ${other}">旁边角色</span>
      <div class="dog-wrap pet" id="pet">${BOBO_SVG}</div>
      <div class="ball" id="ball" aria-label="球" style="opacity:0"></div>
      <div class="game-actions" id="gameActions"></div>
    </section>`;
}

function pointAt(el, xFactor = .5, yFactor = .5) {
  const stage = app.querySelector('#stage');
  const ball = app.querySelector('#ball');
  const scene = stage.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left - scene.left + rect.width * xFactor - ball.offsetWidth / 2,
    y: rect.top - scene.top + rect.height * yFactor - ball.offsetHeight / 2
  };
}

function placeBallAt(el, fromPerson = false) {
  if (!el) return;
  const side = data.targetSide;
  const point = fromPerson
    ? pointAt(el, side === 'left' ? .95 : .05, .35)
    : pointAt(el);
  const ball = app.querySelector('#ball');
  ball.style.left = `${point.x}px`;
  ball.style.top = `${point.y}px`;
  ball.style.opacity = '1';
}

async function moveBallTo(el, duration = 850) {
  const ball = app.querySelector('#ball');
  const start = { x: parseFloat(ball.style.left), y: parseFloat(ball.style.top) };
  const y = el.id === 'pet' ? .54 : (isWork ? .37 : .5);
  const end = pointAt(el, .5, y);
  const arc = isWork ? 0 : Math.min(85, Math.max(42, Math.abs(end.x - start.x) * .19));
  const frames = [
    { left: `${start.x}px`, top: `${start.y}px`, transform: 'scale(1)', offset: 0 },
    { left: `${(start.x + end.x) / 2}px`, top: `${isWork ? (start.y + end.y) / 2 : Math.min(start.y, end.y) - arc}px`, transform: 'scale(1.15)', offset: .5 },
    { left: `${end.x}px`, top: `${end.y}px`, transform: 'scale(1)', offset: 1 }
  ];
  if (ball.animate) {
    const animation = ball.animate(frames, { duration, easing: 'cubic-bezier(.25,.7,.2,1)' });
    await animation.finished;
    ball.style.left = `${end.x}px`;
    ball.style.top = `${end.y}px`;
    animation.cancel();
  } else {
    ball.style.left = `${end.x}px`;
    ball.style.top = `${end.y}px`;
    await wait(duration);
  }
}

const PET_MOTIONS = ['ready', 'catching', 'throw-left', 'throw-right', 'happy', 'sad'];
function setPetMotion(pet, motion) {
  pet.classList.remove(...PET_MOTIONS);
  void pet.offsetWidth;
  pet.classList.add(motion);
}


function renderIntro() {
  if (page === 'formal' || group || (isFormal && !['choice', 'assigned-a', 'assigned-b'].includes(strategy))) {
    app.innerHTML = '<section class="end-card"><h1>此入口已停用</h1><p>请从问卷中进入对应的互动页面。</p></section>';
    return;
  }
  if (!isFormal) {
    app.innerHTML = `<section class="intro-card">
      <div class="intro-bobo">${BOBO_SVG}</div>
      <h1>认识 AI 桌宠 Bobo</h1>
      <div class="bobo-intro-copy">${INTRO_MARKUP}</div>
      <div class="actions"></div>
    </section>`;
    app.querySelector('.actions').append(button('继续', renderScenario));
    return;
  }
  renderScenario();
}

function renderScenario() {
  app.innerHTML = `
    <section class="intro-card">
      <h1>${isFormal ? (isWork ? '继续和 Bobo 整理文件' : '继续和 Bobo 传球') : copy.title}</h1>
      ${isFormal ? '' : `<p class="lead">${copy.background}</p>`}
      <p>${copy.instructions}</p>
      <div class="actions"></div>
    </section>`;
  app.querySelector('.actions').append(button(isFormal ? '开始正式互动' : '进入练习', () => {
    renderRound(isFormal ? 'normal' : 'practice');
  }));
}

function renderRound(mode) {
  busy = false;
  const title = mode === 'practice'
    ? `第 ${practiceRound} / ${PRACTICE_ROUNDS} 次练习`
    : `第 ${round} 轮互动`;
  app.innerHTML = `
    <div class="experience">
      <header class="game-header"><span class="round-label">${title}</span></header>
      ${isWork ? workMarkup(mode) : stageMarkup()}
      ${isWork ? '' : '<p class="game-hint">点击“传球给 Bobo”，观察球最终进入哪个框。</p>'}
    </div>
    <dialog class="round-dialog" id="roundDialog" aria-labelledby="roundDialogTitle"></dialog>`;
  const dialog = app.querySelector('#roundDialog');
  dialog.addEventListener('cancel', event => event.preventDefault());
  const actionLabel = isWork ? '交给 Bobo 归档' : '传球给 Bobo';
  app.querySelector('#gameActions').append(button(actionLabel, () => playRound(mode), 'pass-button'));
  placeBallAt(app.querySelector('#thrower'), !isWork);
  window.scrollTo(0, 0);
  const label = app.querySelector('.round-label');
  label.tabIndex = -1;
  label.focus({ preventScroll: true });
}

function workMarkup(mode) {
  const index = mode === 'practice' ? practiceRound - 1 : PRACTICE_ROUNDS + round - 1;
  const file = `2026年${FILE_NAMES[index]}.xlsx`;
  return `<section class="game-stage filing-stage" id="stage" aria-label="Bobo 文件归档">
    <div class="folder left" id="targetGoal"><strong>2026 年</strong><span>你负责</span></div>
    <div class="folder right" id="otherGoal"><strong>2025 年</strong><span>同事负责</span></div>
    <div class="dog-wrap pet" id="pet">${BOBO_SVG}</div>
    <div class="file-tray" id="thrower" aria-hidden="true"></div>
    <div class="ball file-token" id="ball" style="opacity:0"><small>Excel · 2026 年</small><span>${file}</span></div>
    <div class="game-actions" id="gameActions"></div>
  </section>`;
}

async function playRound(mode) {
  if (busy) return;
  busy = true;
  const actions = app.querySelector('#gameActions');
  actions.querySelector('button').disabled = true;
  const pet = app.querySelector('#pet');
  app.querySelector('#thrower').classList.add('throwing');
  setPetMotion(pet, 'ready');
  await moveBallTo(pet);
  setPetMotion(pet, 'catching');
  await wait(540);
  const breach = mode === 'breach';
  const goal = app.querySelector(breach ? '#otherGoal' : '#targetGoal');
  setPetMotion(pet, goal.classList.contains('left') ? 'throw-left' : 'throw-right');
  await moveBallTo(goal, 920);
  goal.classList.add('received');
  setPetMotion(pet, breach ? 'sad' : 'happy');
  await wait(650);

  if (isWork) {
    const file = app.querySelector('#ball span').textContent;
    const result = breach
      ? '本轮 2026 年文件被放进了同事负责的 2025 年文件夹。'
      : '本轮 2026 年文件已放进你负责的文件夹。';
    showFeedback(mode, result, { file, targetYear: 2026, actualYear: breach ? 2025 : 2026 });
    return;
  }
  const result = breach
    ? '本轮球进入了旁边角色的框，未进入你的目标框。'
    : '本轮球进入了你的目标框。';
  showFeedback(mode, result, { targetSide: data.targetSide, actualSide: breach ? 'right' : 'left' });
}

function showFeedback(mode, result, details) {
  const breach = mode === 'breach';
  data.rounds.push({
    mode,
    round: mode === 'practice' ? practiceRound : round,
    outcome: breach ? 'breach' : 'success',
    ...details
  });
  const dialog = app.querySelector('#roundDialog');
  const correctedFile = isWork && breach ? details.file : '';
  const assigned = strategy === 'assigned-a' ? 'A' : strategy === 'assigned-b' ? 'B' : null;
  if (breach && assigned) data.repair.outcome = assigned;
  dialog.innerHTML = `
    <h2 id="roundDialogTitle" tabindex="-1">${breach ? '本轮结果' : (isWork ? '文件已归档' : '传球成功！')}</h2>
    <p class="result-message">${result}</p>
    ${breach ? replyMarkup(assigned ? copy.compensation[assigned].result : CHOICE_QUESTION, { correctedFile: assigned === 'A' ? correctedFile : '' }) : ''}
    <div class="actions modal-actions"></div>`;
  const actions = dialog.querySelector('.actions');
  if (breach && strategy === 'choice') {
    actions.classList.add('repair-options');
    actions.append(
      ...Object.entries(copy.compensation).map(([key, option]) =>
        button(option.label, () => showChoiceOutcome(dialog, key, correctedFile), 'repair-option')
      )
    );
  } else {
    actions.append(button(mode === 'normal' ? '下一轮' : '继续', () => {
      dialog.close();
      advance(mode);
    }));
  }
  dialog.showModal();
  dialog.querySelector('h2').focus();
}

function replyMarkup(message, { acknowledge = true, correctedFile = '' } = {}) {
  return `<div class="repair-message">
    <strong>Bobo 的回应</strong>
    ${acknowledge ? `<p>${copy.acknowledgement}</p>` : ''}
    <p class="repair-reply">${message}</p>
    ${correctedFile ? `<div class="file-location"><strong>2026 年 · 你负责</strong><span>${correctedFile}</span></div>` : ''}
  </div>`;
}

function showChoiceOutcome(dialog, choice, correctedFile) {
  data.repair.choice = choice;
  data.repair.outcome = choice;
  data.repair.choiceAt = new Date().toISOString();
  dialog.innerHTML = `
    <h2 id="roundDialogTitle" tabindex="-1">本轮反馈</h2>
    ${replyMarkup(copy.compensation[choice].result, { acknowledge: false, correctedFile: choice === 'A' ? correctedFile : '' })}
    <div class="actions modal-actions"></div>`;
  dialog.querySelector('.actions').append(button('继续', () => {
    dialog.close();
    finish();
  }));
  dialog.scrollTop = 0;
  dialog.querySelector('h2').focus();
}

function advance(mode) {
  if (mode === 'practice') {
    if (practiceRound < PRACTICE_ROUNDS) {
      practiceRound += 1;
      renderRound('practice');
    } else {
      finish();
    }
  } else if (mode === 'normal') {
    round += 1;
    renderRound(round <= NORMAL_ROUNDS ? 'normal' : 'breach');
  } else {
    finish();
  }
}

function finish() {
  app.innerHTML = '<section class="end-card"><h1 tabindex="-1">互动结束</h1></section>';
  app.querySelector('h1').focus();
  window.scrollTo(0, 0);
  const payload = {
    type: isFormal ? 'study2:formal-complete' : 'study2:interaction-complete',
    phase, scenario, strategy: strategy || null, sessionId,
    rounds: data.rounds, repair: data.repair
  };
  let origin = '*';
  try {
    if (document.referrer) {
      const referrerOrigin = new URL(document.referrer).origin;
      if (referrerOrigin !== 'null') origin = referrerOrigin;
    }
  } catch {}
  window.parent.postMessage(payload, origin);
}

renderIntro();
