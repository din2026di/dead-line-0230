import { icon } from './icons.js';

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const pad = n => String(n).padStart(2, '0');
const types = {
  search: ['Search', 'Криминалистика'],
  signal: ['Radio', 'Радиосвязь'],
  rush: ['Footprints', 'Бесшумное движение']
};

export function mountTask(root, { id, task, sound, assist = false, boost = false, selected=0, onSelect, onWin, onMiss }) {
  const panel = document.createElement('section');
  panel.className = 'mtask';
  const [symbol, label] = types[task.type];
  panel.innerHTML = `
    <div class="mt-kind">${icon(symbol, 17)} ${label}</div>
    <h2 class="mt-title">${task.title}</h2>
    <p class="mt-note">${task.type==='search'?'Касание закрепляет след навсегда. Выбери один или добавь второй за 10 здоровья.':task.hint}</p>
    <div class="mt-body"></div>
    ${(assist || boost) && task.type!=='search' ? `<div class="mt-tools">
      <span>${icon('Zap', 15)} ${assist ? 'Сюжетный режим' : 'Маяк помогает'}</span>
      ${assist ? '<button type="button" class="mt-skip">Пропустить ' + icon('ArrowRight', 16) + '</button>' : ''}
    </div>` : ''}`;
  root.appendChild(panel);
  const el = selector => panel.querySelector(selector);
  const body = el('.mt-body');
  const controller = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: controller.signal });
  let stopped = false, won = false, timer, raf;
  function cleanup() {
    stopped = true;
    controller.abort();
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    panel.remove();
  }
  function win(delay = 520, mask = 0) {
    if (won || stopped) return;
    won = true;
    panel.classList.add('mt-complete');
    const finish = () => {
      if (stopped || !panel.isConnected) return;
      cleanup();
      onWin(mask);
    };
    if (delay) timer = setTimeout(finish, delay);
    else finish();
  }
  function animate(fn) {
    function tick(now) {
      if (won || stopped || !panel.isConnected) return;
      fn(now);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }
  if (assist && task.type!=='search') on(el('.mt-skip'), 'click', () => win(0));
  const options = { id, task, selected, onSelect, boost, assist, onMiss, win, animate, body, el, on,
    play: name => sound?.play(name), done: () => won || stopped };
  ({ search: searchTask, signal: signalTask, rush: rushTask })[task.type](options);
  return cleanup;
}

// Hotspots are fractions of the uncropped photograph, in the order of task.targets.
// [centre X, centre Y, width, height], expressed as percentages.
const photographs = {
  body: ['body', [[54, 76, 14, 20], [22, 21, 20, 23], [84, 51, 22, 25]]],
  film: ['film', [[34, 46, 26, 22], [17, 21, 16, 14], [83, 60, 19, 28]]],
  foyer: ['tracks', [[19, 57, 25, 55], [50, 61, 25, 55], [82, 59, 25, 55]]]
};

