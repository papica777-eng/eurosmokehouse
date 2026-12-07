<script lang="ts">
  import { SMOKEHOUSE, SMOKEHOUSE_PRODUCTS } from '../data/smokehouse';

  let { baseUrl = '/' }: { baseUrl?: string } = $props();
  const normBase = $derived(baseUrl.replace(/\/+$/, ''));
  const asset = (rel: string) => `${normBase}/${rel.replace(/^\/+/, '')}`;

  let smokeVideoEl = $state<HTMLVideoElement | null>(null);

  let name = $state('');
  let email = $state('');
  let phone = $state('');
  let notes = $state('');
  let statusMsg = $state('');
  let statusOk = $state(false);

  // Slow down real filmed smoke video to 0.5x for heavy, authentic smokehouse drift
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
    statusMsg = `Enquiry received from ${cleanName}. We will respond shortly from Melbourne.`;
    name = '';
    email = '';
    phone = '';
    notes = '';
  }
</script>

<!-- STICKY MINIMAL ARCHITECTURAL HEADER BAR -->
<header class="es-topbar">
  <div class="es-wrap es-topbar__inner">
    <a href="#top" class="es-topbar__brand">EURO SMOKEHOUSE</a>
    <nav class="es-topbar__nav" aria-label="Primary">
      <a href="#the-factory">FACTORY</a>
      <a href="#what-we-smoke">RANGE</a>
      <a href="#wholesale">WHOLESALE</a>
    </nav>
  </div>
</header>

<main>
  <!-- 01 · HERO WITH REAL SLOW-MOTION SMOKE VIDEO + mix-blend-mode: screen -->
  <section class="es-hero" id="top" aria-label="Euro Smokehouse Melbourne">
    <img
      src={asset('images/hero-curing-room.jpg')}
      class="es-hero__bg"
      alt="Inside the Euro Smokehouse curing chamber with hanging smoked ribs and sausages"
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
      aria-hidden="true"
    >
      <source src={asset('media/smoke.mp4')} type="video/mp4" />
    </video>

    <div class="es-hero__vignette" aria-hidden="true"></div>

    <div class="es-hero__content">
      <h1 class="es-hero__title">EURO SMOKEHOUSE</h1>
      <p class="es-hero__kicker">MELBOURNE · SMALL-BATCH WOODFIRE SMOKEHOUSE</p>
      <p class="es-hero__tagline">{SMOKEHOUSE.tagline}</p>
      <a href="#the-factory" class="es-hero__cta">EXPLORE ↓</a>
    </div>
  </section>

  <!-- 02 · THE FACTORY (3-COLUMN SQUARE ARCHITECTURAL PHOTO GRID) -->
  <section class="es-section" id="the-factory" aria-labelledby="factory-heading">
    <div class="es-wrap">
      <div class="es-head">
        <span class="es-head__kicker">01 · THE FACTORY</span>
        <h2 id="factory-heading">Steel, Beechwood &amp; Time.</h2>
      </div>

      <div class="es-triptych">
        <figure class="es-shot">
          <div class="es-shot__frame">
            <img
              src={asset('images/plate-chambers.jpg')}
              alt="Stainless steel curing racks filled with hanging smoked smallgoods"
              width="900"
              height="900"
              loading="lazy"
            />
            <span class="es-shot__idx">1)</span>
          </div>
          <figcaption>THE CHAMBERS · CONTROLLED WOODFIRE CURE</figcaption>
        </figure>

        <figure class="es-shot">
          <div class="es-shot__frame">
            <img
              src={asset('images/plate-beechwood.jpg')}
              alt="Seasoned European beechwood logs burning over glowing embers inside steel firebox"
              width="900"
              height="900"
              loading="lazy"
            />
            <span class="es-shot__idx">2)</span>
          </div>
          <figcaption>BEECHWOOD FIRE · CLEAN HARDWOOD EMBERS</figcaption>
        </figure>

        <figure class="es-shot">
          <div class="es-shot__frame">
            <img
              src={asset('images/plate-smoked-ribs.jpg')}
              alt="Smoked pork ribs and traditional natural-casing sausages hanging on racks"
              width="900"
              height="900"
              loading="lazy"
            />
            <span class="es-shot__idx">3)</span>
          </div>
          <figcaption>FINEST CUTS · HOME &amp; HOSPITALITY</figcaption>
        </figure>
      </div>
    </div>
  </section>

  <!-- 03 · WHAT WE SMOKE (3-COLUMN BORDERED INDUSTRIAL RANGE CARDS) -->
  <section class="es-section es-section--bordered" id="what-we-smoke" aria-labelledby="smoke-heading">
    <div class="es-wrap">
      <div class="es-head">
        <span class="es-head__kicker">02 · SMALL-BATCH RANGE</span>
        <h2 id="smoke-heading">What We Smoke</h2>
      </div>

      <div class="es-cards">
        {#each SMOKEHOUSE_PRODUCTS as item (item.num)}
          <article class="es-card">
            <span class="es-card__num">{item.num}</span>
            <div class="es-card__body">
              <h3>{item.name}</h3>
              <p>{item.spec}</p>
            </div>
          </article>
        {/each}
      </div>
    </div>
  </section>

  <!-- 04 · WHOLESALE & RETAIL ENQUIRIES (DARK MONOLITHIC FORM) -->
  <section class="es-section es-section--bordered" id="wholesale" aria-labelledby="trade-heading">
    <div class="es-wrap es-wholesale">
      <div class="es-wholesale__info">
        <div>
          <span class="es-head__kicker">03 · WHOLESALE &amp; TRADE</span>
          <h2 id="trade-heading">Supply Your Venue.</h2>
          <p class="es-wholesale__lead">{SMOKEHOUSE.tagline}</p>
        </div>

        <div class="es-wholesale__meta">
          <span>PRIMESAFE &amp; HACCP STANDARDS ·</span>
          <span>{SMOKEHOUSE.city.toUpperCase()} ·</span>
          <a href={`mailto:${SMOKEHOUSE.email}`}>{SMOKEHOUSE.email.toUpperCase()}</a>
        </div>
      </div>

      <form class="es-form" onsubmit={submitEnquiry} novalidate>
        <input
          type="text"
          aria-label="Name or Venue"
          placeholder="Name / Business"
          bind:value={name}
          required
        />

        <div class="es-form__row">
          <input
            type="email"
            aria-label="Email"
            placeholder="Email"
            bind:value={email}
            required
          />
          <input
            type="tel"
            aria-label="Phone"
            placeholder="Phone"
            bind:value={phone}
          />
        </div>

        <textarea
          rows="3"
          aria-label="Message"
          placeholder="Message — wholesale supply, custom smoking, or home cuts..."
          bind:value={notes}
        ></textarea>

        <button type="submit" class="es-form__submit">REQUEST TRADE INFO →</button>

        {#if statusMsg}
          <p class="es-form__status" class:is-ok={statusOk} role="status">{statusMsg}</p>
        {/if}
      </form>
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
