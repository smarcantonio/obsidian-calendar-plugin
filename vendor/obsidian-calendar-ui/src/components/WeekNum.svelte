<script lang="ts">
  import type { Moment } from "moment";
  import { getDateUID } from "obsidian-daily-notes-interface";

  import Dot from "./Dot.svelte";
  import MetadataResolver from "./MetadataResolver.svelte";
  import type { IDayMetadata } from "../types";
  import { getStartOfWeek, isMetaPressed } from "../utils";

  let {
    weekNum,
    days,
    metadata,
    onHover,
    onClick,
    onContextMenu,
    selectedId = null,
  }: {
    weekNum: number;
    days: Moment[];
    metadata: Promise<IDayMetadata> | null;
    onHover?: (
      date: Moment,
      targetEl: EventTarget,
      isMetaPressed: boolean
    ) => boolean;
    onClick?: (date: Moment, isMetaPressed: boolean) => boolean;
    onContextMenu?: (date: Moment, event: MouseEvent) => boolean;
    selectedId?: string | null;
  } = $props();

  const startOfWeek = $derived(getStartOfWeek(days));
</script>

<td>
  <MetadataResolver {metadata}>
    {#snippet children(metadata)}
      <button
        type="button"
        class={`week-num ${metadata.classes.join(" ")}`}
        class:active={selectedId === getDateUID(days[0], 'week')}
        onclick={onClick && ((e) => onClick(startOfWeek, isMetaPressed(e)))}
        oncontextmenu={onContextMenu && ((e) => onContextMenu(days[0], e))}
        onpointerover={onHover &&
          ((e) => onHover(startOfWeek, e.target, isMetaPressed(e)))}
      >
        {weekNum}
        <div class="dot-container">
          {#each metadata.dots as dot}
            <Dot {...dot} />
          {/each}
        </div>
      </button>
    {/snippet}
  </MetadataResolver>
</td>

<style>
  td {
    border-right: 1px solid var(--background-modifier-border);
  }

  .week-num {
    appearance: none;
    background-color: var(--color-background-weeknum);
    border: none;
    border-radius: 4px;
    box-shadow: none;
    color: var(--color-text-weeknum);
    cursor: pointer;
    display: block;
    font-size: 0.65em;
    height: 100%;
    padding: 4px;
    text-align: center;
    text-shadow: none;
    transition: background-color 0.1s ease-in, color 0.1s ease-in;
    vertical-align: baseline;
    width: 100%;
  }

  .week-num:hover {
    background-color: var(--interactive-hover);
  }

  .week-num.active:hover {
    background-color: var(--interactive-accent-hover);
  }

  .active {
    color: var(--text-on-accent);
    background-color: var(--interactive-accent);
  }

  .dot-container {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    line-height: 6px;
    min-height: 6px;
  }
</style>
