<script lang="ts">
  /*
   * A moon at one of its four principal phases, as a small drawing. The lit part is always
   * light and the dark part always dark, whatever the theme, inside a ring in the colour of
   * the text: so a full moon is a bright disc and a new moon a dark one on either ground. At
   * the quarters the lit half is on the right for the first quarter, as the Moon looks from
   * the north of Earth. It never stands alone: give it a label, or put the words beside it.
   */
  import type { PrincipalPhase } from '../engine/index';

  let { phase, label = '' }: { phase: PrincipalPhase; label?: string } = $props();
</script>

<svg class="eu-icon moon" viewBox="0 0 24 24" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'} focusable="false">
  <circle class={phase === 'new' ? 'dark' : 'lit'} cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="2.5" />
  {#if phase === 'first-quarter'}
    <path class="dark" d="M12 2.5A9.5 9.5 0 0 0 12 21.5Z" />
  {:else if phase === 'last-quarter'}
    <path class="dark" d="M12 2.5A9.5 9.5 0 0 1 12 21.5Z" />
  {/if}
</svg>

<style>
  .lit {
    fill: var(--parchment);
  }

  .dark {
    fill: var(--night);
  }
</style>
