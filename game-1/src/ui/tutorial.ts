import type { DodgeGame } from '../games/dodge';

const steps = [
  {
    title: 'Thử chuyển sang làn trái',
    camera: 'Đưa mặt về phía trước rồi xoay trái. Mỗi lần xoay chuyển một làn.',
    keyboard: 'Nhấn ← hoặc A, hoặc chạm nút mũi tên trái bên dưới.',
    matches: (game: DodgeGame) => game.lane === 0,
  },
  {
    title: 'Giờ chuyển sang làn phải',
    camera: 'Xoay phải hai lần. Giữa hai lần, đưa mặt về phía trước; nhân vật vẫn giữ làn.',
    keyboard: 'Nhấn → hoặc D hai lần để đi từ làn trái sang làn phải.',
    matches: (game: DodgeGame) => game.lane === 2,
  },
  {
    title: 'Thử nhảy lên',
    camera: 'Giữ đầu thẳng, rồi ngẩng nhẹ để nhảy. Khi chơi thật, nhảy để vượt rào vàng.',
    keyboard: 'Nhấn ↑, Space hoặc nút Nhảy. Khi chơi thật, nhảy để vượt rào vàng.',
    matches: (game: DodgeGame) => game.jumping,
  },
];

export class Tutorial {
  step = 0;

  get current() { return steps[this.step] ?? null; }
  get total() { return steps.length; }

  update(game: DodgeGame) {
    if (!game.practice || game.phase !== 'running' || !this.current) return;
    if (this.current.matches(game)) this.step++;
  }
}
