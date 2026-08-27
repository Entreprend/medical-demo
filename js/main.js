/* =========================================================
   Centre Médical Voltaire — interactions
   ========================================================= */
(function () {
  'use strict';

  var CONTACT_PHONE = '+33 1 43 55 78 90';
  var WEBHOOK = 'https://automate607.app.n8n.cloud/webhook/centre-voltaire';

  /* ---- Année du footer ---- */
  var yearEl = document.getElementById('year');
  if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }

  /* ---- Menu mobile ---- */
  var navToggle = document.querySelector('.nav-toggle');
  var navLinks = document.getElementById('nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---- Ombre de la nav au scroll ---- */
  var nav = document.querySelector('.nav');
  if (nav) {
    var syncNav = function () {
      nav.classList.toggle('scrolled', window.scrollY > 8);
    };
    syncNav();
    window.addEventListener('scroll', syncNav, { passive: true });
  }

  /* ---- Parallax de l'image du hero ---- */
  var heroBg = document.querySelector('.hero-bg');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (heroBg && !reduceMotion) {
    window.addEventListener('scroll', function () {
      if (window.scrollY < window.innerHeight) {
        heroBg.style.transform = 'translateY(' + (window.scrollY * 0.35) + 'px)';
      }
    }, { passive: true });
  }

  /* ---- Révélation au scroll avec stagger ---- */
  document.querySelectorAll('[data-reveal-group]').forEach(function (group) {
    group.querySelectorAll('.reveal').forEach(function (item, i) {
      item.style.transitionDelay = (i * 90) + 'ms';
    });
  });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---- Barre RDV → pré-remplit le formulaire de contact ---- */
  var rdvBar = document.getElementById('rdv-bar');
  if (rdvBar) {
    rdvBar.addEventListener('submit', function (e) {
      e.preventDefault();
      var spec = document.getElementById('rdv-specialite').value;
      var med = document.getElementById('rdv-medecin').value;
      var date = document.getElementById('rdv-date').value;

      var cSpec = document.getElementById('c-specialite');
      var cMsg = document.getElementById('c-message');
      if (cSpec) {
        for (var i = 0; i < cSpec.options.length; i++) {
          if (cSpec.options[i].value === spec) { cSpec.selectedIndex = i; break; }
        }
      }
      if (cMsg) {
        cMsg.value = 'Demande de rendez-vous — ' + spec + ' avec ' + med +
          (date ? ' le ' + date : ' (date à convenir)') + '.';
      }
      var target = document.getElementById('contact');
      if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      setTimeout(function () {
        var nom = document.getElementById('c-nom');
        if (nom) { nom.focus(); }
      }, 600);
    });
  }

  /* ---- Formulaire de contact → webhook n8n ---- */
  var form = document.getElementById('contact-form');
  var status = document.getElementById('form-status');
  if (form && status) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        status.textContent = 'Merci de compléter les champs obligatoires (nom, email, message).';
        status.className = 'form-status err';
        form.reportValidity();
        return;
      }

      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      status.textContent = 'Envoi en cours…';
      status.className = 'form-status';

      var payload = {
        nom: form.nom.value.trim(),
        email: form.email.value.trim(),
        telephone: form.telephone.value.trim(),
        specialite: form.specialite.value,
        message: form.message.value.trim(),
        source: 'site-centre-voltaire',
        page: location.href,
        date: new Date().toISOString()
      };

      fetch(WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) {
          if (!r.ok) { throw new Error('HTTP ' + r.status); }
          status.textContent = 'Merci ! Votre message a bien été envoyé. Nous vous recontactons rapidement.';
          status.className = 'form-status ok';
          form.reset();
        })
        .catch(function () {
          status.textContent = 'Une erreur est survenue. Vous pouvez nous appeler au ' + CONTACT_PHONE + '.';
          status.className = 'form-status err';
        })
        .finally(function () { btn.disabled = false; });
    });
  }

  /* =========================================================
     CHATBOT
     ========================================================= */
  var chatToggle = document.getElementById('chat-toggle');
  var chatPanel = document.getElementById('chat-panel');
  var chatClose = document.getElementById('chat-close');
  var chatForm = document.getElementById('chat-form');
  var chatInput = document.getElementById('chat-input');
  var chatLog = document.getElementById('chat-log');

  var history = [];
  var GREETING = 'Bonjour ! Je suis l’assistant du Centre Médical Voltaire. Je peux vous renseigner sur les horaires, la prise de rendez-vous, nos spécialités ou l’accès au cabinet. Comment puis-je vous aider ?';

  function addMessage(role, text) {
    var el = document.createElement('div');
    el.className = 'chat-msg ' + role;
    el.textContent = text;
    chatLog.appendChild(el);
    chatLog.scrollTop = chatLog.scrollHeight;
    return el;
  }

  function addTyping() {
    var el = document.createElement('div');
    el.className = 'chat-msg assistant typing';
    el.innerHTML = '<span></span><span></span><span></span>';
    chatLog.appendChild(el);
    chatLog.scrollTop = chatLog.scrollHeight;
    return el;
  }

  function openChat() {
    chatPanel.classList.add('open');
    chatPanel.setAttribute('aria-hidden', 'false');
    chatToggle.setAttribute('aria-expanded', 'true');
    if (!chatLog.hasChildNodes()) { addMessage('assistant', GREETING); }
    setTimeout(function () { chatInput.focus(); }, 250);
  }

  function closeChat() {
    chatPanel.classList.remove('open');
    chatPanel.setAttribute('aria-hidden', 'true');
    chatToggle.setAttribute('aria-expanded', 'false');
    chatToggle.focus();
  }

  if (chatToggle && chatPanel) {
    chatToggle.addEventListener('click', function () {
      if (chatPanel.classList.contains('open')) { closeChat(); } else { openChat(); }
    });
  }
  if (chatClose) { chatClose.addEventListener('click', closeChat); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && chatPanel && chatPanel.classList.contains('open')) { closeChat(); }
  });

  if (chatForm) {
    chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = chatInput.value.trim();
      if (!text) { return; }

      addMessage('user', text);
      history.push({ role: 'user', content: text });
      chatInput.value = '';
      chatInput.disabled = true;

      var typing = addTyping();

      fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history })
      })
        .then(function (r) {
          return r.json().then(function (data) { return { ok: r.ok, data: data }; });
        })
        .then(function (res) {
          typing.remove();
          if (!res.ok || !res.data || !res.data.reply) {
            addMessage('assistant', (res.data && res.data.error) ||
              'Désolé, je ne parviens pas à répondre pour le moment. Vous pouvez appeler le ' + CONTACT_PHONE + '.');
            return;
          }
          addMessage('assistant', res.data.reply);
          history.push({ role: 'assistant', content: res.data.reply });
        })
        .catch(function () {
          typing.remove();
          addMessage('assistant', 'Problème de connexion. Réessayez ou appelez le ' + CONTACT_PHONE + '.');
        })
        .finally(function () {
          chatInput.disabled = false;
          chatInput.focus();
        });
    });
  }

  /* =========================================================
     TÉMOIGNAGES — ticker défilant
     ========================================================= */
  var temoignages = [
    {
      initiale: 'M', prenom: 'Marie L.', note: 5,
      texte: "Dr. Martin a pris le temps d'expliquer chaque étape de mon bilan cardiaque. Rassurante et très professionnelle."
    },
    {
      initiale: 'P', prenom: 'Pierre D.', note: 5,
      texte: "Notre fils est suivi par Dr. Dubois depuis sa naissance. Un pédiatre exceptionnel, toujours disponible et à l'écoute."
    },
    {
      initiale: 'S', prenom: 'Sophie R.', note: 5,
      texte: "Cabinet moderne, accueil chaleureux. Les délais de rendez-vous sont raisonnables et le personnel est très agréable."
    },
    {
      initiale: 'A', prenom: 'Ahmed K.', note: 4,
      texte: "Dr. Bernard m'a pris en charge pour un bilan complet. Très compétente et ses explications sont claires."
    },
    {
      initiale: 'C', prenom: 'Camille B.', note: 5,
      texte: "Je recommande vivement ce centre. Propre, moderne et les médecins sont vraiment à l'écoute des patients."
    }
  ];

  var tickerTrack = document.getElementById('ticker-track');
  if (tickerTrack) {
    var buildCard = function (t) {
      var card = document.createElement('article');
      card.className = 'tmoin';

      var stars = '';
      for (var s = 1; s <= 5; s++) {
        stars += s <= t.note ? '★' : '<span class="dim">★</span>';
      }

      card.innerHTML =
        '<div class="tmoin-head">' +
          '<span class="tmoin-ava" aria-hidden="true">' + t.initiale + '</span>' +
          '<div>' +
            '<p class="tmoin-name">' + t.prenom + '</p>' +
            '<p class="tmoin-stars" aria-label="Note : ' + t.note + ' sur 5">' + stars + '</p>' +
          '</div>' +
        '</div>' +
        '<p class="tmoin-text">' + t.texte + '</p>';
      return card;
    };

    // deux séries identiques pour un défilement en boucle (translateX -50%)
    for (var pass = 0; pass < 2; pass++) {
      temoignages.forEach(function (t) { tickerTrack.appendChild(buildCard(t)); });
    }
  }

  /* =========================================================
     FAQ — accordion
     ========================================================= */
  document.querySelectorAll('.faq-question').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.parentElement;
      var isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(function (i) {
        i.classList.remove('open');
        var q = i.querySelector('.faq-question');
        if (q) { q.setAttribute('aria-expanded', 'false'); }
      });
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
})();
