
// @ts-nocheck

// =============================================
// TASKFLOW - KANBAN TASK MANAGER
// =============================================


// 1. SELECT HTML ELEMENTS

const addTaskBtn = document.getElementById("addTaskBtn");
const searchInput = document.getElementById("searchInput");
const priorityFilter = document.getElementById("priorityFilter");

const taskLists = {
    todo: document.getElementById("todoList"),
    progress: document.getElementById("progressList"),
    completed: document.getElementById("completedList")
};

const taskCounts = {
    todo: document.getElementById("todoCount"),
    progress: document.getElementById("progressCount"),
    completed: document.getElementById("completedCount")
};


// 2. TASK DATA AND STORAGE SETTINGS

const STORAGE_KEY = "taskflowTasks";
const BACKUP_KEY = "taskflowTasks_corrupt_backup";

const validStatuses = ["todo", "progress", "completed"];
const validPriorities = ["low", "medium", "high"];

let tasks = loadTasks();

let draggedTaskId = null;


// 3. GENERATE UNIQUE TASK ID

function createTaskId() {

    if (crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return "task-" + Date.now() + "-" +
        Math.random().toString(36).slice(2);

}

// 4. SAFELY LOAD TASKS

function loadTasks() {

    let savedData;

    try {

        savedData = localStorage.getItem(STORAGE_KEY);

        if (!savedData) return [];

        const parsedTasks = JSON.parse(savedData);

        if (!Array.isArray(parsedTasks)) {

            localStorage.setItem(BACKUP_KEY, savedData);
            return [];

        }

        const validTasks = parsedTasks.filter(task => {

            return (
                task &&
                typeof task === "object" &&
                typeof task.title === "string" &&
                task.title.trim() !== "" &&
                validStatuses.includes(task.status) &&
                validPriorities.includes(task.priority)
            );

        });

        if (validTasks.length !== parsedTasks.length) {

            localStorage.setItem(BACKUP_KEY, savedData);

        }

        return validTasks.map(task => ({

            id: typeof task.id === "string" && task.id
                ? task.id
                : createTaskId(),

            title: task.title.trim(),

            description:
                typeof task.description === "string"
                    ? task.description
                    : "",

            priority: task.priority,
            status: task.status,

            createdAt:
                typeof task.createdAt === "string"
                    ? task.createdAt
                    : new Date().toISOString()

        }));

    } catch (error) {

        console.error("TaskFlow loading error:", error);

        try {

            if (savedData) {
                localStorage.setItem(BACKUP_KEY, savedData);
            }

        } catch (backupError) {

            console.error("Backup failed:", backupError);

        }

        return [];

    }

}


// 5. SAVE TASKS TO LOCALSTORAGE

function saveTasks() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(tasks)
        );

        return true;

    } catch (error) {

        console.error("TaskFlow saving error:", error);

        alert(
            "Unable to save tasks. Browser storage may be unavailable."
        );

        return false;

    }

}

// 4. CREATE TASK MODAL

function createTaskModal() {

    const modal = document.createElement("div");

    modal.id = "taskModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <div class="modal-content">

            <h2 id="modalTitle">Create New Task</h2>

            <form id="taskForm">

                <label for="taskTitle">Task Title</label>

                <input
                    type="text"
                    id="taskTitle"
                    placeholder="Enter task title"
                    maxlength="100"
                    required
                >

                <label for="taskDescription">Description</label>

                <textarea
                    id="taskDescription"
                    placeholder="Describe your task..."
                    maxlength="500"
                ></textarea>

                <label for="taskPriority">Priority</label>

                <select id="taskPriority">
                    <option value="low">Low</option>
                    <option value="medium" selected>Medium</option>
                    <option value="high">High</option>
                </select>

                <label for="taskStatus">Status</label>

                <select id="taskStatus">
                    <option value="todo">To Do</option>
                    <option value="progress">In Progress</option>
                    <option value="completed">Completed</option>
                </select>

                <div class="modal-actions">

                    <button type="button" id="cancelBtn">
                        Cancel
                    </button>

                    <button type="submit" id="saveTaskBtn">
                        Save Task
                    </button>

                </div>

            </form>

        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("taskForm").addEventListener(
        "submit",
        handleTaskSubmit
    );

    document.getElementById("cancelBtn").addEventListener(
        "click",
        closeTaskModal
    );

    modal.addEventListener("click", function(event) {

        if (event.target === modal) {
            closeTaskModal();
        }

    });
}


