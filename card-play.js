// The foreground shares the exact coordinate system of its 960 x 640 picture.
// Only a tap schedules frames. The finished state stays visible at no idle cost.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = document.querySelector('.motion-btn');
const still = () => reduced.matches || motion?.classList.contains('paused');
const feedback = document.querySelector('.scene-feedback');
const clamp = x => Math.min(1, Math.max(0, x));
const arc = x => 4 * x * (1 - x);
const ease = x => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;
const tau = 2 * Math.PI;

function shade(ctx, x, y, width, height, alpha, color = '#5c2338') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width, height);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(.38, color + 'ba');
  g.addColorStop(1, color + '00');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// A new tap can relaunch the ball from any point in its flight.
function beachBall(ctx, sheet) {
  const floor = 442, gravity = 5210;
  let x = 476, y = floor, spin = 2, velocity = 0, vx = 0, target = x;
  let last = 0, direction = 1, impact = 0, speed = 0;
  function launch() {
    direction = -direction;
    target = direction === 1 ? 476 : 541;
    velocity = -Math.sqrt(2 * gravity * Math.max(1, y - 143));
    speed = -direction * 43;
    vx = (target - x) / 1.25;
    impact = 0;
    last = 0;
    return 'The ball is bouncing!';
  }
  function draw(seconds, finish) {
    if (finish) {
      x = target;
      y = floor;
      speed = velocity = impact = 0;
      if (!last) spin = direction === 1 ? 2 : 23;
    } else {
      // Short substeps preserve contact timing even on slower phones.
      let dt = seconds - last;
      while (dt > 0) {
        const h = Math.min(.006, dt);
        dt -= h;
        y += velocity * h + gravity * h * h / 2;
        velocity += gravity * h;
        impact = Math.max(0, impact - 11 * h);
        if (y >= floor) {
          y = floor;
          impact = clamp(velocity / 1550);
          velocity = velocity > 150 ? -velocity * .49 : 0;
          speed *= .59;
        }
        x += vx * h;
        spin += speed * h;
        if ((target - x) * vx <= 0) {
          x = target;
          vx = 0;
        }
      }
      last = seconds;
    }
    const height = clamp((floor - y) / 300);
    const size = 213 - height * 18, squash = impact * .1;
    shade(ctx, x + 6, floor + 94, 123 + height * 50, 34, .68 - height * .59, '#50194a');
    const frame = ((Math.round(spin) % 40) + 40) % 40;
    const w = size * (1 + squash), h = size * (1 - squash);
    ctx.drawImage(sheet, (frame % 8) * 192, Math.floor(frame / 8) * 192, 192, 192,
      x - w / 2, y + size / 2 - h, w, h);
  }
  return {launch, draw, duration: 1.48};
}

// The lower block slides under B while B rises. A lands last. The same
// path can be reversed mid-motion without a jump in position or orientation.
function workshop(ctx, sheet, label) {
  let built = false, progress = 0, start = 0;
  function launch() {
    start = progress;
    built = !built;
    label.textContent = built ? 'Unstack the blocks' : 'Stack the blocks';
    return built ? 'The A, B and C blocks form a tower.' : 'The blocks are back in a row.';
  }
  function draw(seconds, finish) {
    progress = finish ? +built : built ? clamp(start + seconds / 1.24) : clamp(start - seconds / .94);
    const t = progress;
    const pieces = [
      {letter: 2, start: .16, length: .29, from: 640, angle: -2, rise: 10, levels: 0},
      {letter: 1, start: 0, length: .61, from: 480, angle: 1, rise: 111, levels: 1},
      {letter: 0, start: .26, length: .69, from: 320, angle: 2, rise: 181, levels: 2}
    ];
    for (const piece of pieces) {
      const {letter, from, angle, rise, levels} = piece;
      const u = clamp((t - piece.start) / piece.length);
      const end = levels === 2 ? 485 : 480;
      const x = mix(from, end, ease(u));
      const land = clamp((t - piece.start - piece.length) * 15);
      const lift = rise * arc(u) + 10 * arc(land);
      const height = 118 * levels * u + lift;
      const y = 481 - height;
      const yaw = Math.round(4 + angle * (1 - u) + (letter === 2 ? -1 : 1) * arc(u) * 2.2);
      const tilt = arc(u) * [.21, -.14, .02][letter];
      if (!levels || u < 1) {
        shade(ctx, x + 9, 542, 119, 21, .4 * (1 - clamp(height / 135)), '#862e0d');
        shade(ctx, x, 543, 82, 11, .67 * (1 - clamp(height / 62)), '#742605');
      }
      if (levels && u > .87) {
        shade(ctx, x + 1, 545 - 118 * levels, 77, 12, .59 * clamp((u - .87) / .13), '#521434');
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.drawImage(sheet, yaw * 156, letter * 156, 156, 156, -89, -89, 178, 178);
      ctx.restore();
    }
  }
  return {launch, draw, duration: 1.26};
}

function birthday(ctx, sheet, label) {
  const wicks = [[410, 307], [482, 306], [555, 307]];
  let lit = false, brightness = 0, start = 0;
  function launch() {
    lit = !lit;
    start = brightness;
    label.textContent = lit ? 'Blow out candles' : 'Light the candles';
    return lit ? 'Three candles are lit. Make a wish!' : 'You blew out all three candles!';
  }
  function flame(x, y, strength, sway) {
    if (strength <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    shade(ctx, x, y - 12, 92, 105, .62 * strength, '#ff9b1d');
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(strength, strength);
    ctx.rotate(sway);
    const fire = ctx.createLinearGradient(0, 0, 0, -73);
    fire.addColorStop(0, '#fb7034');
    fire.addColorStop(.32, '#ffc026');
    fire.addColorStop(.75, '#ffec78');
    fire.addColorStop(1, '#fff9cc');
    ctx.fillStyle = fire;
    ctx.shadowColor = '#ffa220';
    ctx.shadowBlur = 13;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-33, -6, -12, -43, 1, -73);
    ctx.bezierCurveTo(13, -42, 32, -6, 0, 0);
    ctx.fill();
    ctx.fillStyle = '#fffcdd';
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.bezierCurveTo(-17, -5, -7, -27, 0, -43);
    ctx.bezierCurveTo(6, -28, 17, -5, 0, -2);
    ctx.fill();
    ctx.restore();
  }
  function celebrate(seconds) {
    const colors = ['#fa5b96', '#9472ff', '#ffd02a', '#2fd7b6', '#fff7e7'];
    for (let i = 0; i < 38; i++) {
      const t = seconds - .13 - (i % 7) * .022;
      if (t <= 0 || t >= 1.45) continue;
      const x = 483 + Math.sin(i * 9.45 + i * i) * t * 510;
      const y = 280 - (340 + (i * 67 % 380)) * t + 639 * t * t;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * (i % 8 + 4) + i);
      ctx.globalAlpha = clamp((1.45 - t) * 2.8);
      ctx.fillStyle = colors[i % 5];
      ctx.fillRect(-6, -8, 12 * Math.cos(i + t * 7), 19);
      ctx.restore();
    }
  }
  function draw(seconds, finish) {
    const t = finish ? 5 : seconds;
    brightness = mix(start, +lit, clamp(t * 5));
    if (lit) {
      shade(ctx, 482, 288, 232, 212, .31 * brightness, '#ffbd35');
    }
    wicks.forEach(([x,y], i) => {
      const tail = t - i * .079;
      const amount = mix(start, +lit, ease(clamp(tail * 5.2)));
      const flutter = finish ? 0 : Math.min(1, 4 - t);
      const sway = flutter * (.067 * Math.sin(i + t * 14) + .046 * Math.sin(i * 2 + t * 25));
      flame(x, y, amount * (1 + .064 * Math.sin(i + t * 19) * flutter), lit ? sway : sway + .8 * (1 - amount));
      if (!lit && tail > .065 && tail < .88) {
        const k = (tail - .065) / .815;
        shade(ctx, x + 36 * k + 5 * Math.sin(10 * k), y - 100 * k, 9 + 18 * k, 30, .6 * (1 - k), '#fffbef');
      }
    });
    if (!lit && !finish) celebrate(t);
  }
  return {launch, draw, get duration() { return lit ? 4 : 1.93; }};
}

