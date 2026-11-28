import type { ReactNode } from 'react'
import type { Task } from '../../shared/tasks/types'
import { Checkbox } from '../ui/Checkbox'
import { ko } from '../i18n/ko'
import { RoutineBadge } from '../ui/RoutineBadge'
import { formatDate, formatRepeat, isPastDate } from './format'

const t = ko.tasks

const PRIORITY_STYLE: Record<number, string> = {
  1: 'text-ink-2',
  2: 'text-warn',
  3: 'text-danger'
}

/** 행 안의 작은 알약 모양 표시(날짜·시각·반복·프로젝트) */
// 색은 따로 붙인다(같은 속성의 색 클래스를 한 요소에 둘 쓰면 어느 것이 이길지 정해지지 않는다).
const PILL_BASE = 'inline-flex items-center rounded-full px-2 py-0.5 text-xs'
const PILL = `${PILL_BASE} bg-tint text-ink-2`

interface TaskRowProps {
  task: Task
  today: string
  /** 완료 체크 표시. 완료한 직후에는 목록이 새로고침되기 전이라 task.status 와 다를 수 있다. */
  checked: boolean
  /** 완료 직후 잠깐 흐려지는 중 */
  fading: boolean
  active: boolean
  onToggle: () => void
  onOpen: () => void
  /** 행 오른쪽 끝의 작은 버튼들(예: 지난 할 일의 [오늘로] [나중에]) */
  trailing?: ReactNode
  /** 행 맨 오른쪽의 늘 보이는 더보기(⋯) */
  menu?: ReactNode
  /** 완료 보기에서 쓰는 완료 시각 표시(예: "15:20 완료") */
  doneLabel?: string
  /** 이 행이 놓인 묶음 머리글의 날짜. 할 일 날짜가 같으면 칩에 날짜를 또 쓰지 않는다(시각만). */
  groupDate?: string
}

export function TaskRow({ task, today, checked, fading, active, onToggle, onOpen, trailing, menu, doneLabel, groupDate }: TaskRowProps) {
  const deadlinePast = task.status === 'open' && task.deadline !== null && isPastDate(task.deadline, today)

  return (
    <li
      className={`group relative flex items-start gap-3 rounded-[10px] border bg-white px-3 py-2.5 transition-opacity duration-300 ${
        fading ? 'opacity-40' : 'opacity-100'
      } ${active ? 'border-accent ring-1 ring-accent/30' : 'border-line hover:border-line-strong'}`}
    >
      <span className="mt-0.5">
        <Checkbox checked={checked} onChange={onToggle} aria-label={`${t.complete}: ${task.title}`} />
      </span>
      <button type="button" data-task-open={task.id} onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className={`block text-[15px] leading-snug ${checked ? 'text-muted line-through' : 'text-ink'}`}>
          {task.title}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
          {task.date && (task.date !== groupDate || task.time) && (
            <span className={PILL}>
              {task.date === groupDate ? task.time : `${formatDate(task.date, today)}${task.time ? ` ${task.time}` : ''}`}
            </span>
          )}
          {task.deadline && (
            <span className={deadlinePast ? `${PILL_BASE} bg-danger-soft font-semibold text-danger` : PILL}>
              {t.deadline} {formatDate(task.deadline, today)}
            </span>
          )}
          {task.repeat && <span className={PILL}>↻ {formatRepeat(task.repeat)}</span>}
          {task.project && <span className={PILL}>#{task.project}</span>}
          {task.priority > 0 && <span className={`${PILL_BASE} bg-tint font-medium ${PRIORITY_STYLE[task.priority]}`}>!{t.priority[task.priority]}</span>}
          {task.routineId !== null && <RoutineBadge />}
          {doneLabel && <span className="text-success">{doneLabel}</span>}
        </span>
      </button>
      {trailing}
      {menu}
    </li>
  )
}
