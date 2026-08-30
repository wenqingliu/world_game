/**
 * Editorial 样式常量与 Phaser 顶部栏 / 结束浮层辅助
 *
 * 设计目标：与 Hub 卡片 (Fraunces 衬线 / 暖木色 / 留白克制) 保持一致。
 * 用法：
 *   const chrome = drawEditorialTopBar(this, { title: '记忆翻牌' })
 *   // chrome.status.setText('轮到玩家 1')
 *   showEditorialEndOverlay(this, { title: '你赢了', body: '8 : 5' })
 */
import Phaser from 'phaser'

/** 与 Hub 暖木色 + 克制墨色对齐的色板 */
export const PALETTE = {
  paper: 0xfffaf0,        // 米白纸
  paperDeep: 0xf5e6c8,    // 旧纸
  ink: 0x1a1410,          // 墨色
  inkSoft: 0x4a3a2a,      // 墨棕
  inkMuted: 0x8a7a6a,     // 灰墨
  rule: 0xcdb892,         // 分割线
  ruleSoft: 0xe8d8b8,
  woodLight: 0xd4a956,
  woodDeep: 0x6b3a1b,
  accent: 0xb23a48,       // 朱砂红 (克制版本)
  p0: 0x1a1410,           // 玩家 1: 墨
  p1: 0xb23a48,           // 玩家 2: 朱砂
  success: 0x4a7b3a,
  error: 0xa04030,
} as const

const FONT_DISPLAY = 'Fraunces, "Noto Serif SC", "Songti SC", serif'
const FONT_BODY = '"Inter", "Noto Sans SC", system-ui, sans-serif'

export interface EditorialChrome {
  title: Phaser.GameObjects.Text
  status: Phaser.GameObjects.Text
  rule: Phaser.GameObjects.Rectangle
  setStatus: (text: string) => void
  setTitle: (text: string) => void
  destroy: () => void
}

export interface TopBarOptions {
  title: string
  /** secondary text under title, e.g. "你 vs AI · 第 3 手" */
  subtitle?: string
  /** Right-aligned tiny marker, e.g. "PvAI" or "PvP" */
  tag?: string
  /** when true, draw a thin top rule under the bar */
  showRule?: boolean
}

export function drawEditorialTopBar(scene: Phaser.Scene, opts: TopBarOptions): EditorialChrome {
  const w = scene.scale.width
  const titleY = 30
  const subY = 52
  const ruleY = 70

  // Title
  const title = scene.add.text(w / 2, titleY, opts.title, {
    fontFamily: FONT_DISPLAY, fontSize: '18px',
    color: '#1a1410',
    fontStyle: 'italic',
    fontStyle2: undefined,
  } as any).setOrigin(0.5, 0.5)
  // Phaser Text doesn't support multiple font styles cleanly; set italic via setFontStyle'
  title.setFontStyle('italic')

  // Subtitle
  let subtitle: Phaser.GameObjects.Text | null = null
  if (opts.subtitle) {
    subtitle = scene.add.text(w / 2, subY, opts.subtitle, {
      fontFamily: FONT_BODY, fontSize: '11px',
      color: '#8a7a6a',
    }).setOrigin(0.5, 0.5)
  }

  // Right tag
  let tag: Phaser.GameObjects.Text | null = null
  if (opts.tag) {
    tag = scene.add.text(w - 18, titleY, opts.tag, {
      fontFamily: FONT_BODY, fontSize: '10px',
      color: '#8a7a6a',
    }).setOrigin(1, 0.5)
  }

  // Status (centered, italic display font for special moments, body for routine)
  const status = scene.add.text(w / 2, subY, '', {
    fontFamily: FONT_BODY, fontSize: '12px',
    color: '#4a3a2a',
  }).setOrigin(0.5, 0.5)
  // If subtitle is present, status drops below rule
  let actualStatus = status
  if (opts.subtitle) {
    actualStatus = scene.add.text(w / 2, ruleY + 14, '', {
      fontFamily: FONT_BODY, fontSize: '12px',
      color: '#4a3a2a',
    }).setOrigin(0.5, 0.5)
    status.destroy()
  }

  // Rule
  let rule: Phaser.GameObjects.Rectangle
  if (opts.showRule !== false) {
    rule = scene.add.rectangle(w / 2, ruleY, w - 32, 1, PALETTE.ruleSoft, 1)
    rule.setOrigin(0.5, 0.5)
  } else {
    rule = scene.add.rectangle(0, 0, 0, 0, 0, 0)
    rule.setVisible(false)
  }

  // depth
  title.setDepth(40)
  if (subtitle) subtitle.setDepth(40)
  if (tag) tag.setDepth(40)
  actualStatus.setDepth(40)
  rule.setDepth(39)

  return {
    title,
    status: actualStatus,
    rule,
    setStatus(t: string) { actualStatus.setText(t) },
    setTitle(t: string) { title.setText(t) },
    destroy() {
      title.destroy()
      if (subtitle) subtitle.destroy()
      if (tag) tag.destroy()
      actualStatus.destroy()
      rule.destroy()
    },
  }
}

