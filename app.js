// Database Simulation using LocalStorage
function getDB() {
  const defaultDB = { users: [], tasks: [], projects: [] };
  const dbStr = localStorage.getItem('task_manager_db');
  const db = dbStr ? JSON.parse(dbStr) : defaultDB;
  if (!db.projects) db.projects = []; // Migration for older db versions
  return db;
}

function saveDB(db) {
  localStorage.setItem('task_manager_db', JSON.stringify(db));
}

// Global user profile loader
function loadUserProfile() {
  const user = JSON.parse(localStorage.getItem('user'));
  
  // Protect routes - if no user and not on auth pages, redirect to login
  const path = window.location.pathname;
  if (!user && !path.includes('index') && !path.includes('signup') && path !== '/' && !path.endsWith('/')) {
    window.location.href = 'index.html';
    return;
  }
  
  if (!user) return;
  
  const nameElems = document.querySelectorAll('.user-profile .font-weight-600, .user-profile div:nth-child(2) div:first-child');
  const roleElems = document.querySelectorAll('.user-profile .text-muted');
  const avatarElems = document.querySelectorAll('.user-profile .avatar');
  
  nameElems.forEach(el => el.textContent = user.name);
  roleElems.forEach(el => el.textContent = user.role);
  avatarElems.forEach(el => el.textContent = user.name.substring(0, 2).toUpperCase());
}

