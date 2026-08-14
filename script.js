/* harish.b — desktop session scripts */

(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var bubbleField = document.querySelector(".bubbles");
  var bubbleCount = prefersReducedMotion ? 0 : 12;

  /* ---------- floating bubbles ---------- */

  function makeBubble(size, left, duration, delay) {
    var bubble = document.createElement("span");
    bubble.className = "bubble";
    bubble.style.width = size + "px";
    bubble.style.height = size + "px";
    bubble.style.left = left + "%";
    bubble.style.animationDuration = duration + "s";
    bubble.style.animationDelay = delay + "s";
    bubbleField.appendChild(bubble);
    return bubble;
  }

  function spawnBubbleAt(x, y, size) {
    var bubble = document.createElement("span");
    bubble.className = "bubble bubble--burst";
    bubble.style.width = (size || 14 + Math.random() * 18) + "px";
    bubble.style.height = bubble.style.width;
    bubble.style.left = x + "px";
    bubble.style.top = y + "px";
    var angle = Math.random() * Math.PI * 2;
    var dist = 40 + Math.random() * 70;
    bubble.style.setProperty("--tx", Math.cos(angle) * dist + "px");
    bubble.style.setProperty("--ty", Math.sin(angle) * dist - 30 + "px");
    bubbleField.appendChild(bubble);
    setTimeout(function () { bubble.remove(); }, 850);
  }

  function burst(x, y, count) {
    for (var i = 0; i < count; i++) {
      setTimeout(function () {
        spawnBubbleAt(x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 10);
      }, i * 40);
    }
  }

  function popBubble(bubble) {
    if (bubble.classList.contains("bubble--pop") || bubble.classList.contains("bubble--burst")) return;
    var rect = bubble.getBoundingClientRect();
    bubble.style.animationDuration = "";
    bubble.style.animationDelay = "";
    bubble.style.animationName = "";
    bubble.classList.add("bubble--pop");
    setTimeout(function () {
      bubble.remove();
      burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 3);
    }, 380);
  }

  for (var i = 0; i < bubbleCount; i++) {
    makeBubble(24 + Math.random() * 84, Math.random() * 100, 14 + Math.random() * 22, -Math.random() * 24);
  }

  if (!prefersReducedMotion) {
    /* pop on click, spawn bursts on empty background */
    bubbleField.addEventListener("click", function (event) {
      if (event.target.classList.contains("bubble")) {
        popBubble(event.target);
      } else {
        burst(event.clientX, event.clientY, 5);
      }
    });

    /* gentle parallax with the cursor */
    var parallaxFrame = null;
    document.addEventListener("pointermove", function (event) {
      if (parallaxFrame) return;
      parallaxFrame = requestAnimationFrame(function () {
        var dx = (event.clientX / window.innerWidth - 0.5) * 14;
        var dy = (event.clientY / window.innerHeight - 0.5) * 10;
        bubbleField.style.transform = "translate3d(" + dx + "px, " + dy + "px, 0)";
        parallaxFrame = null;
      });
    });
  }

  /* playful avatar: click the portrait, pop the bubbles */
  var avatar = document.querySelector(".welcome__avatar");
  if (avatar && !prefersReducedMotion) {
    avatar.addEventListener("click", function (event) {
      var rect = avatar.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);
    });
  }

  /* ---------- web audio chimes ---------- */

  var audioCtx = null;

  function tone(freq, start, duration, type, gainValue) {
    if (!audioCtx) return;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    var t0 = audioCtx.currentTime + start;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue || 0.08, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  function chime(freqs, step) {
    freqs.forEach(function (f, i) {
      tone(f, i * (step || 0.14), 0.5, "sine", 0.07);
    });
  }

  /* ---------- login / boot ---------- */

  var login = document.getElementById("login");
  var loginBtn = document.getElementById("login-btn");

  if (login && loginBtn) {
    loginBtn.addEventListener("click", function () {
      if (!prefersReducedMotion) {
        try {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          chime([523.25, 659.25, 783.99], 0.15);
        } catch (e) { /* audio unavailable */ }
        login.classList.add("login--done");
        setTimeout(function () { login.remove(); }, 600);
      } else {
        login.remove();
      }
    });
  }

  /* ---------- desktop icon selection ---------- */

  var railIcons = document.querySelectorAll(".rail__icon");

  function clearSelection() {
    railIcons.forEach(function (icon) {
      icon.classList.remove("rail__icon--selected");
    });
  }

  railIcons.forEach(function (icon) {
    icon.addEventListener("click", function () {
      clearSelection();
      icon.classList.add("rail__icon--selected");
    });
  });

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".rail__icon")) clearSelection();
  });

  /* ---------- recycle bin easter egg ---------- */

  var recycle = document.getElementById("recycle");
  if (recycle) {
    recycle.addEventListener("click", function () {
      if (prefersReducedMotion) return;
      recycle.classList.remove("rail__icon--shake");
      void recycle.offsetWidth;
      recycle.classList.add("rail__icon--shake");
      if (audioCtx) tone(880, 0, 0.09, "square", 0.02);
      var rect = recycle.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 6);
      recycle.setAttribute("title", "Recycle Bin — empty");
    });
  }

  /* ---------- log off / shutdown ---------- */

  var confirmBox = document.getElementById("confirm");
  var shutdownScreen = document.getElementById("shutdown");
  var logoffBtn = document.getElementById("logoff-btn");
  var shutdownBtn = document.getElementById("shutdown-btn");
  var confirmYes = document.getElementById("confirm-yes");
  var confirmNo = document.getElementById("confirm-no");
  var rebootBtn = document.getElementById("reboot-btn");

  function openConfirm() {
    if (confirmBox) confirmBox.hidden = false;
  }

  function closeConfirm() {
    if (confirmBox) confirmBox.hidden = true;
  }

  if (shutdownBtn) {
    shutdownBtn.addEventListener("click", function () {
      closeStartMenu();
      openConfirm();
    });
  }

  if (logoffBtn) {
    logoffBtn.addEventListener("click", function () {
      window.location.reload();
    });
  }

  if (confirmYes) {
    confirmYes.addEventListener("click", function () {
      closeConfirm();
      if (shutdownScreen) shutdownScreen.hidden = false;
      if (audioCtx && !prefersReducedMotion) chime([523.25, 392.0, 329.63, 261.63], 0.22);
    });
  }

  if (confirmNo) {
    confirmNo.addEventListener("click", closeConfirm);
  }

  if (rebootBtn) {
    rebootBtn.addEventListener("click", function () {
      window.location.reload();
    });
  }

  /* ---------- XP start menu ---------- */

  var startButton = document.querySelector(".start");
  var startMenu = document.getElementById("startmenu");

  function closeStartMenu() {
    if (!startMenu.hidden) {
      startMenu.hidden = true;
      startButton.setAttribute("aria-expanded", "false");
    }
  }

  if (startButton && startMenu) {
    startButton.addEventListener("click", function (event) {
      event.stopPropagation();
      startMenu.hidden = !startMenu.hidden;
      startButton.setAttribute("aria-expanded", String(!startMenu.hidden));
    });

    document.addEventListener("click", function (event) {
      if (!startMenu.contains(event.target) && event.target !== startButton) {
        closeStartMenu();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeStartMenu();
    });

    startMenu.addEventListener("click", function () {
      closeStartMenu();
    });
  }

  /* ---------- scroll reveal ---------- */

  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    document.querySelectorAll(".reveal").forEach(function (el) {
      observer.observe(el);
    });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) {
      el.classList.add("in-view");
    });
  }

  /* ---------- system tray clock (IST) ---------- */

  var clock = document.getElementById("clock");

  function tick() {
    if (!clock) return;
    var now = new Date();
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).formatToParts(now);
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    clock.textContent = map.hour + ":" + map.minute + ":" + map.second + " IST";
  }

  tick();
  setInterval(tick, 1000);
})();
