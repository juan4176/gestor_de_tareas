class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.initializeEventListeners();
        this.updateDisplay();
    }
    loadTasks() {
        const savedTasks = localStorage.getItem('tasks');
        return savedTasks ? JSON.parse(savedTasks) : [];
    }
    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }
    initializeEventListeners() {
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('taskDate').min = today;
    }
    addTask() {
        const taskText = document.getElementById('taskText').value.trim();
        const taskDate = document.getElementById('taskDate').value;

        if (!taskText) return;
        const newTask = {
            id: Date.now().toString(),
            text: taskText,
            completed: false,
            dueDate: taskDate || null,
            createdAt: new Date().toISOString()
        };
        this.tasks.push(newTask);
        this.saveTasks();
        this.updateDisplay();
        document.getElementById('taskForm').reset();
    }
    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.updateDisplay();
        }
    }

    deleteTask(taskId) {
        if (confirm('¿Estás seguro de que quieres eliminar esta tarea?')) {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.saveTasks();
            this.updateDisplay();
        }
    }
    setFilter(filter) {
        this.currentFilter = filter;
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');

        this.updateDisplay();
    }
    getFilteredTasks() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        switch (this.currentFilter) {
            case 'pending':
                return this.tasks.filter(task => !task.completed);
            case 'completed':
                return this.tasks.filter(task => task.completed);
            case 'overdue':
                return this.tasks.filter(task => {
                    if (!task.dueDate || task.completed) return false;
                    const dueDate = new Date(task.dueDate);
                    dueDate.setHours(0, 0, 0, 0);
                    return dueDate < today;
                });
            case 'today':
                return this.tasks.filter(task => {
                    if (!task.dueDate) return false;
                    const dueDate = new Date(task.dueDate);
                    dueDate.setHours(0, 0, 0, 0);
                    return dueDate.getTime() === today.getTime();
                });
            default:
                return this.tasks;
        }
    }
    formatDate(dateString) {
        const date = new Date(dateString);
        const options = { 
            day: 'numeric', 
            month: 'short', 
            year: 'numeric' 
        };
        return date.toLocaleDateString('es-ES', options);
    }
    getDateStatus(dateString) {
        if (!dateString) return null;

        const today = new Date();
        const dueDate = new Date(dateString);
        today.setHours(0, 0, 0, 0);
        dueDate.setHours(0, 0, 0, 0);

        if (dueDate.getTime() === today.getTime()) {
            return 'today';
        } else if (dueDate < today) {
            return 'overdue';
        } else {
            return 'upcoming';
        }
    }
    createTaskElement(task) {
        const taskDiv = document.createElement('div');
        taskDiv.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskDiv.dataset.taskId = task.id;

        const dateStatus = this.getDateStatus(task.dueDate);
        const dateText = task.dueDate ? this.formatDate(task.dueDate) : '';
        let dateBadge = '';
        if (task.dueDate && !task.completed) {
            const badgeClass = dateStatus === 'overdue' ? 'overdue' : 
                             dateStatus === 'today' ? 'today' : 'upcoming';
            const prefix = dateStatus === 'overdue' ? '¡Vencida! ' : 
                          dateStatus === 'today' ? 'Hoy ' : '';
            dateBadge = `<span class="date-badge ${badgeClass}">${prefix}${dateText}</span>`;
        } else if (task.dueDate) {
            dateBadge = `<span class="date-badge">${dateText}</span>`;
        }
        taskDiv.innerHTML = `
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
            <div class="task-content">
                <div class="task-text ${task.completed ? 'completed' : ''}">${task.text}</div>
                ${task.dueDate ? `<div class="task-date">📅 ${dateBadge}</div>` : ''}
            </div>
            <button class="task-delete">🗑️ Eliminar</button>
        `;
        const checkbox = taskDiv.querySelector('.task-checkbox');
        checkbox.addEventListener('change', () => {
            this.toggleTask(task.id);
        });
        const deleteBtn = taskDiv.querySelector('.task-delete');
        deleteBtn.addEventListener('click', () => {
            this.deleteTask(task.id);
        });
        return taskDiv;
    }
    updateCounters() {
        const pending = this.tasks.filter(t => !t.completed).length;
        const completed = this.tasks.filter(t => t.completed).length;
        const overdue = this.tasks.filter(t => {
            if (!t.dueDate || t.completed) return false;
            const today = new Date();
            const dueDate = new Date(t.dueDate);
            today.setHours(0, 0, 0, 0);
            dueDate.setHours(0, 0, 0, 0);
            return dueDate < today;
        }).length;
        document.getElementById('pendingCount').textContent = pending;
        document.getElementById('completedCount').textContent = completed;
        document.getElementById('overdueCount').textContent = overdue;
    }
    updateDisplay() {
        const container = document.getElementById('taskContainer');
        const filteredTasks = this.getFilteredTasks();
        container.innerHTML = '';

        if (filteredTasks.length === 0) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            emptyState.innerHTML = '<p>📋 No hay tareas para mostrar</p>';
            container.appendChild(emptyState);
        } else {
            filteredTasks.sort((a, b) => {
                if (a.completed !== b.completed) {
                    return a.completed ? 1 : -1;
                }
                
                if (!a.dueDate && !b.dueDate) return 0;
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                
                const dateA = new Date(a.dueDate);
                const dateB = new Date(b.dueDate);
                return dateA - dateB;
            });

            filteredTasks.forEach(task => {
                container.appendChild(this.createTaskElement(task));
            });
        }
        this.updateCounters();
    }
}
document.addEventListener('DOMContentLoaded', () => {
    new TaskManager();
});
