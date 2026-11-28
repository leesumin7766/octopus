import { useCallback, useEffect, useRef, useState } from 'react'
import type { IpcError, IpcResult } from '../../shared/ipc'
import type { Memo } from '../../shared/memos/types'
import type { TasksApi } from '../../shared/tasks/ipcApi'
import { localDateString } from '../../shared/tasks/dates'
import type { Task, TaskFields, TaskView, TodayView } from '../../shared/tasks/types'
import { ErrorBanner } from '../ErrorBanner'
import { useDataChanged } from '../dataEvents'
import { useLeaveGuard, UnsavedStrip } from '../leaveGuard'
import { safeInvoke } from '../safeInvoke'
import { ActionNotice } from '../ui/ActionNotice'
import { RowMenu, type RowMenuItem } from '../ui/RowMenu'
import { highlightMatches } from '../memos/highlight'
import { viewOf } from '../../shared/tasks/viewOf'
import { ko } from '../i18n/ko'
import { CandidatesSection } from './CandidatesSection'
import { DetailPanel } from './DetailPanel'
import { addedMessage, dayHeading, formatClock, formatDate, formatHomeDate, msUntilNextMidnight, todayString } from './format'
import { OverdueSection } from './OverdueSection'
import { QuickInput } from './QuickInput'
import { Sidebar } from './Sidebar'
import { TaskRow } from './TaskRow'
import { useCompleteWithUndo } from './useCompleteWithUndo'

const t = ko.tasks

interface Lists {
  inbox: Task[]
  today: TodayView
  upcoming: Task[]
  someday: Task[]
  done: Task[]
  /** 안 하기로 함(canceled). 완료 보기의 거르기에서만 보인다. */
  canceled: Task[]
}

async function loadLists(api: TasksApi): Promise<IpcResult<Lists>> {
  const [inbox, today, upcoming, someday, done, canceled] = await Promise.all([
    api.list('inbox'),
    api.list('today'),
    api.list('upcoming'),
    api.list('someday'),
    api.list('done'),
    api.listCanceled()
  ])
  if (!inbox.ok) return inbox
  if (!today.ok) return today
  if (!upcoming.ok) return upcoming
  if (!someday.ok) return someday
  if (!done.ok) return done
  if (!canceled.ok) return canceled
  return {
    ok: true,
    data: {
      inbox: inbox.data,
      today: today.data,
      upcoming: upcoming.data,
      someday: someday.data,
      done: done.data,
      canceled: canceled.data
    }
  }
}

function countsOf(lists: Lists): Record<TaskView, number> {
  return {
    inbox: lists.inbox.length,
    today: lists.today.overdue.length + lists.today.today.length,
    upcoming: lists.upcoming.length,
    someday: lists.someday.length,
    done: lists.done.length
  }
}

function findTask(lists: Lists | null, id: string | null): Task | null {
  if (!lists || id === null) return null
  const all = [...lists.inbox, ...lists.today.overdue, ...lists.today.today, ...lists.upcoming, ...lists.someday, ...lists.done, ...lists.canceled]
  return all.find((task) => task.id === id) ?? null
}

/** 같은 키가 이어지는 항목끼리 묶는다(정렬된 목록이라 이어지는 것만 묶으면 된다). */
function groupBy(tasks: Task[], keyOf: (task: Task) => string): { key: string; items: Task[] }[] {
  const groups: { key: string; items: Task[] }[] = []
  for (const task of tasks) {
    const key = keyOf(task)
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.items.push(task)
    else groups.push({ key, items: [task] })
  }
  return groups
}

const api = (): TasksApi => window.octopus.tasks

/** 검색 결과 묶음: 보기 이름(안 하기로 함은 따로)과 거기서 찾은 할 일 */
interface SearchGroup {
  key: string
  heading: string
  view: TaskView
  tasks: Task[]
}

function includesText(text: string, needle: string): boolean {
  return text.toLowerCase().includes(needle)
}

