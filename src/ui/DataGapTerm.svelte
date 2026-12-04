<script lang="ts">
  import { tick } from "svelte";
  import type { DataGapTooltip } from "./panelContent.ts";
  import { strings } from "./strings.ts";

  let { tooltip }: { tooltip: DataGapTooltip } = $props();

  const tipId = "data-gap-tip";
  let term: HTMLElement;
  let tip: HTMLElement;
  let open = $state(false);
  let left = $state(0);
  let top = $state(0);

  function place() {
    const box = term.getBoundingClientRect();
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    let y = box.bottom + 8;
    if (y + height > window.innerHeight - 8) y = box.top - height - 8;
    left = Math.max(16, Math.min(box.left, window.innerWidth - width - 16));
    top = Math.max(8, y);
  }

  async function show() {
    open = true;
    await tick();
    place();
  }

  const hide = () => (open = false);

  function escape(e: KeyboardEvent) {
    if (e.key !== "Escape" || !open) return;
    term.blur();
    hide();
  }
</script>

<svelte:window onscroll={() => open && place()} onkeydown={escape} />

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_static_element_interactions -->
<span
  class="term"
  tabindex="0"
  aria-describedby={tipId}
  bind:this={term}
  onmouseenter={show}
  onmouseleave={() => document.activeElement !== term && hide()}
  onfocus={show}
  onblur={hide}>{strings.dataGap}</span
>
<div
  class="tip"
  id={tipId}
  role="tooltip"
  hidden={!open}
  style:left="{left}px"
  style:top="{top}px"
  bind:this={tip}
>
  {#if tooltip.movement.length > 0}
    <p>
      {#each tooltip.movement as item, i (i)}
        {#if i > 0}<br />{/if}{item}
      {/each}
    </p>
  {/if}
  {#if tooltip.display.length > 0}
    <p>
      <strong>{strings.dataGapDisplayOnly}</strong>
      {#each tooltip.display as item, i (i)}
        <br />{item}
      {/each}
    </p>
  {/if}
  <p class="note">{tooltip.note}</p>
</div>

<style>
  .term {
    color: var(--muted);
    border-bottom: 1px dashed currentColor;
    cursor: help;
  }
  .term:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
    border-radius: 2px;
  }
  .tip {
    position: fixed;
    z-index: 20;
    max-width: min(24em, calc(100vw - 32px));
    padding: 8px 12px;
    border-radius: 6px;
    background: var(--fg);
    color: var(--bg);
    font-size: 0.88rem;
    font-weight: 400;
    line-height: 1.6;
    pointer-events: none;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
  }
  .tip[hidden] {
    display: none;
  }
  .tip p {
    margin: 0;
  }
  .tip p + p {
    margin-top: 4px;
  }
  /* The tip is inverted: --bg is its text colour. */
  .tip .note {
    margin-top: 8px;
    padding-top: 6px;
    border-top: 1px solid color-mix(in srgb, var(--bg) 30%, transparent);
    color: color-mix(in srgb, var(--bg) 62%, var(--fg));
    font-size: 0.78rem;
  }
</style>
