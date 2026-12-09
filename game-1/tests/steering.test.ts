import { describe, expect, it } from 'vitest';
import { headPose, Steering } from '../src/camera/steering';

function transform(roll = 0, pitch = 0, yaw = 0) {
  const radians = Math.PI / 180;
  const [sz, cz] = [Math.sin(roll * radians), Math.cos(roll * radians)];
  const [sx, cx] = [Math.sin(pitch * radians), Math.cos(pitch * radians)];
  const [sy, cy] = [Math.sin(yaw * radians), Math.cos(yaw * radians)];
  return { rows: 4, columns: 4, data: [
    cz * cy, sz * cy, -sy, 0,
    cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx, 0,
    cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx, 0,
    0, 0, -50, 1,
  ] };
}
function calibrated(yaw = 0, pitch = 0) {
  const steering = new Steering();
  for (let i = 0; i < 30; i++) steering.calibrate({ yaw, pitch });
  return steering;
}
function hold(steering: Steering, yaw = 0, pitch = 0) {
  for (let i = 0; i < 15; i++) steering.update({ yaw, pitch });
}

describe('góc đầu từ ma trận khuôn mặt', () => {
  it('đọc góc xoay trái/phải và cúi/ngẩng độc lập từ ma trận column-major', () => {
    for (const [roll, pitch, yaw] of [[0, 0, 0], [-20, -15, 0], [20, 18, 25], [0, 0, -30]]) {
      const pose = headPose(transform(roll, pitch, yaw));
      expect(pose?.yaw).toBeCloseTo(-yaw);
      expect(pose?.pitch).toBeCloseTo(pitch);
    }
  });
  it('dịch mặt hoặc cơ thể không làm thay đổi lệnh điều khiển', () => {
    const matrix = transform();
    matrix.data[12] = 15; matrix.data[13] = -20; matrix.data[14] = -70;
    expect(headPose(matrix)?.yaw).toBeCloseTo(0);
    expect(headPose(matrix)?.pitch).toBeCloseTo(0);
    const steering = calibrated();
    for (let i = 0; i < 40; i++) steering.update(headPose(matrix)!);
    expect(steering.lane).toBe(1); expect(steering.action).toBe('standing');
  });
  it('từ chối mất mặt, ma trận lỗi hoặc đầu quay quá xa camera', () => {
    expect(headPose(undefined)).toBeNull();
    expect(headPose({ rows: 3, columns: 4, data: [] })).toBeNull();
    expect(headPose({ rows: 4, columns: 4, data: Array(16).fill(0) })).toBeNull();
    const invalid = transform(); invalid.data[6] = NaN;
    expect(headPose(invalid)).toBeNull();
    for (const matrix of [transform(70), transform(0, 60), transform(0, 0, 60)]) expect(headPose(matrix)).toBeNull();
  });
});

