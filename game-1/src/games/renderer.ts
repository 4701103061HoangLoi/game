import type { DodgeGame, Obstacle } from './dodge';

import { projectTrack, obstacleGeometry, playerDistance, jumpRise, playerHeight, duckScale } from './geometry';

export class TrackRenderer {
  private context: CanvasRenderingContext2D;
  private observer: ResizeObserver;
  private visualLane = 1;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Trình duyệt không hỗ trợ Canvas 2D. Hãy dùng Chrome, Edge hoặc Firefox mới.');
    this.context = context;
    this.observer = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      this.canvas.width = this.canvas.clientWidth * ratio;
      this.canvas.height = this.canvas.clientHeight * ratio;
    });
    this.observer.observe(canvas);
  }

  draw(game: DodgeGame, now: number, dt: number) {
    const ctx = this.context;
    ctx.setTransform(this.canvas.width / 1000, 0, 0, this.canvas.height / 650, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, 650);
    sky.addColorStop(0, '#101223'); sky.addColorStop(.42, '#29203e'); sky.addColorStop(1, '#16152c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 650);

    for (let i = 0; i < 50; i++) {
      const x = (i * 137.53) % 1000;
      const y = (i * 41.37) % 235;
      ctx.fillStyle = i % 4 === 0 ? '#b3b6da' : '#676482';
      ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, 1.4);
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(500, 182, 73, 0, Math.PI * 2); ctx.clip();
    const sun = ctx.createLinearGradient(0, 110, 0, 255);
    sun.addColorStop(0, '#b56c7c'); sun.addColorStop(1, '#4a2e55');
    ctx.fillStyle = sun; ctx.fillRect(420, 105, 160, 150);
    ctx.fillStyle = '#29203e';
    for (let y = 169; y < 260; y += 12) ctx.fillRect(420, y, 160, 3 + (y - 169) / 17);
    ctx.restore();

    for (let i = 0; i < 22; i++) {
      const x = i * 49 - 20;
      const height = 30 + ((i * 83) % 90);
      ctx.fillStyle = '#17182c'; ctx.fillRect(x, 260 - height, 43, height);
      ctx.fillStyle = '#49435e';
      for (let y = 270 - height; y < 249; y += 13) {
        if (i % 2 === 0) ctx.fillRect(x + 10, y, 3, 4);
        if (i % 3 === 0) ctx.fillRect(x + 25, y, 3, 4);
      }
    }
    const project = projectTrack;
    this.polygon([project(-1.08, 0), project(1.08, 0), project(1.08, 1.15), project(-1.08, 1.15)], '#242436');
    for (let lane = 0; lane < 3; lane++) {
      const left = -1 + lane * 2 / 3;
      const right = left + 2 / 3;
      this.polygon([project(left, 0), project(right, 0), project(right, 1.15), project(left, 1.15)], lane === 1 ? '#192130' : '#141b29');
    }
    for (const x of [-1, -1 / 3, 1 / 3, 1]) {
      ctx.beginPath();ctx.moveTo(...project(x, 0));ctx.lineTo(...project(x, 1.2));
      ctx.strokeStyle = Math.abs(x) === 1 ? '#77dbc6' : '#344456';
      ctx.lineWidth = Math.abs(x) === 1 ? 2.5 : 1.2;ctx.stroke();
    }
    const motion = game.phase === 'ready' ? (this.reduced ? 0 : now * 0.000035) : game.elapsed * .23;
    for (let i = 0; i < 16; i++) {
      const z = ((i / 16 + motion) % 1.15);
      const end = Math.min(1.15, z + 0.027);
      for (const divider of [-1 / 3, 1 / 3]) {
        this.polygon([
          project(divider - .007, z), project(divider + .007, z),
          project(divider + .007, end), project(divider - .007, end),
        ], '#a0d6ce');
      }
      for (const side of [-1, 1]) {
        this.polygon([
          project(side * 1.025, z), project(side * 1.065, z),
          project(side * 1.065, end), project(side * 1.025, end),
        ], '#62acaa');
      }
    }
    const obstacles: Obstacle[] = game.phase === 'ready'
      ? [{ lane: 1, distance: .3, kind: 'block' }, { lane: 0, distance: .67, kind: 'hurdle' }, { lane: 2, distance: .52, kind: 'gate' }]
      : [...game.obstacles].sort((a, b) => a.distance - b.distance);
    for (const obstacle of obstacles) {
      if (obstacle.distance <= playerDistance) this.drawObstacle(obstacle);
    }
    this.visualLane += (game.lane - this.visualLane) * Math.min(1, dt * 24);
    const [px, py] = project((this.visualLane - 1) * 2 / 3, playerDistance);
    ctx.save(); ctx.translate(px, py);
    ctx.fillStyle = '#050a1470';ctx.beginPath();ctx.ellipse(0, 3, 26 - game.jumpHeight * 8, 5, 0, 0, Math.PI*2);ctx.fill();
    ctx.translate(0, -game.jumpHeight * jumpRise);
    if (game.ducking) ctx.scale(1.15, duckScale);
    const stride = game.phase === 'running' && !game.jumping && !this.reduced ? Math.sin(now / 110) * 5 : 0;
    for (const side of [-1, 1]) {
      const lift = Math.max(0, stride * side);
      const legX = side < 0 ? -13 : 4;
      ctx.fillStyle = '#385a64';
      ctx.beginPath();ctx.roundRect(legX, -27 - lift, 9, 23, 3);ctx.fill();
      ctx.fillStyle = '#92edcf';ctx.fillRect(legX + 1, -22 - lift, 7, 8);
      ctx.fillStyle = '#d6fff0';
      ctx.beginPath();ctx.roundRect(legX - 2, -6 - lift, 13, 6, 2);ctx.fill();
      ctx.fillStyle = '#69bfaf';
      ctx.beginPath();ctx.roundRect(side < 0 ? -25 : 16, -58 + stride * side * .5, 9, 24, 4);ctx.fill();
      ctx.fillStyle = '#d6fff0';
      ctx.beginPath();ctx.roundRect(side < 0 ? -25 : 16, -38 + stride * side * .5, 9, 7, 3);ctx.fill();
    }
    ctx.fillStyle = '#293f4e';
    ctx.beginPath();ctx.roundRect(-13, -33, 26, 12, 4);ctx.fill();
    ctx.fillStyle = '#8cf5d2';
    ctx.beginPath();ctx.roundRect(-17, -62, 34, 31, 6);ctx.fill();
    ctx.fillStyle = '#304b59';
    ctx.beginPath();ctx.roundRect(-11, -56, 22, 20, 4);ctx.fill();
    this.polygon([[1, -54], [-5, -45], [0, -45], [-1, -38], [6, -48], [1, -48]], '#adffe3');
    ctx.fillStyle = '#dbfff1';ctx.fillRect(-12, -61, 24, 4);
    ctx.fillStyle = '#4f8e87';ctx.fillRect(-6, -67, 12, 5);
    ctx.fillStyle = '#6dcdb6';
    ctx.beginPath();ctx.roundRect(-24, -84, 48, 13, 4);ctx.fill();
    ctx.fillStyle = '#defff3';
    ctx.beginPath();ctx.roundRect(-20, -playerHeight, 40, 29, 10);ctx.fill();
    ctx.fillStyle = '#1d3445';
    ctx.beginPath();ctx.roundRect(-15, -87, 30, 13, 5);ctx.fill();
    ctx.fillStyle = '#8cf5d2';ctx.fillRect(-10, -83, 7, 4);ctx.fillRect(3, -83, 7, 4);
    ctx.fillStyle = '#69bfaf';ctx.fillRect(-5, -70, 10, 2);
    ctx.restore();
    for (const obstacle of obstacles) {
      if (obstacle.distance > playerDistance) this.drawObstacle(obstacle);
    }
    if (game.phase === 'over') { ctx.fillStyle = '#e7666430';ctx.fillRect(0, 0, 1000, 650); }
  }

  private drawObstacle(obstacle: Obstacle) {
    const ctx = this.context;
    const project = projectTrack;
    const z = obstacle.distance;
    const [x, y] = project((obstacle.lane - 1) * 2 / 3, z);
    const { size, height, barThickness } = obstacleGeometry(obstacle.kind, z);
    if (obstacle.kind !== 'block') {
      const color = obstacle.kind === 'hurdle' ? '#ffe18a' : '#ff9ec9';
      ctx.fillStyle = obstacle.kind === 'hurdle' ? '#9c7937' : '#8b466b';
      ctx.fillRect(x - size * .72, y - height, size * .14, height);
      ctx.fillRect(x + size * .58, y - height, size * .14, height);
      ctx.fillStyle = color;
      ctx.fillRect(x - size * .72, y - height, size * 1.44, barThickness);
      ctx.fillStyle = '#151728';
      for (let i = 0; i < 5; i++) ctx.fillRect(x - size * .6 + i * size * .26, y - height, size * .1, barThickness);
      if (z < playerDistance) this.obstacleLabel(x, y - height - 10, size, obstacle.kind === 'hurdle' ? 'NHẢY ↑' : 'CÚI ↓', color);
      return;
    }
    const top = y - height;
    ctx.fillStyle = '#ff916b15';ctx.fillRect(x - size * .85, y - size * .2, size * 1.7, size * .36);
    this.polygon([[x-size*.64,y],[x-size*.64,top],[x+size*.56,top],[x+size*.56,y]], '#a8474b');
    this.polygon([[x-size*.64,top],[x-size*.36,top-size*.22],[x+size*.8,top-size*.22],[x+size*.56,top]], '#ffae7e');
    this.polygon([[x+size*.56,y],[x+size*.8,y-size*.22],[x+size*.8,top-size*.22],[x+size*.56,top]], '#d76b5b');
    ctx.strokeStyle = '#ffba8d';ctx.lineWidth = 2;
    ctx.strokeRect(x - size*.64, top, size*1.2, height);
    ctx.fillStyle = '#ffc48e';
    for (let i=0;i<3;i++) ctx.fillRect(x-size*.4+i*size*.32,y-size*.48,size*.14,size*.25);
    if (z < playerDistance) this.obstacleLabel(x, top - size * .22 - 10, size, 'ĐỔI LÀN', '#ffba8d');
  }

  private obstacleLabel(x: number, y: number, size: number, text: string, color: string) {
    if (size < 20) return;
    const ctx = this.context;
    ctx.font = `700 ${Math.max(9, size * .2)}px "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#101223';
    const width = Math.max(size * 1.8, ctx.measureText(text).width + 12);
    ctx.fillRect(x - width / 2, y - 15, width, 22);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private polygon(points: number[][], fill: string) {
    const ctx = this.context;ctx.fillStyle = fill;ctx.beginPath();
    points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    ctx.closePath();ctx.fill();
  }
}