/** 제목·설명에서 찾는다(대소문자·앞뒤 공백 무시). 모든 보기와 안 하기로 함에서 보기별로 묶는다. */
function searchGroups(lists: Lists, query: string): SearchGroup[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return []
  const hit = (task: Task): boolean => includesText(task.title, needle) || includesText(task.notes, needle)
  const sources: { key: string; heading: string; view: TaskView; tasks: Task[] }[] = [
    { key: 'inbox', heading: t.views.inbox, view: 'inbox', tasks: lists.inbox },
    { key: 'today', heading: t.views.today, view: 'today', tasks: [...lists.today.overdue, ...lists.today.today] },
    { key: 'upcoming', heading: t.views.upcoming, view: 'upcoming', tasks: lists.upcoming },
    { key: 'someday', heading: t.views.someday, view: 'someday', tasks: lists.someday },
    { key: 'done', heading: t.views.done, view: 'done', tasks: lists.done },
    { key: 'canceled', heading: t.doneFilter.canceled, view: 'done', tasks: lists.canceled }
  ]
  return sources.map((group) => ({ ...group, tasks: group.tasks.filter(hit) })).filter((group) => group.tasks.length > 0)
}

/** 설명에서만 찾았을 때 보여 줄 짧은 발췌(찾은 곳 둘레) */
function noteSnippet(notes: string, query: string): string | null {
  const needle = query.trim().toLowerCase()
  const index = notes.toLowerCase().indexOf(needle)
  if (index < 0) return null
  const start = Math.max(0, index - 20)
  const end = Math.min(notes.length, index + needle.length + 40)
  return `${start > 0 ? '…' : ''}${notes.slice(start, end).replace(/\s+/g, ' ')}${end < notes.length ? '…' : ''}`
}

const GROUP_HEADING = 'mb-1 mt-2 text-[13px] font-semibold text-ink-2'

/** 어떤 할 일을 찾아 연다: 보기를 바꾸고 그 할 일을 선택한다. nonce 가 바뀔 때마다 한 번씩 처리한다. */
export interface TasksFocus {
  taskId: string
  view: TaskView
  nonce: number
}

interface TasksScreenProps {
  /** 다른 화면의 [보기]에서 온 요청 */
  focus?: TasksFocus
  /** 처음 보여 줄 보기(기본 오늘) */
  initialView?: TaskView
  /** 완료 체크 뒤 목록에서 사라지기까지 흐려지는 시간 */
  fadeMs?: number
  /** 입력을 멈춘 뒤 미리보기를 요청하기까지의 대기 시간 */
  previewDebounceMs?: number
  /** 개발용 캡처: 처음 목록이 열리면 반복 할 일(없으면 첫 할 일)의 상세 패널을 연다. */
  openFirst?: boolean
  /** 개발용 캡처: 열린 상세 패널을 끝까지 내려 둔다. */
  scrollDetailToEnd?: boolean
  /** 개발용 캡처: 검색칸에 처음부터 들어 있는 글 */
  initialSearch?: string
}

