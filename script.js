/* =====================================================
   TASKFLOW 2.0
   Smart Student Productivity System
===================================================== */


/* =====================================================
   DOM ELEMENTS
===================================================== */

const API_URL = "http://localhost:3000/api/tasks";

const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");

const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const pendingTasks = document.getElementById("pendingTasks");
const studyHours = document.getElementById("studyHours");

const productivityScore =
    document.getElementById("productivityScore");

const scoreMessage =
    document.getElementById("scoreMessage");

const streakCount =
    document.getElementById("streakCount");

const userLevel =
    document.getElementById("userLevel");

const xpProgress =
    document.getElementById("xpProgress");

const xpText =
    document.getElementById("xpText");

const smartRecommendation =
    document.getElementById("smartRecommendation");

const todayTasks =
    document.getElementById("todayTasks");

const scheduleList =
    document.getElementById("scheduleList");

const friendList =
    document.getElementById("friendList");

const roomList =
    document.getElementById("roomList");

const groupList =
    document.getElementById("groupList");

const notification =
    document.getElementById("notification");

const notificationText =
    document.getElementById("notificationText");


/* =====================================================
   DATA
===================================================== */

let tasks =
    JSON.parse(localStorage.getItem("taskflow_tasks")) || [];

let friends =
    JSON.parse(localStorage.getItem("taskflow_friends")) || [];

let rooms =
    JSON.parse(localStorage.getItem("taskflow_rooms")) || [];

let groups =
    JSON.parse(localStorage.getItem("taskflow_groups")) || [];

let userData =
    JSON.parse(localStorage.getItem("taskflow_user")) || {

        xp: 0,
        streak: 0,
        studyMinutes: 0

    };


/* =====================================================
   SAVE DATA
===================================================== */

function saveData() {

    localStorage.setItem(
        "taskflow_tasks",
        JSON.stringify(tasks)
    );

    localStorage.setItem(
        "taskflow_friends",
        JSON.stringify(friends)
    );

    localStorage.setItem(
        "taskflow_rooms",
        JSON.stringify(rooms)
    );

    localStorage.setItem(
        "taskflow_groups",
        JSON.stringify(groups)
    );

    localStorage.setItem(
        "taskflow_user",
        JSON.stringify(userData)
    );
}


/* =====================================================
   NOTIFICATION
===================================================== */

function showNotification(message) {

    notificationText.textContent = message;

    notification.classList.add("show");

    setTimeout(() => {

        notification.classList.remove("show");

    }, 3000);
}


/* =====================================================
   TASK PRIORITY ENGINE
===================================================== */

function calculateSmartPriority(task) {

    let score = 0;

    /* Manual priority */

    if (task.priority === "High")
        score += 40;

    else if (task.priority === "Medium")
        score += 25;

    else
        score += 10;


    /* Difficulty */

    if (task.difficulty === "Hard")
        score += 25;

    else if (task.difficulty === "Medium")
        score += 15;

    else
        score += 5;


    /* Deadline */

    const today =
        new Date();

    const deadline =
        new Date(task.date);

    const difference =
        Math.ceil(
            (deadline - today) /
            (1000 * 60 * 60 * 24)
        );


    if (difference <= 0)
        score += 35;

    else if (difference <= 1)
        score += 30;

    else if (difference <= 3)
        score += 20;

    else if (difference <= 7)
        score += 10;


    return Math.min(score, 100);
}


/* =====================================================
   CREATE TASK
===================================================== */

