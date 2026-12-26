/* Whimsy layer: purely decorative. The City works the same without it. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var toast = document.createElement('div');
  toast.id = 'whimsy-toast';
  toast.setAttribute('aria-hidden', 'true');
  document.body.appendChild(toast);
  var timer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  document.querySelectorAll('.floaters span').forEach(function (f) {
    f.addEventListener('click', function () { say(f.getAttribute('data-say') || ''); });
  });

  var bus = document.getElementById('danfo');
  if (bus) {
    bus.addEventListener('click', function () {
      bus.classList.add('honk');
      say('Pim pim! Conductor says: “Oya enter, one seat remain!” 🚌');
      setTimeout(function () { bus.classList.remove('honk'); }, 2500);
    });
  }

  // sparkle trail (mouse only, skipped for reduced motion / touch)
  if (reduce || window.matchMedia('(pointer: coarse)').matches) return;
  var last = 0, bits = ['✨', '💚', '⭐', '🌼'];
  document.addEventListener('pointermove', function (e) {
    var now = Date.now();
    if (now - last < 90) return;
    last = now;
    var s = document.createElement('div');
    s.className = 'spark';
    s.textContent = bits[Math.floor(Math.random() * bits.length)];
    s.style.left = e.clientX + 'px';
    s.style.top = e.clientY + 'px';
    document.body.appendChild(s);
    setTimeout(function () { s.remove(); }, 800);
  });
})();
