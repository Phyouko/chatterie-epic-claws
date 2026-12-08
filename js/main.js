document.addEventListener("DOMContentLoaded", () => {
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.querySelector(".nav-links");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => navLinks.classList.remove("open"));
    });
  }

  // Bandeau « prochaine portée » : le texte est écrit à la publication, on rafraîchit seulement les places restantes.
  const banner = document.querySelector(".litter-banner[data-total]");
  const spots = banner && banner.querySelector(".lb-spots");
  if (spots) {
    fetch("/api/places")
      .then((res) => res.json())
      .then(({ count }) => {
        const total = Number(banner.dataset.total);
        const restantes = Math.max(0, total - Number(banner.dataset.prises || 0) - Number(count || 0));
        if (restantes === 0) spots.textContent = "liste complète, inscription en liste de réserve";
        else if (restantes === 1) spots.textContent = `plus qu'une place sur ${total}`;
        else spots.textContent = `plus que ${restantes} places sur ${total}`;
      })
      .catch(() => {});
  }

  // Galerie des fiches écrites à la publication (chatons et parents) : clic sur une miniature.
  document.querySelectorAll("[data-prerendered] .fiche-gallery, #fiche-parent .fiche-gallery").forEach((gallery) => {
    const main = gallery.querySelector(".fiche-gallery-main img");
    const thumbs = gallery.querySelectorAll(".fiche-thumb");
    if (!main) return;
    thumbs.forEach((thumb) => {
      thumb.addEventListener("click", () => {
        main.setAttribute("src", thumb.getAttribute("data-src"));
        thumbs.forEach((t) => t.classList.remove("active"));
        thumb.classList.add("active");
      });
    });
  });

  // Documents de santé : clic sur une miniature ou sur « Voir le document » = affichage en grand (sans JS, le lien ouvre l'image).
  const docLinks = document.querySelectorAll("a.doc-view[data-doc-title], a.doc-link[data-doc-title]");
  if (docLinks.length) {
    const box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.hidden = true;
    box.innerHTML = '<button type="button" class="lightbox-close" aria-label="Fermer">&times;</button><img alt=""><p class="lightbox-caption"></p>';
    document.body.appendChild(box);
    const boxImg = box.querySelector("img");
    const boxCaption = box.querySelector(".lightbox-caption");
    const closeBox = () => {
      box.hidden = true;
      boxImg.removeAttribute("src");
      document.body.classList.remove("lightbox-open");
    };
    docLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        // Les PDF s'ouvrent dans un nouvel onglet (comportement normal du lien) ; seules les images passent par la visionneuse.
        if (!/\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(link.getAttribute("href") || "")) return;
        event.preventDefault();
        const title = link.getAttribute("data-doc-title") || "";
        boxImg.setAttribute("src", link.getAttribute("href"));
        boxImg.setAttribute("alt", title);
        boxCaption.textContent = title;
        box.hidden = false;
        document.body.classList.add("lightbox-open");
        box.querySelector(".lightbox-close").focus();
      });
    });
    box.addEventListener("click", (event) => {
      if (event.target !== boxImg) closeBox();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !box.hidden) closeBox();
    });
  }

  document.querySelectorAll(".faq-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".faq-card");
      const isOpen = card.classList.contains("open");
      document.querySelectorAll(".faq-card.open").forEach((c) => {
        if (c !== card) {
          c.classList.remove("open");
          c.querySelector(".faq-toggle").setAttribute("aria-expanded", "false");
        }
      });
      card.classList.toggle("open", !isOpen);
      btn.setAttribute("aria-expanded", String(!isOpen));
    });
  });

  const contactForm = document.querySelector("#contact-form");
  if (contactForm) {
    const sujetSelect = contactForm.querySelector("#sujet");
    const messageField = contactForm.querySelector("#message");
    const params = new URLSearchParams(window.location.search);
    const sujet = params.get("sujet");
    const nomCible = params.get("nom");

    if (sujet && sujetSelect) {
      const option = Array.from(sujetSelect.options).find((o) => o.value === sujet);
      if (option) sujetSelect.value = sujet;
    }

    if (nomCible && messageField && !messageField.value) {
      if (sujet === "saillie") {
        messageField.value = `Bonjour, je suis intéressé(e) par une saillie avec ${nomCible}. Pourriez-vous me donner les disponibilités et modalités ? Merci.`;
      } else if (sujet === "adoption") {
        messageField.value = `Bonjour, je suis intéressé(e) par l'adoption de ${nomCible}. Est-il/elle toujours disponible ? Merci.`;
      }
    }
  }

  // Netlify retire data-netlify au déploiement : on cible donc le formulaire de contact par son id
  // et les autres formulaires par data-success (qui, lui, est conservé).
  document.querySelectorAll("#contact-form, form[data-success]").forEach((form) => {
    const submitBtn = form.querySelector("button[type=submit]");
    const idleLabel = submitBtn ? submitBtn.textContent : "";
    const successPage = form.dataset.success || "merci.html";

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const body = new URLSearchParams(new FormData(form)).toString();

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Envoi en cours…"; }

      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      })
        .then(() => { window.location.href = successPage; })
        .catch(() => {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = idleLabel; }
          alert("Une erreur est survenue lors de l'envoi. Vous pouvez réessayer ou nous appeler directement au +33 6 85 49 99 71.");
        });
    });
  });
});
