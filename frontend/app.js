// API Configuration
const API_URL = 'http://api/tasks';

// State Management
let tasks = [];
let currentFilter = 'all';
let editingTaskId = null;

// DOM Elements
const taskForm = document.getElementById('taskForm');
const tasksList = document.getElementById('tasksList');
const emptyState = document.getElementById('emptyState');
const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const toast = document.getElementById('toast');

// Filter buttons
const filterButtons = document.querySelectorAll('.filter-btn');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Add task form
    taskForm.addEventListener('submit', handleAddTask);
    
    // Edit form
    editForm.addEventListener('submit', handleEditTask);
    
    // Modal controls
    document.querySelector('.close').addEventListener('click', closeModal);
    document.getElementById('cancelEdit').addEventListener('click', closeModal);
    window.addEventListener('click', (e) => {
        if (e.target === editModal) closeModal();
    });
    
    // Filter buttons
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });
}

// API Functions
async function loadTasks() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();
        
        if (data.success) {
            tasks = data.data;
            renderTasks();
            updateCounts();
        }
    } catch (error) {
        showToast('Failed to load tasks', 'error');
        console.error('Error loading tasks:', error);
    }
}

async function createTask(taskData) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(taskData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            tasks.unshift(data.data);
            renderTasks();
            updateCounts();
            showToast('Task added successfully!', 'success');
            return true;
        } else {
            showToast(data.error || 'Failed to create task', 'error');
            return false;
        }
    } catch (error) {
        showToast('Failed to create task', 'error');
        console.error('Error creating task:', error);
        return false;
    }
}

async function updateTask(id, updates) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updates)
        });
        
        const data = await response.json();
        
        if (data.success) {
            const index = tasks.findIndex(t => t._id === id);
            if (index !== -1) {
                tasks[index] = data.data;
            }
            renderTasks();
            updateCounts();
            showToast('Task updated successfully!', 'success');
            return true;
        } else {
            showToast(data.error || 'Failed to update task', 'error');
            return false;
        }
    } catch (error) {
        showToast('Failed to update task', 'error');
        console.error('Error updating task:', error);
        return false;
    }
}

async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            tasks = tasks.filter(t => t._id !== id);
            renderTasks();
            updateCounts();
            showToast('Task deleted successfully!', 'success');
        } else {
            showToast(data.error || 'Failed to delete task', 'error');
        }
    } catch (error) {
        showToast('Failed to delete task', 'error');
        console.error('Error deleting task:', error);
    }
}

async function toggleTaskCompletion(id) {
    try {
        const response = await fetch(`${API_URL}/${id}/toggle`, {
            method: 'PATCH'
        });
        
        const data = await response.json();
        
        if (data.success) {
            const index = tasks.findIndex(t => t._id === id);
            if (index !== -1) {
                tasks[index] = data.data;
            }
            renderTasks();
            updateCounts();
        } else {
            showToast(data.error || 'Failed to toggle task', 'error');
        }
    } catch (error) {
        showToast('Failed to toggle task', 'error');
        console.error('Error toggling task:', error);
    }
}

// Event Handlers
async function handleAddTask(e) {
    e.preventDefault();
    
    const taskData = {
        title: document.getElementById('taskTitle').value.trim(),
        description: document.getElementById('taskDescription').value.trim(),
        priority: document.getElementById('taskPriority').value
    };
    
    if (!taskData.title) {
        showToast('Please enter a task title', 'error');
        return;
    }
    
    const success = await createTask(taskData);
    
    if (success) {
        taskForm.reset();
    }
}

async function handleEditTask(e) {
    e.preventDefault();
    
    const updates = {
        title: document.getElementById('editTaskTitle').value.trim(),
        description: document.getElementById('editTaskDescription').value.trim(),
        priority: document.getElementById('editTaskPriority').value
    };
    
    if (!updates.title) {
        showToast('Please enter a task title', 'error');
        return;
    }
    
    const success = await updateTask(editingTaskId, updates);
    
    if (success) {
        closeModal();
    }
}

// UI Functions
function renderTasks() {
    const filteredTasks = getFilteredTasks();
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    
    tasksList.innerHTML = filteredTasks.map(task => createTaskCard(task)).join('');
    
    // Add event listeners to dynamically created elements
    document.querySelectorAll('.task-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            toggleTaskCompletion(e.target.dataset.id);
        });
    });
    
    document.querySelectorAll('.icon-btn.edit').forEach(btn => {
        btn.addEventListener('click', (e) => {
            openEditModal(e.target.closest('.icon-btn').dataset.id);
        });
    });
    
    document.querySelectorAll('.icon-btn.delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            deleteTask(e.target.closest('.icon-btn').dataset.id);
        });
    });
}

function createTaskCard(task) {
    const createdDate = new Date(task.createdAt).toLocaleDateString();
    const completedClass = task.completed ? 'completed' : '';
    const priorityClass = `priority-${task.priority}`;
    
    return `
        <div class="task-card ${completedClass} ${priorityClass}">
            <div class="task-header">
                <input 
                    type="checkbox" 
                    class="task-checkbox" 
                    ${task.completed ? 'checked' : ''}
                    data-id="${task._id}"
                >
                <div class="task-content">
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
                    <div class="task-meta">
                        <span class="priority-badge priority-${task.priority}">
                            ${task.priority.toUpperCase()}
                        </span>
                        <span>
                            <i class="far fa-calendar"></i>
                            ${createdDate}
                        </span>
                        ${task.completed ? '<span><i class="fas fa-check-circle"></i> Completed</span>' : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="icon-btn edit" data-id="${task._id}" title="Edit task">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="icon-btn delete" data-id="${task._id}" title="Delete task">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function getFilteredTasks() {
    switch (currentFilter) {
        case 'active':
            return tasks.filter(t => !t.completed);
        case 'completed':
            return tasks.filter(t => t.completed);
        default:
            return tasks;
    }
}

function updateCounts() {
    document.getElementById('count-all').textContent = tasks.length;
    document.getElementById('count-active').textContent = tasks.filter(t => !t.completed).length;
    document.getElementById('count-completed').textContent = tasks.filter(t => t.completed).length;
}

function openEditModal(taskId) {
    const task = tasks.find(t => t._id === taskId);
    
    if (!task) return;
    
    editingTaskId = taskId;
    document.getElementById('editTaskTitle').value = task.title;
    document.getElementById('editTaskDescription').value = task.description || '';
    document.getElementById('editTaskPriority').value = task.priority;
    
    editModal.classList.add('show');
}

function closeModal() {
    editModal.classList.remove('show');
    editingTaskId = null;
    editForm.reset();
}

function showToast(message, type = 'info') {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}