taskForm.addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();


        const title =
            document.getElementById(
                "taskTitle"
            ).value.trim();


        const description =
            document.getElementById(
                "taskDescription"
            ).value.trim();


        const date =
            document.getElementById(
                "taskDate"
            ).value;


        const priority =
            document.getElementById(
                "taskPriority"
            ).value;


        const category =
            document.getElementById(
                "taskCategory"
            ).value;


        const difficulty =
            document.getElementById(
                "taskDifficulty"
            ).value;


        const duration =
            Number(
                document.getElementById(
                    "taskDuration"
                ).value
            );


        const friend =
            document.getElementById(
                "taskFriend"
            ).value;


        /* Get subtasks */

        const subtaskInputs =
            document.querySelectorAll(
                ".subtask"
            );


        const subtasks = [];


        subtaskInputs.forEach(
            function(input) {

                if (input.value.trim() !== "") {

                    subtasks.push({

                        title: input.value.trim(),

                        completed: false

                    });

                }

            }
        );


        const task = {

            id: Date.now(),

            title,

            description,

            date,

            priority,

            category,

            difficulty,

            duration,

            assignedTo: friend,

            subtasks,

            completed: false,

            createdAt:
                new Date().toISOString()

        };


        task.smartScore =
            calculateSmartPriority(task);


        // Save to the backend first. Update the UI only after a successful save.
        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(task)
            });

            const responseData = await response.json();

            if (!response.ok) {
                throw new Error(
                    responseData.message || "Failed to save task to backend"
                );
            }

            const savedTask = responseData;
            const existingIndex = tasks.findIndex(
                existingTask => String(existingTask.id) === String(savedTask.id)
            );

            if (existingIndex === -1) {
                tasks.push(savedTask);
            } else {
                tasks[existingIndex] = {
                    ...tasks[existingIndex],
                    ...savedTask
                };
            }

            saveData();
            displayTasks();
            updateStatistics();
            updateDashboard();
            generateSmartSchedule();
            generateRecommendation();
            taskForm.reset();

            showNotification("🚀 Smart task created and saved successfully!");
            console.log("Task saved in backend:", savedTask);
        } catch (error) {
            console.error("Backend error:", error);
            showNotification("⚠️ Task could not be saved to the database.");
        }

    }
);


/* =====================================================
   DISPLAY TASKS
===================================================== */

function displayTasks() {

    taskList.innerHTML = "";


    if (tasks.length === 0) {

        taskList.innerHTML =
            `<p class="no-task">
                No tasks added yet.
            </p>`;

        return;

    }


    const filter =
        document.getElementById(
            "taskFilter"
        ).value;


    let filteredTasks =
        tasks.filter(function(task) {

            if (filter === "pending")
                return !task.completed;

            if (filter === "completed")
                return task.completed;

            if (filter === "high")
                return task.smartScore >= 60;

            return true;

        });


    /* Smart priority sorting */

    filteredTasks.sort(
        (a, b) =>
            b.smartScore - a.smartScore
    );


    filteredTasks.forEach(
        function(task) {

            const card =
                document.createElement("div");


            let priorityClass =
                task.priority.toLowerCase();


            const today =
                new Date();

            const deadline =
                new Date(task.date);


            const overdue =
                deadline < today &&
                !task.completed;


            card.className =
                "task-card" +
                (task.completed
                    ? " completed"
                    : "") +
                (overdue
                    ? " overdue"
                    : "");


            let subtasksHTML = "";


            if (task.subtasks.length > 0) {

    subtasksHTML = `
        <div class="subtask-list">
            <strong>Subtasks</strong>

            ${task.subtasks.map((subtask, index) => `
                <div class="subtask-item ${subtask.completed ? "completed" : ""}">

                    <input
                        type="checkbox"
                        ${subtask.completed ? "checked" : ""}
                        onchange="toggleSubtask(${task.id}, ${index})"
                    >

                    <span>${subtask.title}</span>

                    <button
                        type="button"
                       onclick="window.deleteSubtask(${task.id}, ${index})"
                    >
                        Delete
                    </button>

                </div>
            `).join("")}

        </div>
    `;

}


            card.innerHTML = `

                <h3>
                    ${task.title}
                </h3>

                <p>
                    ${task.description || "No description"}
                </p>


                <div class="task-meta">

                    <span class="badge ${priorityClass}">
                        ${task.priority}
                    </span>

                    <span class="badge difficulty">
                        ${task.difficulty}
                    </span>

                    <span class="badge">
                        ${task.category}
                    </span>

                    <span class="badge">
                        ⭐ ${task.smartScore}/100
                    </span>

                </div>


                <p>
                    <strong>Due:</strong>
                    ${task.date}
                </p>

                <p>
                    <strong>Estimated:</strong>
                    ${task.duration} minutes
                </p>

                <p>
                    <strong>Assigned:</strong>
                    ${task.assignedTo}
                </p>

                ${overdue
                    ? `<p style="color:#e74c3c">
                        ⚠️ Overdue Task
                       </p>`
                    : ""}


                ${subtasksHTML}


                <button
                    class="complete-button"
                    onclick="
                        completeTask(${task.id})
                    "
                >

                    ${task.completed
                        ? "↩ Mark Pending"
                        : "✓ Mark Complete"}

                </button>


                <button
                    class="breakdown-button"
                    onclick="
                        generateBreakdown(${task.id})
                    "
                >

                    ✨ Smart Breakdown

                </button>


                <button
                    class="delete-button"
                    onclick="
                        deleteTask(${task.id})
                    "
                >

                    Delete

                </button>

            `;


            taskList.appendChild(card);

        }
    );

}


