// ==========================================================================
// State Management
// ==========================================================================
let tasks = [];

// ==========================================================================
// DOM Elements
// ==========================================================================
// Forms and Inputs
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const categoryInput = document.getElementById('categoryInput');
const priorityInput = document.getElementById('priorityInput');
const dateInput = document.getElementById('dateInput');
const timeInput = document.getElementById('timeInput');

// Display Areas
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const currentDateDisplay = document.getElementById('currentDate');

// Stats
const totalTasksEl = document.getElementById('totalTasks');
const completedTasksEl = document.getElementById('completedTasks');
const pendingTasksEl = document.getElementById('pendingTasks');
const progressBar = document.getElementById('progressBar');
const progressPercentage = document.getElementById('progressPercentage');

// Filters
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const categoryFilter = document.getElementById('categoryFilter');
const priorityFilter = document.getElementById('priorityFilter');
const clearAllBtn = document.getElementById('clearAllBtn');

// Edit Modal
const editModal = document.getElementById('editModal');
const editTaskForm = document.getElementById('editTaskForm');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const editTaskId = document.getElementById('editTaskId');
const editTaskInput = document.getElementById('editTaskInput');
const editCategoryInput = document.getElementById('editCategoryInput');
const editPriorityInput = document.getElementById('editPriorityInput');
const editDateInput = document.getElementById('editDateInput');
const editTimeInput = document.getElementById('editTimeInput');

// ==========================================================================
// Initialization
// ==========================================================================
function init() {
    // Set current date in header
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDateDisplay.textContent = new Date().toLocaleDateString('en-US', options);

    // Load tasks from Local Storage
    loadTasks();
    
    // Set up Event Listeners
    setupEventListeners();
}

function setupEventListeners() {
    // Add Task
    taskForm.addEventListener('submit', handleAddTask);
    
    // Task List actions (Delegation)
    taskList.addEventListener('click', handleTaskActions);
    
    // Filters & Search
    searchInput.addEventListener('input', renderTasks);
    statusFilter.addEventListener('change', renderTasks);
    categoryFilter.addEventListener('change', renderTasks);
    priorityFilter.addEventListener('change', renderTasks);
    
    // Clear All
    clearAllBtn.addEventListener('click', handleClearAll);
    
    // Edit Modal Actions
    closeModalBtn.addEventListener('click', closeEditModal);
    cancelEditBtn.addEventListener('click', closeEditModal);
    editTaskForm.addEventListener('submit', handleSaveEdit);
    
    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });
}

// ==========================================================================
// Core Functionalities (CRUD)
// ==========================================================================

function handleAddTask(e) {
    e.preventDefault();
    
    const text = taskInput.value.trim();
    if (!text) return;
    
    const newTask = {
        id: Date.now().toString(),
        title: text,
        category: categoryInput.value,
        priority: priorityInput.value,
        date: dateInput.value,
        time: timeInput.value,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    tasks.unshift(newTask); // Add to beginning
    saveTasks();
    renderTasks();
    
    // Reset form
    taskForm.reset();
    
    // Reset select inputs to default values
    categoryInput.value = 'Personal';
    priorityInput.value = 'Low';
}

function handleTaskActions(e) {
    const target = e.target;
    
    // Find closest task item
    const taskItem = target.closest('.task-item');
    if (!taskItem) return;
    
    const taskId = taskItem.dataset.id;
    
    // Toggle Completion (Checkbox)
    if (target.classList.contains('custom-checkbox')) {
        toggleTaskCompletion(taskId);
    }
    
    // Delete Button
    if (target.closest('.delete-btn')) {
        deleteTask(taskId);
    }
    
    // Edit Button
    if (target.closest('.edit-btn')) {
        openEditModal(taskId);
    }
}

function toggleTaskCompletion(id) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    if (taskIndex !== -1) {
        const wasCompleted = tasks[taskIndex].completed;
        tasks[taskIndex].completed = !wasCompleted;
        
        // Trigger confetti if marking as complete
        if (!wasCompleted && typeof confetti === 'function') {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#e50914', '#ffffff', '#262626']
            });
        }
        
        saveTasks();
        renderTasks(); // Re-render to update UI and stats
    }
}

function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        // Add fade out animation class before removing
        const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
        if (taskElement) {
            taskElement.style.opacity = '0';
            taskElement.style.transform = 'translateY(-10px)';
            
            setTimeout(() => {
                tasks = tasks.filter(task => task.id !== id);
                saveTasks();
                renderTasks();
            }, 300); // Wait for transition
        } else {
            tasks = tasks.filter(task => task.id !== id);
            saveTasks();
            renderTasks();
        }
    }
}

