const SUPABASE_URL = "https://xglckjtpmiivholudqon.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_qOlnv1ODjoLYqM7EY2pu6Q_ZxlzdT8O";
const PRACTICE_SLUG = "first-string-demo";
const STORAGE_KEY = "migui:first-string-progress";

const fallbackNotes = [
  { position: 1, note_name: "Mi", octave: 4, frequency_hz: 329.63, string_number: 1, fret: 0, finger: 0, instruction: "Toca la primera cuerda al aire. No pongas ningún dedo.", finger_label: "Sin dedo · cuerda al aire" },
  { position: 2, note_name: "Fa", octave: 4, frequency_hz: 349.23, string_number: 1, fret: 1, finger: 1, instruction: "Presiona la primera cuerda en el traste 1 con el dedo índice.", finger_label: "Dedo 1 · índice" },
  { position: 3, note_name: "Sol", octave: 4, frequency_hz: 392, string_number: 1, fret: 3, finger: 3, instruction: "Presiona la primera cuerda en el traste 3 con el dedo anular.", finger_label: "Dedo 3 · anular" },
  { position: 4, note_name: "La", octave: 4, frequency_hz: 440, string_number: 1, fret: 5, finger: 4, instruction: "Presiona la primera cuerda en el traste 5 con el dedo meñique.", finger_label: "Dedo 4 · meñique" }
];

const $ = (id) => document.getElementById(id);
const noteName = $("noteName");
const instructionText = $("instructionText");
const announcement = $("announcement");
const progressBar = $("practiceProgress");
let notes = fallbackNotes;
let currentIndex = Math.min(loadSavedIndex(), fallbackNotes.length - 1);
let playing = false;
let playbackTimer = null;
let audioContext = null;
let cameraStream = null;

function loadSavedIndex() {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(saved) && saved >= 0 ? saved : 0;
  } catch {
    return 0;
  }
}

function currentNote() {
  return notes[currentIndex];
}

function currentCue(note) {
  return note.note_name + note.octave + ". " + note.instruction;
}

function announce(text) {
  announcement.textContent = "";
  window.setTimeout(() => { announcement.textContent = text; }, 30);
}

function announceCurrent() {
  const note = currentNote();
  const mode = $("announcementMode").value;
  if (mode === "status") announce("Nota " + (currentIndex + 1) + " de " + notes.length + ".");
  else if (mode === "brief") announce(note.note_name + note.octave + ", traste " + note.fret + ", " + note.finger_label + ".");
  else announce(currentCue(note));
}

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, String(currentIndex)); } catch { /* La práctica sigue disponible si el almacenamiento está bloqueado. */ }
}

function renderSequence() {
  const list = $("noteSequence");
  if (list.children.length !== notes.length) {
    list.replaceChildren();
    notes.forEach((note, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const number = document.createElement("span");
      const details = document.createElement("span");
      const name = document.createElement("strong");
      const fret = document.createElement("small");
      button.type = "button";
      button.className = "note-step";
      number.className = "note-index";
      details.append(name, fret);
      button.append(number, details);
      button.addEventListener("click", () => selectNote(index));
      item.append(button);
      list.append(item);
    });
  }
  notes.forEach((note, index) => {
    const button = list.children[index].querySelector("button");
    button.setAttribute("aria-label", "Ir a nota " + (index + 1) + ": " + note.note_name + note.octave + ", cuerda " + note.string_number + ", traste " + note.fret + ", " + note.finger_label);
    if (index === currentIndex) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
    button.querySelector(".note-index").textContent = String(index + 1);
    button.querySelector("strong").textContent = note.note_name + note.octave;
    button.querySelector("small").textContent = "Traste " + note.fret;
  });
}

function renderStaff() {
  const svg = $("staff");
  svg.replaceChildren();
  const ns = "http://www.w3.org/2000/svg";
  [57, 66, 75, 84, 93].forEach((y) => {
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", "16"); line.setAttribute("x2", "610");
    line.setAttribute("y1", String(y)); line.setAttribute("y2", String(y));
    line.setAttribute("class", "staff-lines"); svg.append(line);
  });
  const positions = { Mi: 93, Fa: 88.5, Sol: 84, La: 79.5 };
  notes.forEach((note, index) => {
    const x = 92 + index * 145;
    const y = positions[note.note_name] || 93;
    const group = document.createElementNS(ns, "g");
    const ellipse = document.createElementNS(ns, "ellipse");
    ellipse.setAttribute("cx", String(x)); ellipse.setAttribute("cy", String(y));
    ellipse.setAttribute("rx", "8"); ellipse.setAttribute("ry", "5.5");
    ellipse.setAttribute("transform", "rotate(-22 " + x + " " + y + ")");
    ellipse.setAttribute("class", "staff-note" + (index === currentIndex ? " active" : ""));
    const stem = document.createElementNS(ns, "line");
    stem.setAttribute("x1", String(x + 7)); stem.setAttribute("x2", String(x + 7));
    stem.setAttribute("y1", String(y)); stem.setAttribute("y2", String(y - 34));
    stem.setAttribute("class", "staff-stem");
    const label = document.createElementNS(ns, "text");
    label.setAttribute("x", String(x)); label.setAttribute("y", "119");
    label.setAttribute("text-anchor", "middle"); label.setAttribute("class", "staff-label");
    label.textContent = note.note_name;
    group.append(stem, ellipse, label); svg.append(group);
  });
  svg.setAttribute("aria-label", "Partitura simplificada. Nota actual: " + currentNote().note_name + currentNote().octave + ".");
}

