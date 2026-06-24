/* =========================================================
   Portfolio — Ignacio Blanche Soria
   Lógica: scroll bloqueado + apilado de cartas.
   Cada "scroll" hace aparecer una carta desde abajo y la apila.
   Cuando están todas, se libera el scroll nativo.
   ========================================================= */

(function () {
  "use strict";

  // Bug 2: al recargar desde cualquier posición, arrancar siempre desde el tope
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  const cardsEl = document.getElementById("cards");
  const anchorEl = document.querySelector(".anchor");
  const anchorName = document.querySelector(".anchor__name");
  const anchorYear = document.querySelector(".anchor__year");
  const anchorCategory = document.querySelector(".anchor__category");
  const ghostEl = document.querySelector(".ghost");
  const ghostImg = document.querySelector(".ghost__img");
  const scrollHint = document.querySelector(".scroll-hint");

  const brand = document.querySelector(".brand");
  const brandLeft = document.querySelector(".brand__bracket--left");
  const brandRight = document.querySelector(".brand__bracket--right");
  const introSub = document.querySelector(".intro-sub");
  const arrowDownEl = document.querySelector(".nav-arrow--down");
  const arrowUpEl = document.querySelector(".nav-arrow--up");

  const data = Array.isArray(window.projects) ? window.projects : projects;

  // descripción que aparece al lado de la carta activa
  const cardDesc = document.createElement("div");
  cardDesc.className = "card-desc";
  cardDesc.setAttribute("aria-hidden", "true");
  document.body.appendChild(cardDesc);

  // --- estado ---
  let revealed = 0; // cuántas cartas están apiladas
  const total = data.length;
  let locked = true; // scroll bloqueado mientras se apilan
  let animating = false; // evita saltos por scroll muy rápido

  // --- crear cartas ---
  const cardEls = data.map((p, i) => {
    const card = document.createElement("div");
    card.className = "card";

    // offset random de posición (sin rotación, siempre rectas)
    // columnas alternadas: pares a la izquierda, impares a la derecha
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (60 + Math.random() * 90); // px
    const y = (Math.random() * 40 - 20); // px, leve variación vertical
    card.style.setProperty("--x", x.toFixed(1) + "px");
    card.style.setProperty("--y", y.toFixed(1) + "px");
    card.style.zIndex = String(i + 1);

    // imagen de la carta (reposo gris / hover color via CSS)
    card.style.backgroundImage = `url("${p.card}")`;

    // "Ver proyecto →" → navega a la galería del proyecto
    const cta = document.createElement("a");
    cta.className = "card-cta";
    cta.href = `proyectos/${p.slug}.html`;
    cta.innerHTML = 'Ver proyecto <span class="card-cta__arrow" aria-hidden="true">→</span>';
    card.appendChild(cta);

    cardsEl.appendChild(card);
    return card;
  });

  // --- helpers ---
  let anchorTimer = null;
  function setAnchor(project) {
    anchorEl.classList.add("is-swapping");
    clearTimeout(anchorTimer); // evita que un swap previo "reviva" el texto
    anchorTimer = window.setTimeout(() => {
      anchorName.textContent = project.name;
      anchorYear.textContent = project.year;
      anchorCategory.textContent = project.category;
      anchorEl.classList.remove("is-swapping");
    }, 250);
  }

  function showGhost(project) {
    // fantasma a pantalla completa, por debajo de las cartas
    if (ghostImg.getAttribute("src") !== project.hover) {
      ghostImg.src = project.hover;
    }
    ghostEl.classList.add("is-visible");
  }

  function hideGhost() {
    ghostEl.classList.remove("is-visible");
  }

  // --- logo: animación ligada al progreso del apilado (0 → 1) ---
  function setLogoProgress(p) {
    if (!brand) return;
    p = Math.max(0, Math.min(1, p));

    // riseP: sube y SALE de las cartas rápido (al primer scroll ya está arriba)
    const riseP = Math.min(p / 0.12, 1);
    // scaleP: se achica de forma gradual durante todo el apilado
    const scaleP = Math.min(p / 0.85, 1);
    // cornerP: se desplaza a la esquina superior izquierda SOLO al final, ya pequeño
    const cornerP = Math.max(0, (p - 0.85) / 0.15);

    const scale = 1 + (0.34 - 1) * scaleP;

    // vertical: del centro (50%) al tope (≈26px de la navbar) — front-loaded
    const topPct = 50 * (1 - riseP);
    const ty = -50 * (1 - riseP); // -50% (centrado vert.) → 0 (anclado arriba)
    brand.style.top = `calc(${topPct.toFixed(2)}% + ${(26 * riseP).toFixed(1)}px)`;

    // horizontal: SIEMPRE centrado, salvo el tramo final → esquina izquierda
    const leftPct = 50 * (1 - cornerP);
    const tx = -50 * (1 - cornerP); // -50% (centrado) → 0 (alineado a la izquierda)
    brand.style.left = `calc(${leftPct.toFixed(2)}% + ${(28 * cornerP).toFixed(1)}px)`;

    brand.style.transform = `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${scale.toFixed(3)})`;

    // subtítulo de intro: visible solo en reposo, se desvanece al subir el logo
    if (introSub) introSub.style.opacity = (1 - riseP).toFixed(3);

    // brackets: se abren hacia afuera y hacen fade out; luego reaparecen cerrándose
    [
      [-1, brandLeft],
      [1, brandRight],
    ].forEach(([s, el]) => {
      if (!el) return;
      let txv, op;
      if (p < 0.5) {
        const k = p / 0.5; // 0 → 1
        txv = s * k * 34; // se separan (vw)
        op = 1 - k; // desaparecen
      } else {
        const k = Math.max(0, Math.min(1, (p - 0.8) / 0.2)); // reaparecen a partir de 0.8
        txv = s * (1 - k) * 34; // vuelven cerrándose
        op = k;
      }
      el.style.transform = `translateX(${txv.toFixed(2)}vw)`;
      el.style.opacity = op.toFixed(3);
    });
  }

  // --- solo la carta del tope del stack es interactiva ---
  function updateTopCard() {
    cardEls.forEach((c) => c.classList.remove("is-top"));
    if (revealed > 0) cardEls[revealed - 1].classList.add("is-top");
  }

  function revealNext() {
    if (revealed >= total || animating) return;
    const i = revealed;
    animating = true;
    cardEls[i].classList.add("is-stacked");
    setAnchor(data[i]);
    revealed++;
    updateTopCard();
    setLogoProgress(revealed / total);
    syncMobileActive();

    window.setTimeout(() => {
      animating = false;
    }, 450);

    if (revealed >= total) unlock();
  }

  function hideLast() {
    if (revealed <= 0 || animating) return;
    revealed--;
    const i = revealed;
    cardEls[i].classList.remove("is-stacked");
    updateTopCard();
    setLogoProgress(revealed / total);
    hideCardInfo();
    if (revealed > 0) {
      setAnchor(data[revealed - 1]);
      syncMobileActive();
      if (locked === false) lock();
    } else {
      resetToInitial(); // de vuelta al tope: estado inicial exacto
    }
  }

  // Bug 1: reset total al volver al tope (p === 0 / sin cartas activas)
  function resetToInitial() {
    clearTimeout(anchorTimer);
    revealed = 0;
    cardEls.forEach((c) => c.classList.remove("is-stacked", "is-top"));
    // oculta texto del proyecto
    anchorEl.classList.add("is-swapping");
    anchorName.textContent = "";
    anchorYear.textContent = "";
    anchorCategory.textContent = "";
    // oculta fantasma + descripción
    hideCardInfo();
    // logo grande de nuevo y stage restablecido
    setLogoProgress(0);
    document.body.classList.remove("is-scrolled");
    lock();
  }

  function unlock() {
    locked = false;
    document.body.style.overflowY = "auto";
    if (scrollHint) scrollHint.classList.add("is-hidden");
  }

  function lock() {
    locked = true;
    window.scrollTo(0, 0);
    document.body.style.overflowY = "hidden";
    if (scrollHint) scrollHint.classList.remove("is-hidden");
  }

  // --- hover sobre la carta del tope: fantasma full-screen + descripción al lado ---
  function showCardInfo(project) {
    showGhost(project);
    cardDesc.textContent = project.desc || "";
    cardDesc.classList.add("is-visible");
  }

  function hideCardInfo() {
    hideGhost();
    cardDesc.classList.remove("is-visible");
  }

  // --- mobile: la descripción sigue a la carta del tope, con fade al cambiar ---
  const mobileMQ = window.matchMedia("(max-width: 768px)");
  let mobileDescTimer = null;
  function syncMobileActive() {
    if (!mobileMQ.matches) return;
    // Fix 1: quitar la clase activa de cualquier carta que la tenga (vuelven a grayscale)
    // antes de asignarla únicamente a la nueva carta del tope.
    cardEls.forEach((c, idx) => {
      if (idx !== revealed - 1) c.classList.remove("is-top");
    });
    if (revealed > 0) cardEls[revealed - 1].classList.add("is-top");

    hideCardInfo(); // fade out de la descripción anterior
    clearTimeout(mobileDescTimer);
    if (revealed > 0) {
      // espera al fade out antes de mostrar la nueva
      mobileDescTimer = window.setTimeout(() => {
        if (mobileMQ.matches && revealed > 0) showCardInfo(data[revealed - 1]);
      }, 280);
    }
  }

  cardEls.forEach((card, i) => {
    card.addEventListener("mouseenter", () => {
      if (card.classList.contains("is-top")) {
        setAnchor(data[i]);
        showCardInfo(data[i]);
      }
    });
    card.addEventListener("mouseleave", hideCardInfo);
  });

  // --- control de scroll por rueda ---
  function onWheel(e) {
    if (locked) {
      e.preventDefault();
      if (e.deltaY > 0) revealNext();
      else if (e.deltaY < 0) hideLast();
    }
  }

  // --- soporte táctil ---
  let touchStartY = 0;
  function onTouchStart(e) {
    touchStartY = e.touches[0].clientY;
  }
  function onTouchMove(e) {
    const dy = touchStartY - e.touches[0].clientY;
    if (Math.abs(dy) < 30) return;
    if (locked) {
      e.preventDefault();
      if (dy > 0) revealNext();
      else hideLast();
      touchStartY = e.touches[0].clientY;
    }
  }

  // --- teclado (accesibilidad) ---
  function onKey(e) {
    if (!locked) return;
    if (["ArrowDown", "PageDown", " "].includes(e.key)) {
      e.preventDefault();
      revealNext();
    } else if (["ArrowUp", "PageUp"].includes(e.key)) {
      e.preventDefault();
      hideLast();
    }
  }

  // --- scroll en estado liberado: desvanecer stage y resetear al volver al tope ---
  let hasLeftTop = false; // ¿el usuario se alejó del tope estando liberado?
  function onScroll() {
    // Fix 3 (mobile): al entrar el footer al viewport, desactivar la carta activa
    if (window.innerWidth <= 768 && revealed > 0) {
      const footer = document.getElementById("footer");
      if (footer) {
        const footerInView =
          footer.getBoundingClientRect().top < window.innerHeight;
        const top = cardEls[revealed - 1];
        if (footerInView && top.classList.contains("is-top")) {
          cardEls.forEach((c) => c.classList.remove("is-top"));
          hideCardInfo();
          clearTimeout(mobileDescTimer);
        } else if (!footerInView && !top.classList.contains("is-top")) {
          top.classList.add("is-top");
          showCardInfo(data[revealed - 1]);
        }
      }
    }

    updateArrows();
    if (locked) return;
    if (window.scrollY > 40) hasLeftTop = true;
    document.body.classList.toggle("is-scrolled", window.scrollY > 40);
    // Bug 1: si venía de estar scrolleado y vuelve al tope → reset total
    if (window.scrollY <= 0 && hasLeftTop) {
      hasLeftTop = false;
      resetToInitial();
    }
  }

  // --- flechas de navegación ---
  function updateArrows() {
    const atTop = window.scrollY <= 0;
    if (arrowDownEl) arrowDownEl.classList.toggle("is-hidden", !atTop);
    if (arrowUpEl) arrowUpEl.classList.toggle("is-hidden", atTop);
  }

  function goToFooter() {
    if (locked) {
      // saltar el apilado: dejar todo apilado y liberar, sin animación
      document.documentElement.classList.add("no-anim");
      revealed = total;
      cardEls.forEach((c) => c.classList.add("is-stacked"));
      updateTopCard();
      setLogoProgress(1);
      unlock();
      void document.body.offsetHeight;
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          document.documentElement.classList.remove("no-anim")
        )
      );
    }
    const footer = document.getElementById("footer");
    if (footer) footer.scrollIntoView({ behavior: "smooth" });
  }

  function goToTop() {
    // el reset total lo dispara onScroll al llegar a scrollY 0
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // --- init ---
  function attachListeners() {
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    if (arrowDownEl) arrowDownEl.addEventListener("click", goToFooter);
    if (arrowUpEl) arrowUpEl.addEventListener("click", goToTop);
  }

  if (total === 0) {
    if (scrollHint) scrollHint.classList.add("is-hidden");
    setLogoProgress(1);
    unlock();
    updateArrows();
  } else {
    attachListeners();
    // siempre se arranca desde el tope (ver scrollTo(0,0) arriba): logo grande,
    // scroll bloqueado, animación de apertura lista
    document.body.style.overflowY = "hidden";
    setLogoProgress(0);
    updateArrows();
  }
})();
