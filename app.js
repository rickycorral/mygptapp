const { useEffect, useMemo, useState } = React;

const priorityKeywords = {
  high: ["urgent", "asap", "today", "immediately", "right away"],
  medium: ["important", "priority", "must", "critical"],
  low: ["later", "someday", "whenever"],
};

const parseTasks = (transcript) =>
  transcript
    .split(/,| and /i)
    .map((task) => task.trim())
    .filter(Boolean);

const getPriorityScore = (task, index) => {
  const normalized = task.toLowerCase();
  let score = 0;

  priorityKeywords.high.forEach((keyword) => {
    if (normalized.includes(keyword)) score += 3;
  });

  priorityKeywords.medium.forEach((keyword) => {
    if (normalized.includes(keyword)) score += 2;
  });

  priorityKeywords.low.forEach((keyword) => {
    if (normalized.includes(keyword)) score -= 1;
  });

  score += Math.max(0, 2 - index * 0.5);

  return score;
};

const getPriorityLabel = (score) => {
  if (score >= 4) return { label: "High", className: "pill pill--high" };
  if (score >= 2) return { label: "Medium", className: "pill pill--medium" };
  return { label: "Low", className: "pill pill--low" };
};

const App = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("Ready to capture your tasks.");
  const [manualEntry, setManualEntry] = useState("");
  const [recognition, setRecognition] = useState(null);
  const [recognitionReady, setRecognitionReady] = useState(true);
  const [recognitionMessage, setRecognitionMessage] = useState("");

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setRecognitionReady(false);
      setRecognitionMessage("Speech recognition is not supported in this browser.");
      return;
    }

    if (!window.isSecureContext) {
      setRecognitionReady(false);
      setRecognitionMessage(
        "Speech recognition requires HTTPS. Use a secure origin to enable recording."
      );
      return;
    }

    const instance = new SpeechRecognition();
    instance.lang = "en-US";
    instance.interimResults = true;
    instance.continuous = false;

    instance.addEventListener("result", (event) => {
      const nextTranscript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(" ");
      setTranscript(nextTranscript);

      if (event.results[0].isFinal) {
        setStatus("Tasks captured. Review and refine below.");
      }
    });

    instance.addEventListener("end", () => {
      setIsRecording(false);
    });

    instance.addEventListener("error", (event) => {
      setIsRecording(false);
      const message = event.error === "not-allowed"
        ? "Microphone access denied. Allow access and try again."
        : "Something went wrong. Please try recording again.";
      setStatus(message);
    });

    setRecognition(instance);
  }, []);

  const tasks = useMemo(() => {
    const source = transcript || manualEntry;
    if (!source) return [];

    const parsed = parseTasks(source).map((task, index) => {
      const score = getPriorityScore(task, index);
      return { text: task, score, priority: getPriorityLabel(score) };
    });

    return parsed.sort((a, b) => b.score - a.score);
  }, [manualEntry, transcript]);

  const handleRecord = () => {
    if (!recognition) {
      setStatus("Speech recognition is not available.");
      return;
    }

    if (isRecording) {
      recognition.stop();
      return;
    }

    setStatus("Listening... Speak your tasks clearly.");
    setTranscript("");
    setIsRecording(true);
    recognition.start();
  };

  const handleClear = () => {
    setTranscript("");
    setManualEntry("");
    setStatus("List cleared. Ready for a new recording.");
  };

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="hero__eyebrow">Daily focus</p>
          <h1>Voice Task Prioritizer</h1>
          <p className="hero__subtitle">
            Capture tasks by voice or text, then get a ranked to-do list.
          </p>
        </div>
        <div className="hero__actions">
          <button
            className={
              isRecording ? "button button--recording" : "button button--primary"
            }
            type="button"
            onClick={handleRecord}
            disabled={!recognitionReady}
          >
            {isRecording ? "Stop recording" : "Start recording"}
          </button>
          <button className="button button--ghost" type="button" onClick={handleClear}>
            Clear list
          </button>
        </div>
      </header>

      <section className="grid">
        <div className="card card--status">
          <div>
            <h2>Recording status</h2>
            <p className="status">{status}</p>
            {!recognitionReady && (
              <p className="warning">{recognitionMessage}</p>
            )}
          </div>
          <div className="panel">
            <p className="panel__label">Transcript</p>
            <p className="panel__text">
              {transcript || "Your spoken tasks will appear here."}
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card__header">
            <div>
              <h2>Prioritized tasks</h2>
              <p className="muted">
                Say tasks separated by “and” or “comma”. You can also type a list
                below if recording is unavailable.
              </p>
            </div>
          </div>
          <div className="input">
            <label htmlFor="manualInput">Manual entry</label>
            <textarea
              id="manualInput"
              placeholder="Type tasks here..."
              value={manualEntry}
              onChange={(event) => setManualEntry(event.target.value)}
              rows="4"
            />
          </div>
          <ul className="task-list">
            {tasks.length === 0 ? (
              <li className="task-list__empty">No tasks yet. Add some above.</li>
            ) : (
              tasks.map((task, index) => (
                <li key={`${task.text}-${index}`} className="task">
                  <div>
                    <p className="task__title">{task.text}</p>
                    <p className="task__meta">
                      Ranked #{index + 1} · Score {task.score.toFixed(1)}
                    </p>
                  </div>
                  <span className={task.priority.className}>
                    {task.priority.label}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      <section className="card card--tips">
        <h2>Priority logic</h2>
        <ul>
          <li>Urgent keywords ("urgent", "asap", "today") score highest.</li>
          <li>Important keywords ("important", "priority", "must") boost score.</li>
          <li>Earlier tasks get a slight bonus so your first task stays near the top.</li>
        </ul>
      </section>
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
