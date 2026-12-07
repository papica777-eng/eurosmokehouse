<script lang="ts">
  import { SMOKEHOUSE, SMOKEHOUSE_PRODUCTS } from '../data/smokehouse';

  let { baseUrl = '/' }: { baseUrl?: string } = $props();
  const normBase = $derived(baseUrl.replace(/\/+$/, ''));
  const asset = (rel: string) => `${normBase}/${rel.replace(/^\/+/, '')}`;

  let smokeVideoEl = $state<HTMLVideoElement | null>(null);
  let menuOpen = $state(false);

  let name = $state('');
  let venue = $state('');
  let email = $state('');
  let phone = $state('');
  let notes = $state('');
  let statusMsg = $state('');
  let statusOk = $state(false);

  const PRODUCT_TAGS: Record<string, string> = {
    '01': 'COLD SMOKE · BEEF',
    '02': 'HARDWOOD · PORK RIBS',
    '03': 'NATURAL CASING',
    '04': 'GENERATIONAL CURE',
    '05': 'HOME & WHOLESALE',
  };

  // Heavy, authentic slow-drifting smokehouse smoke video (0.5x playback speed)
  $effect(() => {
    const vid = smokeVideoEl;
    if (!vid || typeof window === 'undefined') return;
    const applySlowSmoke = () => {
      vid.playbackRate = 0.5;
    };
    applySlowSmoke();
    vid.addEventListener('loadedmetadata', applySlowSmoke);
    vid.addEventListener('play', applySlowSmoke);
    return () => {
      vid.removeEventListener('loadedmetadata', applySlowSmoke);
      vid.removeEventListener('play', applySlowSmoke);
    };
  });

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      menuOpen = false;
    }
  }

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

<!-- MINIMAL CORNER EDITORIAL CHROME -->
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

<main>
  <!-- 01 · FULL-BLEED MOODY SMOKEHOUSE HERO + REAL 0.5X SCREEN-BLENDED SMOKE VIDEO -->
  <section class="es-hero" id="top" aria-label="Euro Smokehouse Melbourne">
    <div class="es-hero__media" aria-hidden="true">
      <img
        src={asset('images/hero-curing-room.jpg')}
        alt=""
        width="1408"
        height="1056"
        loading="eager"
      />
      <video
        bind:this={smokeVideoEl}
        class="es-smoke-overlay"
        autoplay
        loop
        muted
        playsinline
        preload="auto"
      >
        <source src={asset('media/smoke.mp4')} type="video/mp4" />
      </video>
    </div>

    <div class="es-hero__content">
      <h1 class="sr-only">EURO SMOKEHOUSE — Melbourne Small-Batch Woodfire Smokehouse</h1>
      <div class="es-hero__logo-wrap">
        <img
          src={asset('images/euro-smokehouse-logo.webp')}
          alt="Euro Smokehouse — Melbourne Small-Batch Woodfire"
          class="es-hero__logo"
          width="1024"
          height="571"
          loading="eager"
        />
      </div>

      <div class="es-hero__foot">
        <p class="es-hero__sub">EUROPEAN BEECHWOOD · BEEF &amp; PORK SMALLGOODS · HOME &amp; TRADE</p>
        <a href="#the-factory" class="es-hero__scroll">EXPLORE ↓</a>
      </div>
    </div>
  </section>

  <!-- 02 · THE FACTORY (STAGGERED EDITORIAL PHOTOGRAPHY PLATES) -->
  <section class="es-section es-section--bordered" id="the-factory" aria-labelledby="factory-heading">
    <div class="es-wrap">
      <div class="es-head">
        <div>
          <span class="es-head__kicker">01 · THE FACTORY</span>
          <h2 id="factory-heading">Steel, Beechwood<br />&amp; Time.</h2>
        </div>
        <p>
          Purpose-built commercial smokehouse chambers in Melbourne — seasoned beechwood fire,
          controlled humidity, patient curing, and zero shortcuts.
        </p>
      </div>

      <div class="es-plates">
        <figure class="es-plate">
          <div class="es-plate__frame">
            <img
              src={asset('images/plate-smoked-ribs.jpg')}
              alt="Smoked pork ribs and traditional natural-casing sausages hanging on stainless steel racks"
              width="900"
              height="900"
              loading="lazy"
            />
          </div>
          <figcaption>
            <span>01 · FINEST CUTS</span>
            <strong>Smoked Pork Ribs &amp; Natural-Casing Smallgoods</strong>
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

  <!-- 03 · WHAT WE SMOKE (ARCHITECTURAL RULED EDITORIAL TABLE) -->
  <section class="es-section es-section--bordered" id="what-we-smoke" aria-labelledby="smoke-heading">
    <div class="es-wrap">
      <div class="es-head">
        <div>
          <span class="es-head__kicker">02 · SMALL-BATCH RANGE</span>
          <h2 id="smoke-heading">What We Smoke</h2>
        </div>
        <p>
          Traditional European beef and pork cuts prepared in small batches for home tables,
          hospitality venues, and independent delis across Victoria.
        </p>
      </div>

      <table class="es-table">
        <tbody>
          {#each SMOKEHOUSE_PRODUCTS as item (item.num)}
            <tr>
              <td class="es-table__num">{item.num}</td>
              <th class="es-table__name" scope="row">{item.name}</th>
              <td class="es-table__spec">{item.spec}</td>
              <td class="es-table__tag">{PRODUCT_TAGS[item.num] ?? 'SMALL BATCH'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <!-- 04 · HOME & BUSINESS SUPPLY (BONE EDITORIAL CONTRAST CARD) -->
  <section class="es-section es-section--bordered" id="wholesale" aria-labelledby="trade-heading">
    <div class="es-wrap">
      <div class="es-trade-card">
        <div>
          <span class="es-trade-card__kicker">03 · HOME &amp; BUSINESS SUPPLY</span>
          <h2 id="trade-heading">Supply Your Venue<br />or Table.</h2>
          <p>
            Small-batch smoked beef and pork cuts crafted in Melbourne — available for restaurants,
            independent delis, and home tables across Victoria.
          </p>
          <div class="es-trade-card__meta">
            <span>PRIMESAFE &amp; HACCP STANDARDS</span>
            <span>{SMOKEHOUSE.domain.toUpperCase()} · {SMOKEHOUSE.city.toUpperCase()}</span>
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
              <span>HOME / BUSINESS</span>
              <input type="text" placeholder="Venue, deli, or home order" bind:value={venue} />
            </label>
          </div>

          <div class="es-form__row">
            <label>
              <span>EMAIL *</span>
              <input type="email" placeholder="you@domain.com.au" bind:value={email} required />
            </label>
            <label>
              <span>PHONE</span>
              <input type="tel" placeholder="04XX XXX XXX" bind:value={phone} />
            </label>
          </div>

          <label>
            <span>WHAT ARE YOU LOOKING FOR?</span>
            <textarea
              placeholder="Suho meso, smoked pork ribs, traditional sausages, or custom smoking..."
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

<!-- 05 · CLEAN INDEPENDENT FOOTER (Zero links to The Cevapi Project) -->
<footer class="es-footer">
  <div class="es-wrap es-footer__inner">
    <span class="es-footer__brand">EURO SMOKEHOUSE</span>
    <div class="es-footer__links">
      <span>{SMOKEHOUSE.city}</span>
      <a href={`mailto:${SMOKEHOUSE.email}`}>{SMOKEHOUSE.email}</a>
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
      <a href="#wholesale" onclick={() => (menuOpen = false)}>04 · Home &amp; Wholesale</a>
    </nav>
  </div>
{/if}