/* =====================================================
   COMPLETE TASK
===================================================== */


async function completeTask(id) {
    const task = tasks.find(task => String(task.id) === String(id));

    if (!task) return;

    const newStatus = !task.completed;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                completed: newStatus
            })
        });

        if (!response.ok) {
            throw new Error("Failed to update task");
        }

        task.completed = newStatus;

        if (task.completed) {
            userData.xp += 20;
            userData.streak += 1;
            showNotification("🎉 Task completed! +20 XP");
        }

        saveData();
        displayTasks();
        updateStatistics();
        updateDashboard();
        generateSmartSchedule();
        generateRecommendation();

    } catch (error) {
        console.error("Task update failed:", error);
        showNotification("⚠️ Could not update task");
    }
}


/* =====================================================
   DELETE TASK
===================================================== */


async function deleteTask(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Failed to delete task");
        }

        tasks = tasks.filter(
            task => String(task.id) !== String(id)
        );

        saveData();
        displayTasks();
        updateStatistics();
        updateDashboard();
        generateSmartSchedule();
        generateRecommendation();

        showNotification("🗑️ Task deleted successfully!");

    } catch (error) {
        console.error("Task deletion failed:", error);
        showNotification("⚠️ Could not delete task");
    }
}



/* =====================================================
   SUBTASK
===================================================== */

