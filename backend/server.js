const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

// Convert a MySQL row into the format used by our frontend
function formatTask(row) {
    let subtasks = row.subtasks;

    if (typeof subtasks === "string") {
        try {
            subtasks = JSON.parse(subtasks);
        } catch {
            subtasks = [];
        }
    }

    return {
        id: Number(row.id),
        title: row.title,
        description: row.description || "",
        date: row.date,
        priority: row.priority,
        category: row.category,
        difficulty: row.difficulty,
        duration: row.duration,
        assignedTo: row.assignedTo,
        subtasks: subtasks || [],
        completed: Boolean(row.completed),
        createdAt: row.createdAt,
        smartScore: row.smartScore
    };
}

// Test route
app.get("/", (req, res) => {
    res.send("Task Flow Backend is Working!");
});

// Get all tasks from MySQL
app.get("/api/tasks", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                id,
                title,
                description,
                DATE_FORMAT(due_date, '%Y-%m-%d') AS date,
                priority,
                category,
                difficulty,
                duration,
                assigned_to AS assignedTo,
                subtasks,
                completed,
                DATE_FORMAT(
                    created_at,
                    '%Y-%m-%dT%H:%i:%s.000Z'
                ) AS createdAt,
                smart_score AS smartScore
            FROM tasks
            ORDER BY created_at DESC
        `);

        res.json(rows.map(formatTask));
    } catch (error) {
        console.error("Get tasks error:", error.message);
        res.status(500).json({ message: "Could not fetch tasks" });
    }
});

// Add a task to MySQL
app.post("/api/tasks", async (req, res) => {
    try {
        const task = req.body;

        if (typeof task.title !== "string" || !task.title.trim()) {
            return res.status(400).json({
                message: "Please enter a task title"
            });
        }

        const id = task.id != null ? Number(task.id) : Date.now();

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const subtasks = Array.isArray(task.subtasks)
            ? task.subtasks
            : [];

        await db.execute(
            `INSERT INTO tasks (
                id, title, description, due_date, priority,
                category, difficulty, duration, assigned_to,
                subtasks, completed, smart_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                task.title.trim(),
                task.description || "",
                task.date || null,
                task.priority || "Medium",
                task.category || null,
                task.difficulty || null,
                task.duration == null ? null : Number(task.duration),
                task.assignedTo || "Myself",
                JSON.stringify(subtasks),
                task.completed ? 1 : 0,
                Number(task.smartScore) || 0
            ]
        );

        const [rows] = await db.execute(
            `SELECT
                id, title, description,
                DATE_FORMAT(due_date, '%Y-%m-%d') AS date,
                priority, category, difficulty, duration,
                assigned_to AS assignedTo, subtasks, completed,
                DATE_FORMAT(
                    created_at,
                    '%Y-%m-%dT%H:%i:%s.000Z'
                ) AS createdAt,
                smart_score AS smartScore
             FROM tasks WHERE id = ?`,
            [id]
        );

        res.status(201).json(formatTask(rows[0]));
    } catch (error) {
        console.error("Add task error:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "A task with this ID already exists"
            });
        }

        res.status(500).json({ message: "Could not add task" });
    }
});

// Update a task in MySQL
app.patch("/api/tasks/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const [existing] = await db.execute(
            "SELECT id FROM tasks WHERE id = ?",
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({ message: "Task not found" });
        }

        // Only allow these known fields to be updated
        const fields = {
            title: "title",
            description: "description",
            date: "due_date",
            priority: "priority",
            category: "category",
            difficulty: "difficulty",
            duration: "duration",
            assignedTo: "assigned_to",
            subtasks: "subtasks",
            completed: "completed",
            smartScore: "smart_score"
        };

        const updates = [];
        const values = [];

        for (const [key, column] of Object.entries(fields)) {
            if (!Object.prototype.hasOwnProperty.call(req.body, key)) {
                continue;
            }

            let value = req.body[key];

            if (key === "title") {
                if (typeof value !== "string" || !value.trim()) {
                    return res.status(400).json({
                        message: "Task title cannot be empty"
                    });
                }
                value = value.trim();
            }

            if (key === "subtasks") {
                value = JSON.stringify(Array.isArray(value) ? value : []);
            }

            if (key === "completed") {
                value = value ? 1 : 0;
            }

            if (key === "date" && value === "") {
                value = null;
            }

            updates.push(`${column} = ?`);
            values.push(value);
        }

        if (updates.length > 0) {
            values.push(id);

            await db.execute(
                `UPDATE tasks SET ${updates.join(", ")} WHERE id = ?`,
                values
            );
        }

        const [rows] = await db.execute(
            `SELECT
                id, title, description,
                DATE_FORMAT(due_date, '%Y-%m-%d') AS date,
                priority, category, difficulty, duration,
                assigned_to AS assignedTo, subtasks, completed,
                DATE_FORMAT(
                    created_at,
                    '%Y-%m-%dT%H:%i:%s.000Z'
                ) AS createdAt,
                smart_score AS smartScore
             FROM tasks WHERE id = ?`,
            [id]
        );

        res.json(formatTask(rows[0]));
    } catch (error) {
        console.error("Update task error:", error.message);
        res.status(500).json({ message: "Could not update task" });
    }
});

// Delete a task from MySQL
app.delete("/api/tasks/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const [result] = await db.execute(
            "DELETE FROM tasks WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Task not found" });
        }

        res.json({ message: "Task deleted successfully" });
    } catch (error) {
        console.error("Delete task error:", error.message);
        res.status(500).json({ message: "Could not delete task" });
    }
});

// API to display Hadoop analytics
app.get("/api/analytics", (req, res) => {
    const fs = require("fs");
    const path = require("path");

    const filePath = path.join(__dirname, "analytics.txt");

    fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
            return res.status(500).json({
                error: "Analytics file not found. Run the Hadoop job first."
            });
        }

        const analytics = {
            totalTasks: 0,
            completedTasks: 0,
            pendingTasks: 0,
            categories: {},
            priorities: {},
            totalDurationMinutes: 0,
            totalSubtasks: 0,
            completedSubtasks: 0
        };

        data.split(/\r?\n/).forEach(line => {
            const parts = line.trim().split(/\s+/);
            if (parts.length < 2) return;

            const key = parts[0];
            const value = Number(parts[1]);

            if (key === "total_tasks") analytics.totalTasks = value;
            else if (key === "completed_tasks") analytics.completedTasks = value;
            else if (key === "pending_tasks") analytics.pendingTasks = value;
            else if (key === "total_duration_minutes") analytics.totalDurationMinutes = value;
            else if (key === "total_subtasks") analytics.totalSubtasks = value;
            else if (key === "completed_subtasks") analytics.completedSubtasks = value;
            else if (key.startsWith("category:")) {
                analytics.categories[key.slice(9)] = value;
            }
            else if (key.startsWith("priority:")) {
                analytics.priorities[key.slice(9)] = value;
            }
        });

        res.json(analytics);
    });
});
// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});