document.addEventListener('DOMContentLoaded', () => {
  loadUserProfile();

  // Login Form Interceptor
  const loginForm = document.querySelector('form[action="dashboard.html"]');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value;
      
      const db = getDB();
      const user = db.users.find(u => u.email === email && u.password === password);
      
      if (user) {
        localStorage.setItem('user', JSON.stringify({ id: user.id, name: user.name, email: user.email, role: user.role }));
        window.location.href = 'dashboard.html';
      } else {
        alert('Invalid credentials! Debug Info: Database currently has ' + db.users.length + ' users registered. Tried to log in with: ' + email);
      }
    });
  }

  // Signup Form Interceptor
  const signupForm = document.querySelector('form[action="index.html"]');
  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value;
      const role = document.getElementById('role').value;
      
      const db = getDB();
      if (db.users.some(u => u.email === email)) {
        alert('Email already exists!');
        return;
      }
      
      const newUser = { id: Date.now(), name, email, password, role };
      db.users.push(newUser);
      saveDB(db);
      
      alert('Account created successfully! You can now sign in.');
      window.location.href = 'index.html';
    });
  }

  // Project Creation Form Interceptor
  const projectFormModal = document.getElementById('new-project');
  if (projectFormModal) {
    const projectForm = projectFormModal.querySelector('form');
    projectForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = JSON.parse(localStorage.getItem('user'));
      if (!user || user.role !== 'ADMIN') {
        alert('Only Project Admins can create projects.');
        return;
      }

      const pname = document.getElementById('pname').value;
      const desc = document.getElementById('desc').value;
      const members = projectForm.querySelectorAll('input')[1].value;
      
      const db = getDB();
      db.projects.push({
        id: Date.now(),
        title: pname,
        description: desc,
        members: members || 'None',
        creator_id: user.id,
        creator_name: user.name
      });
      saveDB(db);
      
      alert('Project saved successfully!');
      window.location.href = '#'; 
      window.location.reload(); 
    });
  }

  // Task Creation Form Interceptor
  const taskFormModal = document.getElementById('new');
  if (taskFormModal && !projectFormModal) {
    const taskForm = taskFormModal.querySelector('form');
    taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = JSON.parse(localStorage.getItem('user'));
      if (!user || user.role !== 'ADMIN') {
        alert('Only Project Admins can create tasks.');
        return;
      }

      const inputs = taskForm.querySelectorAll('input, select, textarea');
      const title = inputs[0].value;
      const desc = inputs[1].value;
      const due_date = inputs[2].value;
      const priority = inputs[3].value;
      
      // Grab Assignee name
      const assigneeSelect = inputs.length > 4 ? inputs[4] : null;
      let assignee_name = user.name;
      if (assigneeSelect && assigneeSelect.tagName === 'SELECT') {
        assignee_name = assigneeSelect.options[assigneeSelect.selectedIndex].text;
      }
      
      const db = getDB();
      db.tasks.push({
        id: Date.now(),
        title,
        description: desc,
        due_date,
        priority,
        status: 'TO DO',
        creator_id: user.id,
        assignee_name: assignee_name
      });
      saveDB(db);
      
      alert('Task saved successfully!');
      window.location.href = '#'; 
      window.location.reload(); 
    });
  }

  // Fetch and render projects dynamically
  if (window.location.pathname.includes('projects')) {
    const db = getDB();
    const projects = db.projects;
    const grid = document.querySelector('.projects-grid');
    
    if (grid) {
      grid.innerHTML = '';
      
      projects.forEach(project => {
        const totalTasks = db.tasks.length > 0 ? Math.floor(Math.random() * 5) : 0;
        const completedTasks = db.tasks.length > 0 ? Math.floor(Math.random() * totalTasks) : 0;

        const card = document.createElement('div');
        card.className = 'project-card';
        card.innerHTML = `
          <div class="project-header">
            <div>
              <h3 style="font-size: 1.25rem; margin-bottom: 0.2rem;">${project.title}</h3>
              <p style="color: var(--text-muted); font-size: 0.9rem;">${project.description}</p>
            </div>
            <span class="role-badge" style="background: rgba(99, 102, 241, 0.1); color: var(--text-main); border: 1px solid var(--panel-border);">Admin</span>
          </div>

          <div style="margin-top: 1rem; color: var(--text-muted); font-size: 0.9rem;">
            Members: ${project.creator_name}, ${project.members}
          </div>

          <div class="project-stats">
            <div>
              <div style="font-size: 1.2rem; font-weight: bold; color: var(--text-main);">${totalTasks}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">Total Tasks</div>
            </div>
            <div>
              <div style="font-size: 1.2rem; font-weight: bold; color: var(--success);">${completedTasks}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">Completed</div>
            </div>
            <div style="margin-left: auto;">
               <button onclick="deleteProject(${project.id})" style="border: none; background: transparent; cursor: pointer; color: var(--danger); font-size: 0.8rem; padding-top: 0.5rem;">Delete</button>
            </div>
          </div>
        `;
        grid.appendChild(card);
      });
      
      if (projects.length === 0) {
        grid.innerHTML = `<div style="padding: 2rem; color: var(--text-muted);">No projects yet. Create one!</div>`;
      }
    }
  }

  // Fetch and render tasks on the Kanban board dynamically
  if (window.location.pathname.includes('tasks')) {
    const db = getDB();
    const tasks = db.tasks;
    
    const columns = document.querySelectorAll('.column');
    if (columns.length >= 3) {
      columns.forEach(col => {
        const header = col.querySelector('.column-header');
        col.innerHTML = '';
        col.appendChild(header);
      });
      
      tasks.forEach(task => {
        let colIndex = 0; // TO DO
        if (task.status === 'IN PROGRESS') colIndex = 1;
        if (task.status === 'DONE') colIndex = 2;
        
        let priorityClass = 'priority-low';
        let priorityText = 'Low Priority';
        if (task.priority === 'HIGH' || task.priority === 'High') {
          priorityClass = 'priority-high';
          priorityText = 'High Priority';
        } else if (task.priority === 'MEDIUM' || task.priority === 'Medium') {
          priorityClass = 'priority-med';
          priorityText = 'Medium Priority';
        }
        
        let nextStatus = '';
        if (task.status === 'TO DO') nextStatus = 'IN PROGRESS';
        else if (task.status === 'IN PROGRESS') nextStatus = 'DONE';
        
        const moveBtn = nextStatus ? `<button onclick="updateTaskStatus(${task.id}, '${nextStatus}')" style="border: none; background: var(--panel-border); border-radius: 4px; padding: 2px 6px; cursor: pointer; color: var(--text-main); font-size: 0.7rem; font-weight: 500;">Move →</button>` : '';

        const card = document.createElement('div');
        card.className = 'task-card';
        card.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.4rem;">
            <div class="task-title" style="margin-bottom: 0;">${task.title}</div>
            <div style="display: flex; gap: 8px; align-items: center;">
              ${moveBtn}
              <button onclick="editTask(${task.id})" style="border: none; background: transparent; cursor: pointer; color: var(--secondary); font-size: 0.75rem;">Edit</button>
              <button onclick="deleteTask(${task.id})" style="border: none; background: transparent; cursor: pointer; color: var(--danger); font-size: 0.75rem;">Del</button>
            </div>
          </div>
          <div style="color: var(--text-muted); font-size: 0.85rem;">${task.description || ''}</div>
          <div class="task-meta">
            <span class="${priorityClass}">${priorityText}</span>
            <span>${task.due_date || 'No Date'}</span>
          </div>
        `;
        columns[colIndex].appendChild(card);
      });
      
      columns.forEach(col => {
        const badge = col.querySelector('.badge');
        if (badge) {
          badge.textContent = col.querySelectorAll('.task-card').length;
        }
      });
    }
  }

  // Dashboard logic: Realistic dynamic data
  if (window.location.pathname.includes('dashboard')) {
    const db = getDB();
    const tasks = db.tasks;
    
    // Calculate stats
    const totalTasks = tasks.length;
    const inProgressTasks = tasks.filter(t => t.status === 'IN PROGRESS').length;
    const completedTasks = tasks.filter(t => t.status === 'DONE').length;
    
    const today = new Date().toISOString().split('T')[0];
    const overdueTasks = tasks.filter(t => t.status !== 'DONE' && t.due_date && t.due_date < today).length;
    
    const statValues = document.querySelectorAll('.stat-value');
    if (statValues.length >= 4) {
      statValues[0].textContent = totalTasks;
      statValues[1].textContent = inProgressTasks;
      statValues[2].textContent = completedTasks;
      statValues[3].textContent = overdueTasks;
    }
    
    // Render Recent Tasks table
    const tbody = document.querySelector('tbody');
    if (tbody) {
      tbody.innerHTML = '';
      const recentTasks = [...tasks].reverse().slice(0, 5); // top 5 recent
      recentTasks.forEach(task => {
        let badgeStyle = 'background: #e4e4e7; color: var(--secondary);';
        if (task.status === 'DONE') badgeStyle = 'background: rgba(16, 185, 129, 0.1); color: var(--success);';
        if (task.status === 'IN PROGRESS') badgeStyle = 'background: rgba(245, 158, 11, 0.1); color: var(--warning);';
        
        const assignee = task.assignee_name || 'User';
        const initials = assignee.substring(0, 2).toUpperCase();

        const tr = document.createElement('tr');
        tr.style = "border-top: 1px solid var(--panel-border);";
        tr.innerHTML = `
          <td style="padding: 1rem 1.5rem; font-weight: 500;">${task.title}</td>
          <td style="padding: 1rem 1.5rem; color: var(--text-muted);">${task.priority || 'Medium'}</td>
          <td style="padding: 1rem 1.5rem;">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <div class="avatar" style="width: 24px; height: 24px; font-size: 0.7rem;">${initials}</div>
              ${assignee}
            </div>
          </td>
          <td style="padding: 1rem 1.5rem;"><span class="badge" style="${badgeStyle}">${task.status}</span></td>
        `;
        tbody.appendChild(tr);
      });
      
      if (recentTasks.length === 0) {
        tbody.innerHTML = `
          <tr style="border-top: 1px solid var(--panel-border);">
            <td colspan="4" style="padding: 2rem; text-align: center; color: var(--text-muted);">No tasks yet. Create one!</td>
          </tr>
        `;
      }
    }
  }
});

// Global functions
window.deleteTask = function(id) {
  if (confirm("Are you sure you want to delete this task?")) {
    const db = getDB();
    db.tasks = db.tasks.filter(t => t.id !== id);
    saveDB(db);
    window.location.reload();
  }
};

window.updateTaskStatus = function(id, newStatus) {
  const db = getDB();
  const task = db.tasks.find(t => t.id === id);
  if (task) {
    task.status = newStatus;
    saveDB(db);
    window.location.reload();
  }
};

window.editTask = function(id) {
  const db = getDB();
  const task = db.tasks.find(t => t.id === id);
  if (!task) return;
  
  const newTitle = prompt("Edit Task Title:", task.title);
  if (newTitle === null) return; // User cancelled
  
  task.title = newTitle.trim() || task.title;
  saveDB(db);
  window.location.reload();
};

window.deleteProject = function(id) {
  if (confirm("Are you sure you want to delete this project?")) {
    const db = getDB();
    db.projects = db.projects.filter(p => p.id !== id);
    saveDB(db);
    window.location.reload();
  }
};
