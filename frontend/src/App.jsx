
import { useState, useEffect } from 'react'
import './App.css'
import Auth from "./Auth";
const API_URL = "http://127.0.0.1:5000";

function App() {
  const [tasks, setTasks] = useState([]);

  const [taskName, setTaskName] = useState('')
  const [taskDate, setTaskDate] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [taskTime, setTaskTime] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [category, setCategory] = useState('Study')
  const [filter, setFilter] = useState('All')

  const [statusFilter, setStatusFilter] = useState('All')
const [selectedDate, setSelectedDate] = useState('')
const [searchText, setSearchText] = useState('')
const [editingId, setEditingId] = useState(null);
const [user, setUser] = useState(
  JSON.parse(localStorage.getItem("user") || "null")
);
 // Fetch tasks from Flask backend
useEffect(() => {
  if (!user || !localStorage.getItem("token")) {
  setTasks([]);
  return;
}
  fetch(`${API_URL}/api/tasks`, {
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`
  }
})
    .then(response => {
      if (!response.ok) {
        throw new Error("Failed to fetch tasks");
      }
      return response.json();
    })
    .then(data => {
      setTasks(
        data.map(task => ({
          ...task,
          completed: Boolean(task.completed)
        }))
      );
    })
    .catch(error => {
      console.error("Backend error:", error);
    });
}, [user]);
const handleLogout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  setUser(null);
};
 
const addTask = async () => {
  if (!taskName.trim()) return;

  const newTask = {
    name: taskName,
    date: taskDate,
    time: taskTime,
    priority: priority,
    category: category
  };

  try {
    const response = await fetch(`${API_URL}/api/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify(newTask)
    });

    if (!response.ok) {
      throw new Error("Failed to add task");
    }

    const result = await response.json();

    setTasks(prevTasks => [
      ...prevTasks,
      { ...newTask, id: result.id, completed: false }
    ]);

    setTaskName("");
    setTaskTime("");

  } catch (error) {
    console.error("Error adding task:", error);
    alert("Could not save task. Please check the backend.");
  }
};
const updateTask = async () => {
  if (!taskName.trim() || editingId === null) return;

  const updatedTask = {
    name: taskName,
    date: taskDate,
    time: taskTime,
    priority,
    category,
    completed: tasks.find(t => t.id === editingId)?.completed ?? false
  };

  try {
    const response = await fetch(`${API_URL}/api/tasks/${editingId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify(updatedTask)
    });

    if (!response.ok) throw new Error("Update failed");

    setTasks(prev =>
      prev.map(task =>
        task.id === editingId
          ? { ...updatedTask, id: editingId }
          : task
      )
    );

    setEditingId(null);
    setTaskName("");
    setTaskDate("");
    setTaskTime("");
    setPriority("Medium");
    setCategory("Personal");

  } catch (error) {
    console.error("Update error:", error);
    alert("Could not update task");
  }
};


const toggleTask = async (id) => {
  const task = tasks.find(t => t.id === id);

  if (!task) return;

  const updatedTask = {
    ...task,
    completed: !task.completed
  };

  try {
    const response = await fetch(`${API_URL}/api/tasks/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify(updatedTask)
    });

    if (!response.ok) {
      throw new Error("Failed to update task");
    }

    setTasks(prevTasks =>
      prevTasks.map(t =>
        t.id === id ? updatedTask : t
      )
    );

  } catch (error) {
    console.error("Completion error:", error);
    alert("Could not update task completion");
  }
};

const deleteTask = async (id) => {
  try {
    const response = await fetch(`${API_URL}/api/tasks/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`
      }
    });

    if (!response.ok) {
      throw new Error("Failed to delete task");
    }

    setTasks(prevTasks =>
      prevTasks.filter(task => task.id !== id)
    );

  } catch (error) {
    console.error("Delete error:", error);
    alert("Could not delete task");
  }
};

const editTask = (task) => {
  setEditingId(task.id);
  setTaskName(task.name);
  setTaskDate(task.date);
  setTaskTime(task.time);
  setPriority(task.priority);
  setCategory(task.category);
};




  const completed = tasks.filter(t => t.completed).length
  const progress = tasks.length
    ? Math.round(completed / tasks.length * 100)
    : 0

// 1. Calculate today's date first
const today = new Date().toISOString().split("T")[0];
  const pending = tasks.filter(t => !t.completed).length

const overdue = tasks.filter(
  t => !t.completed && t.date < today
).length

const todayTasks = tasks.filter(t => t.date === today)

const todayCompleted = todayTasks.filter(
  t => t.completed
).length

const todayProgress = todayTasks.length
  ? Math.round(todayCompleted / todayTasks.length * 100)
  : 0

const weekStart = new Date()
weekStart.setHours(0, 0, 0, 0)
weekStart.setDate(weekStart.getDate() - weekStart.getDay())

const weekEnd = new Date(weekStart)
weekEnd.setDate(weekEnd.getDate() + 7)

const weeklyTasks = tasks.filter(t => {
  const date = new Date(t.date + 'T00:00:00')
  return date >= weekStart && date < weekEnd
})

const weeklyCompleted = weeklyTasks.filter(
  t => t.completed
).length