export function TasksScreen({ focus, initialView, fadeMs = 350, previewDebounceMs = 250, openFirst = false, scrollDetailToEnd = false, initialSearch = '' }: TasksScreenProps) {
  const [view, setView] = useState<TaskView>(focus?.view ?? initialView ?? 'today')
  const [lists, setLists] = useState<Lists | null>(null)
  const [error, setError] = useState<IpcError | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [dayTick, setDayTick] = useState(0)
  const [linkedMemo, setLinkedMemo] = useState<Memo | null>(null)
  /** 지금 보기에 안 나오는 곳으로 추가된 할 일의 안내 */
  const [added, setAdded] = useState<Task | null>(null)
  /** 완료 보기 안에서 끝낸 것을 볼지, 안 하기로 한 것을 볼지 */
  const [doneFilter, setDoneFilter] = useState<'done' | 'canceled'>('done')
  /** 상세 패널에서 저장하지 않은 고침이 있는지(패널이 알려 준다). */
  const [detailDirty, setDetailDirty] = useState(false)
  /** 쓰던 상세 편집이 있을 때 다른 할 일로 옮기기 전에 묻는다. 값은 옮긴 뒤 할 일. */
  const [askLeave, setAskLeave] = useState<{ run: () => void } | null>(null)
  /** 행 메뉴의 [삭제]를 눌렀을 때 확인을 기다리는 할 일 */
  const [confirmRemove, setConfirmRemove] = useState<Task | null>(null)
  /** 검색칸의 글과, 짧게 기다린 뒤 실제로 찾는 글 */
  const [searchText, setSearchText] = useState(initialSearch)
  const [activeQuery, setActiveQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  const inputRef = useRef<HTMLInputElement>(null)
  const loadSeq = useRef(0)
  const mounted = useRef(true)
  const autoOpened = useRef(false)
  const returnFocusTo = useRef<string | null>(null)

  const refresh = useCallback(async (): Promise<void> => {
    const seq = ++loadSeq.current
    const result = await safeInvoke(() => loadLists(api()))
    if (!mounted.current || seq !== loadSeq.current) return
    if (result.ok) setLists(result.data)
    else setError(result.error)
  }, [])

  useEffect(() => {
    mounted.current = true
    void refresh()
    return () => {
      mounted.current = false
    }
  }, [refresh])

  // 상세 패널을 닫으면 초점이 그 할 일 행으로 돌아간다(행이 사라졌으면 그냥 둔다).
  useEffect(() => {
    if (selectedId !== null || returnFocusTo.current === null) return
    const id = returnFocusTo.current
    returnFocusTo.current = null
    document.querySelector<HTMLElement>(`[data-task-open="${id}"]`)?.focus()
  }, [selectedId])

  // 열어 둔 할 일에 연결된 메모가 있으면 상세 패널에 보여 주려고 찾는다.
  useEffect(() => {
    if (selectedId === null) {
      setLinkedMemo(null)
      return
    }
    let cancelled = false
    void safeInvoke(() => window.octopus.memos.list()).then((result) => {
      if (!cancelled) setLinkedMemo(result.ok ? (result.data.find((memo) => memo.taskId === selectedId) ?? null) : null)
    })
    return () => {
      cancelled = true
    }
  }, [selectedId])

  // 개발용 캡처: 처음 목록이 오면 상세 패널을 한 번 연다.
  useEffect(() => {
    if (!openFirst || autoOpened.current || !lists) return
    autoOpened.current = true
    const candidates = [...lists.today.overdue, ...lists.today.today]
    const pick = candidates.find((task) => task.repeat !== null) ?? candidates[0]
    if (pick) setSelectedId(pick.id)
  }, [openFirst, lists])

  // 데이터가 바뀌면(지시하기 등) 목록만 다시 읽는다. 상세 편집·입력 글은 그대로 둔다.
  useDataChanged(() => void refresh())

  // 창이 다시 포커스될 때 목록을 새로고침한다.
  useEffect(() => {
    const onFocus = (): void => void refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])

  // 자정이 지나면 "오늘"이 바뀌므로 새로고침한다.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh()
      setDayTick((tick) => tick + 1)
    }, msUntilNextMidnight(new Date()) + 1000)
    return () => window.clearTimeout(timer)
  }, [dayTick, refresh])

  // N 또는 / 로 빠른 입력창에 포커스(입력 중일 때는 무시)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const wanted = event.code === 'KeyN' || event.key === 'n' || event.key === 'N' || event.key === '/'
      if (!wanted) return
      const target = event.target as HTMLElement | null
      const typing = target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)
      if (typing) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  /** 상세 패널을 다른 할 일로 바꾸거나 닫는다. 고친 내용이 있으면 먼저 묻는다(계속 쓰기 / 버리기). */
  function requestSelect(id: string | null): void {
    if (id === selectedId) return
    const move = (): void => {
      setDetailDirty(false)
      // 패널을 닫으면 초점을 그 행으로 돌려 보낸다(아래 효과).
      if (id === null) returnFocusTo.current = selectedId
      setSelectedId(id)
    }
    if (detailDirty && selectedTask !== null) setAskLeave({ run: move })
    else move()
  }

  // 다른 화면의 [보기]: 요청마다 한 번 보기를 바꾸고 그 할 일을 선택한다.
  const handledFocus = useRef<number | null>(null)
  useEffect(() => {
    if (!focus || handledFocus.current === focus.nonce) return
    handledFocus.current = focus.nonce
    setView(focus.view)
    requestSelect(focus.taskId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus])

  // 검색칸에 글을 쓰면 잠깐 기다렸다가 찾는다. 비우면 바로 끝낸다.
  useEffect(() => {
    if (searchText.trim() === '') {
      setActiveQuery('')
      return
    }
    const timer = window.setTimeout(() => setActiveQuery(searchText.trim()), previewDebounceMs)
    return () => window.clearTimeout(timer)
  }, [searchText, previewDebounceMs])

  /** 검색을 끝낸다: 검색 전 보기가 그대로 보인다. */
  function endSearch(focus = true): void {
    setSearchText('')
    setActiveQuery('')
    if (focus) searchRef.current?.focus()
  }

  /** 결과 한 건을 연다: 그 할 일이 보이는 보기로 가서 선택한다(쓰던 상세 편집이 있으면 먼저 묻는다). */
  function openFound(task: Task): void {
    const go = (): void => {
      setSearchText('')
      setActiveQuery('')
      setView(viewOf(task, todayString()))
      if (task.status === 'canceled') setDoneFilter('canceled')
      else if (task.status === 'done') setDoneFilter('done')
      setDetailDirty(false)
      setSelectedId(task.id)
    }
    if (detailDirty && selectedTask !== null) setAskLeave({ run: go })
    else go()
  }

  function fail(failure: IpcError): void {
    setError(failure)
    if (failure.code === 'not_found') void refresh()
  }

  // 체크·되돌리기는 공용 훅이 맡는다: 바로 줄 긋기 → 흐려진 뒤 목록을 새로 읽어 사라짐, 되돌리기 알림.
  const completion = useCompleteWithUndo({
    settleMs: fadeMs,
    onSaved: refresh,
    onFailed: (failure) => fail(failure),
    onNotice: () => setAdded(null)
  })
  const pending = completion.marks

  async function toggle(task: Task): Promise<void> {
    const nextChecked = !(pending.get(task.id) ?? task.status === 'done')
    await completion.setChecked(task, nextChecked)
  }

  /** 안 하기: 목록에서만 사라지고 지워지지는 않는다. 되돌리면 다시 연다. */
  async function cancelTask(task: Task): Promise<void> {
    const result = await api().setStatus(task.id, 'canceled')
    if (!result.ok) return fail(result.error)
    setError(null)
    setSelectedId(null)
    completion.showUndo(t.undo.canceled(task.title), () => api().setStatus(task.id, 'open'))
    await refresh()
  }

  /** 안 하기로 한 할 일을 다시 연다. 원래 보기(오늘·예정 등)에 나타난다. */
  async function reopen(task: Task): Promise<void> {
    const result = await api().setStatus(task.id, 'open')
    if (!result.ok) return fail(result.error)
    setError(null)
    await refresh()
  }

  async function quickAdd(text: string): Promise<boolean> {
    const result = await api().quickAdd(text)
    if (!result.ok) {
      fail(result.error)
      return false
    }
    setError(null)
    await refresh()
    if (mounted.current && viewOf(result.data, todayString()) !== view) {
      completion.dismiss()
      setAdded(result.data)
    } else setAdded(null)
    return true
  }

  /** 그 할 일이 보이는 보기로 바꾸고 선택한다(쓰던 상세 편집이 있으면 먼저 묻는다). */
  function openTask(task: Task): void {
    setView(viewOf(task, todayString()))
    requestSelect(task.id)
  }

  async function moveTasks(run: () => Promise<IpcResult<Task[]>>): Promise<boolean> {
    const result = await run()
    if (!result.ok) {
      fail(result.error)
      return false
    }
    setError(null)
    await refresh()
    return true
  }

  async function saveDetail(id: string, patch: Partial<TaskFields>): Promise<IpcResult<Task>> {
    const result = await api().update(id, patch)
    if (result.ok) {
      setError(null)
      setSelectedId(null)
      await refresh()
    } else if (result.error.code !== 'invalid_input') {
      fail(result.error)
    }
    return result
  }

  async function removeTask(id: string): Promise<void> {
    const result = await api().remove(id)
    // 이미 없는 할 일(not_found)을 지우려던 것이면 목적은 이룬 셈이라 조용히 닫는다.
    if (!result.ok && result.error.code !== 'not_found') return fail(result.error)
    setError(null)
    setSelectedId(null)
    await refresh()
  }

  const today = todayString()
  const selectedTask = findTask(lists, selectedId)
  const counts = lists ? countsOf(lists) : null
  const detailShown = selectedTask !== null
  // 패널이 사라지면(취소·삭제·목록에서 빠짐) 고침 표시도 함께 지운다. 패널이 보일 때만 떠나기 보호에 등록한다.
  useEffect(() => {
    if (!detailShown) setDetailDirty(false)
  }, [detailShown])
  useLeaveGuard(detailShown && detailDirty)

  /** 행의 더보기 메뉴: 그 행에서 할 수 있는 동작만 담는다(체크리스트 항목·반복 할 일은 안 되는 동작을 뺀다). */
  function taskMenu(task: Task) {
    const open = task.status === 'open'
    const fromRoutine = task.routineId !== null
    const items: RowMenuItem[] = [{ label: t.rowMenu.edit, onSelect: () => requestSelect(task.id) }]
    if (open && !fromRoutine && task.repeat === null && task.bucket !== 'someday') {
      items.push({ label: t.detail.moveToSomeday, onSelect: () => void moveTasks(() => api().moveToSomeday([task.id])) })
    }
    if (open && !fromRoutine) items.push({ label: t.detail.cancelTask, onSelect: () => void cancelTask(task) })
    if (!fromRoutine) items.push({ label: t.detail.remove, danger: true, onSelect: () => setConfirmRemove(task) })
    return <RowMenu title={task.title} items={items} />
  }

  function renderRows(tasks: Task[], doneLabelOf?: (task: Task) => string | undefined, groupDate?: string) {
    return (
      <ul aria-label={t.listLabel} className="flex flex-col gap-2">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            today={today}
            checked={pending.get(task.id) ?? task.status === 'done'}
            fading={pending.has(task.id)}
            active={task.id === selectedId}
            onToggle={() => void toggle(task)}
            onOpen={() => requestSelect(task.id)}
            doneLabel={doneLabelOf?.(task)}
            groupDate={groupDate}
            menu={taskMenu(task)}
          />
        ))}
      </ul>
    )
  }

  /** 날짜별로 묶어 머리글을 붙인다(예정·완료). */
  function renderGrouped(tasks: Task[], keyOf: (task: Task) => string, doneLabelOf?: (task: Task) => string | undefined) {
    return groupBy(tasks, keyOf).map((group) => {
      const heading = group.key === '' ? t.views[view] : dayHeading(group.key, today)
      return (
        <section key={group.key} aria-label={heading}>
          <h2 className={GROUP_HEADING}>
            {heading} <span className="font-normal text-muted">{group.items.length}</span>
          </h2>
          {renderRows(group.items, doneLabelOf, group.key === '' ? undefined : group.key)}
        </section>
      )
    })
  }

  function renderDone() {
    if (!lists) return null
    if (lists.done.length === 0) return <p className="text-sm text-muted">{t.empty.done}</p>
    const doneDay = (task: Task): string => (task.doneAt ? localDateString(new Date(task.doneAt)) : '')
    const doneLabel = (task: Task): string | undefined => (task.doneAt ? t.doneAt(formatClock(task.doneAt)) : undefined)
    return renderGrouped(lists.done, doneDay, doneLabel)
  }

  /** 안 하기로 함: 안 하기로 한 날짜별로 묶고, 행마다 [다시 열기]. */
  function renderCanceled() {
    if (!lists) return null
    if (lists.canceled.length === 0) return <p className="text-sm text-muted">{t.empty.canceled}</p>
    const canceledDay = (task: Task): string => localDateString(new Date(task.updatedAt))
    return groupBy(lists.canceled, canceledDay).map((group) => (
      <section key={group.key} aria-label={dayHeading(group.key, today)}>
        <h2 className={GROUP_HEADING}>
          {dayHeading(group.key, today)} <span className="font-normal text-muted">{group.items.length}</span>
        </h2>
        <ul aria-label={t.listLabel} className="flex flex-col gap-2">
          {group.items.map((task) => (
            <li key={task.id} className="group flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-sm">
              <span className="min-w-0 truncate">{task.title}</span>
              <span className="flex shrink-0 items-center gap-1">
                {/* 마우스를 올리거나 키보드로 들어갔을 때 보인다. 늘 보이는 길은 ⋯ 메뉴. */}
                <button
                  type="button"
                  aria-label={t.reopenLabel(task.title)}
                  onClick={() => void reopen(task)}
                  className="rounded-md px-2 py-1 text-accent opacity-0 hover:bg-black/5 focus:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100"
                >
                  {t.reopen}
                </button>
                <RowMenu title={task.title} items={[{ label: t.reopen, onSelect: () => void reopen(task) }]} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    ))
  }

  function renderContent() {
    if (!lists) return error ? null : <p className="text-sm text-muted">{t.loading}</p>

    if (view === 'today') {
      const { overdue, today: dueToday } = lists.today
      if (overdue.length === 0 && dueToday.length === 0) return <p className="text-sm text-muted">{t.empty.today}</p>
      return (
        <>
          {overdue.length > 0 && (
            <OverdueSection
              tasks={overdue}
              today={today}
              activeId={selectedId}
              pending={pending}
              onToggle={(task) => void toggle(task)}
              onOpen={(task) => requestSelect(task.id)}
              onMoveToToday={(ids) => moveTasks(() => api().moveToToday(ids))}
              onMoveToSomeday={(ids) => moveTasks(() => api().moveToSomeday(ids))}
              onReschedule={(ids, date) => moveTasks(() => api().reschedule(ids, date))}
              renderMenu={taskMenu}
            />
          )}
          {dueToday.length > 0 && (
            <section aria-label={t.todaySection}>
              <h2 className={GROUP_HEADING}>{t.todaySection}</h2>
              {renderRows(dueToday, undefined, today)}
            </section>
          )}
        </>
      )
    }

    if (view === 'upcoming') {
      if (lists.upcoming.length === 0) return <p className="text-sm text-muted">{t.empty.upcoming}</p>
      return renderGrouped(lists.upcoming, (task) => task.date ?? '')
    }

    if (view === 'done') {
      return (
        <>
          <div role="group" aria-label={t.doneFilter.label} className="mb-3 flex gap-2">
            {(['done', 'canceled'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={doneFilter === filter}
                onClick={() => setDoneFilter(filter)}
                className={`min-h-9 rounded-full px-3 text-sm ${
                  doneFilter === filter ? 'bg-white font-semibold text-accent' : 'text-muted hover:bg-black/5'
                }`}
              >
                {t.doneFilter[filter]}
              </button>
            ))}
          </div>
          {doneFilter === 'done' ? renderDone() : renderCanceled()}
        </>
      )
    }

    const tasks = lists[view]
    if (tasks.length === 0) return <p className="text-sm text-muted">{t.empty[view]}</p>
    return renderRows(tasks)
  }

  const subtitle = view === 'today' ? formatHomeDate(new Date()) : t.subtitles[view]
  const hint = view === 'today' ? null : (t.hints[view] ?? null)

  return (
    <div className="relative flex h-full bg-page text-ink">
      <Sidebar view={view} counts={counts} onSelect={setView} />

      <main
        className="relative flex min-w-0 flex-1 flex-col"
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || searchText === '' || event.defaultPrevented) return
          event.preventDefault()
          endSearch()
        }}
      >
        <header className="px-8 pb-2 pt-6">
          <QuickInput inputRef={inputRef} onSubmit={quickAdd} debounceMs={previewDebounceMs} />
          <div className="mt-2 flex items-center gap-1.5">
            <input
              ref={searchRef}
              type="text"
              value={searchText}
              aria-label={t.search.label}
              placeholder={t.search.placeholder}
              onChange={(event) => setSearchText(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line-strong bg-white px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            {searchText !== '' && (
              <button type="button" onClick={() => endSearch()} className="min-h-8 shrink-0 rounded-lg px-2.5 text-sm text-muted hover:bg-black/5">
                {t.search.clear}
              </button>
            )}
          </div>
        </header>

        {error && <ErrorBanner error={error} onDismiss={() => setError(null)} />}
        {confirmRemove && (
          <div className="px-8">
            <div role="alertdialog" aria-label={t.detail.confirmRemove} className="mb-3 rounded-md border border-danger/30 bg-danger-soft p-3">
              <p className="text-sm text-danger">{t.detail.confirmRemove}</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const task = confirmRemove
                    setConfirmRemove(null)
                    void removeTask(task.id)
                  }}
                  className="rounded-md bg-danger px-3 py-1 text-sm font-medium text-white hover:bg-danger"
                >
                  {t.detail.confirmRemoveYes}
                </button>
                <button type="button" onClick={() => setConfirmRemove(null)} className="rounded-md border border-line-strong bg-white px-3 py-1 text-sm text-ink-2">
                  {t.detail.cancel}
                </button>
              </div>
            </div>
          </div>
        )}
        {askLeave && (
          <div className="px-8">
            <UnsavedStrip
              title={ko.home.localCalendar.editDiscardTitle}
              onKeep={() => setAskLeave(null)}
              onDiscard={() => {
                const { run } = askLeave
                setAskLeave(null)
                run()
              }}
            />
          </div>
        )}

        {activeQuery !== '' && lists ? (
          <SearchResults
            query={activeQuery}
            groups={searchGroups(lists, activeQuery)}
            today={today}
            onOpen={openFound}
          />
        ) : (
        <section aria-label={t.views[view]} className="flex-1 overflow-y-auto px-8 pb-8 pt-2">
          <div className="mb-1 flex flex-wrap items-baseline gap-3">
            <h1 className="text-[28px] font-bold leading-tight">{t.views[view]}</h1>
            <span className="text-sm text-muted">{subtitle}</span>
          </div>
          {hint && <p className="mb-3 text-xs text-muted">{hint}</p>}
          {view === 'inbox' && <CandidatesSection onChanged={() => void refresh()} />}
          {renderContent()}
        </section>
        )}

        {added && (
          <ActionNotice
            key={added.id}
            message={addedMessage(added, today)}
            actionLabel={t.added.view}
            onAction={() => {
              const task = added
              setAdded(null)
              openTask(task)
            }}
            onExpire={() => setAdded((current) => (current?.id === added.id ? null : current))}
            className="absolute bottom-6 left-1/2 -translate-x-1/2"
          />
        )}

        {completion.undoNotice('absolute bottom-6 left-1/2 -translate-x-1/2')}
      </main>

      {selectedTask && (
        <DetailPanel
          key={selectedTask.id}
          task={selectedTask}
          linkedMemo={linkedMemo}
          onSave={(patch) => saveDetail(selectedTask.id, patch)}
          onRemove={() => removeTask(selectedTask.id)}
          onCancel={() => cancelTask(selectedTask)}
          onClose={() => requestSelect(null)}
          onDirtyChange={setDetailDirty}
          scrollToEnd={scrollDetailToEnd}
        />
      )}
    </div>
  )
}