async function toggleSubtask(taskId, subtaskIndex) {

    const task = tasks.find(
        task => task.id === taskId
    );

    if (!task || !task.subtasks[subtaskIndex]) {
        return;
    }

    const oldStatus = task.subtasks[subtaskIndex].completed;

    // Change the subtask status
    task.subtasks[subtaskIndex].completed = !oldStatus;

    try {
        const response = await fetch(
            `${API_URL}/${taskId}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    subtasks: task.subtasks
                })
            }
        );

        if (!response.ok) {
            throw new Error("Database update failed");
        }

        saveData();
        displayTasks();

        showNotification("Subtask updated successfully!");

    } catch (error) {
        // Restore the previous status if saving fails
        task.subtasks[subtaskIndex].completed = oldStatus;

        displayTasks();

        console.error("Subtask update error:", error);

        showNotification("Could not save subtask. Please try again.");
    }
}

/* =====================================================
   SMART BREAKDOWN
===================================================== */

function generateBreakdown(id) {

    const task =
        tasks.find(
            task => task.id === id
        );


    if (!task)
        return;


    if (task.subtasks.length > 0) {

        showNotification(
            "This task already has subtasks."
        );

        return;

    }


    const generated = [

        "Understand the requirements",

        "Research and collect information",

        "Complete the main work",

        "Review and test the result",

        "Prepare final submission"

    ];


    task.subtasks =
        generated.map(
            title => ({

                title,

                completed: false

            })
        );


    saveData();

    displayTasks();


    showNotification(
        "✨ Task automatically broken into subtasks!"
    );

}


/* =====================================================
   SMART SCHEDULE
===================================================== */

function generateSmartSchedule() {

    scheduleList.innerHTML = "";


    const pendingTasks =
        tasks
            .filter(
                task => !task.completed
            )
            .sort(
                (a, b) =>
                    b.smartScore -
                    a.smartScore
            );


    if (pendingTasks.length === 0) {

        scheduleList.innerHTML =
            `<p class="no-task">
                No pending tasks.
            </p>`;

        return;

    }


    pendingTasks.forEach(
        function(task, index) {

            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "schedule-card";


            card.innerHTML = `

                <div>

                    <strong>
                        #${index + 1}
                        ${task.title}
                    </strong>

                    <p>
                        Due: ${task.date}
                        • ${task.duration} min
                    </p>

                </div>


                <div class="schedule-score">

                    Priority
                    ${task.smartScore}

                </div>

            `;


            scheduleList.appendChild(card);

        }
    );

}


/* =====================================================
   RECOMMENDATION ENGINE
===================================================== */

function generateRecommendation() {

    if (tasks.length === 0) {

        smartRecommendation.textContent =
            "Add some tasks and TaskFlow will generate personalized recommendations.";

        return;

    }


    const pending =
        tasks
            .filter(
                task => !task.completed
            )
            .sort(
                (a, b) =>
                    b.smartScore -
                    a.smartScore
            );


    if (pending.length === 0) {

        smartRecommendation.textContent =
            "🎉 Amazing! You completed all your tasks.";

        return;

    }


    const task =
        pending[0];


    const deadline =
        new Date(task.date);


    const today =
        new Date();


    const days =
        Math.ceil(
            (deadline - today) /
            (1000 * 60 * 60 * 24)
        );


    if (days <= 1) {

        smartRecommendation.textContent =
            `⚠️ "${task.title}" is due very soon. Start this task first. Estimated time: ${task.duration} minutes.`;

    }

    else {

        smartRecommendation.textContent =
            `💡 We recommend working on "${task.title}" next because it has the highest smart priority score (${task.smartScore}/100).`;

    }

}


/* =====================================================
   STATISTICS
===================================================== */

function updateStatistics() {

    const completed =
        tasks.filter(
            task => task.completed
        ).length;


    const pending =
        tasks.filter(
            task => !task.completed
        ).length;


    totalTasks.textContent =
        tasks.length;


    completedTasks.textContent =
        completed;


    pendingTasks.textContent =
        pending;


    const completionRate =
        tasks.length === 0
            ? 0
            : Math.round(
                (completed /
                tasks.length) * 100
            );


    const completionBar =
        document.getElementById(
            "completionBar"
        );


    const completionPercentage =
        document.getElementById(
            "completionPercentage"
        );


    if (completionBar)
        completionBar.style.width =
            completionRate + "%";


    if (completionPercentage)
        completionPercentage.textContent =
            completionRate + "%";


    updateProductivityScore();

}


/* =====================================================
   PRODUCTIVITY SCORE
===================================================== */

function updateProductivityScore() {

    if (tasks.length === 0) {

        productivityScore.textContent =
            "0";

        scoreMessage.textContent =
            "Start completing tasks to improve your score.";

        return;

    }


    const completed =
        tasks.filter(
            task => task.completed
        ).length;


    const completionRate =
        completed /
        tasks.length;


    const score =
        Math.round(
            completionRate * 70 +
            Math.min(
                userData.streak * 3,
                30
            )
        );


    productivityScore.textContent =
        Math.min(score, 100);


    if (score >= 80)

        scoreMessage.textContent =
            "🔥 Excellent productivity!";

    else if (score >= 50)

        scoreMessage.textContent =
            "👍 Good progress. Keep going!";

    else

        scoreMessage.textContent =
            "💪 Complete more tasks to improve.";
}


/* =====================================================
   USER LEVEL
===================================================== */

function updateLevel() {

    const level =
        Math.floor(
            userData.xp / 100
        ) + 1;


    const currentXP =
        userData.xp % 100;


    userLevel.textContent =
        level;


    xpProgress.style.width =
        currentXP + "%";


    xpText.textContent =
        `${currentXP} / 100 XP`;

}


/* =====================================================
   TODAY TASKS
===================================================== */

function updateTodayTasks() {

    todayTasks.innerHTML = "";


    const today =
        new Date()
            .toISOString()
            .split("T")[0];


    const todayList =
        tasks
            .filter(
                task =>
                    task.date === today &&
                    !task.completed
            )
            .sort(
                (a, b) =>
                    b.smartScore -
                    a.smartScore
            );


    if (todayList.length === 0) {

        todayTasks.innerHTML =
            `<p class="no-task">
                No priority tasks for today.
            </p>`;

        return;

    }


    todayList
        .slice(0, 3)
        .forEach(
            function(task) {

                const div =
                    document.createElement(
                        "div"
                    );


                div.className =
                    "task-card";


                div.innerHTML = `

                    <strong>
                        ${task.title}
                    </strong>

                    <p>
                        Priority Score:
                        ${task.smartScore}/100
                    </p>

                `;


                todayTasks.appendChild(div);

            }
        );

}


/* =====================================================
   STUDY HOURS
===================================================== */

function updateStudyHours() {

    const hours =
        (
            userData.studyMinutes /
            60
        ).toFixed(1);


    studyHours.textContent =
        hours + "h";

}


/* =====================================================
   ANALYTICS INSIGHTS
===================================================== */

function updateInsights() {

    const list =
        document.getElementById(
            "insightsList"
        );


    const completed =
        tasks.filter(
            task => task.completed
        ).length;


    const pending =
        tasks.filter(
            task => !task.completed
        ).length;


    list.innerHTML = "";


    if (completed > 0) {

        list.innerHTML += `
            <li>
                🎯 You completed
                ${completed}
                task(s).
            </li>
        `;

    }


    if (pending > 0) {

        list.innerHTML += `
            <li>
                📋 You have
                ${pending}
                pending task(s).
            </li>
        `;

    }


    if (userData.streak >= 3) {

        list.innerHTML += `
            <li>
                🔥 You're maintaining a
                ${userData.streak}-day streak!
            </li>
        `;

    }


    if (tasks.length > 0) {

        const hardTasks =
            tasks.filter(
                task =>
                    task.difficulty ===
                    "Hard"
            ).length;


        if (hardTasks > 0) {

            list.innerHTML += `
                <li>
                    🧠 You have
                    ${hardTasks}
                    difficult task(s).
                </li>
            `;

        }

    }

}


/* =====================================================
   DASHBOARD UPDATE
===================================================== */

function updateDashboard() {

    updateLevel();

    updateStudyHours();

    updateTodayTasks();

    updateInsights();

    updateProductivityScore();

}


/* =====================================================
   ADD SUBTASK
===================================================== */

document
    .getElementById(
        "addSubtaskButton"
    )
    .addEventListener(
        "click",
        function() {

            const container =
                document.getElementById(
                    "subtaskContainer"
                );


            const div =
                document.createElement(
                    "div"
                );


            div.className =
                "subtask-input";


            div.innerHTML = `

                <input
                    type="text"
                    class="subtask"
                    placeholder="Enter a subtask"
                >

                <button
                    type="button"
                    onclick="
                        removeSubtask(this)
                    "
                >
                    ×
                </button>

            `;


            container.appendChild(div);

        }
    );


function removeSubtask(button) {

    button.parentElement.remove();

}


/* =====================================================
   TASK FILTER
===================================================== */

document
    .getElementById(
        "taskFilter"
    )
    .addEventListener(
        "change",
        displayTasks
    );


/* =====================================================
   FRIENDS
===================================================== */

document
    .getElementById(
        "addFriendButton"
    )
    .addEventListener(
        "click",
        addFriend
    );


function addFriend() {

    const input =
        document.getElementById(
            "friendName"
        );


    const name =
        input.value.trim();


    if (!name) {

        showNotification(
            "Please enter a friend's name."
        );

        return;

    }


    friends.push(name);

    input.value = "";


    saveData();

    displayFriends();

    updateFriendDropdown();


    showNotification(
        `👥 ${name} added as a friend!`
    );

}


function displayFriends() {

    friendList.innerHTML = "";


    if (friends.length === 0) {

        friendList.innerHTML =
            `<p class="no-task">
                No friends added yet.
            </p>`;

        return;

    }


    friends.forEach(
        function(friend, index) {

            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "friend-card";


            card.innerHTML = `

                <div>

                    <strong>
                        🟢 ${friend}
                    </strong>

                    <p>
                        Friend
                    </p>

                </div>


                <button
                    onclick="
                        deleteFriend(${index})
                    "
                >
                    Remove
                </button>

            `;


            friendList.appendChild(card);

        }
    );

}


function deleteFriend(index) {

    friends.splice(index, 1);

    saveData();

    displayFriends();

    updateFriendDropdown();

}


function updateFriendDropdown() {

    const dropdown =
        document.getElementById(
            "taskFriend"
        );


    dropdown.innerHTML =
        `<option value="Myself">
            Myself
        </option>`;


    friends.forEach(
        function(friend) {

            const option =
                document.createElement(
                    "option"
                );


            option.value =
                friend;


            option.textContent =
                friend;


            dropdown.appendChild(option);

        }
    );

}


/* =====================================================
   STUDY ROOMS
===================================================== */

document
    .getElementById(
        "createRoomButton"
    )
    .addEventListener(
        "click",
        createRoom
    );


document
    .getElementById(
        "joinRoomButton"
    )
    .addEventListener(
        "click",
        joinRoom
    );


function createRoom() {

    const name =
        prompt(
            "Enter study room name:"
        );


    if (!name)
        return;


    const code =
        "TF" +
        Math.floor(
            1000 +
            Math.random() * 9000
        );


    const room = {

        id: Date.now(),

        name,

        code,

        members: 1,

        focus: false

    };


    rooms.push(room);

    saveData();

    displayRooms();


    showNotification(
        `📚 Room created! Code: ${code}`
    );

}


function joinRoom() {

    const input =
        document.getElementById(
            "roomCode"
        );


    const code =
        input.value.trim();


    const room =
        rooms.find(
            room =>
                room.code === code
        );


    if (!room) {

        showNotification(
            "❌ Invalid room code."
        );

        return;

    }


    room.members++;

    saveData();

    displayRooms();


    input.value = "";


    showNotification(
        `✅ Joined ${room.name}`
    );

}


function displayRooms() {

    roomList.innerHTML = "";


    if (rooms.length === 0) {

        roomList.innerHTML =
            `<p class="no-task">
                No study rooms created yet.
            </p>`;

        return;

    }


    rooms.forEach(
        function(room, index) {

            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "room-card";


            card.innerHTML = `

                <h3>
                    📚 ${room.name}
                </h3>

                <p>
                    <strong>
                        Room Code:
                    </strong>
                    ${room.code}
                </p>

                <p>
                    👥 Members:
                    ${room.members}
                </p>

                <p class="room-status">
                    🟢 Room Active
                </p>

                <button
                    class="delete-button"
                    onclick="
                        deleteRoom(${index})
                    "
                >
                    Delete Room
                </button>

            `;


            roomList.appendChild(card);

        }
    );

}


function deleteRoom(index) {

    rooms.splice(index, 1);

    saveData();

    displayRooms();

}


/* =====================================================
   STUDY GROUPS
===================================================== */

document
    .getElementById(
        "createGroupButton"
    )
    .addEventListener(
        "click",
        createGroup
    );


function createGroup() {

    const name =
        prompt(
            "Enter study group name:"
        );


    if (!name)
        return;


    const group = {

        id: Date.now(),

        name,

        members: 1,

        completed: 0,

        total: 10

    };


    groups.push(group);

    saveData();

    displayGroups();


    showNotification(
        `👨‍👩‍👧 ${name} created!`
    );

}


function displayGroups() {

    groupList.innerHTML = "";


    if (groups.length === 0) {

        groupList.innerHTML =
            `<p class="no-task">
                No study groups yet.
            </p>`;

        return;

    }


    groups.forEach(
        function(group) {

            const percentage =
                Math.round(
                    (
                        group.completed /
                        group.total
                    ) * 100
                );


            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "group-card";


            card.innerHTML = `

                <h3>
                    👥 ${group.name}
                </h3>

                <p>
                    Members:
                    ${group.members}
                </p>

                <p>
                    Group Progress:
                    ${percentage}%
                </p>


                <div class="group-progress">

                    <div class="group-progress-bar">

                        <div
                            class="group-progress-fill"
                            style="
                                width:${percentage}%
                            "
                        ></div>

                    </div>

                </div>

            `;


            groupList.appendChild(card);

        }
    );

}


/* =====================================================
   POMODORO TIMER
===================================================== */

let timerSeconds = 25 * 60;

let timerInterval = null;

let timerRunning = false;


function updateTimerDisplay() {

    const minutes =
        Math.floor(
            timerSeconds / 60
        );


    const seconds =
        timerSeconds % 60;


    document.getElementById(
        "timer"
    ).textContent =

        String(minutes)
            .padStart(2, "0")

        + ":" +

        String(seconds)
            .padStart(2, "0");

}


document
    .getElementById(
        "startTimer"
    )
    .addEventListener(
        "click",
        function() {

            if (timerRunning)
                return;


            timerRunning = true;


            document.getElementById(
                "focusStatus"
            ).textContent =
                "🔥 Focus session running...";


            timerInterval =
                setInterval(
                    function() {

                        timerSeconds--;

                        updateTimerDisplay();


                        if (
                            timerSeconds <= 0
                        ) {

                            clearInterval(
                                timerInterval
                            );


                            timerRunning =
                                false;


                            userData.studyMinutes +=
                                25;


                            userData.xp +=
                                30;


                            userData.streak +=
                                1;


                            saveData();

                            updateDashboard();


                            showNotification(
                                "🎉 Focus session completed! +30 XP"
                            );


                            timerSeconds =
                                25 * 60;


                            updateTimerDisplay();

                        }

                    },
                    1000
                );

        }
    );


document
    .getElementById(
        "pauseTimer"
    )
    .addEventListener(
        "click",
        function() {

            clearInterval(
                timerInterval
            );


            timerRunning =
                false;


            document.getElementById(
                "focusStatus"
            ).textContent =
                "⏸ Focus session paused.";

        }
    );


document
    .getElementById(
        "resetTimer"
    )
    .addEventListener(
        "click",
        function() {

            clearInterval(
                timerInterval
            );


            timerRunning =
                false;


            timerSeconds =
                25 * 60;


            updateTimerDisplay();


            document.getElementById(
                "focusStatus"
            ).textContent =
                "Ready to focus.";

        }
    );


/* =====================================================
   DARK MODE
===================================================== */

document
    .getElementById(
        "themeButton"
    )
    .addEventListener(
        "click",
        function() {

            document.body.classList.toggle(
                "dark"
            );


            const dark =
                document.body.classList.contains(
                    "dark"
                );


            this.textContent =
                dark
                    ? "☀️ Light Mode"
                    : "🌙 Dark Mode";

        }
    );


/* =====================================================
   ADD TASK BUTTON
===================================================== */

document
    .getElementById(
        "addTaskButton"
    )
    .addEventListener(
        "click",
        function() {

            document
                .getElementById(
                    "add-task"
                )
                .scrollIntoView({
                    behavior: "smooth"
                });

        }
    );


/* =====================================================
   INITIAL LOAD
===================================================== */

displayTasks();

displayFriends();

displayRooms();

displayGroups();

updateFriendDropdown();

updateStatistics();

updateDashboard();

generateSmartSchedule();

generateRecommendation();

updateTimerDisplay();

// Load tasks saved in the database when the page starts.
loadTasksFromBackend();

async function loadTasksFromBackend() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load tasks");
        }

        let backendTasks = await response.json();

        // Save local tasks that are missing from the database
        for (const localTask of [...tasks]) {
            const id = Number(localTask.id);

            if (!Number.isSafeInteger(id) || id <= 0) {
                continue;
            }

            const alreadyExists = backendTasks.some(
                task => String(task.id) === String(id)
            );

            if (alreadyExists) {
                continue;
            }

            try {
                const saveResponse = await fetch(API_URL, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        ...localTask,
                        id: id
                    })
                });

                if (saveResponse.ok) {
                    const savedTask = await saveResponse.json();
                    backendTasks.push(savedTask);
                    console.log("Task saved to database:", savedTask.title);
                } else {
                    console.error(
                        "Task save failed:",
                        localTask.title,
                        await saveResponse.text()
                    );
                }
            } catch (error) {
                console.error("Task sync error:", error);
            }
        }

        // Update the frontend list with database tasks
        backendTasks.forEach(backendTask => {
            const index = tasks.findIndex(
                task => String(task.id) === String(backendTask.id)
            );

            if (index === -1) {
                tasks.push(backendTask);
            } else {
                tasks[index] = {
                    ...tasks[index],
                    ...backendTask
                };
            }
        });

        saveData();
        displayTasks();
        updateStatistics();
        updateDashboard();
        generateSmartSchedule();
        generateRecommendation();

        console.log("Tasks loaded successfully:", tasks);

    } catch (error) {
        console.error("Backend connection failed:", error);
    }
}

// Load Hadoop analytics from backend
async function loadHadoopAnalytics() {
    const status = document.getElementById("analyticsStatus");

    try {
        const response = await fetch("http://localhost:3000/api/analytics");

        if (!response.ok) {
            throw new Error("Failed to fetch analytics");
        }

        const data = await response.json();

        document.getElementById("analyticsTotalTasks").textContent =
            data.totalTasks;
        document.getElementById("analyticsCompletedTasks").textContent =
            data.completedTasks;
        document.getElementById("analyticsPendingTasks").textContent =
            data.pendingTasks;
        document.getElementById("analyticsDuration").textContent =
            data.totalDurationMinutes + " minutes";
        document.getElementById("analyticsSubtasks").textContent =
            data.totalSubtasks;
        document.getElementById("analyticsCompletedSubtasks").textContent =
            data.completedSubtasks;

        document.getElementById("analyticsCategories").textContent =
            Object.entries(data.categories)
                .map(([name, count]) => `${name}: ${count}`)
                .join(" | ") || "No categories";

        document.getElementById("analyticsPriorities").textContent =
            Object.entries(data.priorities)
                .map(([name, count]) => `${name}: ${count}`)
                .join(" | ") || "No priorities";

        status.textContent = "Analytics loaded successfully!";
    } catch (error) {
        console.error("Analytics error:", error);
        status.textContent = "Unable to load analytics. Check the backend.";
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadHadoopAnalytics);
} else {
    loadHadoopAnalytics();
}