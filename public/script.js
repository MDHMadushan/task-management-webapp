const API_URL = 'http://localhost:3001';

const taskForm = document.getElementById('taskForm');
const taskTableBody = document.getElementById('taskTableBody');
const filterPriority = document.getElementById('filterPriority');
const filterStatus = document.getElementById('filterStatus');
const clearFiltersBtn = document.getElementById('clearFilters');
const filterActive = document.getElementById('filterActive');

const completedCount = document.getElementById('completedCount');
const pendingCount = document.getElementById('pendingCount');
const totalCount = document.getElementById('totalCount');
const taskCountNumber = document.getElementById('taskCountNumber');
const taskCountDisplay = document.getElementById('taskCountDisplay');

let allTasks = [];
let currentFilters = { priority: 'All', status: 'All' };


async function fetchTasks() {
    try {
        const response = await fetch(`${API_URL}/tasks`);
        if (!response.ok) throw new Error('Failed to fetch tasks');
        allTasks = await response.json();
        updateStats();
        renderTasks();
    } catch (error) {
        console.error('Error fetching tasks:', error);
        showAlert('Failed to load tasks. Please refresh the page.', 'error');
    }
}


function renderTasks() {
    const filteredTasks = getFilteredTasks();
    const totalTasks = filteredTasks.length;
    const emptyState = document.getElementById('emptyState');
    const taskTable = document.getElementById('taskTable');

    // Update task count display
    taskCountNumber.textContent = totalTasks;
    if (totalTasks === 0) {
        taskCountDisplay.textContent = 'No tasks found';
        taskCountDisplay.style.color = 'var(--text-muted)';
    } else if (isFilterActive()) {
        taskCountDisplay.textContent = `Showing ${totalTasks} filtered task${totalTasks > 1 ? 's' : ''}`;
        taskCountDisplay.style.color = 'var(--primary-light)';
    } else {
        taskCountDisplay.textContent = `Showing all ${totalTasks} task${totalTasks > 1 ? 's' : ''}`;
        taskCountDisplay.style.color = 'var(--text-secondary)';
    }

    // Show/hide table and empty state
    if (filteredTasks.length === 0) {
        taskTable.style.display = 'none';
        emptyState.style.display = 'block';
        document.getElementById('emptyMessage').textContent = 
            isFilterActive() ? 'No tasks match your filters' : 'Create your first task to get started!';
        return;
    }

    taskTable.style.display = 'table';
    emptyState.style.display = 'none';

    // Render table rows
    taskTableBody.innerHTML = filteredTasks.map((task, index) => createTableRow(task, index)).join('');

    // Attach event listeners
    document.querySelectorAll('.btn-table-delete').forEach(btn => {
        btn.addEventListener('click', () => deleteTask(btn.dataset.id));
    });

    document.querySelectorAll('.btn-table-edit').forEach(btn => {
        btn.addEventListener('click', () => editTask(btn.dataset.id));
    });

    document.querySelectorAll('.status-select-table').forEach(select => {
        select.addEventListener('change', () => {
            updateStatus(select.dataset.id, select.value);
        });
    });
}


// CREATE TABLE ROW

