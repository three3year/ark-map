<!--
  「資料缺口」 and its tooltip, after simple-text's hover term: shown on hover, focus or a tap;
  leaving with the mouse closes it unless the term has focus, which waits for blur or Esc. One
  `position: fixed` tooltip below the term (above when it does not fit), kept 16px inside the
  window's sides and placed again on scroll.
-->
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

<!-- Focusable so a tap or Tab shows the tooltip, as the terrain legend's described items. -->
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
  <p>{tooltip.intro}</p>
  {#each tooltip.groups as group (group.title)}
    <p>
      <strong>{group.title}</strong>
      {#each group.items as item, i (i)}
        <br />{item}
      {/each}
    </p>
  {/each}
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
</style>
