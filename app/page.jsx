"use client";

import { useEffect, useRef, useState } from "react";

const words = [
  ["æble", "🍎"], ["kat", "🐈"], ["båd", "⛵"], ["bamse", "🧸"],
  ["banan", "🍌"], ["bold", "⚽"], ["bil", "🚗"], ["and", "🐤"],
  ["støvle", "🥾"], ["fisk", "🐟"],
  ["hund", "🐕"], ["gulerod", "🥕"], ["kanin", "🐇"], ["cykel", "🚲"],
  ["hus", "🏠"], ["jordbær", "🍓"], ["kop", "☕"], ["skildpadde", "🐢"],
  ["paraply", "☂️"], ["ost", "🧀"],
  ["elefant", "🐘"], ["giraf", "🦒"], ["løve", "🦁"], ["zebra", "🦓"],
  ["gris", "🐖"], ["blomst", "🌷"], ["træ", "🌳"], ["sol", "☀️"],
  ["sky", "☁️"], ["stjerne", "⭐"], ["stol", "🪑"], ["bord", "🪵"],
  ["seng", "🛏️"], ["lampe", "💡"], ["bog", "📕"], ["saks", "✂️"],
  ["blyant", "✏️"], ["tromme", "🥁"], ["guitar", "🎸"], ["vante", "🧤"],
  ["hue", "🧢"], ["sok", "🧦"], ["rygsæk", "🎒"], ["tandbørste", "🪥"],
  ["ske", "🥄"], ["tallerken", "🍽️"], ["appelsin", "🍊"], ["græskar", "🎃"],
  ["brød", "🍞"], ["drage", "🪁"],
];

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function makeRounds() {
  const ids = words.map((_, id) => id);
  return shuffle(ids).map((id) => ({
    id,
    options: shuffle([id, ...shuffle(ids.filter((option) => option !== id)).slice(0, 2)]),
  }));
}

function Icon({ name }) {
  const paths = {
    sound: "M3 9v6h4l5 4V5L7 9H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
    star: "m12 2 2.8 6.4 7 .7-5.3 4.7 1.6 6.9-6.1-3.6-6.1 3.6 1.6-6.9-5.3-4.7 7-.7L12 2Z",
    check: "m5 12 4 4L19 6",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    repeat: "M4 11a8 8 0 1 1 2 7m-2-7V5m0 6h6",
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

export default function Home() {
  const [rounds, setRounds] = useState([{ id: 0, options: [1, 0, 2] }]);
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [wrong, setWrong] = useState([]);
  const [correct, setCorrect] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const audio = useRef(null);
  const successAudio = useRef(null);
  const playback = useRef(0);
  const nextRound = useRef(null);

  useEffect(() => () => {
    clearTimeout(nextRound.current);
    window.speechSynthesis?.cancel();
  }, []);

  function speak(id) {
    const request = ++playback.current;
    setAudioError(false);
    window.speechSynthesis?.cancel();
    audio.current.src = `/audio/${id}.wav`;
    audio.current.play().catch(() => {
      if (request !== playback.current) return;
      const speech = window.speechSynthesis;
      if (!speech || !window.SpeechSynthesisUtterance) {
        setAudioError(true);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(words[id][0]);
      const voice = speech.getVoices().find((entry) => entry.lang.startsWith("da"));
      if (voice) utterance.voice = voice;
      utterance.lang = "da-DK";
      utterance.rate = 0.8;
      utterance.onerror = () => {
        if (request === playback.current) setAudioError(true);
      };
      speech.speak(utterance);
    });
  }

  function start() {
    const fresh = makeRounds();
    setRounds(fresh);
    setIndex(0);
    setWrong([]);
    setCorrect(false);
    setStarted(true);
    speak(fresh[0].id);
  }

  function choose(id) {
    if (!started || correct || wrong.includes(id)) return;
    if (id !== rounds[index].id) {
      setWrong([...wrong, id]);
      return;
    }
    setCorrect(true);
    ++playback.current;
    audio.current.pause();
    window.speechSynthesis?.cancel();
    successAudio.current.currentTime = 0;
    successAudio.current.play().catch(() => {
      // Keep advancing if the browser blocks the feedback sound.
    });
    nextRound.current = setTimeout(() => {
      setIndex(index + 1);
      setWrong([]);
      setCorrect(false);
      if (rounds[index + 1]) speak(rounds[index + 1].id);
    }, 850);
  }

  const round = rounds[index];
  const complete = started && !round;
  const completed = index + Number(correct);

  return (
    <main className="shell">
      <header className="top">
        <div className="brand"><span className="brand-mark"><Icon name="star" /></span>Ordtræning</div>
        <div className="progress">
          <progress aria-label="Ord klaret" value={completed} max={words.length} />
          <span aria-hidden="true">{completed} / {words.length}</span>
        </div>
      </header>

      <section className={`board${complete ? " finish" : ""}`} aria-label="Ordspil">
        <audio ref={audio} preload="auto" />
        <audio ref={successAudio} src="/audio/correct.wav" preload="auto" />
        {complete ? (
          <div className="prompt">
            <span className="celebration"><Icon name="star" /></span>
            <h1>Godt klaret!</h1>
            <p>Du fandt alle {words.length} ord.</p>
            <button type="button" className="listen" onClick={start}>
              <Icon name="repeat" /> Spil igen
            </button>
          </div>
        ) : (
          <>
            <div className="prompt">
              <button type="button" className="listen" disabled={correct}
                onClick={started ? () => speak(round.id) : start}>
                <Icon name={started ? "sound" : "arrow"} />
                {started ? "Hør ordet" : "Start spillet"}
              </button>
              <h1 key={round.id}>{words[round.id][0]}</h1>
              <p role="status">{audioError ? "Lyden kunne ikke afspilles. Prøv igen." : correct ? "Ja, rigtigt!" : wrong.length ? "Prøv igen!" : "Tryk på det billede, der passer"}</p>
            </div>

            <div className="choices" aria-label="Billeder">
              {round.options.map((id, position) => (
                <button type="button" key={`${index}-${id}`}
                  className={`choice color-${position}${wrong.includes(id) ? " wrong" : ""}${correct && id === round.id ? " correct" : ""}`}
                  aria-label={words[id][0]}
                  disabled={!started || wrong.includes(id) || correct}
                  onClick={() => choose(id)}>
                  <Picture id={id} />
                  {correct && id === round.id && <span className="check"><Icon name="check" /></span>}
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function Picture({ id }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span className="picture-fallback" aria-hidden="true">{words[id][1]}</span>
  ) : (
    <img alt="" src={`/pictures/${id}.webp`} draggable="false" onError={() => setFailed(true)} />
  );
}
