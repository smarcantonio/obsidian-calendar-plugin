import type moment from "moment";
import type { App } from "obsidian";
import { mount, unmount } from "svelte";

import Calendar from "./components/Calendar.svelte";
import type { ICalendarSource, IDot, IDayMetadata } from "./types";

declare global {
  interface Window {
    app: App;
    moment: typeof moment;
  }
}

export { Calendar };
export type { ICalendarSource, IDot, IDayMetadata };
export { configureGlobalMomentLocale } from "./localization";

export type CalendarMountProps = {
  showWeekNums: boolean;
  localeData?: unknown;
  onHoverDay?: (date: moment.Moment, targetEl: EventTarget) => void;
  onHoverWeek?: (date: moment.Moment, targetEl: EventTarget) => void;
  onClickDay?: (date: moment.Moment, isMetaPressed: boolean) => void;
  onClickWeek?: (date: moment.Moment, isMetaPressed: boolean) => void;
  onContextMenuDay?: (date: moment.Moment, event: MouseEvent) => boolean;
  onContextMenuWeek?: (date: moment.Moment, event: MouseEvent) => boolean;
  selectedId?: string | null;
  sources?: ICalendarSource[];
  today?: moment.Moment;
  displayedMonth?: moment.Moment;
};

export function mountCalendar(target: Element, props: CalendarMountProps): object {
  return mount(Calendar, { target, props });
}

export function unmountCalendar(instance: object): Promise<void> {
  return unmount(instance);
}
