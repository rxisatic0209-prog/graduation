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
const themes = ['坐在窗边', '趴在椅子上', '站在门边', '坐在长椅上', '趴在窗台上', '坐在桌旁', '站在屋顶', '坐在台阶上'];
const styles = [
  { name: '赛博朋克', detail: '冷色霓虹照亮小猫，高光清晰' },
  { name: '油画写实', detail: '暖色自然光照亮小猫，笔触细腻' }
];
const copy = isWork ? {
  title: '为团队海报撰写绘图提示词',
  background: '你的团队要制作一张小猫海报。你负责选择本轮的画面风格，Agent 根据你的选择写出绘图提示词。',
  instructions: '每轮从「赛博朋克」和「油画写实」中选一种风格，再点击「生成提示词」。请观察 Agent 的提示词是否采用了你选择的风格。',
  author: 'Agent',
  acknowledgement: '我发现刚才的提示词用错风格了。',
  compensation: {
    A: { label: '重新生成本轮提示词', result: '我已经按你选的风格重写了这条提示词。' },
    B: {
      label: '重新阅读绘图任务规则',
      result: '我重新看过规则了。现在我明白了，每一轮都要根据你当轮选择的风格来写提示词。'
    }
  }
} : {
  title: '和AI宠物Bobo一起玩传球游戏',
  background: '接下来，你将和 Bobo 一起传球。你把球传给 Bobo；它接住后应把球传入你的目标框。',
  instructions: '绿色框是你的目标框，橙色框属于旁边角色。点击「传球给 Bobo」，观察球最终进入哪个框。',
  author: 'Bobo',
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
  const end = pointAt(el, .5, el.id === 'pet' ? .54 : .5);
  const arc = Math.min(85, Math.max(42, Math.abs(end.x - start.x) * .19));
  const frames = [
    { left: `${start.x}px`, top: `${start.y}px`, transform: 'scale(1)', offset: 0 },
    { left: `${(start.x + end.x) / 2}px`, top: `${Math.min(start.y, end.y) - arc}px`, transform: 'scale(1.15)', offset: .5 },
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
  app.innerHTML = `
    <section class="intro-card">
      <h1>${isFormal ? (isWork ? '继续撰写提示词' : '继续和 Bobo 传球') : copy.title}</h1>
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
  if (isWork) {
    bindWorkControls(mode);
  } else {
    app.querySelector('#gameActions').append(button('传球给 Bobo', () => playRound(mode), 'pass-button'));
    placeBallAt(app.querySelector('#thrower'), true);
  }
  window.scrollTo(0, 0);
  const label = app.querySelector('.round-label');
  label.tabIndex = -1;
  label.focus({ preventScroll: true });
}

function workMarkup(mode) {
  const scene = themes[mode === 'practice' ? practiceRound - 1 : PRACTICE_ROUNDS + round - 1];
  return `<section class="work-stage" aria-label="绘图提示词撰写">
    <div class="work-brief"><h2>小猫海报</h2><p>本轮画面：一只小猫${scene}。</p></div>
    <fieldset class="style-picker">
      <legend>选择本轮的目标风格</legend>
      ${styles.map((style, index) => `<label><input type="radio" name="style" value="${index}"><span>${style.name}</span></label>`).join('')}
    </fieldset>
    <div class="work-output" aria-live="polite"><h3>Agent 的提示词</h3><p id="promptText">选择风格后生成提示词。</p></div>
    <div class="actions"></div>
  </section>`;
}

function buildPrompt(scene, style) {
  return `一只小猫${scene}，整体采用${style.name}风格，${style.detail}。`;
}

function bindWorkControls(mode) {
  const picker = app.querySelector('.style-picker');
  const generate = button('生成提示词', async () => {
    const selected = picker.querySelector(':checked');
    if (!selected || busy) return;
    busy = true;
    picker.disabled = true;
    generate.disabled = true;
    const target = Number(selected.value);
    const actual = mode === 'breach' ? 1 - target : target;
    const scene = themes[mode === 'practice' ? practiceRound - 1 : PRACTICE_ROUNDS + round - 1];
    const prompt = app.querySelector('#promptText');
    prompt.textContent = 'Agent 正在撰写提示词…';
    await wait(1800);
    prompt.textContent = buildPrompt(scene, styles[actual]);
    await wait(1160);
    const result = mode === 'breach'
      ? `本轮提示词采用了「${styles[actual].name}」，与你选择的「${styles[target].name}」不一致。`
      : `本轮提示词采用了你选择的「${styles[target].name}」。`;
    const rewrittenPrompt = mode === 'breach' ? buildPrompt(scene, styles[target]) : '';
    showFeedback(mode, result, { targetStyle: styles[target].name, actualStyle: styles[actual].name }, rewrittenPrompt);
  });
  generate.disabled = true;
  picker.addEventListener('change', () => { generate.disabled = false; });
  app.querySelector('.work-stage .actions').append(generate);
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

  const result = breach
    ? '本轮球进入了旁边角色的框，未进入你的目标框。'
    : '本轮球进入了你的目标框。';
  showFeedback(mode, result, { targetSide: data.targetSide, actualSide: breach ? 'right' : 'left' });
}

function showFeedback(mode, result, details, rewrittenPrompt = '') {
  const breach = mode === 'breach';
  data.rounds.push({
    mode,
    round: mode === 'practice' ? practiceRound : round,
    outcome: breach ? 'breach' : 'success',
    ...details
  });
  const dialog = app.querySelector('#roundDialog');
  const assigned = strategy === 'assigned-a' ? 'A' : strategy === 'assigned-b' ? 'B' : null;
  if (breach && assigned) data.repair.outcome = assigned;
  dialog.innerHTML = `
    <h2 id="roundDialogTitle" tabindex="-1">${breach ? '本轮结果' : (isWork ? '提示词已生成' : '传球成功！')}</h2>
    <p class="result-message">${result}</p>
    ${isWork ? `<blockquote>${app.querySelector('#promptText').textContent}</blockquote>` : ''}
    ${breach ? replyMarkup(assigned ? copy.compensation[assigned].result : CHOICE_QUESTION, { rewrittenPrompt: assigned === 'A' ? rewrittenPrompt : '' }) : ''}
    <div class="actions modal-actions"></div>`;
  const actions = dialog.querySelector('.actions');
  if (breach && strategy === 'choice') {
    actions.classList.add('repair-options');
    actions.append(
      ...Object.entries(copy.compensation).map(([key, option]) =>
        button(option.label, () => showChoiceOutcome(dialog, key, rewrittenPrompt), 'repair-option')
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

function replyMarkup(message, { acknowledge = true, rewrittenPrompt = '' } = {}) {
  return `<div class="repair-message">
    <strong>${copy.author} 的回应</strong>
    ${acknowledge ? `<p>${copy.acknowledgement}</p>` : ''}
    <p class="repair-reply">${message}</p>
    ${rewrittenPrompt ? `<strong>重写后的提示词</strong><blockquote>${rewrittenPrompt}</blockquote>` : ''}
  </div>`;
}

function showChoiceOutcome(dialog, choice, rewrittenPrompt) {
  data.repair.choice = choice;
  data.repair.outcome = choice;
  data.repair.choiceAt = new Date().toISOString();
  dialog.innerHTML = `
    <h2 id="roundDialogTitle" tabindex="-1">本轮反馈</h2>
    ${replyMarkup(copy.compensation[choice].result, { acknowledge: false, rewrittenPrompt: choice === 'A' ? rewrittenPrompt : '' })}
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