function SearchResults({ query, groups, today, onOpen }: { query: string; groups: SearchGroup[]; today: string; onOpen: (task: Task) => void }) {
  const total = groups.reduce((sum, group) => sum + group.tasks.length, 0)
  return (
    <section aria-label={t.search.title} className="flex-1 overflow-y-auto px-8 pb-8 pt-2">
      <div className="mb-2 flex flex-wrap items-baseline gap-3">
        <h1 className="text-[28px] font-bold leading-tight">{t.search.title}</h1>
        <span role="status" className="text-sm text-muted">
          {total > 0 ? t.search.summary(total) : ''}
        </span>
      </div>
      {total === 0 ? (
        <p className="text-sm text-muted">{t.search.empty(query)}</p>
      ) : (
        groups.map((group) => (
          <section key={group.key} aria-label={group.heading}>
            <h2 className={GROUP_HEADING}>
              {group.heading} <span className="font-normal text-muted">{group.tasks.length}</span>
            </h2>
            <ul aria-label={t.listLabel} className="flex flex-col gap-2">
              {group.tasks.map((task) => {
                const snippet = noteSnippet(task.notes, query)
                const inTitle = task.title.toLowerCase().includes(query.trim().toLowerCase())
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      aria-label={t.search.resultLabel(group.heading, task.title)}
                      onClick={() => onOpen(task)}
                      className="block w-full rounded-[10px] border border-line bg-white px-3 py-2.5 text-left hover:border-line-strong"
                    >
                      <span className="block text-[15px] leading-snug text-ink">{highlightMatches(task.title, query)}</span>
                      {snippet !== null && !inTitle && <span className="mt-1 block text-xs text-ink-2">{highlightMatches(snippet, query)}</span>}
                      {snippet !== null && inTitle && <span className="mt-1 block truncate text-xs text-muted">{highlightMatches(snippet, query)}</span>}
                      {task.date && <span className="mt-1 block text-xs text-muted">{formatDate(task.date, today)}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </section>
  )
}
