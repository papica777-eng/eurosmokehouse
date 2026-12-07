<script lang="ts">
  import { SMOKEHOUSE, SMOKEHOUSE_PRODUCTS } from '../data/smokehouse';
  import {
    mountSmokehouseSmoke,
    mountSwayingLukankiBg,
    mountTapSmokeOverlay,
  } from '../lib/smokehouseTitleSmoke';

  let { baseUrl = '/' }: { baseUrl?: string } = $props();
  const normBase = $derived(baseUrl.replace(/\/+$/, ''));
  const asset = (rel: string) => `${normBase}/${rel.replace(/^\/+/, '')}`;

  let heroEl = $state<HTMLElement | null>(null);
  let titleEl = $state<HTMLHeadingElement | null>(null);
  let bgCanvasEl = $state<HTMLCanvasElement | null>(null);
  let smokeCanvasEl = $state<HTMLCanvasElement | null>(null);
  let tapCanvasEl = $state<HTMLCanvasElement | null>(null);

  let menuOpen = $state(false);
  let name = $state('');
  let venue = $state('');
  let email = $state('');
  let phone = $state('');
  let notes = $state('');
  let statusMsg = $state('');
  let statusOk = $state(false);

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      menuOpen = false;
    }
  }

  $effect(() => {
    if (typeof window === 'undefined' || !heroEl) return;
    const cleanups: Array<() => void> = [];
    if (bgCanvasEl) {
      cleanups.push(mountSwayingLukankiBg(bgCanvasEl, heroEl, asset('images/hero-curing-room.jpg')));
    }
    if (smokeCanvasEl && titleEl) {
      cleanups.push(mountSmokehouseSmoke(smokeCanvasEl, heroEl, titleEl));
    }
    if (tapCanvasEl) {
      cleanups.push(mountTapSmokeOverlay(tapCanvasEl));
    }
    return () => cleanups.forEach((fn) => fn());
  });

  function submitEnquiry(e: SubmitEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName) {
      statusOk = false;
      statusMsg = 'Please enter your name.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      statusOk = false;
      statusMsg = 'Please enter a valid email address.';
      return;
    }
    statusOk = true;
    statusMsg = `Enquiry logged for ${venue.trim() || cleanName}. We will reply directly from Melbourne.`;
    name = '';
    venue = '';
    email = '';
    phone = '';
    notes = '';
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- PERSISTENT TOP-OF-PAGE GATHERED SMOKE CANOPY VEIL -->
<div class="es-ceiling-haze" aria-hidden="true"></div>

<!-- SUBTLE CLICK / TAP EVAPORATING SMOKE CURSOR FEEDBACK (0% CPU when idle) -->
<canvas bind:this={tapCanvasEl} class="es-tap-smoke" aria-hidden="true"></canvas>

<!-- MINIMAL CORNER CHROME -->
<header class="es-nav">
  <button
    type="button"
    class="es-nav-btn"
    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
    aria-expanded={menuOpen}
    onclick={() => (menuOpen = !menuOpen)}
  >
    {menuOpen ? 'CLOSE' : 'MENU'}
  </button>

  <a href="#wholesale" class="es-nav-cta">WHOLESALE</a>
</header>

