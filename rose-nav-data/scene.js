const el = id => document.getElementById(id);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const stamp = t => [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, '0')).join(':');

async function readCloud(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url + ' ' + response.status);
  return new Int16Array(await response.arrayBuffer());
}

// The map and the samples use the simulator's world frame. Convert meters to
// centimeters once, keeping the timestamps as recorded (including stops).
function parsePath(points) {
  const samples = [];
  for (const [t, x, y] of points) {
    if (Number.isFinite(t + x + y) && t >= (samples.at(-1)?.t ?? 0)) {
      samples.push({t, x: x * 100, y: y * 100});
    }
  }
  if (!samples.length) throw new Error('빈 경로');
  return samples;
}

export class Scene {
  constructor() {
    this.map = el('cloud');
    this.canvas = el('route');
    this.cache = new Map();
    this.path = [];
    this.end = this.t = this.request = 0;
    this.speed = 8;
    this.controls();
    this.reset();
    new ResizeObserver(() => this.redraw()).observe(el('viewport'));
  }

  async load(house, positions) {
    const token = ++this.request;
    this.pause();
    this.path = [];
    this.end = this.t = 0;
    this.busy = true;
    if (house !== this.house) {
      this.house = house;
      this.xyz = null;
      this.reset();
    }
    this.drawRoute();
    el('playBtn').disabled = el('progress').disabled = true;
    el('mapState').hidden = false;
    el('mapState').textContent = '주행 기록 불러오는 중';
    if (!this.cache.has(house)) this.cache.set(house, readCloud('./' + encodeURIComponent(house) + '.bin'));
    const [map, route] = await Promise.allSettled([this.cache.get(house), positions.then(parsePath)]);
    if (token !== this.request) return;
    this.busy = false;
    this.xyz = map.value;
    if (!this.xyz) this.cache.delete(house);
    this.path = route.value || [];
    this.end = this.t = this.path.at(-1)?.t || 0;
    el('playBtn').disabled = el('progress').disabled = !this.end;
    el('progress').max = this.end;
    el('mapState').hidden = !!this.xyz && !!this.path.length;
    el('mapState').textContent = !this.path.length ? '이 시행의 경로 파일이 없습니다' : '실내 지도 파일이 없습니다';
    this.redraw();
    if (this.autoplay) this.play();
  }

  reset() {
    this.angle = this.house === 'home_building_2' ? -0.78 : 0.48;
    this.zoom = 1;
    this.redraw();
  }