export interface EndOverlayOptions {
  title: string
  body?: string
  /** smaller secondary line, e.g. "第 3 局 / 5" */
  caption?: string
  /** CTA label, default "再来一局" */
  cta?: string
  onRestart?: () => void
}

export function showEditorialEndOverlay(scene: Phaser.Scene, opts: EndOverlayOptions) {
  const w = scene.scale.width
  const h = scene.scale.height
  const overlay = scene.add.rectangle(w / 2, h / 2, w, h, 0x1a1410, 0.55)
  overlay.setDepth(200)
  overlay.setInteractive()

  const panelW = 320
  const panelH = 170
  const panel = scene.add.rectangle(w / 2, h / 2, panelW, panelH, PALETTE.paper, 1)
  panel.setStrokeStyle(1, PALETTE.ink, 1)
  panel.setDepth(201)

  // Top thin band (decorative)
  const band = scene.add.rectangle(w / 2, h / 2 - panelH / 2 + 12, panelW - 32, 1, PALETTE.rule, 1)
  band.setDepth(202)

  // Roman/edition-style tag
  const editionTag = scene.add.text(w / 2, h / 2 - panelH / 2 + 24, '·  End  ·', {
    fontFamily: FONT_DISPLAY, fontSize: '9px',
    color: '#8a7a6a',
    fontStyle: 'italic',
  } as any).setOrigin(0.5)
  editionTag.setFontStyle('italic')
  editionTag.setDepth(202)

  const title = scene.add.text(w / 2, h / 2 - 24, opts.title, {
    fontFamily: FONT_DISPLAY, fontSize: '22px',
    color: '#1a1410',
    fontStyle: 'italic',
  } as any).setOrigin(0.5)
  title.setFontStyle('italic')
  title.setDepth(202)

  if (opts.body) {
    const body = scene.add.text(w / 2, h / 2 + 6, opts.body, {
      fontFamily: FONT_BODY, fontSize: '13px',
      color: '#4a3a2a',
    }).setOrigin(0.5)
    body.setDepth(202)
  }

  if (opts.caption) {
    const caption = scene.add.text(w / 2, h / 2 + 30, opts.caption, {
      fontFamily: FONT_BODY, fontSize: '10px',
      color: '#8a7a6a',
    }).setOrigin(0.5)
    caption.setDepth(202)
  }

  const ctaLabel = opts.cta ?? '点击继续'
  const hint = scene.add.text(w / 2, h / 2 + panelH / 2 - 18, ctaLabel, {
    fontFamily: FONT_BODY, fontSize: '11px',
    color: '#8a7a6a',
  }).setOrigin(0.5)
  hint.setDepth(202)

  const restart = () => {
    if (opts.onRestart) opts.onRestart()
    else scene.scene.restart()
  }
  overlay.once('pointerdown', restart)
  // also restart on key
  scene.input.keyboard?.once('keydown-SPACE', restart)
  scene.input.keyboard?.once('keydown-ENTER', restart)

  return { overlay, panel, title, restart }
}

/** 简易按钮 - 用于 PvP 重玩 / 模式切换等 */
export function drawEditorialButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  width = 110,
  height = 32,
): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y)
  const bg = scene.add.rectangle(0, 0, width, height, PALETTE.paper, 1)
  bg.setStrokeStyle(1, PALETTE.ink, 1)
  const text = scene.add.text(0, 0, label, {
    fontFamily: FONT_BODY, fontSize: '12px',
    color: '#1a1410',
  }).setOrigin(0.5)
  c.add([bg, text])
  bg.setInteractive({ useHandCursor: true })
  bg.on('pointerover', () => {
    bg.setFillStyle(PALETTE.ruleSoft, 1)
    text.setColor('#1a1410')
  })
  bg.on('pointerout', () => {
    bg.setFillStyle(PALETTE.paper, 1)
  })
  bg.on('pointerdown', onClick)
  return c
}