function render() {
  const note = currentNote();
  noteName.textContent = note.note_name;
  $("noteOctave").textContent = note.octave;
  instructionText.textContent = note.instruction;
  $("fingerSymbol").textContent = note.finger === 0 ? "0" : String(note.finger);
  $("fingerText").textContent = note.finger_label;
  $("stepCounter").textContent = "Nota " + (currentIndex + 1) + " de " + notes.length;
  progressBar.setAttribute("aria-valuemax", String(notes.length));
  progressBar.setAttribute("aria-valuenow", String(currentIndex + 1));
  progressBar.firstElementChild.style.width = ((currentIndex + 1) / notes.length * 100) + "%";
  const markerX = note.fret === 0 ? 65 : 125 + (Math.min(note.fret, 6) - 1) * 101;
  const stringY = [55, 87, 119, 151, 183, 205][note.string_number - 1] || 55;
  $("fretMarker").setAttribute("cx", String(markerX));
  $("fretMarker").setAttribute("cy", String(stringY));
  $("fretFinger").setAttribute("x", String(markerX));
  $("fretFinger").setAttribute("y", String(stringY + 5));
  $("fretFinger").textContent = note.finger === 0 ? "0" : String(note.finger);
  $("fretboardDesc").textContent = "Nota " + note.note_name + note.octave + ", cuerda " + note.string_number + ", traste " + note.fret + ", " + note.finger_label + ".";
  renderSequence(); renderStaff(); updatePlayerButton(); updateTempo(); saveProgress();
}

function updateTempo() {
  $("tempoValue").textContent = String(Math.round(60 * Number($("speedSelect").value)));
}

function updatePlayerButton() {
  $("playIcon").textContent = playing ? "Ⅱ" : "▶";
  $("playText").textContent = playing ? "Pausar" : "Practicar";
  $("playPause").setAttribute("aria-label", playing ? "Pausar práctica" : "Reproducir práctica");
}

function selectNote(index) {
  stopPlayback();
  currentIndex = Math.max(0, Math.min(index, notes.length - 1));
  render(); announceCurrent();
  $("feedbackStatus").textContent = "Nota seleccionada. Puedes escuchar la instrucción o practicarla.";
}

function playTone(frequency) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    $("feedbackStatus").textContent = "Este navegador no puede reproducir tonos. Puedes seguir la guía escrita.";
    return;
  }
  if (!audioContext) audioContext = new AudioContextClass();
  if (audioContext.state === "suspended") audioContext.resume();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = "sine"; oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.16, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
  oscillator.connect(gain); gain.connect(audioContext.destination);
  oscillator.start(now); oscillator.stop(now + 0.5);
}

function playCurrentNote() {
  if (!playing) return;
  const note = currentNote();
  render(); playTone(Number(note.frequency_hz)); announceCurrent();
  $("feedbackStatus").textContent = "Escucha " + note.note_name + note.octave + ". " + note.instruction;
  const speed = Number($("speedSelect").value);
  playbackTimer = window.setTimeout(() => {
    if (currentIndex < notes.length - 1) { currentIndex += 1; playCurrentNote(); }
    else {
      playing = false; updatePlayerButton();
      $("feedbackStatus").textContent = "Terminaste la secuencia. Puedes repetirla o contarme cómo te fue.";
      announce("Práctica terminada. Puedes repetirla cuando quieras.");
    }
  }, 1000 / speed);
}

function stopPlayback() {
  if (playbackTimer !== null) window.clearTimeout(playbackTimer);
  playbackTimer = null; playing = false; updatePlayerButton();
}

function togglePlayback() {
  if (playing) { stopPlayback(); $("feedbackStatus").textContent = "Práctica en pausa."; announce("Práctica en pausa."); return; }
  playing = true; updatePlayerButton(); playCurrentNote();
}

function speakInstruction() {
  const text = currentCue(currentNote());
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    $("feedbackStatus").textContent = text;
    announce(text);
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-MX"; utterance.rate = 0.88;
  window.speechSynthesis.speak(utterance);
  $("feedbackStatus").textContent = "Reproduciendo la instrucción de " + currentNote().note_name + currentNote().octave + ".";
}

