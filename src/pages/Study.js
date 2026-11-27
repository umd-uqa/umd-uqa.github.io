function parseStudyVideoLink(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (!['http:', 'https:'].includes(url.protocol)) return null;

  const [, page, videoId] = url.pathname.split('/');
  let id;
  if (url.hostname === 'youtu.be') {
    id = page;
  } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(url.hostname)) {
    if (page === 'watch') id = url.searchParams.get('v');
    if (['shorts', 'live', 'embed'].includes(page)) id = videoId;
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;

  const time = url.searchParams.get('t') || url.searchParams.get('start') || '';
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(time);
  const start = match ? Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0) : 0;
  return { id, title: 'Temporary track', start: Number.isSafeInteger(start) ? start : 0 };
}

function studyTrackUrl({ id, start }) {
  return `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ''}`;
}

function playStudyChime(audio) {
  if (audio?.state !== 'running') return;

  [523.25, 659.25].forEach((frequency, index) => {
    const start = audio.currentTime + index * 0.18;
    const note = audio.createOscillator();
    const volume = audio.createGain();

    note.type = 'sine';
    note.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.08, start + 0.03);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
    note.connect(volume).connect(audio.destination);
    note.onended = () => {
      note.disconnect();
      volume.disconnect();
    };
    note.start(start);
    note.stop(start + 0.45);
  });
}

