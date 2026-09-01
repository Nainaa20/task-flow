const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");

const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const pendingTasks = document.getElementById("pendingTasks");

const addFriendButton = document.getElementById("addFriendButton");
const createRoomButton = document.getElementById("createRoomButton");
const joinRoomButton = document.getElementById("joinRoomButton");

let tasks = [];
let friends = [];
let rooms = [];

// Event Listeners for Friends & Rooms
if (addFriendButton) addFriendButton.addEventListener("click", addFriend);
if (createRoomButton) createRoomButton.addEventListener("click", createRoom);
if (joinRoomButton) joinRoomButton.addEventListener("click", joinRoom);

// Task Submit Handler
taskForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value;
    const description = document.getElementById("taskDescription").value;
    const date = document.getElementById("taskDate").value;
    const priority = document.getElementById("taskPriority").value;
    const category = document.getElementById("taskCategory").value;
    const friend = document.getElementById("taskFriend").value;

    const task = {
        id: Date.now(),
        title: title,
        description: description,
        date: date,
        priority: priority,
        category: category,
        assignedTo: friend,
        completed: false
    };

    tasks.push(task);

    displayTasks();
    updateStatistics();

    taskForm.reset();
});

function displayTasks() {
    taskList.innerHTML = "";

    if (tasks.length === 0) {
        taskList.innerHTML = `<p class="no-task">No tasks added yet.</p>`;
        return;
    }

    tasks.forEach(function(task) {
        const taskCard = document.createElement("div");
        taskCard.className = task.completed ? "task-card completed" : "task-card";

        taskCard.innerHTML = `
            <h3>${task.title}</h3>
            <p>${task.description}</p>
            <p><strong>Due Date:</strong> ${task.date}</p>
            <p><strong>Priority:</strong> ${task.priority}</p>
            <p><strong>Category:</strong> ${task.category}</p>
            <p><strong>Assigned To:</strong> ${task.assignedTo}</p>
            <button onclick="completeTask(${task.id})">
                ${task.completed ? "Completed" : "Mark Complete"}
            </button>
            <button onclick="deleteTask(${task.id})">Delete</button>
        `;

        taskList.appendChild(taskCard);
    });
}

function completeTask(id) {
    tasks.forEach(function(task) {
        if (task.id === id) task.completed = !task.completed;
    });
    displayTasks();
    updateStatistics();
}

function deleteTask(id) {
    tasks = tasks.filter(function(task) { return task.id !== id; });
    displayTasks();
    updateStatistics();
}

function updateStatistics() {
    if (totalTasks) totalTasks.textContent = tasks.length;

    const completed = tasks.filter(task => task.completed);
    if (completedTasks) completedTasks.textContent = completed.length;

    const pending = tasks.filter(task => !task.completed);
    if (pendingTasks) pendingTasks.textContent = pending.length;
}

function addFriend() {
    const name = document.getElementById("friendName").value.trim();

    if (name === "") {
        alert("Please enter friend's name.");
        return;
    }

    friends.push(name);
    document.getElementById("friendName").value = "";

    displayFriends();
    updateFriendDropdown();
}

function displayFriends() {
    const friendList = document.getElementById("friendList");
    friendList.innerHTML = "";

    if (friends.length === 0) {
        friendList.innerHTML = `<p class="no-task">No friends added yet.</p>`;
        return;
    }

    friends.forEach(function(friend, index) {
        const friendCard = document.createElement("div");
        friendCard.className = "friend-card";

        friendCard.innerHTML = `
            <h3>${friend}</h3>
            <button onclick="deleteFriend(${index})">Remove</button>
        `;

        friendList.appendChild(friendCard);
    });
}

function deleteFriend(index) {
    friends.splice(index, 1);
    displayFriends();
    updateFriendDropdown();
}

function updateFriendDropdown() {
    const taskFriend = document.getElementById("taskFriend");
    taskFriend.innerHTML = `<option value="Myself">Myself</option>`;

    friends.forEach(function(friend) {
        const option = document.createElement("option");
        option.value = friend;
        option.textContent = friend;
        taskFriend.appendChild(option);
    });
}

function createRoom() {
    const roomName = prompt("Enter study room name");
    if (!roomName) return;

    const code = "ROOM" + Math.floor(1000 + Math.random() * 9000);
    const room = { name: roomName, code: code, members: 1 };

    rooms.push(room);
    displayRooms();
    updateRoomCount();

    alert("Study room created!\n\nRoom Code: " + code);
}

function joinRoom() {
    const codeInput = document.getElementById("roomCode");
    const code = codeInput.value.trim();

    const room = rooms.find(r => r.code === code);
    if (room) {
        room.members++;
        displayRooms();
        codeInput.value = "";
        alert(`Joined room: ${room.name}`);
    } else {
        alert("Invalid Room Code!");
    }
}

function displayRooms() {
    const roomList = document.getElementById("roomList");
    roomList.innerHTML = "";

    if (rooms.length === 0) {
        roomList.innerHTML = `<p class="no-task">No study rooms created yet.</p>`;
        return;
    }

    rooms.forEach(function(room, index) {
        const roomCard = document.createElement("div");
        roomCard.className = "room-card";

        roomCard.innerHTML = `
            <h3>${room.name}</h3>
            <p><strong>Room Code:</strong> ${room.code}</p>
            <p><strong>Members:</strong> ${room.members}</p>
            <button onclick="deleteRoom(${index})">Delete Room</button>
        `;

        roomList.appendChild(roomCard);
    });
}

function deleteRoom(index) {
    rooms.splice(index, 1);
    displayRooms();
    updateRoomCount();
}

function updateRoomCount() {
    const roomCount = document.getElementById("totalRooms");
    if (roomCount) roomCount.textContent = rooms.length;
}

// Initial Load
displayTasks();
displayFriends();
displayRooms();
updateFriendDropdown();
updateStatistics();
updateRoomCount();