// 5. OPEN TASK MODAL

function openTaskModal(task = null) {

    const modal = document.getElementById("taskModal");
    const form = document.getElementById("taskForm");

    form.reset();

    document.getElementById("modalTitle").textContent =
        task ? "Edit Task" : "Create New Task";

    document.getElementById("taskTitle").value =
        task ? task.title : "";

    document.getElementById("taskDescription").value =
        task ? task.description : "";

    document.getElementById("taskPriority").value =
        task ? task.priority : "medium";

    document.getElementById("taskStatus").value =
        task ? task.status : "todo";

    modal.dataset.editId = task ? task.id : "";

    modal.classList.add("active");

    document.getElementById("taskTitle").focus();

}


// 6. CLOSE TASK MODAL

function closeTaskModal() {

    document.getElementById("taskModal").classList.remove("active");

}


// 7. ADD OR UPDATE TASK

function handleTaskSubmit(event) {

    event.preventDefault();

    const modal = document.getElementById("taskModal");

    const editId = modal.dataset.editId;

    const title = document.getElementById("taskTitle").value.trim();

    const description = document.getElementById("taskDescription").value.trim();

    const priority = document.getElementById("taskPriority").value;

    const status = document.getElementById("taskStatus").value;

    if (!title) return;

    if (editId) {

        const task = tasks.find(item => item.id === editId);

        if (task) {

            task.title = title;
            task.description = description;
            task.priority = priority;
            task.status = status;

        }

    } else {

        const newTask = {

            id: createTaskId(),

            title: title,

            description: description,

            priority: priority,

            status: status,

            createdAt: new Date().toISOString()

        };

        tasks.push(newTask);

    }

    saveTasks();

    renderTasks();

    closeTaskModal();

}


// 8. ESCAPE HTML

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[character]);

}



            
// 9. RENDER TASKS

function renderTasks() {

    // Clear all columns
    Object.values(taskLists).forEach(list => {
        list.innerHTML = "";
    });

    // Get search and filter values
    const searchTerm = String(searchInput.value || "")
        .trim()
        .toLowerCase();

    const selectedPriority = priorityFilter.value;

    // Filter tasks using search and priority together
    const visibleTasks = tasks.filter(task => {

        const title = String(task.title || "").toLowerCase();

        const description = String(task.description || "")
            .toLowerCase();

        const matchesSearch =
            title.includes(searchTerm) ||
            description.includes(searchTerm);

        const matchesPriority =
            selectedPriority === "all" ||
            task.priority === selectedPriority;

        return matchesSearch && matchesPriority;

    });

    // Render visible task cards
    visibleTasks.forEach(task => {

        const taskCard = document.createElement("article");

        taskCard.className = "task-card";
        taskCard.draggable = true;
        taskCard.dataset.id = task.id;

        taskCard.innerHTML = `

            <div class="task-card-top">

                <span class="priority ${task.priority}">
                    ${escapeHTML(task.priority)}
                </span>

                <div class="task-actions">

                    <button
                        class="edit-btn"
                        data-id="${escapeHTML(task.id)}"
                    >
                        Edit
                    </button>

                    <button
                        class="delete-btn"
                        data-id="${escapeHTML(task.id)}"
                    >
                        Delete
                    </button>

                </div>

            </div>

            <h3>${escapeHTML(task.title)}</h3>

            <p>
                ${escapeHTML(
                    task.description || "No description provided."
                )}
            </p>

            <div class="status-control">

                <label for="status-${escapeHTML(task.id)}">
                    Move to:
                </label>

                <select
                    class="status-select"
                    id="status-${escapeHTML(task.id)}"
                    data-id="${escapeHTML(task.id)}"
                >

                    <option
                        value="todo"
                        ${task.status === "todo" ? "selected" : ""}
                    >
                        To Do
                    </option>

                    <option
                        value="progress"
                        ${task.status === "progress" ? "selected" : ""}
                    >
                        In Progress
                    </option>

                    <option
                        value="completed"
                        ${task.status === "completed" ? "selected" : ""}
                    >
                        Completed
                    </option>

                </select>

            </div>

        `;

        // Append card to correct column
        if (taskLists[task.status]) {
            taskLists[task.status].appendChild(taskCard);
        }

    });

    // Update filtered column counts
    Object.keys(taskCounts).forEach(status => {

        taskCounts[status].textContent = visibleTasks.filter(
            task => task.status === status
        ).length;

    });

    // Display meaningful empty states
    Object.entries(taskLists).forEach(([status, list]) => {

        if (list.children.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "empty-message";

            if (tasks.length === 0) {

                emptyMessage.textContent =
                    "No tasks yet. Add your first task!";

            } else if (visibleTasks.length === 0) {

                emptyMessage.textContent =
                    "No tasks match your search or filter.";

            } else {

                emptyMessage.textContent =
                    "No tasks in this column yet.";

            }

            list.appendChild(emptyMessage);

        }

    });

}



