"use client";

import { useEffect, useRef, useState } from "react";
import { learningOverview, learningWords, readProgress, recordReview, saveProgress } from "./leitner";
import { animals, answerReward, buyFurniture, emptyRoom, readRoom, roomKey, waterPlant } from "./companions";
import { AnimalPicker, AnimalPicture, CoinCount, CompanionRoom } from "./companion-room";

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

const ids = words.map((_, id) => id);
const names = words.map(([word]) => word);
const wordIds = new Map(words.map(([word], id) => [word, id]));

function makeRounds(targets) {
  return targets.map((id) => ({
    id,
    options: shuffle([id, ...shuffle(ids.filter((option) => option !== id)).slice(0, 2)]),
  }));
}

const companionMessages = {
  waiting: ["Jeg hepper på dig!", "Hvilket billede passer?", "Lyt godt efter.", "Du kan høre ordet igen."],
  correct: ["Flot klaret!", "Du fandt det!", "Godt lyttet!", "Sådan!"],
  incorrect: ["Godt forsøgt! Vi øver videre.", "Prøv at høre ordet igen.", "Vi øver ordet igen en anden gang.", "Du er godt på vej."],
};

function Icon({ name }) {
  const paths = {
    sound: "M3 9v6h4l5 4V5L7 9H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
    star: "m12 2 2.8 6.4 7 .7-5.3 4.7 1.6 6.9-6.1-3.6-6.1 3.6 1.6-6.9-5.3-4.7 7-.7L12 2Z",
    check: "m5 12 4 4L19 6",
    close: "m6 6 12 12M18 6 6 18",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    repeat: "M4 11a8 8 0 1 1 2 7m-2-7V5m0 6h6",
    back: "M19 12H5m6-6-6 6 6 6",
    book: "M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14",
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

function focusNextWord(button) {
  button?.focus({ preventScroll: true });
}

export default function Home() {
  const [mode, setMode] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [roomReady, setRoomReady] = useState(false);
  const [room, setRoom] = useState(emptyRoom);
  const [roundCoins, setRoundCoins] = useState(0);
  const roomRef = useRef(emptyRoom);
  const unsavedRoom = useRef(false);
  const [overview, setOverview] = useState(null);
  const [storageError, setStorageError] = useState(false);
  const unsavedProgress = useRef({});
  const [audioError, setAudioError] = useState(false);
  const audio = useRef(null);
  const feedbackAudio = useRef(null);
  const playback = useRef(0);
  const nextRound = useRef(null);
  const learningRun = useRef(null);

  useEffect(() => {
    function syncRoom(event) {
      if (event && event.key !== roomKey && event.key !== null) return;
      if (unsavedRoom.current) return;
      try {
        roomRef.current = readRoom(window.localStorage);
        setRoom(roomRef.current);
      } catch {
        setStorageError(true);
      }
    }
    syncRoom();
    setRoomReady(true);
    window.addEventListener("storage", syncRoom);
    return () => window.removeEventListener("storage", syncRoom);
  }, []);

  useEffect(() => {
    if (mode) return;
    function refresh() {
      const progress = Object.fromEntries(names.map((word) => [word, progressFor(word)]));
      setOverview(learningOverview(names, progress, Date.now()));
    }
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [mode]);

  useEffect(() => () => {
    clearTimeout(nextRound.current);
    window.speechSynthesis?.cancel();
  }, []);

  function speak(id) {
    const request = ++playback.current;
    setAudioError(false);
    window.speechSynthesis?.cancel();
    feedbackAudio.current.pause();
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

  function progressFor(word) {
    if (unsavedProgress.current[word]) return unsavedProgress.current[word];
    try {
      return readProgress(window.localStorage, word);
    } catch {
      setStorageError(true);
    }
  }

  function navigate(destination) {
    clearTimeout(nextRound.current);
    nextRound.current = null;
    ++playback.current;
    audio.current.pause();
    feedbackAudio.current.pause();
    window.speechSynthesis?.cancel();
    setMode(destination);
  }

  function goToMenu() {
    navigate(null);
  }

  function changeRoom(update) {
    function commit() {
      let updated;
      try {
        const current = unsavedRoom.current ? roomRef.current : readRoom(window.localStorage);
        updated = update(current);
        window.localStorage.setItem(roomKey, JSON.stringify({ ...updated, animalChosen: updated.animal !== null }));
        unsavedRoom.current = false;
      } catch {
        updated ??= update(roomRef.current);
        unsavedRoom.current = true;
        setStorageError(true);
      }
      roomRef.current = updated;
      setRoom(updated);
    }

    if (navigator.locks) {
      navigator.locks.request(roomKey, commit).catch(() => {
        setStorageError(true);
      });
    } else {
      commit();
    }
  }

  function selectAnimal(id) {
    changeRoom((current) => current.animal === null ? { ...current, animal: id } : current);
  }

  function start(selectedMode) {
    let targets = shuffle(ids);
    if (selectedMode === "learning") {
      const shuffledNames = targets.map((id) => words[id][0]);
      const progress = Object.fromEntries(shuffledNames.map((word) => [word, progressFor(word)]));
      const startedAt = Date.now();
      targets = learningWords(shuffledNames, progress, startedAt).map((word) => wordIds.get(word));
      learningRun.current = {
        id: window.crypto?.randomUUID?.() ?? `${startedAt}-${Math.random()}`,
        startedAt,
        total: targets.length,
      };
    }
    const fresh = makeRounds(targets);
    setMode(selectedMode);
    setRounds(fresh);
    setIndex(0);
    setAnswer(null);
    setScore(0);
    setRoundCoins(0);
    if (fresh.length) speak(fresh[0].id);
  }

  function choose(id) {
    if (!round || answered) return;
    const correct = id === round.id;
    setAnswer(id);
    if (correct) setScore(score + 1);

    if (mode === "learning") {
      const word = words[round.id][0];
      const progress = recordReview(progressFor(word), correct, Date.now(), learningRun.current);
      try {
        saveProgress(window.localStorage, word, progress);
        delete unsavedProgress.current[word];
      } catch {
        unsavedProgress.current[word] = progress;
        setStorageError(true);
      }
      const earned = answerReward(correct, index === rounds.length - 1);
      if (earned) {
        changeRoom((current) => ({ ...current, coins: current.coins + earned }));
        setRoundCoins((total) => total + earned);
      }
    }

    ++playback.current;
    audio.current.pause();
    window.speechSynthesis?.cancel();
    feedbackAudio.current.src = correct ? "/audio/correct.wav" : "/audio/incorrect.wav";
    feedbackAudio.current.play().catch(() => {
      // The visible feedback also works when sound is unavailable.
    });
    if (correct) nextRound.current = setTimeout(advance, 1250);
  }

  function advance() {
    nextRound.current = null;
    setIndex(index + 1);
    setAnswer(null);
    if (rounds[index + 1]) speak(rounds[index + 1].id);
  }

  const round = rounds[index];
  const practicing = Boolean(mode && mode !== "room" && round);
  const answered = answer !== null;
  const correct = answered && answer === round?.id;
  const incorrect = answered && !correct;
  const completed = index + Number(answered);
  const messages = companionMessages[answered ? (correct ? "correct" : "incorrect") : "waiting"];
  const animal = animals.find(({ id }) => id === room.animal);
  const choosingAnimal = roomReady && !animal;
  const modeName = { learning: "Læring", sandbox: "Sandkasse", room: "Mit rum" }[mode];

  return (
    <main className={practicing ? "shell practice-shell" : "shell"}>
      <header className="top">
        {mode && animal
          ? <button type="button" className="menu-back" onClick={goToMenu}><Icon name="back" /> Menu</button>
          : <div className="brand"><span className="brand-mark"><Icon name="star" /></span>Ordtræning</div>}
        <div className="balance"><CoinCount coins={roomReady ? room.coins : null} /></div>
      </header>

      <section className={`board${mode === "room" ? " room-board" : practicing ? " practice-board" : mode ? " finish" : ""}`} aria-label={choosingAnimal ? "Vælg en dyreven" : modeName ?? "Spilmenu"}>
        <audio ref={audio} preload="auto" />
        <audio ref={feedbackAudio} preload="auto" src="/audio/correct.wav" />
        {!roomReady ? null : choosingAnimal ? (
          <div className="companion-intro">
            <div className="prompt">
              <h1>Vælg en dyreven</h1>
              <p>Du vælger din dyreven én gang. Den hepper på dig, når du øver ord.</p>
            </div>
            <AnimalPicker onChoose={selectAnimal} />
          </div>
        ) : !mode ? (
          <>
            <div className="prompt"><h1>Vælg et spil</h1></div>
            <div className="mode-choices">
              <button type="button" className="mode-card color-1" onClick={() => start("learning")}>
                <span className="mode-icon"><Icon name="book" /></span>
                <strong>Læring</strong>
                <span>Øv nogle få ord. Dine svar afgør, hvornår ordene kommer igen.</span>
              </button>
              <button type="button" className="mode-card color-0" onClick={() => start("sandbox")}>
                <span className="mode-icon"><Icon name="star" /></span>
                <strong>Sandkasse</strong>
                <span>Leg med alle {words.length} ord. Dine svar gemmes ikke.</span>
              </button>
            </div>
            <button type="button" className="room-link" onClick={() => navigate("room")}>
              <AnimalPicture animal={animal} className="room-link-animal" />
              Mit rum
            </button>
          </>
        ) : mode === "room" ? (
          <CompanionRoom room={room} animal={animal}
            onBuy={(item) => changeRoom((current) => buyFurniture(current, item))}
            onWater={() => changeRoom(waterPlant)} />
        ) : !round ? (
          <div className="prompt">
            <span className="celebration"><Icon name="star" /></span>
            <h1>{rounds.length ? "Godt klaret!" : "Du er ajour!"}</h1>
            <p>{rounds.length ? `${score} af ${rounds.length} rigtige.` : "Der er ingen ord at øve lige nu."}</p>
            {mode === "sandbox" && (
              <button type="button" className="listen" onClick={() => start("sandbox")}>
                <Icon name="repeat" /> Spil igen
              </button>
            )}
            {mode === "learning" && (
              <>
                {rounds.length > 0 && <p>Du fik <CoinCount coins={roundCoins} /> i denne runde.</p>}
                <div className="finish-actions">
                  <button type="button" className="listen" onClick={goToMenu}>Til menuen <Icon name="arrow" /></button>
                  <button type="button" className="menu-back" onClick={() => navigate("room")}>Mit rum</button>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="prompt">
              <div className="practice-controls">
                <div className="progress">
                  <progress aria-label="Ord besvaret" value={completed} max={rounds.length} />
                  <span aria-hidden="true">{completed} / {rounds.length}</span>
                </div>
                <button type="button" className="listen" disabled={correct} onClick={() => speak(round.id)}>
                  <Icon name="sound" /> Hør ordet
                </button>
              </div>
              <h1 key={round.id}>{words[round.id][0]}</h1>
              <p className={incorrect ? "answer-incorrect" : correct ? "answer-correct" : undefined} role="status">
                {answered ? (correct ? "Ja, rigtigt!" : "Det var forkert. Se billedet med fluebenet.") : "Tryk på det billede, der passer"}
              </p>
              {audioError && <p role="status">Lyden kunne ikke afspilles. Prøv igen.</p>}
            </div>

            <div className="choices" aria-label="Billeder">
              {round.options.map((id, position) => {
                const rightChoice = answered && id === round.id;
                const wrongChoice = incorrect && id === answer;
                const state = rightChoice ? "correct" : wrongChoice ? "incorrect" : answered ? "unchosen" : "";
                const label = rightChoice ? ", rigtigt svar" : wrongChoice ? ", dit svar var forkert" : "";
                return (
                  <button type="button" key={`${index}-${id}`}
                    className={`choice color-${position} ${state}`}
                    aria-label={words[id][0] + label}
                    disabled={answered}
                    onClick={() => choose(id)}>
                    <Picture id={id} />
                    {(rightChoice || wrongChoice) && (
                      <span className="answer-mark"><Icon name={rightChoice ? "check" : "close"} /></span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {animal && (mode === "learning" || (practicing && incorrect)) && (
          <div className="practice-footer">
            {mode === "learning" && (
              <div className="practice-companion">
                <AnimalPicture animal={animal} className="practice-animal" alt={animal.name} />
                <p>
                  {round ? messages[index % messages.length] : rounds.length ? "Tak for i dag!" : "Vi ses, når der er flere ord!"}
                  {correct && " +1 mønt"}
                </p>
              </div>
            )}
            {incorrect && round && (
              <button type="button" className="listen next-word" onClick={advance}
                ref={focusNextWord}>
                {completed === rounds.length ? "Se resultat" : "Næste ord"} <Icon name="arrow" />
              </button>
            )}
          </div>
        )}

        {mode !== "sandbox" && storageError && (
          <p className="storage-note" role="status">Fremskridt kunne ikke gemmes på denne enhed.</p>
        )}
      </section>
      {!mode && animal && overview && <LearningOverview overview={overview} />}
    </main>
  );
}

const runDate = new Intl.DateTimeFormat("da-DK", { dateStyle: "medium", timeStyle: "short" });

function LearningOverview({ overview }) {
  const { buckets, due, runs } = overview;
  return (
    <details className="learning-overview">
      <summary>
        <strong>Læringsoverblik</strong>
        <span>{due} ord klar til repetition · {runs.length} {runs.length === 1 ? "runde" : "runder"}</span>
      </summary>
      <div className="overview-content">
        <div>
          <h2>Ord i hver bunke</h2>
          <div className="buckets">
            {buckets.map((bucket) => (
              <details className="bucket" key={bucket.label}>
                <summary><strong>{bucket.label}</strong> <span>{bucket.words.length}</span></summary>
                {bucket.words.length ? (
                  <ul>{bucket.words.map((word) => <li key={word}>{word}</li>)}</ul>
                ) : <p>Bunken er tom.</p>}
              </details>
            ))}
          </div>
        </div>
        <div>
          <h2>Læringsrunder</h2>
          {runs.length ? (
            <ol className="run-list">
              {runs.map((run) => (
                <li key={run.id}>
                  <time dateTime={new Date(run.startedAt).toISOString()}>{runDate.format(run.startedAt)}</time>
                  <span>{run.correct} af {run.answered} rigtige</span>
                  <span>{run.answered === run.total ? "Gennemført" : `${run.answered} af ${run.total} besvaret`}</span>
                </li>
              ))}
            </ol>
          ) : <p>Her vises dine læringsrunder, når du har svaret på et ord.</p>}
        </div>
      </div>
    </details>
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