function handleClearAll() {
    if (tasks.length === 0) return;
    
    if (confirm('Are you sure you want to delete all tasks? This action cannot be undone.')) {
        tasks = [];
        saveTasks();
        renderTasks();
    }
}

// ==========================================================================
// Edit Modal Logic
// ==========================================================================

function openEditModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    // Populate form
    editTaskId.value = task.id;
    editTaskInput.value = task.title;
    editCategoryInput.value = task.category;
    editPriorityInput.value = task.priority;
    editDateInput.value = task.date || '';
    editTimeInput.value = task.time || '';
    
    // Show modal
    editModal.classList.add('active');
}

function closeEditModal() {
    editModal.classList.remove('active');
    editTaskForm.reset();
}

function handleSaveEdit(e) {
    e.preventDefault();
    
    const id = editTaskId.value;
    const taskIndex = tasks.findIndex(t => t.id === id);
    
    if (taskIndex !== -1) {
        tasks[taskIndex].title = editTaskInput.value.trim();
        tasks[taskIndex].category = editCategoryInput.value;
        tasks[taskIndex].priority = editPriorityInput.value;
        tasks[taskIndex].date = editDateInput.value;
        tasks[taskIndex].time = editTimeInput.value;
        
        saveTasks();
        renderTasks();
        closeEditModal();
    }
}

// ==========================================================================
// Rendering & UI Updates
// ==========================================================================

function renderTasks() {
    // 1. Get filter values
    const searchTerm = searchInput.value.toLowerCase();
    const statusVal = statusFilter.value;
    const categoryVal = categoryFilter.value;
    const priorityVal = priorityFilter.value;
    
    // 2. Filter tasks
    const filteredTasks = tasks.filter(task => {
        // Text Match
        const matchesSearch = task.title.toLowerCase().includes(searchTerm);
        
        // Status Match
        let matchesStatus = true;
        if (statusVal === 'Completed') matchesStatus = task.completed;
        if (statusVal === 'Pending') matchesStatus = !task.completed;
        
        // Category Match
        const matchesCategory = categoryVal === 'All' || task.category === categoryVal;
        
        // Priority Match
        const matchesPriority = priorityVal === 'All' || task.priority === priorityVal;
        
        return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
    });
    
    // 3. Render DOM
    taskList.innerHTML = '';
    
    if (filteredTasks.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        
        filteredTasks.forEach((task, index) => {
            const taskEl = document.createElement('div');
            taskEl.className = `task-item ${task.completed ? 'completed' : ''}`;
            taskEl.dataset.id = task.id;
            
            // Staggered animation delay
            taskEl.style.animationDelay = `${index * 0.1}s`;
            
            // Format Date/Time
            let dateTimeStr = '';
            if (task.date) {
                const dateObj = new Date(task.date);
                // Handle timezone offset issues by using UTC methods if needed, or simple slice
                // Simpler: Just display the string or parse it locally
                dateTimeStr += `<i class="fa-regular fa-calendar"></i> ${task.date}`;
            }
            if (task.time) {
                dateTimeStr += dateTimeStr ? ` &nbsp; <i class="fa-regular fa-clock"></i> ${task.time}` : `<i class="fa-regular fa-clock"></i> ${task.time}`;
            }
            
            const dateTimeHTML = dateTimeStr ? `<div class="task-date">${dateTimeStr}</div>` : '';
            
            taskEl.innerHTML = `
                <div class="task-left">
                    <input type="checkbox" class="custom-checkbox" ${task.completed ? 'checked' : ''}>
                    <div class="task-content">
                        <div class="task-title">${escapeHTML(task.title)}</div>
                        <div class="task-meta">
                            <span class="tag tag-category">${task.category}</span>
                            <span class="tag tag-priority ${task.priority.toLowerCase()}">${task.priority}</span>
                            ${dateTimeHTML}
                        </div>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="icon-btn edit-btn" title="Edit Task"><i class="fa-solid fa-pen"></i></button>
                    <button class="icon-btn delete-btn" title="Delete Task"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            
            taskList.appendChild(taskEl);
        });
    }
    
    // 4. Update Stats Dashboard (based on ALL tasks, not just filtered ones)
    updateStats();
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    
    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;
    
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    progressBar.style.width = `${percentage}%`;
    progressPercentage.textContent = `${percentage}%`;
}

// ==========================================================================
// Utilities
// ==========================================================================

function saveTasks() {
    localStorage.setItem('taskify_tasks', JSON.stringify(tasks));
}

function loadTasks() {
    const saved = localStorage.getItem('taskify_tasks');
    if (saved) {
        try {
            tasks = JSON.parse(saved);
        } catch (e) {
            console.error("Error parsing tasks from local storage", e);
            tasks = [];
        }
    }
    renderTasks();
}

// Prevent XSS
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Run app
document.addEventListener('DOMContentLoaded', init);