function searchTask({ id, task, selected, onSelect, boost, assist, body, el, on, win, play, done }) {
  const [file, areas] = photographs[id];
  const src = 'art/' + file + '.webp';
  const found = new Set();
  let clues = assist || boost, misses = 0, drag = null;
  body.innerHTML = `
    <div class="mt-photo" role="group" aria-label="Снимок. Выбери деталь мышью или клавишей Tab и нажми Enter.">
      <img class="mt-image" src="${src}" draggable="false" alt="${task.title}">
      <div class="mt-frame"></div>
      ${areas.map(([x, y, w, h], i) => `<button type="button" class="mt-point" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="Осмотреть. ${task.targets[i]}">
        <span>${pad(i + 1)}</span>
      </button>`).join('')}
      <div class="mt-lens" aria-hidden="true" style="background-image:url('${src}')"></div>
    </div>
    <div class="mt-list">${task.targets.map((name, i) => `<span><b>${pad(i + 1)}</b>${name}</span>`).join('')}</div>
    <div class="mt-row mt-find">
      <span class="mt-help" role="status">Отметь одну или две детали на снимке.</span>
      <button type="button" class="mt-aid">${icon('Focus', 17)} <span></span></button>
    </div>`;
  const photo = el('.mt-photo'), lens = el('.mt-lens'), aid = el('.mt-aid'), help = el('.mt-help');
  const points = [...photo.querySelectorAll('.mt-point')];
  const labels = [...el('.mt-list').children];
  function highlight(state) {
    clues = state;
    photo.classList.toggle('mt-reveal', clues);
    aid.setAttribute('aria-pressed', String(clues));
    el('.mt-aid span').textContent = clues ? 'Скрыть метки' : 'Подсветить';
  }
  highlight(clues);
  on(aid, 'click', () => highlight(!clues));
  const seal=document.createElement('button')
  seal.className='action primary';seal.style.width='100%';seal.disabled=true;seal.textContent='Выбери след';body.append(seal)
  on(seal,'click',()=>{if(found.size)win(0,[...found].reduce((x,i)=>x|(1<<i),0))})
  function inspect(i) {
    if (done()) return;
    if (i < 0) {
      if (++misses >= 3) highlight(true);
      help.textContent = clues ? 'Выбери участок с меткой.' : 'Здесь ничего нет. Попробуй другую часть снимка.';
      return;
    }
    if(found.has(i)){help.textContent=task.details[i];return}
    if(found.size>=2){help.textContent='Два следа уже закреплены.';return}
    if (!found.has(i)) {
      found.add(i);onSelect?.([...found].reduce((x,k)=>x|(1<<k),0));
      points[i].classList.add('mt-found');
      labels[i].classList.add('mt-found');
      points[i].firstElementChild.innerHTML = labels[i].firstElementChild.innerHTML = icon('Check', 15);
      points[i].setAttribute('aria-label', 'Осмотрено. ' + task.targets[i]);
      play('shutter');
    }
    help.textContent = task.details[i];
    lens.classList.remove('mt-show');
    seal.disabled=false;seal.textContent=found.size===1?'Идти по одному следу':'Связать два следа · −10'
  }
  for(let k=0;k<3;k++)if(selected&(1<<k))inspect(k)
  function magnify(x, y, touch = false) {
    const w = photo.clientWidth, h = photo.clientHeight;
    if (!w || !h) return;
    const r = lens.offsetWidth / 2, zoom = touch ? 2.45 : 2.1;
    const cx = clamp(x * w, r, w - r);
    const cy = touch ? clamp(y * h - r - 28, r, h - r) : clamp(y * h, r, h - r);
    lens.style.left = cx + 'px';
    lens.style.top = cy + 'px';
    lens.style.backgroundSize = (w * zoom) + 'px ' + (h * zoom) + 'px';
    lens.style.backgroundPosition = (r - x * w * zoom) + 'px ' + (r - y * h * zoom) + 'px';
    lens.classList.add('mt-show');
  }
  function locate(event) {
    const rect = photo.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const dx = event.pointerType === 'touch' ? 18 / rect.width : 0;
    const dy = event.pointerType === 'touch' ? 18 / rect.height : 0;
    let nearest = -1, distance = Infinity;
    areas.forEach(([cx, cy, w, h], i) => {
      const px = Math.abs(x - cx / 100), py = Math.abs(y - cy / 100);
      const d = Math.hypot(px * rect.width, py * rect.height);
      const margin = boost ? 1.4 : 1;
      if ((assist || (px <= Math.max(dx, w * margin / 200) && py <= Math.max(dy, h * margin / 200))) && d < distance) {
        nearest = i;
        distance = d;
      }
    });
    return { x, y, nearest };
  }
  function move(event) {
    if (done() || (event.pointerType === 'touch' && event.pointerId !== drag)) return;
    const { x, y, nearest } = locate(event);
    magnify(x, y, event.pointerType === 'touch');
    lens.classList.toggle('mt-on', nearest >= 0);
  }
  on(photo, 'pointerdown', event => {
    if (event.button || drag !== null || done()) return;
    drag = event.pointerId;
    photo.setPointerCapture?.(drag);
    move(event);
  });
  on(photo, 'pointermove', move);
  on(photo, 'pointerup', event => {
    if (drag !== event.pointerId) return;
    drag = null;
    const { x, y, nearest } = locate(event);
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) inspect(nearest);
    if (event.pointerType !== 'mouse') lens.classList.remove('mt-show');
  });
  on(photo, 'pointercancel', () => { drag = null; lens.classList.remove('mt-show'); });
  on(photo, 'pointerleave', () => lens.classList.remove('mt-show'));
  points.forEach((point, i) => {
    on(point, 'click', event => { if (!event.detail) inspect(i); });
    on(point, 'focus', () => {
      if (drag !== null || done()) return;
      magnify(areas[i][0] / 100, areas[i][1] / 100);
      lens.classList.add('mt-on');
    });
    on(point, 'blur', () => lens.classList.remove('mt-show'));
  });
  on(el('.mt-image'), 'error', () => {
    photo.classList.add('mt-missing');
    highlight(true);
    help.textContent = 'Снимок повреждён. Выбери пронумерованные участки.';
  });
}

