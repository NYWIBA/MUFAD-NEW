
"use strict";

/* =====================================================
   MUFAD — SHARED ISLAMIC AUDIO PLAYER
   Qur'an | Adhan | Duas | Future Islamic Audio
   ===================================================== */

(function () {
  if (window.MUFADAudio) return;

  const audio = new Audio();
  audio.preload = "metadata";

  let currentTrack = {
    title: "MUFAD Audio Player",
    subtitle: "Your Islamic audio",
    category: "Qur'an"
  };

  let player;
  let titleElement;
  let subtitleElement;
  let playButton;
  let progressElement;
  let currentTimeElement;
  let durationElement;

  const listeners = new Set();

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60);

    return `${minutes}:${String(remaining).padStart(2, "0")}`;
  }

  function notify() {
    const state = {
      track: { ...currentTrack },
      playing: !audio.paused && !audio.ended,
      currentTime: audio.currentTime || 0,
      duration: audio.duration || 0
    };

    listeners.forEach(callback => callback(state));
    updateInterface();
  }

  function updateInterface() {
    if (!player) return;

    titleElement.textContent = currentTrack.title;
    subtitleElement.textContent =
      `${currentTrack.category} · ${currentTrack.subtitle}`;

    playButton.textContent =
      audio.paused ? "▶" : "Ⅱ";

    playButton.setAttribute(
      "aria-label",
      audio.paused ? "Resume audio" : "Pause audio"
    );

    const duration = audio.duration || 0;
    const current = audio.currentTime || 0;

    progressElement.max = duration || 100;
    progressElement.value = duration ? current : 0;

    currentTimeElement.textContent = formatTime(current);
    durationElement.textContent = formatTime(duration);
  }

  function mount() {
    if (player || !document.body) return;

    const style = document.createElement("style");

    style.textContent = `
      #mufadAudioPlayer {
        position: fixed;
        left: 12px;
        right: 12px;
        bottom: 12px;
        z-index: 99999;
        display: none;
        padding: 13px 15px;
        border-radius: 18px;
        background: #073F29;
        color: #fff;
        box-shadow: 0 8px 30px rgba(0,0,0,.25);
        font-family: inherit;
      }

      #mufadAudioPlayer.visible {
        display: block;
      }

      #mufadAudioPlayer .mufad-audio-top {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      #mufadAudioPlayer .mufad-audio-symbol {
        width: 42px;
        height: 42px;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        border-radius: 12px;
        background: rgba(255,255,255,.13);
        font-size: 21px;
      }

      #mufadAudioPlayer .mufad-audio-details {
        flex: 1;
        min-width: 0;
      }

      #mufadAudioPlayer .mufad-audio-title {
        display: block;
        font-size: 14px;
        font-weight: 700;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      #mufadAudioPlayer .mufad-audio-subtitle {
        display: block;
        margin-top: 3px;
        color: #C7DFD1;
        font-size: 11px;
      }

      #mufadAudioPlayer button {
        border: 0;
        cursor: pointer;
        color: #073F29;
        background: #fff;
        border-radius: 50%;
        width: 40px;
        height: 40px;
        font-size: 17px;
        font-weight: 700;
      }

      #mufadAudioPlayer .mufad-audio-progress {
        width: 100%;
        height: 4px;
        margin: 12px 0 5px;
        accent-color: #A9E4BD;
        cursor: pointer;
      }

      #mufadAudioPlayer .mufad-audio-times {
        display: flex;
        justify-content: space-between;
        color: #C7DFD1;
        font-size: 10px;
      }

      #mufadAudioPlayer .mufad-audio-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      #mufadAudioPlayer .mufad-audio-stop {
        width: 32px;
        height: 32px;
        color: #fff;
        background: rgba(255,255,255,.13);
        font-size: 13px;
      }

      body {
        padding-bottom: 100px;
      }
    `;

    document.head.appendChild(style);

    player = document.createElement("section");
    player.id = "mufadAudioPlayer";
    player.setAttribute("aria-label", "MUFAD audio player");

    player.innerHTML = `
      <div class="mufad-audio-top">
        <div class="mufad-audio-symbol">۞</div>

        <div class="mufad-audio-details">
          <span class="mufad-audio-title"></span>
          <span class="mufad-audio-subtitle"></span>
        </div>

        <div class="mufad-audio-actions">
          <button type="button" class="mufad-audio-stop"
            aria-label="Stop audio">■</button>

          <button type="button" class="mufad-audio-play"
            aria-label="Play audio">▶</button>
        </div>
      </div>

      <input class="mufad-audio-progress"
        type="range" min="0" max="100" value="0"
        aria-label="Audio progress">

      <div class="mufad-audio-times">
        <span class="mufad-audio-current">0:00</span>
        <span class="mufad-audio-duration">0:00</span>
      </div>
    `;

    document.body.appendChild(player);

    titleElement = player.querySelector(".mufad-audio-title");
    subtitleElement = player.querySelector(".mufad-audio-subtitle");
    playButton = player.querySelector(".mufad-audio-play");
    progressElement = player.querySelector(".mufad-audio-progress");
    currentTimeElement = player.querySelector(".mufad-audio-current");
    durationElement = player.querySelector(".mufad-audio-duration");

    playButton.addEventListener("click", () => {
      if (audio.paused) {
        resume();
      } else {
        pause();
      }
    });

    player.querySelector(".mufad-audio-stop")
      .addEventListener("click", stop);

    progressElement.addEventListener("input", () => {
      if (Number.isFinite(audio.duration)) {
        audio.currentTime = Number(progressElement.value);
      }
    });

    updateInterface();
  }

  function show() {
    mount();
    player?.classList.add("visible");
  }

  function play(track) {
    if (!track || !track.src) {
      console.error("MUFAD Audio: A valid audio source is required.");
      return Promise.reject(new Error("Missing audio source."));
    }

    mount();

    currentTrack = {
      title: track.title || "Islamic Audio",
      subtitle: track.subtitle || "",
      category: track.category || "Islamic Audio"
    };

    audio.src = track.src;
    show();
    notify();

    return audio.play().then(() => {
      notify();
    }).catch(error => {
      notify();
      throw error;
    });
  }

  function pause() {
    audio.pause();
    notify();
  }

  function resume() {
    if (!audio.src) return Promise.resolve();

    return audio.play().then(notify);
  }

  function stop() {
    audio.pause();
    audio.currentTime = 0;
    audio.removeAttribute("src");
    audio.load();

    player?.classList.remove("visible");
    notify();
  }

  audio.addEventListener("play", notify);
  audio.addEventListener("pause", notify);
  audio.addEventListener("timeupdate", notify);
  audio.addEventListener("loadedmetadata", notify);
  audio.addEventListener("ended", notify);
  audio.addEventListener("error", notify);

  window.MUFADAudio = {
    play,
    pause,
    resume,
    stop,
    show,
    getAudio: () => audio,
    getState: () => ({
      track: { ...currentTrack },
      playing: !audio.paused && !audio.ended,
      currentTime: audio.currentTime || 0,
      duration: audio.duration || 0
    }),
    subscribe(callback) {
      listeners.add(callback);
      return () => listeners.delete(callback);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
