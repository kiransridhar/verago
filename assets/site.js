// Verago learning site: 🔊 buttons play the word's clip (one at a time), and
// "Hide meanings" blurs the English column for self-testing; tap a blurred
// meaning to reveal it. The Print button on printable pages opens the
// browser's print window.
(function () {
  var current = null;
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.say');
    if (btn) {
      if (current) { current.audio.pause(); current.btn.classList.remove('playing'); }
      var audio = new Audio(btn.getAttribute('data-src'));
      current = { audio: audio, btn: btn };
      btn.classList.add('playing');
      audio.addEventListener('ended', function () { btn.classList.remove('playing'); });
      audio.play().catch(function () { btn.classList.remove('playing'); });
      return;
    }
    if (e.target.closest('.print-btn')) { window.print(); return; }
    // "Copy" on the greeting pages: puts the greeting on the clipboard so it
    // can be pasted into a message.
    var copy = e.target.closest('.copy-btn');
    if (copy) {
      var text = copy.getAttribute('data-copy');
      var label = copy.getAttribute('data-label') || copy.textContent;
      copy.setAttribute('data-label', label);
      var done = function (ok) {
        copy.textContent = ok ? 'Copied ✓' : 'Press and hold the words to copy';
        setTimeout(function () { copy.textContent = label; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else { done(false); }
      return;
    }
    var toggle = e.target.closest('.toggle-meanings');
    if (toggle) {
      var on = document.body.classList.toggle('hide-meanings');
      document.querySelectorAll('.toggle-meanings').forEach(function (t) {
        t.setAttribute('aria-pressed', on ? 'true' : 'false');
        t.textContent = on ? 'Show meanings' : 'Hide meanings to test yourself';
      });
      document.querySelectorAll('.mean.shown').forEach(function (m) { m.classList.remove('shown'); });
      return;
    }
    var mean = e.target.closest('.hide-meanings .mean');
    if (mean) mean.classList.add('shown');
  });
})();

// "Listen and tap" on the "for kids" pages: hear a word, tap its picture.
// Eight rounds, four pictures each; a wrong tap can be tried again, and the
// score counts the ones that were right first time.
(function () {
  var game = document.querySelector('.kid-game');
  if (!game) return;
  var words = JSON.parse(game.getAttribute('data-words'));
  var status = game.querySelector('.kg-status');
  var choices = game.querySelector('.kg-choices');
  var start = game.querySelector('.kg-start');
  var again = game.querySelector('.kg-again');
  var ROUNDS = 8;
  var queue, round, score, missed, answer, audio;
  if (words.length < 4) return;
  game.hidden = false;

  function shuffle(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function play() {
    if (audio) audio.pause();
    audio = new Audio(answer.src);
    audio.play().catch(function () {});
  }
  function next() {
    if (round === ROUNDS) {
      choices.textContent = '';
      status.textContent = 'You got ' + score + ' of ' + ROUNDS + ' right the first time!';
      start.textContent = '▶ Play again';
      start.hidden = false;
      again.hidden = true;
      return;
    }
    answer = queue[round];
    round++;
    missed = false;
    status.textContent = 'Word ' + round + ' of ' + ROUNDS + ': which picture is it?';
    var options = shuffle([answer].concat(shuffle(words.filter(function (w) { return w !== answer; })).slice(0, 3)));
    choices.textContent = '';
    options.forEach(function (w) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'kg-choice';
      var img = document.createElement('img');
      img.src = w.img; img.alt = w.meaning; img.width = 120; img.height = 120;
      b.appendChild(img);
      b.addEventListener('click', function () { pick(w, b); });
      choices.appendChild(b);
    });
    play();
  }
  function pick(w, b) {
    if (choices.classList.contains('done')) return;
    if (w !== answer) {
      missed = true;
      b.classList.add('wrong');
      b.disabled = true;
      status.textContent = 'Not that one. Listen again.';
      play();
      return;
    }
    if (!missed) score++;
    b.classList.add('right');
    choices.classList.add('done');
    status.textContent = 'Yes! ' + answer.word + ' (' + answer.script + ') is ' + answer.meaning.toLowerCase() + '.';
    setTimeout(function () { choices.classList.remove('done'); next(); }, 1800);
  }
  start.addEventListener('click', function () {
    queue = shuffle(words).slice(0, ROUNDS);
    round = 0; score = 0;
    start.hidden = true;
    again.hidden = false;
    next();
  });
  again.addEventListener('click', play);
})();