const scenes = {
  ball: [beachBall, 'beach-ball'],
  blocks: [workshop, 'alphabet'],
  cake: [birthday]
};
function prepare(button) {
  const [create, asset] = scenes[button.dataset.toy];
  const ctx = button.querySelector('canvas').getContext('2d');
  const label = button.querySelector('.play-label span');
  const sheet = asset ? new Image() : null;
  const original = label.textContent;
  const scene = create(ctx, sheet, label);
  const sceneName = {
    ball:'Indoor Play',
    blocks:'Learn & Grow',
    cake:'Birthday Parties'
  }[button.dataset.toy] || button.closest('.experience')?.querySelector('h3')?.textContent.trim() || 'Experiences';
  let raf = 0, start = 0, loading = Boolean(asset), visible = false;
  let pendingTap = false, trackedComplete = false;
  function paint(time) {
    raf = 0;
    if (loading) return;
    const elapsed = Math.max(0, (time - start) / 1000);
    const finish = !start || still() || !visible || document.hidden || elapsed >= scene.duration;
    if (start && elapsed >= scene.duration && !trackedComplete) {
      trackedComplete = true;
      window.fzTrack?.('play_scene_complete', {
        scene_name: sceneName,
        toy: button.dataset.toy,
        duration_seconds: Math.round(scene.duration)
      });
    }
    ctx.clearRect(0, 0, 960, 640);
    scene.draw(elapsed, finish);
    if (!finish) raf = requestAnimationFrame(paint);
    else start = 0;
  }
  function stop() {
    if (!raf) return;
    cancelAnimationFrame(raf);
    start = 0;
    paint(0);
  }
  function load() {
    if (!loading || sheet.hasAttribute('src')) return;
    sheet.onload = () => {
      loading = false;
      button.classList.add("pieces-ready");
      if (pendingTap) {
        pendingTap = false;
        label.textContent = original;
        play();
      } else paint(0);
    };
    sheet.onerror = () => {
      sheet.removeAttribute('src');
      if (pendingTap) {
        pendingTap = false;
        label.textContent = 'Try again';
      }
    };
    sheet.src = 'assets/scenes/' + asset + '.webp';
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) load();
    else stop();
  }, {rootMargin: '1150px 0px'});
  observer.observe(button);
  function play() {
    cancelAnimationFrame(raf);
    trackedComplete = false;
    window.fzTrack?.('play_scene_start', {
      scene_name: sceneName,
      toy: button.dataset.toy,
      reduced_motion: still()
    });
    feedback.textContent = scene.launch();
    start = performance.now();
    paint(start);
  }
  button.addEventListener('click', () => {
    visible = true;
    if (!loading) return play();
    pendingTap = true;
    label.textContent = 'Loading…';
    load();
  });
  reduced.addEventListener('change', stop);
  motion?.addEventListener('click', stop);
  document.addEventListener('visibilitychange', stop);
}
document.querySelectorAll('.play-scene').forEach(prepare);