window.Study = function Study({ active }) {
  const { useEffect, useRef, useState } = React;
  const presets = [5, 8, 10, 15];
  const tracks = [
    { id: 'qYcoJpqCha4', title: 'Aruarian Dance' },
    { id: '4VxdufqB9zg', title: 'Something in the Way' },
    { id: 'I140iNpx1xM', title: 'Lofi HipHop Mix' },
    { id: 'J65cbfDI8yQ', title: 'Ghat of Dreams' }
  ];

  const [duration, setDuration] = useState(10 * 60_000);
  const [remaining, setRemaining] = useState(10 * 60_000);
  const [deadline, setDeadline] = useState(null);
  const [timeDraft, setTimeDraft] = useState(null);
  const [timeError, setTimeError] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [temporaryTrack, setTemporaryTrack] = useState(null);
  const [linkError, setLinkError] = useState('');
  const [trackIndex, setTrackIndex] = useState(0);
  const [playSelectedTrack, setPlaySelectedTrack] = useState(false);
  const [videoHidden, setVideoHidden] = useState(true);
  const [stopMusicWithTimer, setStopMusicWithTimer] = useState(false);
  const [musicStopped, setMusicStopped] = useState(false);
  const audioRef = useRef(null);
  const temporaryIndex = tracks.length;
  if (temporaryTrack) tracks.push(temporaryTrack);

  function formatTime(milliseconds) {
    const seconds = Math.ceil(milliseconds / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  useEffect(() => () => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) audio.close().catch(() => {});
  }, []);

  useEffect(() => {
    if (deadline === null) return;

    const originalTitle = document.title;
    let finished = false;
    const updateCountdown = () => {
      if (finished) return;
      const timeLeft = Math.max(0, deadline - Date.now());
      setRemaining(timeLeft);
      if (timeLeft === 0) {
        finished = true;
        stopTimer();
        playStudyChime(audioRef.current);
      } else {
        const label = duration % 60_000 === 0 ? `${duration / 60_000} minute` : formatTime(duration);
        document.title = `${formatTime(timeLeft)} · ${label} timer`;
      }
    };

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 250);
    document.addEventListener('visibilitychange', updateCountdown);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', updateCountdown);
      document.title = originalTitle;
    };
  }, [deadline, duration, stopMusicWithTimer]);

  function stopTimer() {
    setDeadline(null);
    if (deadline !== null && stopMusicWithTimer) setMusicStopped(true);
  }

  function resetTimer(milliseconds) {
    setDuration(milliseconds);
    stopTimer();
    setRemaining(milliseconds);
    setTimeError('');
  }

  function commitTime() {
    if (timeDraft === null) return;

    const match = /^(\d{1,3})(?::([0-5]?\d))?$/.exec(timeDraft.trim());
    const seconds = match ? Number(match[1]) * 60 + Number(match[2] || 0) : 0;
    setTimeDraft(null);
    if (seconds > 0) {
      resetTimer(seconds * 1000);
    } else {
      setTimeError('Enter a duration like 10:00 or 0:30.');
    }
  }

  function toggleTimer() {
    if (deadline !== null) {
      setRemaining(Math.max(0, deadline - Date.now()));
      stopTimer();
      return;
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      try {
        audioRef.current ??= new AudioContext();
        audioRef.current.resume().catch(() => {});
      } catch {
        // Keep the timer available if audio is unavailable.
      }
    }

    const timeLeft = remaining || duration;
    setRemaining(timeLeft);
    setDeadline(Date.now() + timeLeft);
  }

  function playVideoLink(event) {
    event.preventDefault();
    const video = parseStudyVideoLink(videoLink.trim());
    if (!video) {
      setLinkError('Enter a link to a YouTube video.');
      return;
    }

    setTemporaryTrack(video);
    selectTrack(temporaryIndex);
    setVideoLink('');
    setLinkError('');
  }

  function selectTrack(index) {
    setTrackIndex(index);
    setPlaySelectedTrack(true);
    setMusicStopped(false);
  }

  if (!active) return null;

  const track = tracks[trackIndex];
  const playerParams = new URLSearchParams();
  if (track.start) playerParams.set('start', track.start);
  if (playSelectedTrack) playerParams.set('autoplay', '1');

  const cardClass = 'rounded-2xl border border-[#3b4166] bg-[#0c0d23] p-5 sm:p-6';
  function buttonClass(selected = false) {
    const color = selected ? 'border-[#9296c8] bg-[#9296c8]/15 text-[#a8abdb]' : 'border-[#3b4166]';
    return `rounded-lg border px-4 py-2.5 text-sm hover:bg-[#9296c8]/25 ${color}`;
  }

  return (
    <section className="min-h-[65vh] bg-[#0f1128] px-4 pb-12 pt-24 sm:px-8 md:pt-32">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold text-white">Study</h1>
          <button type="button" onClick={() => {
            const music = document.getElementById('study-music-heading');
            music.focus({ preventScroll: true });
            music.scrollIntoView({ block: 'start' });
          }} className={buttonClass()}>
            Jump to study music <span aria-hidden="true">↓</span>
          </button>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <window.GatesPractice />
          <section aria-labelledby="study-timer-heading" className="rounded-2xl border border-[#3b4166] bg-[#0c0d23] p-4 text-center">
            <h2 id="study-timer-heading" className="text-base font-semibold">Study timer</h2>
            <input type="text" aria-label="Timer duration in minutes and seconds"
              aria-invalid={Boolean(timeError)} aria-describedby={timeError ? 'study-timer-status' : undefined}
              value={timeDraft ?? formatTime(remaining)} readOnly={deadline !== null} maxLength={6}
              onFocus={event => { if (deadline === null) event.currentTarget.select(); }}
              onChange={event => {
                setTimeDraft(event.target.value);
                setTimeError('');
              }}
              onBlur={commitTime}
              onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}
              className="my-2 w-full rounded-lg bg-transparent text-center text-4xl font-medium tabular-nums text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9296c8]" />
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-[#3b4166]" aria-hidden="true">
              <div className="h-full rounded-full bg-[#9296c8]" style={{ width: `${remaining / duration * 100}%` }} />
            </div>
            <div className="grid grid-cols-4 gap-1">
              {presets.map(preset => (
                <button key={preset} type="button" aria-pressed={duration === preset * 60_000}
                  className={`rounded-md border py-1.5 text-xs hover:bg-[#9296c8]/25 ${duration === preset * 60_000 ? 'border-[#9296c8] bg-[#9296c8]/15 text-[#a8abdb]' : 'border-[#3b4166]'}`}
                  onClick={() => resetTimer(preset * 60_000)}>
                  {preset} min
                </button>
              ))}
            </div>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" onClick={toggleTimer}
                className="min-w-[110px] rounded-lg bg-[#9296c8] px-4 py-2.5 text-sm font-semibold text-[#0f1128] hover:bg-[#a8abdb]">
                {deadline !== null ? 'Pause' : remaining > 0 && remaining < duration ? 'Resume' : 'Start'}
              </button>
              <button type="button" onClick={() => resetTimer(duration)} className={buttonClass()}>Reset</button>
            </div>
            <button type="button" aria-pressed={stopMusicWithTimer}
              className={`${buttonClass(stopMusicWithTimer)} mt-3 w-full`}
              onClick={() => setStopMusicWithTimer(enabled => !enabled)}>
              Stop music with timer <span aria-hidden="true">· {stopMusicWithTimer ? 'On' : 'Off'}</span>
            </button>
            <p id="study-timer-status" role="status" className="text-sm text-[#a8abdb] [&:not(:empty)]:mt-2">
              {timeError || (remaining === 0 ? 'Time is up.' : '')}
            </p>
          </section>
        </div>

        <section aria-labelledby="study-music-heading" className={`${cardClass} mt-5`}>
          <h2 id="study-music-heading" tabIndex={-1} className="scroll-mt-36 text-lg font-semibold">Study music</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {tracks.map(({ title }, index) => (
              <button key={title} type="button" aria-pressed={index === trackIndex} className={buttonClass(index === trackIndex)}
                onClick={() => selectTrack(index)}>
                {title}
              </button>
            ))}
          </div>
          <div className="my-3 flex flex-wrap items-center gap-3">
            <button type="button" aria-expanded={!videoHidden} aria-controls="study-video-player"
              className={buttonClass()} onClick={() => setVideoHidden(hidden => !hidden)}>
              {videoHidden ? 'Show video and controls' : 'Hide video'}
            </button>
            <a href={studyTrackUrl(track)} target="_blank" rel="noopener noreferrer" className="text-sm text-slate-300 underline hover:text-white">
              Open on YouTube
            </a>
          </div>
          <div id="study-video-player" hidden={videoHidden}>
            {musicStopped ? (
              <p className="text-sm text-slate-300">Music stopped. Select a track to play again.</p>
            ) : <iframe
              className="block aspect-video min-h-[200px] w-full max-w-2xl rounded-lg bg-black"
              src={`https://www.youtube-nocookie.com/embed/${track.id}${playerParams.size ? `?${playerParams}` : ''}`}
              title={`Study music: ${track.title}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />}
          </div>
          <form className="mt-4 border-t border-[#3b4166] pt-4" onSubmit={playVideoLink}>
            <label htmlFor="study-video-link" className="text-sm font-semibold">Play a YouTube link</label>
            <div className="mt-2 flex gap-2">
              <input id="study-video-link" type="url" required value={videoLink}
                placeholder="https://www.youtube.com/watch?v=…"
                aria-invalid={Boolean(linkError)} aria-describedby={linkError ? 'study-video-error' : undefined}
                onChange={event => {
                  setVideoLink(event.target.value);
                  setLinkError('');
                }}
                className="min-w-0 flex-1 rounded-lg border border-[#3b4166] bg-[#0f1128] px-3 text-sm" />
              <button className={buttonClass(true)} type="submit">Play</button>
            </div>
            {linkError && <p id="study-video-error" role="alert" className="mt-2 text-sm text-rose-300">{linkError}</p>}
            {temporaryTrack && (
              <button type="button" className="mt-3 text-sm text-slate-300 underline hover:text-white"
                onClick={() => {
                  setTemporaryTrack(null);
                  if (trackIndex === temporaryIndex) {
                    setTrackIndex(0);
                    setPlaySelectedTrack(false);
                  }
                }}>
                Remove temporary track
              </button>
            )}
          </form>
        </section>
      </div>
    </section>
  );
};
