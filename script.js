// Authentication system
const users = [{ username: "admin", password: "admin" }];

// DOM elements
const loginPage = document.getElementById('login-page');
const todoPage = document.getElementById('todo-page');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');
const addTodoForm = document.getElementById('add-todo-form');
const todoList = document.getElementById('todo-list');
const loginError = document.getElementById('login-error');
const todoError = document.getElementById('todo-error');

// State management
let todos = [];
let nextId = 1;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    initializeEventListeners();
});

// Check if user is authenticated
function checkAuthentication() {
    const isAuthenticated = localStorage.getItem('isAuthenticated');
    if (isAuthenticated === 'true') {
        showTodoPage();
        loadTodos();
        fetchExternalTodos();
    } else {
        showLoginPage();
    }
}

// Show login page
function showLoginPage() {
    loginPage.classList.remove('hidden');
    todoPage.classList.add('hidden');
}

// Show todo page
function showTodoPage() {
    loginPage.classList.add('hidden');
    todoPage.classList.remove('hidden');
}

// Initialize event listeners
function initializeEventListeners() {
    // Login form
    loginForm.addEventListener('submit', handleLogin);
    
    // Logout button
    logoutBtn.addEventListener('click', handleLogout);
    
    // Add todo form
    addTodoForm.addEventListener('submit', handleAddTodo);
}

// Handle login
function handleLogin(e) {
    e.preventDefault();
    hideError('login-error');
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    // Validate credentials
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        // Save authentication state
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('username', username);
        
        // Redirect to todo page
        showTodoPage();
        loadTodos();
        fetchExternalTodos();
    } else {
        showError('login-error', 'Credenciales inválidas. Usuario: admin, Contraseña: admin');
    }
}

// Handle logout
function handleLogout() {
    // Clear authentication state
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('username');
    localStorage.removeItem('todos');
    
    // Clear todos array from memory
    todos = [];
    
    // Redirect to login page
    showLoginPage();
    
    // Clear forms
    loginForm.reset();
    addTodoForm.reset();
}

// Handle add todo
function handleAddTodo(e) {
    e.preventDefault();
    hideError('todo-error');
    
    const text = document.getElementById('todo-text').value.trim();
    
    // Validate todo text
    const validation = validateTodoText(text);
    if (!validation.isValid) {
        showError('todo-error', validation.message);
        return;
    }
    
    // Create new todo
    const newTodo = {
        id: nextId++,
        text: text,
        done: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
    };
    
    // Add to todos array
    todos.push(newTodo);
    
    // Save to localStorage
    saveTodos();
    
    // Render todos
    renderTodos();
    
    // Clear form
    addTodoForm.reset();
}

// Validate todo text
function validateTodoText(text) {
    // Check if empty or null
    if (!text || text.trim() === '') {
        return { isValid: false, message: 'El texto de la tarea no puede estar vacío.' };
    }
    
    // Check minimum length
    if (text.length < 10) {
        return { isValid: false, message: 'La tarea debe tener al menos 10 caracteres.' };
    }
    
    // Check if only numbers
    if (/^\d+$/.test(text)) {
        return { isValid: false, message: 'La tarea no puede contener solo números.' };
    }
    
    // Check for duplicates
    const isDuplicate = todos.some(todo => 
        todo.text.toLowerCase() === text.toLowerCase() && !todo.deleted
    );
    
    if (isDuplicate) {
        return { isValid: false, message: 'Ya existe una tarea con este texto.' };
    }
    
    return { isValid: true };
}

// Toggle todo completion
function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.done = !todo.done;
        todo.updatedAt = Date.now();
        saveTodos();
        renderTodos();
    }
}

// Edit todo
function editTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    
    const todoElement = document.querySelector(`[data-id="${id}"]`);
    const textElement = todoElement.querySelector('.todo-text');
    const actionsElement = todoElement.querySelector('.todo-actions');
    
    // Create input field
    const input = document.createElement('input');
    input.type = 'text';
    input.value = todo.text;
    input.className = 'todo-text editing';
    
    // Create save and cancel buttons
    const saveBtn = document.createElement('button');
    saveBtn.textContent = 'Guardar';
    saveBtn.className = 'btn btn-save';
    saveBtn.onclick = () => saveEdit(id, input.value);
    
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancelar';
    cancelBtn.className = 'btn btn-cancel';
    cancelBtn.onclick = () => cancelEdit(id);
    
    // Replace content
    textElement.replaceWith(input);
    actionsElement.innerHTML = '';
    actionsElement.appendChild(saveBtn);
    actionsElement.appendChild(cancelBtn);
    
    // Focus input
    input.focus();
    input.select();
}

