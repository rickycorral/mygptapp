const recordButton = document.getElementById("recordButton");
const clearButton = document.getElementById("clearButton");
const statusText = document.getElementById("status");
const transcriptText = document.getElementById("transcript");
const taskList = document.getElementById("taskList");

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

const priorityKeywords = {
  high: ["urgent", "asap", "today", "immediately", "right away"],
  medium: ["important", "priority", "must", "critical"],
  low: ["later", "someday", "whenever"],
};

const recognitionAvailable = Boolean(SpeechRecognition);
let recognition;
let isRecording = false;

if (recognitionAvailable) {
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = false;
}

const updateStatus = (message) => {
  statusText.textContent = message;
};

const updateTranscript = (message) => {
  transcriptText.textContent = message;
};

const setRecordingState = (recording) => {
  isRecording = recording;
  recordButton.dataset.recording = String(recording);
  recordButton.textContent = recording ? "Stop recording" : "Start recording";
};

const resetTaskList = () => {
  taskList.innerHTML = "";
  const emptyItem = document.createElement("li");
  emptyItem.className = "task-list__empty";
  emptyItem.textContent = "No tasks yet. Record a list to begin.";
  taskList.appendChild(emptyItem);
};

const getPriorityScore = (task, index) => {
  const normalized = task.toLowerCase();
  let score = 0;

  priorityKeywords.high.forEach((keyword) => {
    if (normalized.includes(keyword)) {
      score += 3;
    }
  });

  priorityKeywords.medium.forEach((keyword) => {
    if (normalized.includes(keyword)) {
      score += 2;
    }
  });

  priorityKeywords.low.forEach((keyword) => {
    if (normalized.includes(keyword)) {
      score -= 1;
    }
  });

  score += Math.max(0, 2 - index * 0.5);

  return score;
};

const getPriorityLabel = (score) => {
  if (score >= 4) {
    return { label: "High", className: "priority" };
  }
  if (score >= 2) {
    return { label: "Medium", className: "priority priority--medium" };
  }
  return { label: "Low", className: "priority priority--low" };
};

const parseTasks = (transcript) => {
  return transcript
    .split(/,| and /i)
    .map((task) => task.trim())
    .filter((task) => task.length > 0);
};

const renderTasks = (tasks) => {
  taskList.innerHTML = "";

  if (tasks.length === 0) {
    resetTaskList();
    return;
  }

  tasks.forEach((task, index) => {
    const li = document.createElement("li");
    li.className = "task";

    const details = document.createElement("div");
    details.className = "task__details";

    const title = document.createElement("div");
    title.className = "task__title";
    title.textContent = task.text;

    const meta = document.createElement("div");
    meta.className = "task__meta";
    meta.textContent = `Ranked #${index + 1} · Score ${task.score.toFixed(1)}`;

    details.appendChild(title);
    details.appendChild(meta);

    const priority = document.createElement("span");
    priority.className = task.priority.className;
    priority.textContent = task.priority.label;

    li.appendChild(details);
    li.appendChild(priority);

    taskList.appendChild(li);
  });
};

const processTranscript = (transcript) => {
  updateTranscript(transcript || "No speech detected yet.");

  if (!transcript) {
    resetTaskList();
    return;
  }

  const tasks = parseTasks(transcript).map((task, index) => {
    const score = getPriorityScore(task, index);
    return {
      text: task,
      score,
      priority: getPriorityLabel(score),
    };
  });

  const sortedTasks = tasks.sort((a, b) => b.score - a.score);
  renderTasks(sortedTasks);
};

const startRecording = () => {
  if (!recognitionAvailable) {
    updateStatus("Speech recognition is not supported in this browser.");
    return;
  }

  if (isRecording) {
    recognition.stop();
    return;
  }

  updateStatus("Listening... Speak your tasks clearly.");
  updateTranscript("Listening...");
  setRecordingState(true);
  recognition.start();
};

const stopRecording = () => {
  updateStatus("Processing your tasks...");
  setRecordingState(false);
};

if (recognitionAvailable) {
  recognition.addEventListener("result", (event) => {
    const transcript = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join(" ");
    updateTranscript(transcript);

    if (event.results[0].isFinal) {
      processTranscript(transcript);
      updateStatus("Tasks captured. You can edit and re-record anytime.");
    }
  });

  recognition.addEventListener("end", () => {
    if (isRecording) {
      stopRecording();
    }
  });

  recognition.addEventListener("error", () => {
    updateStatus("Something went wrong. Please try recording again.");
    setRecordingState(false);
  });
} else {
  updateStatus("Speech recognition is not available. Try Chrome or Edge.");
  recordButton.disabled = true;
}

recordButton.addEventListener("click", startRecording);
clearButton.addEventListener("click", () => {
  updateTranscript("Your spoken tasks will appear here.");
  resetTaskList();
  updateStatus("List cleared. Ready for a new recording.");
});

resetTaskList();