function createTableRow(task, index) {
    const isCompleted = task.status === 'Completed';
    const priorityClass = `priority-${task.priority}`;
    const statusClass = `status-${task.status}`;
    
    const dueDate = new Date(task.due_date);
    const formattedDate = dueDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });

   
    const isOverdue = task.status !== 'Completed' && new Date(task.due_date) < new Date();
    const overdueClass = isOverdue ? 'overdue' : '';

    // Get priority icon
    const priorityIcons = {
        'High': '🔴',
        'Medium': '🟡',
        'Low': '🟢'
    };

    // Generate random color for title icon
    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];
    const colorIndex = index % colors.length;

    // Truncate description
    const desc = task.description || '';
    const descDisplay = desc.length > 50 ? desc.substring(0, 50) + '...' : desc;

    return `
        <tr class="${isCompleted ? 'row-completed' : ''}">
            <!-- Task Title -->
            <td>
                <div class="task-title-cell">
                    <span class="title-icon" style="background: ${colors[colorIndex]}20; color: ${colors[colorIndex]}">
                        <i class="fas fa-tasks"></i>
                    </span>
                    <span class="title-text ${isCompleted ? 'completed-task' : ''}">
                        ${escapeHtml(task.title)}
                    </span>
                </div>
            </td>
            
            <!-- Description -->
            <td>
                <div class="task-desc-cell" title="${escapeHtml(desc)}">
                    ${desc ? escapeHtml(descDisplay) : '<span style="color: var(--text-muted); font-style: italic;">No description</span>'}
                </div>
            </td>
            
            <!-- Priority -->
            <td>
                <span class="priority-badge-table ${priorityClass}">
                    ${priorityIcons[task.priority]} ${task.priority}
                </span>
            </td>
            
            <!-- Due Date -->
            <td>
                <span class="due-date-cell ${overdueClass}">
                    <i class="far ${isOverdue ? 'fa-clock' : 'fa-calendar-alt'}"></i>
                    ${formattedDate}
                    ${isOverdue ? ' <span style="font-size: 0.7rem; color: #ef4444;">(Overdue)</span>' : ''}
                </span>
            </td>
            
            <!-- Status -->
            <td>
                <span class="status-badge-table ${statusClass}">
                    ${task.status === 'Pending' ? '⏳' : task.status === 'In Progress' ? '🔄' : '✅'} 
                    ${task.status}
                </span>
            </td>
            
            <!-- Actions -->
            <td>
                <div class="table-actions">
                    <button class="btn-table-action btn-table-edit" data-id="${task.id}" title="Edit Task">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-table-action btn-table-delete" data-id="${task.id}" title="Delete Task">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                    <select class="status-select-table" data-id="${task.id}" title="Change Status">
                        <option value="Pending" ${task.status === 'Pending' ? 'selected' : ''}>⏳ Pending</option>
                        <option value="In Progress" ${task.status === 'In Progress' ? 'selected' : ''}>🔄 In Progress</option>
                        <option value="Completed" ${task.status === 'Completed' ? 'selected' : ''}>✅ Completed</option>
                    </select>
                </div>
            </td>
        </tr>
    `;
}


// FILTER FUNCTIONS

function getFilteredTasks() {
    const priorityFilter = filterPriority.value;
    const statusFilter = filterStatus.value;
    
    currentFilters.priority = priorityFilter;
    currentFilters.status = statusFilter;

    return allTasks.filter(task => {
        const priorityMatch = priorityFilter === 'All' || task.priority === priorityFilter;
        const statusMatch = statusFilter === 'All' || task.status === statusFilter;
        return priorityMatch && statusMatch;
    });
}

function isFilterActive() {
    return filterPriority.value !== 'All' || filterStatus.value !== 'All';
}

function updateFilterTags() {
    const tags = [];
    if (filterPriority.value !== 'All') {
        tags.push(`Priority: ${filterPriority.value}`);
    }
    if (filterStatus.value !== 'All') {
        tags.push(`Status: ${filterStatus.value}`);
    }
    
    if (tags.length > 0) {
        filterActive.innerHTML = tags.map(tag => 
            `<span class="filter-tag"><i class="fas fa-check-circle"></i> ${tag}</span>`
        ).join('');
    } else {
        filterActive.innerHTML = '';
    }
}

function clearFilters() {
    filterPriority.value = 'All';
    filterStatus.value = 'All';
    updateFilterTags();
    renderTasks();
}