function signalTask({ id, boost, assist, body, el, on, win, animate, play, done }) {
  const [target, start] = {driver: [973, 896], evidence: [1036, 953], reserve: [927, 1024]}[id];
  const fmt = n => (n / 10).toFixed(1).replace('.', ',');
  const pct = n => `calc((100% - 24px) * ${(n - 880) / 200} + 10.5px)`;
  const hold = assist ? 480 : boost ? 1050 : 1800;
  let hinted = boost || assist, value = start, power = 0, locked = false;
  let since = 0, moved = false, lastTick = 0, lastSound = -500;
  body.innerHTML = `
    <div class="mt-radio">
      <div class="mt-screen">
        <div class="mt-digits"><div><strong></strong> МГц</div>
          <div class="mt-strength"><span></span><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <canvas aria-hidden="true"></canvas>
        <div class="mt-readout"><span class="mt-finding" role="status"></span><span class="mt-percent"></span></div>
        <div class="mt-lock"></div>
      </div>
      <div class="mt-tuner">
        <button type="button" class="mt-less" aria-label="Понизить частоту">${icon('Minus', 21)}</button>
        <div class="mt-dial">
          <div class="mt-scale">${[88,92,96,100,104,108].map(n => '<span>' + n + '</span>').join('')}</div>
          <i class="mt-station" style="left:${pct(target)}"></i>
          <input type="range" min="880" max="1080" step="1" value="${start}" aria-label="Частота в мегагерцах">
        </div>
        <button type="button" class="mt-more" aria-label="Повысить частоту">${icon('Plus', 21)}</button>
      </div>
    </div>
    <div class="mt-row"><span class="mt-help">${assist ? 'Сдвинь ползунок для автоматической настройки.' : 'Найди максимум сигнала на шкале и дождись подключения.'}</span>
      <button type="button" class="mt-aid">${icon('ScanLine', 17)} <span>Подсказка</span></button>
    </div>`;
  const input = el('input'), strength = el('.mt-strength span'), screen = el('.mt-screen');
  const bars = [...el('.mt-strength').querySelectorAll('i')], reading = el('.mt-digits strong');
  const status = el('.mt-finding'), percent = el('.mt-percent'), progress = el('.mt-lock');
  const canvas = el('canvas'), ctx = canvas.getContext('2d');
  function guide() {
    hinted = true;
    el('.mt-station').classList.add('mt-show');
    el('.mt-aid span').textContent = fmt(target) + ' МГц';
    el('.mt-aid').setAttribute('aria-label', 'Настроить на ' + fmt(target) + ' мегагерц');
  }
  function tune(n, change = true) {
    if (done()) return;
    const time = performance.now();
    value = assist && change ? target : clamp(n, 880, 1080);
    const delta = Math.abs(target - value);
    const inRange = delta <= (hinted ? 5 : 2);
    if (change) {
      moved = true;
      if (time - lastSound > 280) {
        play(inRange && !locked ? 'radio' : 'tap');
        lastSound = time;
      }
    }
    if (inRange !== locked) since = time;
    locked = inRange;
    power = locked ? 1 : Math.max(.02, Math.min(.97, 1 - delta / 126));
    input.value = String(value);
    input.setAttribute('aria-valuetext', fmt(value) + ' МГц. Сигнал ' + Math.round(power * 100) + ' процентов.');
    reading.textContent = fmt(value);
    bars.forEach((bar, i) => bar.classList.toggle('mt-lit', power >= (i + .4) / 5));
    strength.textContent = Math.round(power * 100) + '%';
    screen.classList.toggle('mt-tuned', locked);
    status.textContent = locked ? 'Приём сигнала' : power >= .75 ? 'Голос в эфире' : 'Помехи';
  }
  if (hinted) guide();
  tune(start, false);
  on(input, 'input', () => tune(Number(input.value)));
  on(el('.mt-less'), 'click', () => tune(value - 1));
  on(el('.mt-more'), 'click', () => tune(value + 1));
  on(el('.mt-aid'), 'click', () => {
    if (!hinted) { guide(); tune(value, false); }
    else tune(target);
  });
  const began = performance.now();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  animate(now => {
    if (!hinted && now - began > 17000) { guide(); tune(value, false); }
    const ratio = locked && moved && !document.hidden ? clamp((now - since) / hold, 0, 1) : 0;
    if (document.hidden) since = now;
    progress.style.transform = 'scaleX(' + ratio + ')';
    percent.textContent = locked ? Math.round(ratio * 100) + '%' : 'FM';
    if (ratio >= 1) {
      status.textContent = 'Связь установлена';
      play('radio');
      win(550);
      return;
    }
    if (!ctx || now - lastTick < (reduced ? 150 : 34)) return;
    lastTick = now;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpi = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpi) || canvas.height !== Math.round(h * dpi)) {
      canvas.width = Math.round(w * dpi); canvas.height = Math.round(h * dpi);
      ctx.scale(dpi, dpi);
    }
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = locked ? '#9dffcd' : '#9bd8c9';
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 5;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    const t = now / 680;
    for (let x = 0; x <= w; x += 1.5) {
      const u = x / w, phase = u * Math.PI * 17 - t * 3;
      const voice = (.55 * Math.sin(phase) + .29 * Math.sin(phase * 2.24 + t) + .13 * Math.sin(phase * 4.1 + t))
        * (.56 + .4 * Math.cos(u * 13 + t * 2));
      const noise = (Math.random() - .5) * 1.75;
      const y = h * (.5 + .5 * (voice * power + noise * (1 - power)));
      if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
  });
}