// 10. EDIT AND DELETE TASKS

document.addEventListener("click", function(event) {

    const editButton = event.target.closest(".edit-btn");

    const deleteButton = event.target.closest(".delete-btn");


    // EDIT TASK

    if (editButton) {

        const task = tasks.find(

            item => item.id === editButton.dataset.id

        );

        if (task) {

            openTaskModal(task);

        }

    }


    // DELETE TASK

    if (deleteButton) {

        const confirmed = confirm(
            "Are you sure you want to delete this task?"
        );

        if (confirmed) {

            tasks = tasks.filter(

                item => item.id !== deleteButton.dataset.id

            );

            saveTasks();

            renderTasks();

        }

    }

});


// 11. DRAG AND DROP

document.addEventListener("dragstart", function(event) {

    const card = event.target.closest(".task-card");

    if (!card) return;

    draggedTaskId = card.dataset.id;

    event.dataTransfer.setData(
        "text/plain",
        draggedTaskId
    );

    event.dataTransfer.effectAllowed = "move";

});


document.addEventListener("dragover", function(event) {

    const column = event.target.closest(".kanban-column");

    if (column) {

        event.preventDefault();

        event.dataTransfer.dropEffect = "move";

    }

});


document.addEventListener("drop", function(event) {

    const column = event.target.closest(".kanban-column");

    if (!column) return;

    event.preventDefault();

    const taskId =

        event.dataTransfer.getData("text/plain") ||

        draggedTaskId;

    const newStatus = column.dataset.status;

    const task = tasks.find(

        item => item.id === taskId

    );

    if (task && newStatus) {

        task.status = newStatus;

        saveTasks();

        renderTasks();

    }

    draggedTaskId = null;

});


// 12. SEARCH AND FILTER

searchInput.addEventListener("input", renderTasks);

priorityFilter.addEventListener("change", renderTasks);


// 13. ADD TASK BUTTON

addTaskBtn.addEventListener("click", function() {

    openTaskModal();

});


// 14. CLOSE MODAL WITH ESCAPE

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        closeTaskModal();

    }

});


// 15. MOBILE STATUS CONTROLS

document.addEventListener(
    "change",
    (/** @type {Event} */ event) => {

        const target = event.target;

        if (!(target instanceof HTMLSelectElement)) return;

        if (!target.matches(".status-select")) return;

        const taskId = target.dataset.id;

        const newStatus = target.value;

        const task = tasks.find(

            item => item.id === taskId

        );

        if (task) {

            task.status = newStatus;

            saveTasks();

            renderTasks();

        }

    }
);


// 16. INITIALIZE APPLICATION

createTaskModal();

renderTasks();

console.log(
    "TaskFlow Kanban Board initialized successfully!"
);
