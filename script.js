const STORAGE_KEY = "my-todo-tasks-v1";
const taskInput = document.querySelector("#taskInput");
const addBtn = document.querySelector("#addBtn");
const taskList = document.querySelector("#taskList");
const emptyState = document.querySelector("#emptyState");
const searchInput = document.querySelector("#searchInput");
const filters = [...document.querySelectorAll(".filter")];

let tasks = [];
let currentFilter = "all";

try { tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
catch { tasks = []; }

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function addTask() {
  const text = taskInput.value.trim();
  if (!text) {
    taskInput.focus();
    return;
  }
  tasks.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), text, done: false, createdAt: Date.now() });
  taskInput.value = "";
  save();
  render();
  taskInput.focus();

  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Attività aggiunta 💜", { body: text, icon: "icon.svg" });
  }
}

function updateTask(id, changes) {
  tasks = tasks.map(task => task.id === id ? { ...task, ...changes } : task);
  save();
  render();
}

function render() {
  const query = searchInput.value.trim().toLowerCase();
  const visible = tasks.filter(task => {
    const matchesFilter = currentFilter === "all" || (currentFilter === "todo" && !task.done) || (currentFilter === "done" && task.done);
    return matchesFilter && task.text.toLowerCase().includes(query);
  });

  taskList.replaceChildren();
  visible.forEach(task => {
    const li = document.createElement("li");
    li.className = `task${task.done ? " done" : ""}`;

    const check = document.createElement("button");
    check.className = "check";
    check.type = "button";
    check.textContent = task.done ? "✓" : "";
    check.setAttribute("aria-label", task.done ? "Sposta tra le attività da fare" : "Segna come completata");
    check.addEventListener("click", () => updateTask(task.id, { done: !task.done }));

    const label = document.createElement("span");
    label.className = "task-text";
    label.textContent = task.text;

    const actions = document.createElement("div");
    actions.className = "actions";

    const edit = document.createElement("button");
    edit.className = "action";
    edit.type = "button";
    edit.textContent = "✎";
    edit.title = "Modifica";
    edit.setAttribute("aria-label", "Modifica attività");
    edit.addEventListener("click", () => {
      const updated = prompt("Modifica attività:", task.text);
      if (updated === null) return;
      if (!updated.trim()) return;
      updateTask(task.id, { text: updated.trim() });
    });

    const remove = document.createElement("button");
    remove.className = "action";
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Elimina";
    remove.setAttribute("aria-label", "Elimina attività");
    remove.addEventListener("click", () => {
      if (confirm("Vuoi eliminare questa attività?")) {
        tasks = tasks.filter(item => item.id !== task.id);
        save();
        render();
      }
    });

    actions.append(edit, remove);
    li.append(check, label, actions);
    taskList.append(li);
  });

  const done = tasks.filter(task => task.done).length;
  const todo = tasks.length - done;
  document.querySelector("#todoCount").textContent = todo;
  document.querySelector("#doneCount").textContent = done;
  document.querySelector("#totalCount").textContent = tasks.length;
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  document.querySelector("#progressLabel").textContent = `${percent}% completato`;
  document.querySelector("#progressBar").style.width = `${percent}%`;
  emptyState.hidden = visible.length > 0;
  if (!tasks.length) emptyState.textContent = "Non ci sono ancora attività. Aggiungine una qui sopra ✨";
  else if (!visible.length) emptyState.textContent = "Nessuna attività trovata.";
}

addBtn.addEventListener("click", addTask);
taskInput.addEventListener("keydown", event => { if (event.key === "Enter") addTask(); });
searchInput.addEventListener("input", render);
filters.forEach(button => button.addEventListener("click", () => {
  currentFilter = button.dataset.filter;
  filters.forEach(item => item.classList.toggle("active", item === button));
  render();
}));

document.querySelector("#notifyBtn").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    alert("Questo browser non supporta le notifiche.");
    return;
  }
  const permission = await Notification.requestPermission();
  alert(permission === "granted" ? "Notifiche attivate!" : "Le notifiche non sono state attivate.");
});

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(console.error));
}

render();