function rushTask({ id, boost, assist, body, el, on, animate, win, play, done, onMiss }) {
  const [art, steps, pass] = {
    stairs: ['morgue', [58, 38, 65, 42], 2000],
    escape: ['depot', [41, 69, 34, 63, 48], 1860],
    crossing: ['quay', [64, 32, 54, 72, 38], 1780],
    stairsUp: ['station', [53, 26, 69, 37, 64, 45], 1670]
  }[id];
  let step = 0, misses = 0, zone = 0, width = 0, cursor = 0, last = -600;
  let start, previous = false, flashUntil = 0;
  body.innerHTML = `
    <div class="mt-run" style="--art:url('art/${art}.webp')">
      <div class="mt-runhead"><strong></strong><div class="mt-steps">${steps.map(() => '<i></i>').join('')}</div></div>
      <div class="mt-lane">
        <div class="mt-zone"></div>
        <div class="mt-wave">${Array.from({length: 99}, (_, i) => '<i style="height:' + Math.round(14 + (Math.sin(i * 19.33) + 1) * (9 + 25 * Math.abs(Math.sin(i * .21)))) + '%"></i>').join('')}</div>
        <div class="mt-cursor"></div>
      </div>
      <div class="mt-cue"></div>
    </div>
    <p class="mt-rule">${assist ? 'Выбирай удобный темп. Каждый шаг засчитывается.' : 'Шагни, когда белая линия в красной зоне. За промах потеряешь 4 единицы здоровья.'}</p>
    <button type="button" class="mt-take">${icon('Footprints', 22)} Сделать шаг <kbd>Пробел</kbd></button>
    <div class="mt-penalty" role="status"></div>`;
  const field = el('.mt-run'), band = el('.mt-zone'), line = el('.mt-cursor'), cue = el('.mt-cue');
  const tally = el('.mt-runhead strong'), warning = el('.mt-penalty'), action = el('.mt-take');
  const marks = [...el('.mt-steps').children];
  const duration = pass * (boost || assist ? 1.25 : 1);
  function stage() {
    const current = Math.min(steps.length, step + 1);
    tally.textContent = 'Шаг ' + pad(current) + ' / ' + pad(steps.length);
    marks.forEach((m, i) => {
      m.classList.toggle('mt-past', i < step);
      m.classList.toggle('mt-current', i === step);
    });
    zone = steps[step] ?? zone;
    width = assist ? 46 : Math.min(45, 28 - step * 1.35 + (boost ? 10 : 0) + misses * 4);
    band.style.left = (zone - width / 2) + '%';
    band.style.width = width + '%';
  }
  function inside() { return assist || Math.abs(cursor - zone) <= width / 2 + .75; }
  function attempt() {
    const now = performance.now();
    if (done() || now - last < 345) return;
    last = now;
    const ok = inside();
    if (ok) {
      step++;
      play('step');
      cue.textContent = step === steps.length ? 'Путь свободен' : 'Тихо';
      warning.textContent = '';
    } else {
      play('bad');
      misses++;
      const hp = onMiss();
      cue.textContent = cursor < zone ? 'Мимо зоны' : 'Слишком громко';
      warning.innerHTML = icon('HeartPulse', 18) + (hp === 1 ? 'Здоровье на исходе · 1 из 100' : '−4 · Здоровье ' + hp + ' из 100');
    }
    field.classList.remove('mt-hit', 'mt-miss', 'mt-ready');
    void field.offsetWidth;
    field.classList.add(ok ? 'mt-hit' : 'mt-miss');
    flashUntil = now + 415;
    stage();
    if (step === steps.length) win(560);
  }
  on(action, 'click', attempt);
  on(window, 'keydown', event => {
    if (event.code !== 'Space' || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target.closest?.('button,input,textarea') && event.target !== action) return;
    event.preventDefault();
    if (!event.repeat) attempt();
  });
  stage();
  action.focus({preventScroll: true});
  animate(now => {
    start ??= now;
    const position = ((now - start) / duration) % 2;
    cursor = 100 * (1 - Math.abs(1 - position));
    line.style.left = cursor + '%';
    if (now < flashUntil) return;
    const ready = inside();
    if (ready !== previous || flashUntil || !cue.textContent) {
      previous = ready;
      flashUntil = 0;
      field.classList.remove('mt-hit', 'mt-miss');
      field.classList.toggle('mt-ready', ready);
      cue.textContent = ready ? 'Шагни' : 'Жди';
    }
  });
}
