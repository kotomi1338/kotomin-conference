// ことみんゲーム
// 上から4レーンで落ちてくる「こ」「と」「み」「ん」を4種類そろえてタップして、
// 30秒で「ことみん」を何回作れるかを競う。順番は自由。同じ文字を2回タップするとやり直し。
(function () {
  "use strict";

  // ---------- 設定 ----------
  var WORD = ["こ", "と", "み", "ん"];
  var GAME_TIME = 30;              // 秒
  var LANES = 4;
  var COLORS = ["#f26383", "#f9cf4a", "#b18cf2", "#6fd35a", "#4cc3e6"];
  var SPAWN_START = 700;           // 最初の出現間隔（ミリ秒）
  var SPAWN_END = 230;             // 最後の出現間隔（ミリ秒）
  var FALL_START = 3.4;            // 最初に画面の上から下まで落ちる秒数
  var FALL_END = 1.9;              // 最後に画面の上から下まで落ちる秒数
  var MISSING_CHAR_RATE = 0.5;     // まだそろっていない文字が出る確率（遊べなくならないように）
  var INTRO_GAP = 450;             // 最初の「こ・と・み・ん」が落ちてくる間隔（ミリ秒）
  var COUNTDOWN = [                // カウントダウンの表示と長さ（秒）。countdown.mp3（約3.6秒）に合わせている
    { text: "3", time: 0.9 },
    { text: "2", time: 0.9 },
    { text: "1", time: 0.9 },
    { text: "スタート！", time: 0.9 }
  ];
  var SHARE_URL = "https://kotomin-conference.kotomin-m.workers.dev/2026-happybirthday/game.html";
  var BEST_KEY = "kotomin-game-best-2026";
  var MUTE_KEY = "kotomin-game-muted";

  // ---------- 音 ----------
  // ふだんは Web Audio で鳴らす（タップ音を連続で重ねても遅れない）。
  // ファイルを直接開いたときなど Web Audio で読み込めない場合は <audio> で鳴らす。
  var Sound = (function () {
    var FILES = {
      countdown: "audio/countdown.mp3",
      bgm: "audio/bgm.m4a",
      tap1: "audio/tap1.mp3",
      tap2: "audio/tap2.mp3",
      miss: "audio/miss.mp3",
      goal: "audio/goal1.mp3"
    };
    var VOLUME = { bgm: 0.5 };
    var ctx = null;
    var master = null;
    var buffers = {};
    var raw = {};
    var els = {};
    var bgmNode = null;
    var bgmEl = null;
    var muted = false;
    var ready = null;

    try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) {}

    // ページを開いた時点で、ファイルの読み込みだけ先に始めておく
    Object.keys(FILES).forEach(function (name) {
      var el = new Audio(FILES[name]);
      el.preload = "auto";
      els[name] = el;
      raw[name] = fetch(FILES[name])
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .catch(function () { return null; });
    });

    // 最初のタップのときに呼ぶ（ブラウザは、人がタップする前に音を鳴らせない）
    function unlock() {
      if (ready) return ready;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = muted ? 0 : 1;
          master.connect(ctx.destination);
        } catch (e) { ctx = null; }
      }
      // iPhone で <audio> も鳴らせるように、タップの中で一度だけ無音で再生しておく
      Object.keys(els).forEach(function (name) {
        var el = els[name];
        el.muted = true;
        var p = el.play();
        if (p && p.then) p.then(function () { el.pause(); el.currentTime = 0; el.muted = false; }, function () { el.muted = false; });
      });
      ready = Promise.all(Object.keys(FILES).map(function (name) {
        return raw[name].then(function (buf) {
          if (!buf || !ctx) return;
          return ctx.decodeAudioData(buf).then(function (b) { buffers[name] = b; }, function () {});
        });
      }));
      return ready;
    }

    function play(name) {
      if (buffers[name] && ctx) {
        var src = ctx.createBufferSource();
        src.buffer = buffers[name];
        src.connect(master);
        src.start();
        return;
      }
      if (muted || !els[name]) return;
      var el = els[name].cloneNode();
      el.play().catch(function () {});
    }

    function startBgm() {
      stopBgm();
      if (buffers.bgm && ctx) {
        var gain = ctx.createGain();
        gain.gain.value = VOLUME.bgm;
        gain.connect(master);
        bgmNode = ctx.createBufferSource();
        bgmNode.buffer = buffers.bgm;
        bgmNode.loop = true;
        bgmNode.connect(gain);
        bgmNode.start();
        return;
      }
      bgmEl = els.bgm;
      bgmEl.loop = true;
      bgmEl.volume = VOLUME.bgm;
      bgmEl.muted = muted;
      bgmEl.currentTime = 0;
      bgmEl.play().catch(function () {});
    }

    function stopBgm() {
      if (bgmNode) { try { bgmNode.stop(); } catch (e) {} bgmNode = null; }
      if (bgmEl) { bgmEl.pause(); bgmEl = null; }
    }

    // 一時停止（「本当に戻りますか？」や別のタブに移ったとき）
    function pause() {
      if (ctx && ctx.state === "running") ctx.suspend();
      if (bgmEl) bgmEl.pause();
    }
    function resume() {
      if (ctx && ctx.state === "suspended") ctx.resume();
      if (bgmEl) bgmEl.play().catch(function () {});
    }

    function setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 1;
      if (bgmEl) bgmEl.muted = muted;
      try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
    }

    return {
      unlock: unlock,
      play: play,
      startBgm: startBgm,
      stopBgm: stopBgm,
      pause: pause,
      resume: resume,
      setMuted: setMuted,
      isMuted: function () { return muted; }
    };
  })();

  // ---------- 要素 ----------
  var $ = function (id) { return document.getElementById(id); };
  var field = $("field");
  var scoreEl = $("score");
  var timeEl = $("time");
  var timeBox = timeEl.parentElement;
  var timebar = $("timebar");
  var wordEl = $("word");
  var wordSlots = wordEl.querySelectorAll("li");
  var startEl = $("start");
  var countdownEl = $("countdown");
  var completeEl = $("complete");
  var confirmEl = $("confirm");
  var resultEl = $("result");
  var soundBtn = $("sound-btn");

  // ---------- 状態 ----------
  var state = "ready";  // "ready" | "countdown" | "playing" | "ended"
  var clock = 0;        // 今の状態になってからの経過秒（一時停止中は進まない）
  var paused = false;
  var lastFrame = null;
  var drops = [];
  var spawnWait = 0;
  var intro = [];       // 最初に順番どおり落とす文字
  var score = 0;
  var collected = {};   // 今そろっている文字 { "こ": true, ... }
  var countdownIndex = -1;

  function startCountdown() {
    clearTimeout(resultTimer);
    drops.forEach(function (d) { d.el.remove(); });
    drops = [];
    score = 0;
    collected = {};
    intro = WORD.slice();
    spawnWait = 0;
    clock = 0;
    countdownIndex = -1;
    state = "countdown";
    scoreEl.textContent = "0";
    timeEl.textContent = String(GAME_TIME);
    timeBox.classList.remove("is-hurry");
    timebar.style.transform = "scaleX(1)";
    renderWord();
    resultEl.hidden = true;
    Sound.play("countdown");
  }

  // ---------- メインループ ----------
  function frame(now) {
    var dt = lastFrame == null ? 0 : Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (!paused) {
      clock += dt;
      if (state === "countdown") updateCountdown();
      else if (state === "playing") updateGame(dt);
    }
    requestAnimationFrame(frame);
  }

  function updateCountdown() {
    var t = clock;
    var i = 0;
    while (i < COUNTDOWN.length && t >= COUNTDOWN[i].time) {
      t -= COUNTDOWN[i].time;
      i++;
    }
    if (i >= COUNTDOWN.length) {
      countdownEl.textContent = "";
      state = "playing";
      clock = 0;
      Sound.startBgm();
      return;
    }
    if (i !== countdownIndex) {
      countdownIndex = i;
      countdownEl.classList.toggle("is-start", i === COUNTDOWN.length - 1);
      countdownEl.innerHTML = "<span>" + COUNTDOWN[i].text + "</span>";
    }
  }

  function updateGame(dt) {
    var remain = Math.max(0, GAME_TIME - clock);
    var rate = Math.min(1, clock / GAME_TIME);   // 0 → 1 でだんだん難しくなる

    timeEl.textContent = String(Math.ceil(remain));
    timebar.style.transform = "scaleX(" + (remain / GAME_TIME) + ")";
    timeBox.classList.toggle("is-hurry", remain <= 5);

    // 出現
    spawnWait -= dt * 1000;
    if (spawnWait <= 0) {
      if (intro.length) {
        // 最初は必ず「こ」「と」「み」「ん」の順に、左のレーンから1つずつ
        spawn(0, intro.shift(), WORD.length - 1 - intro.length);
        spawnWait = intro.length ? INTRO_GAP : SPAWN_START;
      } else {
        spawn(rate);
        spawnWait = lerp(SPAWN_START, SPAWN_END, rate) * (0.8 + Math.random() * 0.4);
      }
    }

    // 落下
    var h = field.clientHeight;
    for (var i = drops.length - 1; i >= 0; i--) {
      var d = drops[i];
      if (d.done) continue;
      d.y += (h / d.fallTime) * dt;
      d.el.style.transform = "translate(" + d.x + "px," + d.y + "px)";
      if (d.y > h) {
        d.el.remove();
        drops.splice(i, 1);
      }
    }

    if (remain <= 0) endGame();
  }

  // ---------- 文字を出す ----------
  // rate: 難しさ（0〜1）。fixedChar / fixedLane を渡すと、その文字・レーンで出す（最初の4つ用）
  function spawn(rate, fixedChar, fixedLane) {
    var laneW = field.clientWidth / LANES;
    var size = Math.min(laneW * 0.78, 84);
    var lane = fixedLane;

    if (lane == null) {
      // 直前の文字がまだ上の方にいるレーンには出さない（重なり防止）
      var free = [];
      for (var l = 0; l < LANES; l++) {
        var busy = drops.some(function (d) { return d.lane === l && !d.done && d.y < size * 0.4; });
        if (!busy) free.push(l);
      }
      if (free.length === 0) return;
      lane = free[Math.floor(Math.random() * free.length)];
    }

    var ch = fixedChar;
    if (!ch) {
      var missing = WORD.filter(function (c) { return !collected[c]; });
      ch = missing.length && Math.random() < MISSING_CHAR_RATE
        ? missing[Math.floor(Math.random() * missing.length)]
        : WORD[Math.floor(Math.random() * WORD.length)];
    }
    var color = COLORS[Math.floor(Math.random() * COLORS.length)];

    var el = document.createElement("div");
    el.className = "drop";
    el.textContent = ch;
    el.style.width = el.style.height = size + "px";
    el.style.fontSize = size * 0.52 + "px";
    el.style.color = color;

    var d = {
      el: el,
      ch: ch,
      lane: lane,
      x: lane * laneW + (laneW - size) / 2,
      y: -size,
      // 最初の4つは同じ速さにして、順番どおりに落ちてくるようにする
      fallTime: fixedChar ? FALL_START : lerp(FALL_START, FALL_END, rate) * (0.9 + Math.random() * 0.2),
      done: false
    };
    el.style.transform = "translate(" + d.x + "px," + d.y + "px)";
    el.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      tap(d);
    });
    field.appendChild(el);
    drops.push(d);
  }

  // ---------- タップ ----------
  function tap(d) {
    if (state !== "playing" || paused || d.done) return;
    d.done = true;

    if (collected[d.ch]) {
      // そろう前に同じ文字を2回タップしたら、最初から作り直し
      d.el.classList.add("is-wrong");
      collected = {};
      Sound.play("miss");
      wordEl.classList.remove("is-miss");
      void wordEl.offsetWidth;
      wordEl.classList.add("is-miss");
    } else {
      d.el.classList.add("is-hit");
      collected[d.ch] = true;
      if (Object.keys(collected).length === WORD.length) {
        score++;
        collected = {};
        scoreEl.textContent = String(score);
        Sound.play("tap2");
        showComplete();
      } else {
        Sound.play("tap1");
      }
    }
    renderWord();

    setTimeout(function () {
      d.el.remove();
      var i = drops.indexOf(d);
      if (i >= 0) drops.splice(i, 1);
    }, 350);
  }

  function renderWord() {
    wordSlots.forEach(function (li, i) {
      li.classList.toggle("is-on", !!collected[WORD[i]]);
    });
  }

  function showComplete() {
    completeEl.classList.remove("is-show");
    void completeEl.offsetWidth;
    completeEl.classList.add("is-show");
  }

  // ---------- 終了 ----------
  function endGame() {
    state = "ended";
    timeEl.textContent = "0";
    timebar.style.transform = "scaleX(0)";
    timeBox.classList.remove("is-hurry");
    drops.forEach(function (d) { d.done = true; });
    Sound.stopBgm();
    Sound.play("goal");

    var best = readBest();
    var isNew = score > best;
    if (isNew) writeBest(score);

    $("result-score").textContent = String(score);
    var bestEl = $("result-best");
    bestEl.classList.toggle("is-new", isNew && score > 0);
    bestEl.textContent = isNew && score > 0
      ? "🎉 自己ベスト更新！"
      : "自己ベスト: " + Math.max(best, score) + "回";

    // URL とハッシュタグも本文に入れて、この並びのままポストされるようにする
    var text = "ことみんゲームで30秒間に「ことみん」を" + score + "回作りました！🎂\n\n"
      + SHARE_URL + " #ことみんカンファレンス #ことみんゲーム";
    $("share-btn").href = "https://x.com/intent/post?text=" + encodeURIComponent(text);

    resultTimer = setTimeout(showResult, 400);
  }

  // 結果: 作った数だけ、ことみんの顔を1つずつ素早く落としてから回数を出す
  var FACE_SRC = "../image/kotomin-color.png";
  var resultTimer = null;
  function showResult() {
    var box = resultEl.querySelector(".result");
    var faces = $("result-faces");
    box.classList.remove("is-done");
    faces.innerHTML = "";
    faces.style.setProperty("--face", faceSize(score) + "px");
    resultEl.hidden = false;

    // 全部で2秒くらいに収まるように間隔を決める（1つあたり最大0.12秒）
    var interval = score ? Math.min(120, 2000 / score) : 0;
    var i = 0;
    (function next() {
      if (i >= score) {
        resultTimer = setTimeout(function () { box.classList.add("is-done"); }, score ? 380 : 0);
        return;
      }
      var img = document.createElement("img");
      img.src = FACE_SRC;
      img.alt = "";
      faces.appendChild(img);
      i++;
      resultTimer = setTimeout(next, interval);
    })();
  }

  function faceSize(n) {
    if (n <= 14) return 44;
    if (n <= 24) return 36;
    if (n <= 40) return 28;
    return 22;
  }

  // 自己ベストはこのブラウザだけに保存（保存できなくてもゲームは動く）
  function readBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function writeBest(n) {
    try { localStorage.setItem(BEST_KEY, String(n)); } catch (e) {}
  }

  // ---------- ボタン ----------
  var starting = false;
  startEl.addEventListener("click", function () {
    if (starting) return;
    starting = true;
    startEl.querySelector(".start__btn").textContent = "よみこみ中…";
    // 音の準備ができるまで待つ（最大1.5秒。間に合わなくても始める）
    Promise.race([
      Sound.unlock(),
      new Promise(function (r) { setTimeout(r, 1500); })
    ]).then(function () {
      startEl.hidden = true;
      startCountdown();
    });
  });

  $("back-btn").addEventListener("click", function () {
    if (state === "ready" || state === "ended") {
      location.href = "index.html";
      return;
    }
    setPaused(true);
    confirmEl.hidden = false;
    $("confirm-no").focus();
  });

  $("confirm-no").addEventListener("click", function () {
    confirmEl.hidden = true;
    setPaused(false);
  });

  $("retry-btn").addEventListener("click", startCountdown);

  function renderSoundBtn() {
    var m = Sound.isMuted();
    soundBtn.textContent = m ? "🔇" : "🔊";
    soundBtn.setAttribute("aria-pressed", String(!m));
    soundBtn.setAttribute("aria-label", m ? "音を出す" : "音を消す");
  }
  soundBtn.addEventListener("click", function () {
    Sound.setMuted(!Sound.isMuted());
    renderSoundBtn();
  });
  renderSoundBtn();

  function setPaused(value) {
    paused = value;
    if (value) Sound.pause();
    else Sound.resume();
  }

  // 別のタブに移ったら一時停止（戻ってきたら再開）
  document.addEventListener("visibilitychange", function () {
    if (!confirmEl.hidden || state === "ready") return;
    setPaused(document.hidden);
  });

  // ---------- 便利関数 ----------
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ---------- 開始 ----------
  requestAnimationFrame(frame);
})();
