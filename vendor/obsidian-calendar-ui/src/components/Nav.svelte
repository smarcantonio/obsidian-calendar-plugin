<script lang="ts">
  import type { Moment } from "moment";
  import { getDateUID } from "obsidian-daily-notes-interface";

  import Arrow from "./Arrow.svelte";

  let {
    displayedMonth,
    today,
    selectedId,
    resetDisplayedMonth,
    incrementDisplayedMonth,
    decrementDisplayedMonth,
    onClickToday,
  }: {
    displayedMonth: Moment;
    today: Moment;
    selectedId?: string;
    resetDisplayedMonth: () => void;
    incrementDisplayedMonth: () => void;
    decrementDisplayedMonth: () => void;
    onClickToday: () => void;
  } = $props();

  // Get the word 'Today' but localized to the current language
  const todayDisplayStr = $derived(today.calendar().split(/\d|\s/)[0]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let isMobile = (window.app as any).isMobile;
</script>

<div class="nav" class:is-mobile="{isMobile}">
  <button
    class="title"
    type="button"
    aria-label="Go to current month"
    onclick={resetDisplayedMonth}
  >
    <span class="month">{displayedMonth.format("MMM")}</span>
    <span class="year">{displayedMonth.format("YYYY")}</span>
  </button>
  <div class="right-nav">
    <Arrow direction="left" onClick={decrementDisplayedMonth} tooltip="Previous Month" />
    <button
      class="reset-button"
      type="button"
      class:active="{selectedId === getDateUID(today, 'day')}"
      onclick={onClickToday || resetDisplayedMonth}
    >
      {todayDisplayStr}
    </button>
    <Arrow direction="right" onClick={incrementDisplayedMonth} tooltip="Next Month" />
  </div>
</div>

<style>
  .nav {
    align-items: center;
    display: flex;
    margin: 0.6em 0 1em;
    padding: 0 8px;
    width: 100%;
  }

  .nav.is-mobile {
    padding: 0;
  }

  .title {
    appearance: none;
    background: transparent;
    border: none;
    box-shadow: none;
    color: var(--color-text-title);
    cursor: pointer;
    font-size: 1.5em;
    margin: 0;
    padding: 0;
    text-align: left;
  }

  .is-mobile .title {
    font-size: 1.3em;
  }

  .month {
    font-weight: 500;
    text-transform: capitalize;
  }

  .year {
    color: var(--interactive-accent);
  }

  .right-nav {
    display: flex;
    justify-content: center;
    margin-left: auto;
  }

  .reset-button {
    appearance: none;
    background: transparent;
    border: none;
    box-shadow: none;
    cursor: pointer;
    border-radius: 4px;
    color: var(--text-muted);
    font-size: 0.7em;
    font-weight: 600;
    letter-spacing: 1px;
    margin: 0 4px;
    padding: 0px 4px;
    text-transform: uppercase;
    text-shadow: none;
    transition: background-color 0.1s ease-in;
  }

  .reset-button:hover {
    background-color: var(--interactive-hover);
  }

  .reset-button.active {
    color: var(--text-on-accent);
    background-color: var(--interactive-accent);
  }

  .reset-button.active:hover {
    background-color: var(--interactive-accent-hover);
  }

  .is-mobile .reset-button {
    display: none;
  }
</style>