describe('điều khiển chỉ bằng đầu', () => {
  it('nhìn thẳng giữ làn hiện tại, mỗi lần xoay chỉ chuyển một làn', () => {
    const steering = calibrated();
    hold(steering, -22); expect(steering.lane).toBe(0);
    hold(steering); expect(steering.lane).toBe(0);
    hold(steering, 22); expect(steering.lane).toBe(1);
    hold(steering, 22); expect(steering.lane).toBe(1);
    hold(steering); expect(steering.lane).toBe(1);
    hold(steering, 22); expect(steering.lane).toBe(2);
    hold(steering); expect(steering.lane).toBe(2);
  });
  it('xoay mặt sang hai bên đổi làn theo chiều ảnh gương', () => {
    const steering = calibrated();
    for (let i = 0; i < 15; i++) steering.update(headPose(transform(0, 0, 22))!);
    expect(steering.lane).toBe(0);
    for (let i = 0; i < 15; i++) steering.update(headPose(transform(0, 0, -22))!);
    expect(steering.lane).toBe(1);
    hold(steering);
    for (let i = 0; i < 15; i++) steering.update(headPose(transform(0, 0, -22))!);
    expect(steering.lane).toBe(2);
  });
  it('nghiêng tai về vai không còn điều khiển làn', () => {
    const steering = calibrated();
    for (let i = 0; i < 15; i++) steering.update(headPose(transform(25))!);
    expect(steering.lane).toBe(1);
  });
  it('ngẩng, cúi và thẳng đầu phản hồi ngay mẫu tiếp theo, vẫn chống nhảy lặp', () => {
    const steering = calibrated();
    steering.update({ yaw: 0, pitch: 20 });
    expect(steering.action).toBe('duck');
    steering.update({ yaw: 0, pitch: 0 });
    expect(steering.action).toBe('standing');
    steering.update({ yaw: 0, pitch: -20 });
    expect(steering.action).toBe('jump');
    steering.update({ yaw: 0, pitch: -20 });
    expect(steering.action).toBe('standing');
    steering.update({ yaw: 0, pitch: 0 });
    steering.update({ yaw: 0, pitch: -20 });
    expect(steering.action).toBe('jump');
  });
  it('cần nhìn thẳng và giữ yên 30 mẫu để hiệu chỉnh', () => {
    const steering = new Steering();
    for (let i = 0; i < 29; i++) expect(steering.calibrate({ yaw: 3, pitch: 10 })).toBe(false);
    expect(steering.calibrate({ yaw: 3, pitch: 10 })).toBe(true);
    expect(steering.center).toEqual({ yaw: 3, pitch: 10 });
    expect(steering.progress).toBe(1);
  });
  it('chưa hiệu chỉnh không phát sinh lệnh', () => {
    const steering = new Steering();
    expect(steering.update({ yaw: 25, pitch: -20 })).toBe(1);
    expect(steering.action).toBe('standing');
  });
  it('không hiệu chỉnh khi đầu đang xoay/gật hoặc mất mặt', () => {
    for (const axis of ['yaw', 'pitch'] as const) {
      const steering = new Steering();
      for (let i = 0; i < 40; i++) steering.calibrate({ yaw: 0, pitch: 0, [axis]: i % 2 ? -15 : 15 });
      expect(steering.center).toBeNull();
      steering.calibrate(null); expect(steering.progress).toBe(0);
    }
  });
  it('xoay ngược hướng chuyển từng làn, không lặp khi còn giữ đầu xoay', () => {
    const steering = calibrated();
    hold(steering, -22); expect(steering.lane).toBe(0);
    hold(steering, 22); expect(steering.lane).toBe(1);
    hold(steering, 22); expect(steering.lane).toBe(1);
    hold(steering); expect(steering.lane).toBe(1);
    hold(steering, 22); expect(steering.lane).toBe(2);
    hold(steering, -22); expect(steering.lane).toBe(1);
  });
  it('lấy hướng nhìn đã hiệu chỉnh làm mốc, lọc rung và giữ làn sát ngưỡng', () => {
    const steering = calibrated(4, 10);
    for (let i = 0; i < 40; i++) steering.update({ yaw: 4 + (i % 2 ? 1 : -1), pitch: 10 });
    expect(steering.lane).toBe(1);
    hold(steering, 26, 10); expect(steering.lane).toBe(2);
    hold(steering, 13, 10); expect(steering.lane).toBe(2);
    hold(steering, 4, 10); expect(steering.lane).toBe(2);
    hold(steering, -18, 10); expect(steering.lane).toBe(1);
    steering.reset(); expect(steering.center).toBeNull(); expect(steering.lane).toBe(1);
  });
  it('không vượt mép đường hoặc tích lệnh xoay bị chặn ở mép', () => {
    const steering = calibrated();
    for (let i = 0; i < 3; i++) {
      hold(steering, -22); hold(steering);
      expect(steering.lane).toBe(0);
    }
    hold(steering, 22); expect(steering.lane).toBe(1);
    hold(steering); hold(steering, 22); expect(steering.lane).toBe(2);
    hold(steering); hold(steering, 22); expect(steering.lane).toBe(2);
    hold(steering, -22); expect(steering.lane).toBe(1);
  });
  it('ngẩng đầu chỉ nhảy một lần, đưa về thẳng mới nhảy tiếp', () => {
    const steering = calibrated();
    let jumps = 0;
    for (let i = 0; i < 40; i++) {
      steering.update({ yaw: 0, pitch: -20 });
      if (steering.action === 'jump') jumps++;
    }
    expect(jumps).toBe(1);
    hold(steering);
    for (let i = 0; i < 15; i++) {
      steering.update({ yaw: 0, pitch: -20 });
      if (steering.action === 'jump') jumps++;
    }
    expect(jumps).toBe(2);
  });
  it('cúi đầu giữ lệnh cúi, có thể xoay đổi làn đồng thời', () => {
    const steering = calibrated();
    hold(steering, 22, 20);
    expect(steering.lane).toBe(2); expect(steering.action).toBe('duck');
    hold(steering, 22, 9); expect(steering.action).toBe('duck');
    hold(steering, 22, 0); expect(steering.action).toBe('standing');
    steering.reset(); expect(steering.action).toBe('standing');
  });
});