// Save edit
function saveEdit(id, newText) {
    const validation = validateTodoText(newText);
    if (!validation.isValid) {
        showError('todo-error', validation.message);
        return;
    }
    
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.text = newText;
        todo.updatedAt = Date.now();
        saveTodos();
        renderTodos();
    }
}

// Cancel edit
function cancelEdit(id) {
    renderTodos();
}

// Delete todo
function deleteTodo(id) {
    if (confirm('¿Estás seguro de que quieres eliminar esta tarea?')) {
        todos = todos.filter(t => t.id !== id);
        saveTodos();
        renderTodos();
    }
}

// Render todos
function renderTodos() {
    // Sort todos by creation date (newest first)
    const sortedTodos = [...todos].sort((a, b) => b.createdAt - a.createdAt);
    
    todoList.innerHTML = '';
    
    if (sortedTodos.length === 0) {
        todoList.innerHTML = '<p class="loading">No hay tareas. ¡Agrega una nueva!</p>';
        return;
    }
    
    sortedTodos.forEach(todo => {
        const todoElement = createTodoElement(todo);
        todoList.appendChild(todoElement);
    });
}

// Create todo element
function createTodoElement(todo) {
    const div = document.createElement('div');
    div.className = `todo-item ${todo.done ? 'completed' : ''}`;
    div.setAttribute('data-id', todo.id);
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.done;
    checkbox.onchange = () => toggleTodo(todo.id);
    
    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text';
    textSpan.textContent = todo.text;
    
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'todo-actions';
    
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Editar';
    editBtn.className = 'btn btn-edit';
    editBtn.onclick = () => editTodo(todo.id);
    
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Eliminar';
    deleteBtn.className = 'btn btn-delete';
    deleteBtn.onclick = () => deleteTodo(todo.id);
    
    const dateDiv = document.createElement('div');
    dateDiv.className = 'todo-date';
    dateDiv.textContent = `Creada: ${new Date(todo.createdAt).toLocaleString()}`;
    if (todo.updatedAt !== todo.createdAt) {
        dateDiv.textContent += ` | Actualizada: ${new Date(todo.updatedAt).toLocaleString()}`;
    }
    
    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);
    
    div.appendChild(checkbox);
    div.appendChild(textSpan);
    div.appendChild(actionsDiv);
    div.appendChild(dateDiv);
    
    return div;
}

// Save todos to localStorage
function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

// Load todos from localStorage
function loadTodos() {
    const savedTodos = localStorage.getItem('todos');
    if (savedTodos) {
        todos = JSON.parse(savedTodos);
        // Update nextId to avoid conflicts
        if (todos.length > 0) {
            nextId = Math.max(...todos.map(t => t.id), 0) + 1;
        } else {
            nextId = 1;
        }
    } else {
        todos = [];
        nextId = 1;
    }
}

// Fetch external todos from API
async function fetchExternalTodos() {
    try {
        const response = await fetch('https://dummyjson.com/custom-response');
        const data = await response.json();
        
        // Check if response has the expected structure
        if (Array.isArray(data)) {
            // Add external todos to our list
            data.forEach(todo => {
                // Check if todo already exists (avoid duplicates)
                const exists = todos.some(t => t.text === todo.text);
                if (!exists) {
                    todos.push({
                        id: nextId++,
                        text: todo.text,
                        done: todo.done,
                        createdAt: todo.createdAt,
                        updatedAt: todo.updatedAt
                    });
                }
            });
            
            // Save updated todos
            saveTodos();
            
            // Re-render todos
            renderTodos();
        }
    } catch (error) {
        console.error('Error fetching external todos:', error);
        // Don't show error to user as this is not critical functionality
    }
}

// Show error message
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = message;
    errorElement.classList.add('show');
}

// Hide error message
function hideError(elementId) {
    const errorElement = document.getElementById(elementId);
    errorElement.classList.remove('show');
}

