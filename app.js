(() => {
  const STORAGE_KEY = "task_manager_tasks_v1";

  // Application state
  let tasks = loadTasks();
  let currentFilter = "all";
  let editingTaskId = null;

  // DOM elements
  const taskForm = document.getElementById("task-form");
  const taskInput = document.getElementById("task-input");
  const taskPriority = document.getElementById("task-priority");
  const formError = document.getElementById("form-error");
  const taskList = document.getElementById("task-list");
  const emptyState = document.getElementById("empty-state");
  const taskCount = document.getElementById("task-count");
  const clearCompletedBtn = document.getElementById("clear-completed");
  const filterButtons = document.querySelectorAll(".filter-btn");

  // Generate unique ID safely across all browser environments
  function generateId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  // Load tasks from localStorage
  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  // Persist tasks to localStorage
  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  function showError(message) {
    formError.textContent = message;
    formError.hidden = false;
  }

  function clearError() {
    formError.textContent = "";
    formError.hidden = true;
  }

  // CRUD operations
  function addTask(title, priority) {
    const trimmed = title.trim();
    if (!trimmed) {
      showError("Please enter a task description.");
      return;
    }

    clearError();
    tasks.unshift({
      id: generateId(),
      title: trimmed,
      priority,
      completed: false,
      createdAt: Date.now(),
    });

    saveTasks();
    taskInput.value = "";
    taskInput.focus();
    render();
  }

  function toggleTask(id) {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    render();
  }

  function deleteTask(id) {
    if (editingTaskId === id) {
      editingTaskId = null;
    }
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks();
    render();
  }

  function startEdit(id) {
    editingTaskId = id;
    render();
  }

  function saveEdit(id, newTitle) {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      return;
    }
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, title: trimmed } : task
    );
    editingTaskId = null;
    saveTasks();
    render();
  }

  function cancelEdit() {
    editingTaskId = null;
    render();
  }

  function clearCompleted() {
    tasks = tasks.filter((task) => !task.completed);
    saveTasks();
    render();
  }

  function getFilteredTasks() {
    if (currentFilter === "active") {
      return tasks.filter((t) => !t.completed);
    }
    if (currentFilter === "completed") {
      return tasks.filter((t) => t.completed);
    }
    return tasks;
  }

  // Render UI
  function render() {
    const filteredTasks = getFilteredTasks();
    taskList.innerHTML = "";

    if (filteredTasks.length === 0) {
      emptyState.hidden = false;
    } else {
      emptyState.hidden = true;
      filteredTasks.forEach((task) => {
        const li = createTaskElement(task);
        taskList.appendChild(li);
      });
    }

    const activeCount = tasks.filter((t) => !t.completed).length;
    const completedCount = tasks.length - activeCount;

    taskCount.textContent =
      activeCount === 1 ? "1 task remaining" : `${activeCount} tasks remaining`;
    clearCompletedBtn.hidden = completedCount === 0;
  }

  function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = `task-item${task.completed ? " completed" : ""}`;

    if (editingTaskId === task.id) {
      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "edit-input";
      editInput.value = task.title;
      editInput.maxLength = 120;
      editInput.setAttribute("aria-label", "Edit task title");

      editInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          saveEdit(task.id, editInput.value);
        } else if (e.key === "Escape") {
          cancelEdit();
        }
      });

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn btn-small btn-success";
      saveBtn.textContent = "Save";
      saveBtn.addEventListener("click", () => saveEdit(task.id, editInput.value));

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-small btn-secondary";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", cancelEdit);

      actions.append(saveBtn, cancelBtn);
      li.append(editInput, actions);

      // Focus input after attaching to DOM
      setTimeout(() => editInput.focus(), 0);
      return li;
    }

    // Left section: checkbox, title, priority badge
    const left = document.createElement("div");
    left.className = "task-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.title}" as complete`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const titleSpan = document.createElement("span");
    titleSpan.className = "task-title";
    titleSpan.textContent = task.title;

    const badge = document.createElement("span");
    badge.className = `priority-badge priority-${task.priority}`;
    badge.textContent = task.priority;

    left.append(checkbox, titleSpan, badge);

    // Right section: edit and delete buttons
    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-small btn-secondary";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEdit(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-small btn-danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    actions.append(editBtn, deleteBtn);
    li.append(left, actions);

    return li;
  }

  // Event listeners
  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    addTask(taskInput.value, taskPriority.value);
  });

  taskInput.addEventListener("input", () => {
    if (!formError.hidden) {
      clearError();
    }
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  clearCompletedBtn.addEventListener("click", clearCompleted);

  // Initial render
  render();
})();
