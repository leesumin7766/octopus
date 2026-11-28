import { ko } from '../i18n/ko'

/** 체크리스트 항목에서 생긴 할 일에 다는 꼬리표. 할 일이 보이는 모든 곳에서 이 부품을 쓴다. */
export function RoutineBadge() {
  return <span className="shrink-0 rounded-full bg-[#ecebe6] px-2 py-0.5 text-[11px] text-[#4a4945]">{ko.tasks.routineBadge}</span>
}
