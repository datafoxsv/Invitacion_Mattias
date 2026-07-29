/* =========================================================
   Invitación · Primer cumpleaños de Matthias Castellón — Ratón Vaquero
   ========================================================= */
(function () {
  "use strict";

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  window.scrollTo(0, 0);
  window.addEventListener("load", () => window.scrollTo(0, 0));
  window.addEventListener("pageshow", () => window.scrollTo(0, 0));

  /* -----------------------------------------------------------
     CONFIGURACIÓN — edita solo estas líneas para personalizar
  ----------------------------------------------------------- */
  const EVENT_DATE = "2026-08-05T16:00:00"; // Fecha y hora del evento (formato ISO)

  // La confirmación ya NO se guarda en Google Sheets: se envía como mensaje de
  // WhatsApp al número de Matthias Castellón. Incluye código de país (503 = El Salvador).
  // Si el número no es de El Salvador, cambia el "503" por el código correcto.
  const WHATSAPP_NUMBER = "50373076102"; // 7307-6102

  // Cada invitado tiene incluido 2 pupusas tradicionales y 1 bebida.
  const PUPUSA_OPTIONS = [
    "Revueltas",
    "Frijol con queso",
    "Chicharrón con queso",
    "Chicharrón con frijoles",
  ];
  const BEBIDA_OPTIONS = ["Gaseosa", "Café"];

  /* -----------------------------------------------------------
     0. ESQUINAS ORNAMENTADAS — se agregan automáticamente a
        cualquier elemento con la clase "ornate-card"
  ----------------------------------------------------------- */
  document.querySelectorAll(".ornate-card").forEach((card) => {
    ["corner-tl", "corner-tr", "corner-bl", "corner-br"].forEach((pos) => {
      const span = document.createElement("span");
      span.className = "corner " + pos;
      card.appendChild(span);
    });
  });

  /* -----------------------------------------------------------
     1. SOBRE DE ENTRADA → abre la invitación e inicia la música
  ----------------------------------------------------------- */
  const introScreen = document.getElementById("introScreen");
  const envelope = document.getElementById("envelope");
  const mainContent = document.getElementById("mainContent");
  const bgMusic = document.getElementById("bgMusic");
  let opened = false;

  function openInvitation() {
    if (opened) return;
    opened = true;

    envelope.classList.add("opened");

    if (bgMusic) {
      bgMusic.volume = 0.6;
      bgMusic.play().catch(() => {});
    }

    setTimeout(() => {
      introScreen.classList.add("hide");
      mainContent.classList.add("show");
      mainContent.setAttribute("aria-hidden", "false");
    }, 1500);
  }

  envelope.addEventListener("click", openInvitation);
  envelope.addEventListener("keypress", (e) => {
    if (e.key === "Enter" || e.key === " ") openInvitation();
  });

  /* -----------------------------------------------------------
     1.5 ANIMACIÓN SUAVE AL HACER SCROLL
  ----------------------------------------------------------- */
  const scrollTargets = document.querySelectorAll(
    ".message-card, .gallery-item, .section-title, .countdown, .event-card, .rsvp-copy, .btn-rsvp, .footer p"
  );
  scrollTargets.forEach((el) => el.classList.add("fade-in-scroll"));

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    scrollTargets.forEach((el) => revealObserver.observe(el));
  } else {
    scrollTargets.forEach((el) => el.classList.add("visible"));
  }

  /* -----------------------------------------------------------
     2. CONTADOR REGRESIVO
  ----------------------------------------------------------- */
  const targetDate = new Date(EVENT_DATE).getTime();
  const elDays = document.getElementById("cd-days");
  const elHours = document.getElementById("cd-hours");
  const elMinutes = document.getElementById("cd-minutes");
  const elSeconds = document.getElementById("cd-seconds");

  function pad(n) { return String(n).padStart(2, "0"); }

  function updateCountdown() {
    const now = Date.now();
    let diff = targetDate - now;

    if (diff <= 0) {
      elDays.textContent = "00";
      elHours.textContent = "00";
      elMinutes.textContent = "00";
      elSeconds.textContent = "00";
      return;
    }

    const days = Math.floor(diff / 86400000);
    diff -= days * 86400000;
    const hours = Math.floor(diff / 3600000);
    diff -= hours * 3600000;
    const minutes = Math.floor(diff / 60000);
    diff -= minutes * 60000;
    const seconds = Math.floor(diff / 1000);

    elDays.textContent = pad(days);
    elHours.textContent = pad(hours);
    elMinutes.textContent = pad(minutes);
    elSeconds.textContent = pad(seconds);
  }

  if (elDays) {
    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  /* -----------------------------------------------------------
     3. MODAL DE CONFIRMACIÓN
  ----------------------------------------------------------- */
  const modal = document.getElementById("rsvpModal");
  const openModalBtn = document.getElementById("openModalBtn");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const rsvpForm = document.getElementById("rsvpForm");
  const formError = document.getElementById("formError");
  const submitBtn = document.getElementById("submitBtn");

  function openModal() {
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    modal.scrollTop = 0;
    goToStep(1);
  }
  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  openModalBtn.addEventListener("click", openModal);
  closeModalBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
  });

  /* -----------------------------------------------------------
     3.5 WIZARD DE 2 PASOS
     Paso 1: apellido + cantidad + confirmación (si "no", se envía
             de una vez por WhatsApp y termina aquí).
     Paso 2: un invitado a la vez (nombre, pupusas, bebida) con
             navegación Atrás / Siguiente.
  ----------------------------------------------------------- */
  const formStep1 = document.getElementById("formStep1");
  const formStep2 = document.getElementById("formStep2");
  const step1Btn = document.getElementById("step1Btn");
  const stepDots = document.getElementById("stepDots");
  const guestsContainer = document.getElementById("guestsContainer");
  const personasInput = document.getElementById("personas");

  let totalGuests = 0;
  let currentGuestStep = 0;

  function goToStep(step) {
    formStep1.hidden = step !== 1;
    formStep2.hidden = step !== 2;
    formError.textContent = "";
    if (stepDots) {
      stepDots.querySelectorAll(".step-dot").forEach((dot) => {
        dot.classList.toggle("active", Number(dot.dataset.dot) === step);
      });
    }
    modal.querySelector(".modal-scroll").scrollTop = 0;
  }

  function pupusaSelectOptions(selected) {
    return PUPUSA_OPTIONS.map(
      (op) => `<option value="${op}"${op === selected ? " selected" : ""}>${op}</option>`
    ).join("");
  }
  function bebidaSelectOptions(selected) {
    return BEBIDA_OPTIONS.map(
      (op) => `<option value="${op}"${op === selected ? " selected" : ""}>${op}</option>`
    ).join("");
  }

  function renderGuestFields() {
    const count = Math.min(5, Math.max(1, parseInt(personasInput.value, 10) || 1));
    totalGuests = count;
    currentGuestStep = 0;

    let html = "";
    for (let i = 0; i < count; i++) {
      html += `
        <div class="guest-block" data-step="${i}">
          <p>Invitado ${i + 1}</p>
          <label class="field">
            <span>Nombre</span>
            <input type="text" class="guest-nombre" placeholder="Nombre del invitado" required>
          </label>
          <label class="field">
            <span>Pupusa 1</span>
            <select class="guest-pupusa1" required>
              <option value="" disabled selected>Elige una especialidad</option>
              ${pupusaSelectOptions("")}
            </select>
          </label>
          <div class="guest-pupusa2-wrap"></div>
          <label class="field">
            <span>Bebida</span>
            <select class="guest-bebida" required>
              <option value="" disabled selected>Elige una bebida</option>
              ${bebidaSelectOptions("")}
            </select>
          </label>
        </div>`;
    }

    html += `
      <div id="guestNav" class="guest-nav">
        <button type="button" id="guestBackBtn" class="btn-outline-gold">Atrás</button>
        <span id="guestStepLabel" class="guest-nav-label"></span>
        <button type="button" id="guestNextBtn" class="btn-next-gold">Siguiente</button>
      </div>`;

    guestsContainer.innerHTML = html;
    updateGuestStepVisibility();
  }

  function updateGuestStepVisibility() {
    const blocks = guestsContainer.querySelectorAll(".guest-block");
    blocks.forEach((block, i) => {
      block.style.display = i === currentGuestStep ? "" : "none";
    });

    const nextBtn = document.getElementById("guestNextBtn");
    const stepLabel = document.getElementById("guestStepLabel");
    const isLast = currentGuestStep === totalGuests - 1;

    if (stepLabel) stepLabel.textContent = "Invitado " + (currentGuestStep + 1) + " de " + totalGuests;
    if (nextBtn) nextBtn.style.display = isLast ? "none" : "";
    submitBtn.style.display = isLast ? "" : "none";
  }

  function validateGuestStep(block) {
    const nombre = block.querySelector(".guest-nombre").value.trim();
    const pupusa1 = block.querySelector(".guest-pupusa1").value;
    const pupusa2Select = block.querySelector(".guest-pupusa2");
    const pupusa2 = pupusa2Select ? pupusa2Select.value : "";
    const bebida = block.querySelector(".guest-bebida").value;
    if (!nombre || !pupusa1 || !pupusa2 || !bebida) {
      formError.textContent = "Completa el nombre, las 2 pupusas y la bebida antes de continuar.";
      return false;
    }
    formError.textContent = "";
    return true;
  }

  // Cuando eligen la Pupusa 1 de un invitado, aparece el selector de Pupusa 2
  guestsContainer.addEventListener("change", (e) => {
    if (!e.target.classList.contains("guest-pupusa1")) return;
    const block = e.target.closest(".guest-block");
    if (!block) return;
    const wrap = block.querySelector(".guest-pupusa2-wrap");
    if (!wrap) return;

    if (e.target.value) {
      wrap.innerHTML = `
        <label class="field">
          <span>Pupusa 2</span>
          <select class="guest-pupusa2" required>
            <option value="" disabled selected>Elige la 2ª especialidad</option>
            ${pupusaSelectOptions("")}
          </select>
        </label>`;
    } else {
      wrap.innerHTML = "";
    }
  });

  guestsContainer.addEventListener("click", (e) => {
    if (e.target.id === "guestNextBtn") {
      const blocks = guestsContainer.querySelectorAll(".guest-block");
      if (!validateGuestStep(blocks[currentGuestStep])) return;
      if (currentGuestStep < totalGuests - 1) currentGuestStep++;
      updateGuestStepVisibility();
    } else if (e.target.id === "guestBackBtn") {
      if (currentGuestStep > 0) {
        currentGuestStep--;
        updateGuestStepVisibility();
      } else {
        goToStep(1);
      }
    }
  });

  // Botón "Siguiente" del paso 1
  step1Btn.addEventListener("click", () => {
    const nombre = document.getElementById("nombre").value.trim();
    const confirmacion = rsvpForm.querySelector('input[name="confirmacion"]:checked');

    if (!nombre) {
      formError.textContent = "Por favor escribe el apellido de tu familia.";
      return;
    }
    if (!confirmacion) {
      formError.textContent = "Por favor indica si asistirás o no.";
      return;
    }

    if (confirmacion.value === "no") {
      enviarConfirmacion(false);
      return;
    }

    renderGuestFields();
    goToStep(2);
  });

  /* -----------------------------------------------------------
     4. ENVÍO DEL FORMULARIO → mensaje de WhatsApp
  ----------------------------------------------------------- */
  function enviarConfirmacion(asistira) {
    const nombre = document.getElementById("nombre").value.trim();
    const personas = document.getElementById("personas").value;
    const activeBtn = asistira ? submitBtn : step1Btn;

    let mensaje =
      "Hola, somos la familia " + nombre + " y confirmamos nuestra asistencia al primer cumpleaños de Matthias:\n";

    if (asistira) {
      const guestBlocks = guestsContainer.querySelectorAll(".guest-block");

      if (guestBlocks.length === 0) {
        formError.textContent = "Por favor completa los datos de cada invitado.";
        return;
      }

      const guestLines = [];
      for (const block of guestBlocks) {
        const gNombre = block.querySelector(".guest-nombre").value.trim();
        const gPupusa1 = block.querySelector(".guest-pupusa1").value;
        const gPupusa2Select = block.querySelector(".guest-pupusa2");
        const gPupusa2 = gPupusa2Select ? gPupusa2Select.value : "";
        const gBebida = block.querySelector(".guest-bebida").value;

        if (!gNombre || !gPupusa1 || !gPupusa2 || !gBebida) {
          formError.textContent = "Por favor completa el nombre, las 2 pupusas y la bebida de cada invitado.";
          return;
        }

        guestLines.push(
          "- " + gNombre + ": " + gPupusa1 + " y " + gPupusa2 + " · Bebida: " + gBebida
        );
      }

      mensaje +=
        "Sí asistiré, con " + personas + " persona(s).\n" +
        "Pupusas y bebida por invitado (2 pupusas + 1 bebida c/u):\n" +
        guestLines.join("\n");
    } else {
      mensaje += "No podré asistir.";
    }

    activeBtn.classList.add("loading");
    activeBtn.disabled = true;

    const whatsappUrl =
      "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(mensaje);
    window.open(whatsappUrl, "_blank", "noopener");

    activeBtn.classList.remove("loading");
    activeBtn.disabled = false;
    closeModal();
    rsvpForm.reset();
    guestsContainer.innerHTML = "";
    goToStep(1);
    showSuccess();
  }

  rsvpForm.addEventListener("submit", function (e) {
    e.preventDefault();
    enviarConfirmacion(true);
  });

  /* -----------------------------------------------------------
     5. PANTALLA DE ÉXITO + CONFETI
  ----------------------------------------------------------- */
  const successOverlay = document.getElementById("successOverlay");
  const closeSuccessBtn = document.getElementById("closeSuccessBtn");
  const canvas = document.getElementById("confettiCanvas");
  const ctx = canvas.getContext("2d");
  let confettiPieces = [];
  let confettiAnimId = null;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);

  const CONFETTI_COLORS = ["#D9B44A", "#A8D8FF", "#CFEFFF", "#FFFFFF", "#E9CE8A"];

  function launchConfetti() {
    resizeCanvas();
    confettiPieces = [];
    const count = 90;
    for (let i = 0; i < count; i++) {
      confettiPieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.5,
        size: 4 + Math.random() * 5,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        speedY: 2 + Math.random() * 3,
        speedX: -1.5 + Math.random() * 3,
        rotation: Math.random() * 360,
        rotationSpeed: -6 + Math.random() * 12,
      });
    }

    let frames = 0;
    const maxFrames = 260;

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiPieces.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      });

      frames++;
      if (frames < maxFrames) {
        confettiAnimId = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    animate();
  }

  function showSuccess() {
    successOverlay.classList.add("open");
    successOverlay.setAttribute("aria-hidden", "false");
    launchConfetti();
  }

  function hideSuccess() {
    successOverlay.classList.remove("open");
    successOverlay.setAttribute("aria-hidden", "true");
    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  closeSuccessBtn.addEventListener("click", hideSuccess);
})();
