import { createContext, useContext, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { movableDirections, type CardId, type Direction } from '../../shared/home/layout'
import { ko } from '../i18n/ko'
import { useScrollingFlag } from '../ui/useScrollingFlag'

const t = ko.home

/** 머리 오른쪽 동작 자리(배치 모드에서는 없다). 카드 안쪽이 자기 상태를 쓰는 버튼을 머리에 올릴 때 CardActions 로 보낸다. */
const ActionsSlot = createContext<HTMLElement | null>(null)

/** 카드 본문 안에서 쓰면 children 이 카드 머리 오른쪽에 그려진다(상태는 본문 쪽에 둔 채로). 배치 모드에서는 그려지지 않는다. */
export function CardActions({ children }: { children: ReactNode }) {
  const slot = useContext(ActionsSlot)
  return slot ? createPortal(children, slot) : null
}

/** 머리 오른쪽 동작 버튼의 공통 모양: 작은 글자 버튼 */
// 색은 쓰는 쪽이 붙인다(같은 속성의 색 클래스가 둘 겹치지 않게).
export const cardActionClass = 'shrink-0 whitespace-nowrap py-1 text-[13px] hover:underline'

interface CardFrameProps {
  card: CardId
  /** 자리 번호 0..3 (왼위·오른위·왼아래·오른아래) */
  position: number
  arranging: boolean
  onMove: (card: CardId, direction: Direction) => void
  style: CSSProperties
  children: ReactNode
  /** 제목 줄 오른쪽 동작 버튼(예: [전체 보기]). 배치 모드에서는 숨기고 이동 화살표만 보인다. */
  actions?: ReactNode
}

/**
 * 홈 카드의 겉모양: 흰 바탕, 1px 테두리, 12px 둥글기. 배치 모드에서는 이웃과 자리를 바꾸는 화살표가 붙는다.
 * 본문만 스크롤되고, 제목 줄(오른쪽 동작 버튼 포함)은 그대로 보인다.
 */
export function CardFrame({ card, position, arranging, onMove, style, children, actions }: CardFrameProps) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const title = t.cards[card]
  const onScroll = useScrollingFlag()

  return (
    <section
      aria-label={title}
      data-position={position}
      style={style}
      className={`flex min-h-0 min-w-0 flex-col gap-2.5 overflow-hidden rounded-xl border border-line bg-white px-4 py-3.5 ${
        arranging ? 'outline-2 -outline-offset-2 outline-dashed outline-accent' : ''
      }`}
    >
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-[15px] font-bold text-ink">{title}</h2>
        {!arranging && (
          <div ref={setSlot} className="flex shrink-0 items-center gap-3">
            {actions}
          </div>
        )}
        {arranging && (
          <div className="flex gap-1">
            {movableDirections(position).map((direction) => (
              <button
                key={direction}
                type="button"
                aria-label={t.moveLabel(title, t.directions[direction])}
                title={t.moveLabel(title, t.directions[direction])}
                onClick={() => onMove(card, direction)}
                className="size-8 rounded-lg border border-accent-line bg-white text-[15px] leading-none text-ink hover:bg-accent-soft"
              >
                {t.arrows[direction]}
              </button>
            ))}
          </div>
        )}
      </div>
      <ActionsSlot.Provider value={arranging ? null : slot}>
        <div onScroll={onScroll} className="scroll-quiet flex min-h-0 flex-1 flex-col gap-2.5 overflow-auto">
          {children}
        </div>
      </ActionsSlot.Provider>
    </section>
  )
}
