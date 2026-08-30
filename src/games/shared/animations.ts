/**
 * 共享动画工具 — 棋类游戏通用
 * - tweenTo: 通用补间 (位置 / 缩放 / alpha)
 * - slidePiece: 棋子走子动画 (从 src 滑到 dst，结束回调)
 * - popPiece: 新棋子出现 / 吃掉时的小弹跳
 * - flashCapture: 被吃时整格闪红
 * - pulse: 选中时呼吸
 */
import Phaser from 'phaser'

type Easing = 'Linear' | 'Quad' | 'Cubic' | 'Back' | 'Bounce'

// 受 tween 影响的目标：position + scale + alpha 都行
type Transformable = Phaser.GameObjects.Container | Phaser.GameObjects.Sprite | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image

export function tweenTo(
  scene: Phaser.Scene,
  target: Transformable,
  props: { x?: number; y?: number; scale?: number; alpha?: number },
  duration = 220,
  ease: Easing = 'Quad',
  onComplete?: () => void,
): Phaser.Tweens.Tween {
  return scene.tweens.add({
    targets: target,
    ...props,
    duration,
    ease,
    onComplete: () => onComplete?.(),
  })
}

/** 棋子从 (sx,sy) 滑到 (dx,dy)，到位后小弹跳 */
export function slidePiece(
  scene: Phaser.Scene,
  piece: Phaser.GameObjects.Container,
  dx: number,
  dy: number,
  duration = 280,
  onComplete?: () => void,
) {
  scene.tweens.add({
    targets: piece,
    x: dx,
    y: dy,
    duration,
    ease: 'Cubic',
    onComplete: () => {
      scene.tweens.add({
        targets: piece,
        scaleX: 1.15,
        scaleY: 1.15,
        duration: 80,
        yoyo: true,
        ease: 'Quad',
        onComplete: () => onComplete?.(),
      })
    },
  })
}

/** 新落子 / 吃掉时的小弹跳 */
export function popPiece(
  scene: Phaser.Scene,
  piece: Phaser.GameObjects.Container,
  duration = 180,
) {
  piece.setScale(0.4)
  piece.setAlpha(0.2)
  scene.tweens.add({
    targets: piece,
    scaleX: 1.1,
    scaleY: 1.1,
    alpha: 1,
    duration: duration * 0.6,
    ease: 'Back',
    onComplete: () => {
      scene.tweens.add({
        targets: piece,
        scaleX: 1,
        scaleY: 1,
        duration: duration * 0.4,
        ease: 'Quad',
      })
    },
  })
}

/** 被吃时整格闪一下红 */
export function flashCapture(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  onComplete?: () => void,
) {
  const flash = scene.add.rectangle(x, y, size, size, 0xc0392b, 0.6)
  flash.setDepth(50)
  scene.tweens.add({
    targets: flash,
    alpha: 0,
    scaleX: 1.4,
    scaleY: 1.4,
    duration: 320,
    ease: 'Quad',
    onComplete: () => {
      flash.destroy()
      onComplete?.()
    },
  })
}

/** 选中时呼吸 */
export function pulse(
  scene: Phaser.Scene,
  piece: Phaser.GameObjects.Container,
): Phaser.Tweens.Tween {
  return scene.tweens.add({
    targets: piece,
    scaleX: 1.08,
    scaleY: 1.08,
    duration: 700,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  })
}
