<script lang="ts">
  import type { Locale, Moment } from "moment";

  import Day from "./Day.svelte";
  import Nav from "./Nav.svelte";
  import WeekNum from "./WeekNum.svelte";
  import { getDailyMetadata, getWeeklyMetadata } from "../metadata";
  import type { ICalendarSource, IMonth } from "../types";
  import { getDaysOfWeek, getMonth, isWeekend } from "../utils";

  type CalendarProps = {
    localeData: Locale;
    showWeekNums?: boolean;
    onHoverDay?: (
      date: Moment,
      targetEl: EventTarget,
      isMetaPressed: boolean
    ) => boolean;
    onHoverWeek?: (
      date: Moment,
      targetEl: EventTarget,
      isMetaPressed: boolean
    ) => boolean;
    onContextMenuDay?: (date: Moment, event: MouseEvent) => boolean;
    onContextMenuWeek?: (date: Moment, event: MouseEvent) => boolean;
    onClickDay?: (date: Moment, isMetaPressed: boolean) => boolean;
    onClickWeek?: (date: Moment, isMetaPressed: boolean) => boolean;
    sources?: ICalendarSource[];
    selectedId?: string | null;
    today?: Moment;
    displayedMonth?: Moment;
  };

  let {
    localeData,
    showWeekNums = false,
    onHoverDay,
    onHoverWeek,
    onContextMenuDay,
    onContextMenuWeek,
    onClickDay,
    onClickWeek,
    sources = [],
    selectedId = null,
    today = window.moment(),
    displayedMonth = today,
  }: CalendarProps = $props();

  const month = $derived(getMonth(displayedMonth, localeData) as IMonth);
  const daysOfWeek = $derived(getDaysOfWeek(today, localeData) as string[]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let isMobile = (window.app as any).isMobile;

  // Exports
  export function incrementDisplayedMonth() {
    displayedMonth = displayedMonth.clone().add(1, "month");
  }

  export function decrementDisplayedMonth() {
    displayedMonth = displayedMonth.clone().subtract(1, "month");
  }

  export function resetDisplayedMonth() {
    displayedMonth = today.clone();
  }

  export function goToToday() {
    resetDisplayedMonth();
    if (onClickDay) {
      onClickDay(today.clone().startOf("day"), false);
    }
  }

  export function syncExternalState(state: {
    today?: Moment;
    localeData?: Locale;
    showWeekNums?: boolean;
    selectedId?: string | null;
    displayedMonth?: Moment;
  }) {
    if (state.today !== undefined) {
      today = state.today;
    }
    if (state.localeData !== undefined) {
      localeData = state.localeData;
    }
    if (state.showWeekNums !== undefined) {
      showWeekNums = state.showWeekNums;
    }
    if (state.selectedId !== undefined) {
      selectedId = state.selectedId;
    }
    if (state.displayedMonth !== undefined) {
      displayedMonth = state.displayedMonth;
    }
  }
</script>

<div id="calendar-container" class="container" class:is-mobile={isMobile}>
  <Nav
    today={today}
    displayedMonth={displayedMonth}
    selectedId={selectedId}
    incrementDisplayedMonth={incrementDisplayedMonth}
    decrementDisplayedMonth={decrementDisplayedMonth}
    resetDisplayedMonth={resetDisplayedMonth}
    onClickToday={goToToday}
  />
  <table class="calendar">
    <colgroup>
      {#if showWeekNums}
        <col />
      {/if}
      {#each month[1].days as date}
        <col class:weekend={isWeekend(date)} />
      {/each}
    </colgroup>
    <thead>
      <tr>
        {#if showWeekNums}
          <th>W</th>
        {/if}
        {#each daysOfWeek as dayOfWeek}
          <th>{dayOfWeek}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each month as week (week.weekNum)}
        <tr>
          {#if showWeekNums}
            <WeekNum
              {...week}
              metadata={getWeeklyMetadata(sources, week.days[0], today)}
              onClick={onClickWeek}
              onContextMenu={onContextMenuWeek}
              onHover={onHoverWeek}
              selectedId={selectedId}
            />
          {/if}
          {#each week.days as day (day.format())}
            <Day
              date={day}
              today={today}
              displayedMonth={displayedMonth}
              onClick={onClickDay}
              onContextMenu={onContextMenuDay}
              onHover={onHoverDay}
              metadata={getDailyMetadata(sources, day, today)}
              selectedId={selectedId}
            />
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .container {
    --color-background-heading: transparent;
    --color-background-day: transparent;
    --color-background-weeknum: transparent;
    --color-background-weekend: transparent;

    --color-dot: var(--text-muted);
    --color-arrow: var(--text-muted);
    --color-button: var(--text-muted);

    --color-text-title: var(--text-normal);
    --color-text-heading: var(--text-muted);
    --color-text-day: var(--text-normal);
    --color-text-today: var(--interactive-accent);
    --color-text-weeknum: var(--text-muted);
  }

  .container {
    padding: 0 8px;
  }

  .container.is-mobile {
    padding: 0;
  }

  th {
    text-align: center;
  }

  .weekend {
    background-color: var(--color-background-weekend);
  }

  .calendar {
    border-collapse: collapse;
    width: 100%;
  }

  th {
    background-color: var(--color-background-heading);
    color: var(--color-text-heading);
    font-size: 0.6em;
    letter-spacing: 1px;
    padding: 4px;
    text-transform: uppercase;
  }
</style>