// Add Task
async function addTask(event) {
    event.preventDefault();
    
    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const priority = document.getElementById('priority').value;
    const dueDate = document.getElementById('dueDate').value;
    
    if (!title || !priority || !dueDate) {
        showAlert('Please fill in all required fields', 'error');
        return;
    }
    
    const isEditing = taskForm.dataset.editId;
    
    try {
        let response;
        if (isEditing) {
            const taskId = isEditing;
            response = await fetch(`${API_URL}/tasks/${taskId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    title, 
                    description, 
                    priority, 
                    due_date: dueDate,
                    status: document.getElementById('editStatus')?.value || 'Pending'
                })
            });
            delete taskForm.dataset.editId;
            delete taskForm.dataset.editStatus;
            document.querySelector('.btn-primary-custom').innerHTML = '<i class="fas fa-plus"></i> Add Task';
        } else {
            response = await fetch(`${API_URL}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, description, priority, due_date: dueDate })
            });
        }
        
        if (!response.ok) throw new Error('Failed to save task');
        
        taskForm.reset();
        document.getElementById('dueDate').value = new Date().toISOString().split('T')[0];
        await fetchTasks();
        showAlert(isEditing ? 'Task updated successfully!' : 'Task added successfully!', 'success');
    } catch (error) {
        console.error('Error saving task:', error);
        showAlert('Failed to save task. Please try again.', 'error');
    }
}

// Delete Task
async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Failed to delete task');
        
        await fetchTasks();
        showAlert('Task deleted successfully!', 'success');
    } catch (error) {
        console.error('Error deleting task:', error);
        showAlert('Failed to delete task. Please try again.', 'error');
    }
}

// Edit Task
function editTask(id) {
    const task = allTasks.find(t => t.id == id);
    if (!task) return;
    
    document.getElementById('title').value = task.title;
    document.getElementById('description').value = task.description || '';
    document.getElementById('priority').value = task.priority;
    document.getElementById('dueDate').value = task.due_date;
    
    let statusField = document.getElementById('editStatus');
    if (!statusField) {
        statusField = document.createElement('input');
        statusField.type = 'hidden';
        statusField.id = 'editStatus';
        taskForm.appendChild(statusField);
    }
    statusField.value = task.status;
    
    document.querySelector('.btn-primary-custom').innerHTML = '<i class="fas fa-save"></i> Update Task';
    taskForm.dataset.editId = id;
    
    document.querySelector('.add-task-card').scrollIntoView({ behavior: 'smooth' });
    showAlert('Editing task: Update and click Update Task', 'success');
}

// Update Status
async function updateStatus(id, status) {
    try {
        const response = await fetch(`${API_URL}/tasks/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        
        if (!response.ok) throw new Error('Failed to update status');
        
        await fetchTasks();
        showAlert('Status updated successfully!', 'success');
    } catch (error) {
        console.error('Error updating status:', error);
        showAlert('Failed to update status. Please try again.', 'error');
        await fetchTasks();
    }
}


function updateStats() {
    const total = allTasks.length;
    const completed = allTasks.filter(t => t.status === 'Completed').length;
    const pending = total - completed;
    
    completedCount.textContent = completed;
    pendingCount.textContent = pending;
    totalCount.textContent = total;
}


function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showAlert(message, type = 'success') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert-custom alert-${type}`;
    alertDiv.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
        <button class="alert-close" onclick="this.parentElement.remove()">&times;</button>
    `;
    
    const mainSection = document.querySelector('.main-section .container');
    mainSection.insertBefore(alertDiv, mainSection.firstChild);
    
    setTimeout(() => {
        if (alertDiv.parentElement) {
            alertDiv.style.opacity = '0';
            alertDiv.style.transform = 'translateY(-10px)';
            setTimeout(() => alertDiv.remove(), 300);
        }
    }, 4000);
}


taskForm.addEventListener('submit', addTask);

filterPriority.addEventListener('change', () => {
    updateFilterTags();
    renderTasks();
});

filterStatus.addEventListener('change', () => {
    updateFilterTags();
    renderTasks();
});

clearFiltersBtn.addEventListener('click', clearFilters);


document.addEventListener('DOMContentLoaded', () => {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('dueDate').value = today;
    fetchTasks();
});