<!-- 01 · FULL-BLEED MOODY SMOKEHOUSE HERO -->
<main>
  <section class="es-hero" id="top" bind:this={heroEl} aria-label="Euro Smokehouse Melbourne">
    <div class="es-hero__media" aria-hidden="true">
      <img
        src={asset('images/hero-curing-room.jpg')}
        alt=""
        width="1408"
        height="1056"
        loading="eager"
      />
      <canvas bind:this={bgCanvasEl} class="es-hero__sway-canvas"></canvas>
    </div>

    <!-- LIVE RISING BEECHWOOD SMOKE CANVAS (Peels off EURO SMOKEHOUSE & pools at top ceiling) -->
    <canvas bind:this={smokeCanvasEl} class="es-smoke-canvas" aria-hidden="true"></canvas>

    <div class="es-hero__content">
      <p class="es-hero__kicker">MELBOURNE · SMALL-BATCH WOODFIRE SMOKEHOUSE</p>
      <h1 class="es-hero__title es-hero__title--smoke" bind:this={titleEl}>EURO<br />SMOKEHOUSE</h1>

      <div class="es-hero__foot">
        <p class="es-hero__sub">EUROPEAN BEECHWOOD · CURED SMALLGOODS · WHOLESALE &amp; TRADE</p>
        <a href="#the-factory" class="es-hero__scroll">EXPLORE ↓</a>
      </div>
    </div>
  </section>

  <!-- 02 · THE FACTORY (EDITORIAL PHOTOGRAPHY PLATES) -->
  <section class="es-section es-section--bordered" id="the-factory" aria-labelledby="factory-heading">
    <div class="es-wrap">
      <div class="es-head">
        <div>
          <span class="es-head__kicker">01 · THE FACTORY</span>
          <h2 id="factory-heading">Steel, Beechwood<br />&amp; Time.</h2>
        </div>
        <p>
          Purpose-built commercial smokehouse chambers in Melbourne. Real hardwood smoke, controlled
          humidity, and traditional European curing with zero shortcuts.
        </p>
      </div>

      <div class="es-plates">
        <figure class="es-plate">
          <div class="es-plate__frame">
            <img
              src={asset('images/plate-goran-smokehouse.webp')}
              alt="Inside the Euro Smokehouse curing chamber in Melbourne"
              width="900"
              height="675"
              loading="lazy"
            />
          </div>
          <figcaption>
            <span>01 · THE SMOKEHOUSE</span>
            <strong>Melbourne Facility · Ready for Production</strong>
          </figcaption>
        </figure>

        <figure class="es-plate es-plate--offset">
          <div class="es-plate__frame">
            <img
              src={asset('images/plate-beechwood.jpg')}
              alt="Seasoned split European beechwood logs over glowing embers in steel firebox"
              width="1200"
              height="900"
              loading="lazy"
            />
          </div>
          <figcaption>
            <span>02 · BEECHWOOD FIRE</span>
            <strong>Clean Hardwood Embers · Natural Smoke</strong>
          </figcaption>
        </figure>

        <figure class="es-plate es-plate--wide">
          <div class="es-plate__frame">
            <img
              src={asset('images/hero-curing-room.jpg')}
              alt="Stainless steel racks of hanging smoked sausages and pork ribs in the curing room"
              width="1408"
              height="1056"
              loading="lazy"
            />
          </div>
          <figcaption>
            <span>03 · THE CHAMBERS</span>
            <strong>Small-Batch Hanging Racks · Controlled Cure</strong>
          </figcaption>
        </figure>
      </div>
    </div>
  </section>

  <!-- 03 · WHAT WE SMOKE (ARCHITECTURAL SPEC TABLE — ZERO CART CLUTTER) -->
  <section class="es-section es-section--bordered" id="what-we-smoke" aria-labelledby="smoke-heading">
    <div class="es-wrap">
      <div class="es-head">
        <div>
          <span class="es-head__kicker">02 · SMALL-BATCH RANGE</span>
          <h2 id="smoke-heading">What We Smoke</h2>
        </div>
        <p>
          Produced strictly in small batches for hospitality venues, independent delis, and custom
          wholesale partners across Victoria.
        </p>
      </div>

      <table class="es-table">
        <tbody>
          {#each SMOKEHOUSE_PRODUCTS as item (item.num)}
            <tr>
              <td class="es-table__num">{item.num}</td>
              <th class="es-table__name" scope="row">{item.name}</th>
              <td class="es-table__spec">{item.spec}</td>
              <td class="es-table__tag">{item.tag}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <!-- 04 · WHOLESALE & TRADE ENQUIRY -->
  <section class="es-section es-section--bordered" id="wholesale" aria-labelledby="trade-heading">
    <div class="es-wrap">
      <div class="es-trade-card">
        <div>
          <span class="es-trade-card__kicker">03 · WHOLESALE &amp; TRADE</span>
          <h2 id="trade-heading">Supply Your Venue.</h2>
          <p>
            Supplying restaurants, butcheries, and specialty grocers across Melbourne. Reach out for
            trade tasting samples, wholesale pricing, or custom chamber runs.
          </p>
          <div class="es-trade-card__meta">
            <span>{SMOKEHOUSE.domain.toUpperCase()}</span>
            <span>{SMOKEHOUSE.city.toUpperCase()}</span>
            <span>{SMOKEHOUSE.email.toUpperCase()}</span>
          </div>
        </div>

        <form class="es-form" onsubmit={submitEnquiry} novalidate>
          <div class="es-form__row">
            <label>
              <span>YOUR NAME *</span>
              <input type="text" placeholder="Full name" bind:value={name} required />
            </label>
            <label>
              <span>VENUE / BUSINESS</span>
              <input type="text" placeholder="Restaurant, deli, or group" bind:value={venue} />
            </label>
          </div>

          <div class="es-form__row">
            <label>
              <span>EMAIL *</span>
              <input type="email" placeholder="you@venue.com.au" bind:value={email} required />
            </label>
            <label>
              <span>PHONE</span>
              <input type="tel" placeholder="04XX XXX XXX" bind:value={phone} />
            </label>
          </div>

          <label>
            <span>WHAT ARE YOU LOOKING FOR?</span>
            <textarea
              placeholder="Suho meso, smoked ribs, sausages, or custom wholesale smoking..."
              bind:value={notes}
            ></textarea>
          </label>

          <button type="submit" class="es-form__submit">REQUEST TRADE INFO →</button>

          {#if statusMsg}
            <p class="es-form__status" class:is-ok={statusOk} role="status">{statusMsg}</p>
          {/if}
        </form>
      </div>
    </div>
  </section>
</main>

<!-- 05 · CLEAN MINIMAL FOOTER -->
<footer class="es-footer">
  <div class="es-wrap es-footer__inner">
    <span class="es-footer__brand">EURO SMOKEHOUSE</span>
    <div class="es-footer__links">
      <span>{SMOKEHOUSE.city}</span>
      <a href={`mailto:${SMOKEHOUSE.email}`}>{SMOKEHOUSE.email}</a>
      <a href={SMOKEHOUSE.sisterSiteUrl} target="_blank" rel="noopener noreferrer">
        {SMOKEHOUSE.sisterSiteName} ↗
      </a>
    </div>
  </div>
</footer>

<!-- MINIMAL FULL-SCREEN MENU OVERLAY -->
{#if menuOpen}
  <div class="es-menu-overlay" role="dialog" aria-modal="true" aria-label="Site navigation">
    <nav class="es-menu-overlay__nav">
      <a href="#top" onclick={() => (menuOpen = false)}>01 · Top</a>
      <a href="#the-factory" onclick={() => (menuOpen = false)}>02 · The Factory</a>
      <a href="#what-we-smoke" onclick={() => (menuOpen = false)}>03 · What We Smoke</a>
      <a href="#wholesale" onclick={() => (menuOpen = false)}>04 · Wholesale</a>
    </nav>
  </div>
{/if}