const filteredTasks = tasks.filter(task => {
  // Category filter
  const categoryMatch =
    filter === 'All' || task.category === filter

  // Exact date filter
  const dateMatch =
    !selectedDate || task.date === selectedDate

  // Status filter
  let statusMatch = true

  if (statusFilter === 'Today') {
    statusMatch = !task.completed && task.date === today
  }

  if (statusFilter === 'Overdue') {
    statusMatch = !task.completed && task.date < today
  }

  if (statusFilter === 'Upcoming') {
    statusMatch = !task.completed && task.date > today
  }

  if (statusFilter === 'Completed') {
    statusMatch = task.completed
  }
  const keywordMatch = task.name
  .toLowerCase()
  .includes(searchText.toLowerCase())

  return categoryMatch && dateMatch && statusMatch && keywordMatch
}).sort((a, b) => {
  const order = { High: 1, Medium: 2, Low: 3 }
  return order[a.priority] - order[b.priority]
})
if (!user) {
  return <Auth onLogin={(loggedInUser) => {
    localStorage.setItem("user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
  }} />;
} 

  return (
    <div className="app">
      <header>
        <h1>My Daily Planner ✨</h1>
        <p>Plan your day. Achieve your goals.</p>
        <div className="user-profile">
  <div>
    <h3>Welcome, {user.name}!</h3>
    <p>{user.email}</p>
  </div>

  <button onClick={handleLogout}>
    Logout
  </button>
</div>
      </header>

      <section className="summary-grid">

  <div className="summary-card">
    <h3>Total Tasks</h3>
    <h2>{tasks.length}</h2>
  </div>

  <div className="summary-card">
    <h3>Completed</h3>
    <h2>{completed}</h2>
  </div>

  <div className="summary-card">
    <h3>Pending</h3>
    <h2>{pending}</h2>
  </div>

  <div className="summary-card">
    <h3>Overdue</h3>
    <h2>{overdue}</h2>
  </div>

</section>

<section className="summary-grid">

  <div className="summary-card">
    <h3>Today's Progress</h3>
    <h2>{todayProgress}%</h2>
  </div>

  <div className="summary-card">
    <h3>This Week</h3>
    <h2>{weeklyCompleted}/{weeklyTasks.length}</h2>
    <p>Tasks completed</p>
  </div>

</section>

      <main>
        <section className="welcome">
          <h2>Welcome Back! 👋</h2>
          <p>Let's make today productive.</p>

          <h3 style={{ marginTop: 30 }}>Your Progress</h3>
          <h1>{progress}%</h1>
          <p>{completed} of {tasks.length} tasks completed</p>

          <div className="progress-bar">
            <div style={{
              width: `${progress}%`,
              height: '100%',
              background: '#6758e8',
              borderRadius: 10
            }} />
          </div>
        </section>

        <section className="task-section">
          <h2>Add a New Task 📝</h2>

          <input
            className="task-input"
            placeholder="What do you need to do?"
            value={taskName}
            onChange={e => setTaskName(e.target.value)}
          />

          <div className="form-grid">
            <label>
              Date
              <input type="date" value={taskDate}
                onChange={e => setTaskDate(e.target.value)} />
            </label>

            <label>
              Time
              <input type="time" value={taskTime}
                onChange={e => setTaskTime(e.target.value)} />
            </label>

            <label>
              Priority
              <select value={priority}
                onChange={e => setPriority(e.target.value)}>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </label>

            <label>
              Category
              <select value={category}
                onChange={e => setCategory(e.target.value)}>
                <option>Study</option>
                <option>Personal</option>
                <option>Work</option>
                <option>Health</option>
              </select>
            </label>
          </div>

         <button
  className="add-button"
  onClick={editingId !== null ? updateTask : addTask}
>
  {editingId !== null ? "Update Task" : "+ Add Task"}
</button>



          <input
  type="search"
  placeholder="🔍 Search tasks... (e.g. bank, study)"
  value={searchText}
  onChange={e => setSearchText(e.target.value)}
  className="task-input"
/>

          <h2 style={{ marginTop: 30 }}>My Tasks</h2>

          <div className="filter-section">

  <h3>Filter Tasks 🔍</h3>

  <label>Status</label>
  <select
    value={statusFilter}
    onChange={e => setStatusFilter(e.target.value)}
  >
    <option value="All">All Tasks</option>
    <option value="Today">Due Today</option>
    <option value="Overdue">Overdue</option>
    <option value="Upcoming">Upcoming</option>
    <option value="Completed">Completed</option>
  </select>

  <label>Select Date</label>
  <input
    type="date"
    value={selectedDate}
    onChange={e => setSelectedDate(e.target.value)}
  />

  <label>Category</label>
  <select
    value={filter}
    onChange={e => setFilter(e.target.value)}
  >
    <option value="All">All Categories</option>
    <option value="Study">Study</option>
    <option value="Personal">Personal</option>
    <option value="Work">Work</option>
    <option value="Health">Health</option>
  </select>

  <button onClick={() => {
    setStatusFilter('All')
    setSelectedDate('')
    setFilter('All')
    setSearchText('')
  }}>
    Clear Filters
  </button>

</div>
       

          {filteredTasks.map(task => (
            <div className="task-card" key={task.id}>
              <input type="checkbox"
                checked={task.completed}
                onChange={() => toggleTask(task.id)} />

              <div className="task-info">
                <strong style={{
                  textDecoration: task.completed ? 'line-through' : 'none'
                }}>
                  {task.name}
                </strong>
                <small>
                  {task.date} {task.time} | {task.category} | {task.priority}
                </small>
                <strong style={{
  fontSize: '12px',
  color: task.completed
    ? 'green'
    : task.date < today
      ? 'red'
      : task.date === today
        ? '#d97706'
        : '#6758e8'
}}>
  {task.completed
    ? '✓ Completed'
    : task.date < today
      ? '⚠ Overdue'
      : task.date === today
        ? '● Due Today'
        : 'Upcoming'}
</strong>
              </div>
<button onClick={() => editTask(task)}>
  ✏️ Edit
</button>
              <button onClick={() => deleteTask(task.id)}>🗑️</button>
            </div>
          ))}

          {filteredTasks.length === 0 && <p>No tasks found.</p>}
        </section>
      </main>
    </div>
  )
}

export default App