  // Only re-project the static point cloud on camera or building changes.
  // Use separate canvases so moving the time slider never re-rasterizes it.
  redraw() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    const d = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    for (const c of [this.map, this.canvas]) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
      c.getContext('2d').scale(d, d);
    }
    const xyz = this.xyz, cos = Math.cos(this.angle), sin = Math.sin(this.angle);
    const pitch = clamp(h / w * 0.87, 0.44, 0.72);
    const up = Math.sqrt(1 - pitch * pitch);
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    function bound(x, y, z) {
      const u = cos * x - sin * y, v = -pitch * (sin * x + cos * y) - z * up;
      left = Math.min(left, u); top = Math.min(top, v);
      right = Math.max(right, u); bottom = Math.max(bottom, v);
    }
    if (xyz) {
      for (let i = 0; i < xyz.length; i += 87) bound(xyz[i], xyz[i+1], xyz[i+2]);
    } else {
      bound(0, 0, 0); bound(50, 50, 100);
      for (const p of this.path) bound(p.x, p.y, 0);
    }
    const scale = this.zoom * Math.min(w * 0.91 / (right - left), h * 0.935 / (bottom - top));
    const cx = w / 2 - (right + left) * scale / 2;
    const cy = h / 2 - (bottom + top) * scale / 2;
    this.project = (x, y) => [cx + (cos * x - sin * y) * scale, cy - ((sin * x + cos * y) * pitch + 18 * up) * scale];
    if (xyz) {
      const W = this.map.width, H = this.map.height;
      const ctx = this.map.getContext('2d');
      const raster = ctx.createImageData(W, H), rgba = raster.data;
      const ax = scale * cos * d, bx = -scale * sin * d, ay = bx * pitch, by = -ax * pitch;
      const az = -scale * d * up;
      // Height tint and additive opacity preserve the open floor and thin walls.
      for (let i = 0; i < xyz.length; i += 3) {
        const x = xyz[i], y = xyz[i + 1], z = xyz[i + 2];
        const u = (cx * d + x * ax + y * bx) | 0;
        const v = (cy * d + x * ay + y * by + z * az) | 0;
        if (u < 0 || v < 0 || u >= W || v >= H) continue;
        const j = 4 * (v * W + u);
        const f = Math.max(0, z) / 215;
        const floor = z < 7;
        const red = floor ? 86 : 102 + 128*f;
        if (red >= rgba[j]) {
          rgba[j] = red;
          rgba[j+1] = floor ? 92 : 112 + 117*f;
          rgba[j+2] = floor ? 140 : 171 + 78*f;
        }
        rgba[j+3] = floor ? Math.max(rgba[j+3], 90) : rgba[j+3] + 107 + 90*f;
      }
      ctx.putImageData(raster, 0, 0);
    }
    this.drawRoute();
  }

  drawRoute() {
    const slider = el('progress');
    slider.value = this.t;
    slider.style.setProperty('--t', (this.end ? 100 * this.t / this.end : 0) + '%');
    slider.setAttribute('aria-valuetext', stamp(this.t));
    el('elapsed').textContent = stamp(this.t);
    el('duration').textContent = stamp(this.end);
    const ctx = this.canvas.getContext('2d');
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!this.path.length || !this.project) return;
    const a = this.path;
    const start = this.project(a[0].x, a[0].y);
    let tip = start;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...start);
    for (let i = 1; i < a.length; i++) {
      const p = a[i - 1], q = a[i];
      const f = q.t > p.t ? clamp((this.t - p.t) / (q.t - p.t), 0, 1) : 1;
      tip = this.project(p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f);
      ctx.lineTo(...tip);
      if (this.t < q.t) break;
    }
    const width = this.canvas.clientWidth < 500 ? 2.6 : 3.5;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = '#260d28b5'; ctx.lineWidth = width + 2.8; ctx.stroke();
    ctx.shadowBlur = 13; ctx.shadowColor = '#ff3b78';
    ctx.strokeStyle = '#ff507a'; ctx.lineWidth = width; ctx.stroke();
    ctx.shadowBlur = 0;
    function dot(pos, radius, color) {
      ctx.beginPath(); ctx.arc(...pos, radius, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
    }
    dot(start, width + 3, '#272337'); dot(start, width + 1, '#ffffff');
    dot(tip, width * 4.6, '#ff587c38'); dot(tip, width + 4, '#fff'); dot(tip, width + 1.5, '#ff3866');
    ctx.restore();
  }

  pause() {
    this.autoplay = false;
    cancelAnimationFrame(this.frame);
    this.frame = null;
    el('playBtn').querySelector('use').setAttribute('href', '#play');
    el('playBtn').setAttribute('aria-label', el('playBtn').title = '경로 재생');
  }

  play() {
    if (this.busy) { this.autoplay = true; return; }
    if (!this.end) return;
    this.pause();
    if (this.t >= this.end) this.t = 0;
    let last = performance.now();
    const step = now => {
      this.t = Math.min(this.end, this.t + Math.max(0, now - last) * this.speed / 1000);
      last = now;
      this.drawRoute();
      if (this.t < this.end) this.frame = requestAnimationFrame(step);
      else this.pause();
    };
    this.frame = requestAnimationFrame(step);
    el('playBtn').querySelector('use').setAttribute('href', '#pause');
    el('playBtn').setAttribute('aria-label', el('playBtn').title = '일시 정지');
  }

  controls() {
    el('playBtn').onclick = () => this.frame ? this.pause() : this.play();
    el('progress').oninput = e => {
      this.pause();
      this.t = Math.min(+e.target.value, this.end);
      this.drawRoute();
    };
    el('speed').onclick = () => {
      this.speed = this.speed >= 32 ? 1 : this.speed * 2;
      el('speed').textContent = this.speed + '×';
    };
    el('resetCam').onclick = () => this.reset();
    const magnify = m => { this.zoom = clamp(this.zoom * m, .6, 3.5); this.redraw(); };
    el('zoomIn').onclick = () => magnify(1.22);
    el('zoomOut').onclick = () => magnify(1/1.22);
    this.canvas.onkeydown = e => {
      if (e.key === '+' || e.key === '=') magnify(1.22);
      else if (e.key === '-') magnify(1/1.22);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        this.angle += e.key === 'ArrowLeft' ? -.11 : .11;
        this.redraw();
      } else return;
      e.preventDefault();
    };
    let origin, angle, pending = false;
    this.canvas.onpointerdown = e => {
      origin = e.clientX; angle = this.angle;
      this.canvas.setPointerCapture(e.pointerId);
    };
    this.canvas.onpointermove = e => {
      if (!this.canvas.hasPointerCapture(e.pointerId)) return;
      this.angle = angle + (e.clientX - origin) * .008;
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => { this.redraw(); pending = false; });
      }
    };
    const stage = el('stage');
    el('fullCam').onclick = async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (stage.classList.contains('expanded')) stage.classList.remove('expanded');
      else {
        try { await stage.requestFullscreen(); }
        catch { stage.classList.add('expanded'); }
      }
    };
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') stage.classList.remove('expanded');
    });
    el('editRun').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      stage.classList.remove('expanded');
    };
  }
}