async function loadPracticeFromSupabase() {
  const endpoint = SUPABASE_URL + "/rest/v1/practice_notes?select=position,note_name,octave,frequency_hz,string_number,fret,finger,instruction,finger_label&practice_slug=eq." + PRACTICE_SLUG + "&order=position.asc";
  try {
    const response = await fetch(endpoint, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } });
    if (!response.ok) throw new Error("No se pudo cargar el contenido.");
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) throw new Error("La práctica no está publicada.");
    notes = rows.map((row) => ({ ...row, octave: Number(row.octave), frequency_hz: Number(row.frequency_hz), string_number: Number(row.string_number), fret: Number(row.fret), finger: Number(row.finger) }));
    currentIndex = Math.min(loadSavedIndex(), notes.length - 1);
    $("connectionStatus").textContent = "Práctica cargada desde Supabase";
    $("connectionDot").classList.remove("offline");
    render();
  } catch (error) {
    $("connectionStatus").textContent = "Práctica de muestra disponible sin conexión";
    $("connectionDot").classList.add("offline");
    $("feedbackStatus").textContent = "No se pudo conectar con Supabase. Puedes continuar con la práctica de muestra guardada en la página.";
  }
}

function showFeedback(message) {
  const tip = $("feedbackTip"); tip.textContent = message; tip.hidden = false;
  $("feedbackStatus").textContent = message; announce(message);
}

$("playPause").addEventListener("click", togglePlayback);
$("repeatPractice").addEventListener("click", () => { stopPlayback(); currentIndex = 0; playing = true; updatePlayerButton(); playCurrentNote(); });
$("previousNote").addEventListener("click", () => selectNote(currentIndex - 1));
$("nextNote").addEventListener("click", () => selectNote(currentIndex + 1));
$("speedSelect").addEventListener("change", (event) => { updateTempo(); $("feedbackStatus").textContent = "Velocidad " + event.target.value + " veces."; });
$("speakInstruction").addEventListener("click", speakInstruction);
$("helpButton").addEventListener("click", speakInstruction);
$("gotIt").addEventListener("click", () => {
  if (playing) stopPlayback();
  if (currentIndex < notes.length - 1) {
    showFeedback("¡Qué bien! La demo no comprueba la digitación; usa esta guía para preparar la siguiente nota.");
    currentIndex += 1; render(); announceCurrent();
  } else showFeedback("¡Terminaste la secuencia! La práctica se guardó en este dispositivo.");
});
$("needHelp").addEventListener("click", () => {
  const note = currentNote();
  const hint = note.fret === 0 ? "Deja la cuerda " + note.string_number + " libre y tócala suavemente. No necesitas presionar ningún traste." : "Coloca la yema del dedo " + note.finger + " justo detrás del traste " + note.fret + " de la cuerda " + note.string_number + ". Presiona sin tocar las cuerdas vecinas.";
  showFeedback(hint);
});
$("materialInput").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const status = $("uploadStatus");
  status.textContent = file.name + " seleccionado (" + Math.max(1, Math.round(file.size / 1024)) + " KB). El archivo no se subió; el análisis de partituras aún no está disponible.";
  status.hidden = false; announce(status.textContent);
});

$("cameraToggle").addEventListener("click", async () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop()); cameraStream = null;
    $("cameraPreview").srcObject = null; $("cameraPreview").hidden = true;
    $("cameraToggle").textContent = "Activar cámara";
    $("cameraMessage").textContent = "Cámara apagada. Puedes seguir con las instrucciones.";
    announce("Cámara apagada."); return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    $("cameraMessage").textContent = "Este navegador no ofrece cámara aquí. Puedes continuar sin ella; la guía escrita sigue disponible.";
    announce($("cameraMessage").textContent); return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    $("cameraPreview").srcObject = cameraStream; $("cameraPreview").hidden = false;
    $("cameraToggle").textContent = "Apagar cámara";
    $("cameraMessage").textContent = "Cámara activa: vista previa local. La demo todavía no detecta posiciones ni guarda imágenes.";
    announce("Cámara activa. Vista previa local; la detección de dedos todavía no está implementada.");
  } catch {
    cameraStream = null;
    $("cameraMessage").textContent = "No se pudo activar la cámara. Revisa el permiso del navegador o continúa con la guía sin cámara.";
    announce($("cameraMessage").textContent);
  }
});

window.addEventListener("pagehide", () => {
  if (cameraStream) cameraStream.getTracks().forEach((track) => track.stop());
  cameraStream = null;
  $("cameraPreview").srcObject = null;
  $("cameraPreview").hidden = true;
  $("cameraToggle").textContent = "Activar cámara";
  if (window.speechSynthesis) window.speechSynthesis.cancel();
});

render();
loadPracticeFromSupabase();
