
// Get elements from HTML
const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");

const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const pendingTasks = document.getElementById("pendingTasks");
const overdueTasks = document.getElementById("overdueTasks");


// Store all tasks
let tasks = [];


// Add a new task
taskForm.addEventListener("submit", function(event) {

    // Prevent page refresh
    event.preventDefault();

    // Get values from form
    const title = document.getElementById("taskTitle").value;
    const description = document.getElementById("taskDescription").value;
    const date = document.getElementById("taskDate").value;
    const priority = document.getElementById("taskPriority").value;
    const category = document.getElementById("taskCategory").value;

    // Create task object
    const task = {
        id: Date.now(),
        title: title,
        description: description,
        date: date,
        priority: priority,
        category: category,
        completed: false
    };

    // Add task to array
    tasks.push(task);

    // Display tasks
    displayTasks();

    // Update statistics
    updateStatistics();

    // Clear form
    taskForm.reset();
});


// Display tasks
function displayTasks() {

    taskList.innerHTML = "";

    // If there are no tasks
    if (tasks.length === 0) {
        taskList.innerHTML = `
            <p class="no-task">No tasks added yet.</p>
        `;
        return;
    }

    // Display every task
    tasks.forEach(function(task) {

        const taskCard = document.createElement("div");

        taskCard.className = "task-card";

        taskCard.innerHTML = `
            <h3>${task.title}</h3>

            <p>${task.description}</p>

            <p><strong>Due Date:</strong> ${task.date}</p>

            <p><strong>Priority:</strong> ${task.priority}</p>

            <p><strong>Category:</strong> ${task.category}</p>

            <button onclick="completeTask(${task.id})">
                ${task.completed ? "Completed" : "Mark Complete"}
            </button>

            <button onclick="deleteTask(${task.id})">
                Delete
            </button>
        `;

        taskList.appendChild(taskCard);
    });
}


// Mark task as completed
function completeTask(id) {

    tasks.forEach(function(task) {

        if (task.id === id) {
            task.completed = !task.completed;
        }

    });

    displayTasks();
    updateStatistics();
}


// Delete task
function deleteTask(id) {

    tasks = tasks.filter(function(task) {
        return task.id !== id;
    });

    displayTasks();
    updateStatistics();
}


// Update statistics
function updateStatistics() {

    // Total tasks
    totalTasks.textContent = tasks.length;


    // Completed tasks
    const completed = tasks.filter(function(task) {
        return task.completed === true;
    });

    completedTasks.textContent = completed.length;


    // Pending tasks
    const pending = tasks.filter(function(task) {
        return task.completed === false;
    });

    pendingTasks.textContent = pending.length;


    // Overdue tasks
    const today = new Date().toISOString().split("T")[0];

    const overdue = tasks.filter(function(task) {
        return task.date < today && task.completed === false;
    });

    overdueTasks.textContent = overdue.length;
}
