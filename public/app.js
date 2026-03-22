// API 基础 URL
const API_URL = window.location.origin;

// 当前选中的任务
let currentTaskId = null;
let currentTaskResult = null;
let currentTaskTitle = null;

// 会话 token
let sessionToken = localStorage.getItem('sessionToken');

// 检查登录状态
async function checkAuth() {
  if (!sessionToken) {
    window.location.href = '/login.html';
    return false;
  }
  
  try {
    const response = await fetch(`${API_URL}/api/verify`, {
      headers: { 'x-session-token': sessionToken }
    });
    const data = await response.json();
    if (!data.valid) {
      localStorage.removeItem('sessionToken');
      window.location.href = '/login.html';
      return false;
    }
    return true;
  } catch (error) {
    console.error('验证失败:', error);
    window.location.href = '/login.html';
    return false;
  }
}

// 退出登录
async function logout() {
  try {
    await fetch(`${API_URL}/api/logout`, {
      method: 'POST',
      headers: { 'x-session-token': sessionToken }
    });
  } catch (e) {}
  localStorage.removeItem('sessionToken');
  window.location.href = '/login.html';
}

// 页面加载时检查认证
document.addEventListener('DOMContentLoaded', async () => {
  const authenticated = await checkAuth();
  if (authenticated) {
    document.getElementById('mainContent').style.display = 'block';
    loadTasks();
    loadStats();
  }
});

// 打开添加任务模态框
function openAddTaskModal() {
  document.getElementById('addTaskModal').style.display = 'block';
  // 清空表单
  document.getElementById('newTaskTitle').value = '';
  document.getElementById('newTaskPriority').value = 'medium';
  document.getElementById('newTaskAssignee').value = '';
  document.getElementById('newTaskDueDate').value = '';
  document.getElementById('newTaskDescription').value = '';
}

// 关闭添加任务模态框
function closeAddTaskModal() {
  document.getElementById('addTaskModal').style.display = 'none';
}

// 提交新任务
async function submitNewTask() {
  const title = document.getElementById('newTaskTitle').value;
  const priority = document.getElementById('newTaskPriority').value;
  const assignee = document.getElementById('newTaskAssignee').value;
  const dueDate = document.getElementById('newTaskDueDate').value;
  const description = document.getElementById('newTaskDescription').value;

  if (!title || title.trim().length === 0) {
    alert('请输入任务标题');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-token': sessionToken
      },
      body: JSON.stringify({ title, priority, assignee, dueDate, description, type: 'task' })
    });

    if (response.ok) {
      closeAddTaskModal();
      loadTasks();
      loadStats();
    } else if (response.status === 401) {
      window.location.href = '/login.html';
    } else {
      throw new Error('添加失败');
    }
  } catch (error) {
    console.error('添加任务失败:', error);
    alert('添加任务失败，请重试');
  }
}

// 打开添加 Idea 模态框
function openAddIdeaModal() {
  document.getElementById('addIdeaModal').style.display = 'block';
  // 清空表单
  document.getElementById('newIdeaTitle').value = '';
  document.getElementById('newIdeaPriority').value = 'medium';
  document.getElementById('newIdeaDescription').value = '';
  // 检查 Idea 数量限制
  loadStats();
}

// 关闭添加 Idea 模态框
function closeAddIdeaModal() {
  document.getElementById('addIdeaModal').style.display = 'none';
}

// 提交新 Idea
async function submitNewIdea() {
  const title = document.getElementById('newIdeaTitle').value;
  const priority = document.getElementById('newIdeaPriority').value;
  const description = document.getElementById('newIdeaDescription').value;

  if (!title || title.trim().length === 0) {
    alert('请输入 Idea 标题');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/api/ideas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-token': sessionToken
      },
      body: JSON.stringify({ title, priority, description })
    });

    const data = await response.json();
    
    if (response.ok) {
      closeAddIdeaModal();
      loadTasks();
      loadStats();
      alert('✅ Idea 添加成功！记得慎重考虑每个 Idea 的价值哦～');
    } else if (response.status === 400) {
      alert(`⚠️ ${data.error}`);
    } else if (response.status === 401) {
      window.location.href = '/login.html';
    } else {
      throw new Error('添加失败');
    }
  } catch (error) {
    console.error('添加 Idea 失败:', error);
    alert('添加 Idea 失败，请重试');
  }
}

// 任务表单提交
document.getElementById('taskForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const title = document.getElementById('taskTitle').value;
  const priority = document.getElementById('taskPriority').value;
  const assignee = document.getElementById('taskAssignee').value;
  const dueDate = document.getElementById('taskDueDate').value;
  const description = document.getElementById('taskDescription').value;

  try {
    const response = await fetch(`${API_URL}/api/tasks`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-session-token': sessionToken
      },
      body: JSON.stringify({ title, priority, assignee, dueDate, description, type: 'task' })
    });

    if (response.ok) {
      document.getElementById('taskForm').reset();
      loadTasks();
      loadStats();
    } else if (response.status === 401) {
      window.location.href = '/login.html';
    } else {
      throw new Error('添加失败');
    }
  } catch (error) {
    console.error('添加任务失败:', error);
    alert('添加任务失败，请重试');
  }
});

// Idea 表单提交
document.getElementById('ideaForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const title = document.getElementById('ideaTitle').value;
  const priority = document.getElementById('ideaPriority').value;
  const description = document.getElementById('ideaDescription').value;

  try {
    const response = await fetch(`${API_URL}/api/ideas`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-session-token': sessionToken
      },
      body: JSON.stringify({ title, priority, description })
    });

    const data = await response.json();
    
    if (response.ok) {
      document.getElementById('ideaForm').reset();
      loadTasks();
      loadStats();
      alert('✅ Idea 添加成功！记得慎重考虑每个 Idea 的价值哦～');
    } else if (response.status === 400) {
      alert(`⚠️ ${data.error}`);
    } else if (response.status === 401) {
      window.location.href = '/login.html';
    } else {
      throw new Error('添加失败');
    }
  } catch (error) {
    console.error('添加 Idea 失败:', error);
    alert('添加 Idea 失败，请重试');
  }
});

// 加载任务
async function loadTasks() {
  try {
    const response = await fetch(`${API_URL}/api/tasks`, {
      headers: { 'x-session-token': sessionToken }
    });
    if (response.status === 401) {
      window.location.href = '/login.html';
      return;
    }
    const tasks = await response.json();
    renderTasks(tasks);
  } catch (error) {
    console.error('加载任务失败:', error);
  }
}

// 加载统计
async function loadStats() {
  try {
    const response = await fetch(`${API_URL}/api/stats`, {
      headers: { 'x-session-token': sessionToken }
    });
    if (response.status === 401) {
      window.location.href = '/login.html';
      return;
    }
    const stats = await response.json();
    
    document.getElementById('stat-total').textContent = stats.total;
    document.getElementById('stat-ideas').textContent = stats.ideas;
    document.getElementById('stat-todo').textContent = stats.todo;
    document.getElementById('stat-inprogress').textContent = stats.inProgress;
    document.getElementById('stat-done').textContent = stats.done;
    
    document.getElementById('count-ideas').textContent = stats.ideas;
    document.getElementById('count-todo').textContent = stats.todo;
    document.getElementById('count-inprogress').textContent = stats.inProgress;
    document.getElementById('count-done').textContent = stats.done;
    
    // 更新 Idea 数量警告（仅在添加 Idea 模态框打开时显示）
    const warningEl = document.getElementById('ideaLimitWarning');
    if (warningEl) {
      document.getElementById('currentIdeas').textContent = stats.ideas;
      document.getElementById('maxIdeas').textContent = stats.maxIdeas;
      
      if (stats.ideas >= stats.maxIdeas) {
        warningEl.style.display = 'block';
      } else {
        warningEl.style.display = 'none';
      }
    }
  } catch (error) {
    console.error('加载统计失败:', error);
  }
}

// 渲染任务
function renderTasks(tasks) {
  const ideaList = document.getElementById('list-ideas');
  const todoList = document.getElementById('list-todo');
  const inProgressList = document.getElementById('list-inprogress');
  const doneList = document.getElementById('list-done');
  
  ideaList.innerHTML = '';
  todoList.innerHTML = '';
  inProgressList.innerHTML = '';
  doneList.innerHTML = '';

  const ideaTasks = tasks.filter(t => t.type === 'idea');
  const regularTasks = tasks.filter(t => t.type === 'task');

  // 渲染 Idea
  if (ideaTasks.length === 0) {
    ideaList.innerHTML = '<div class="empty-state"><p>暂无 Idea</p><p>有好想法时添加到这里吧！</p></div>';
  } else {
    ideaTasks.forEach(task => {
      const card = createTaskCard(task, true);
      ideaList.appendChild(card);
    });
  }

  // 渲染普通任务
  if (regularTasks.length === 0) {
    todoList.innerHTML = '<div class="empty-state"><p>暂无任务</p><p>点击上方表单添加第一个任务吧！</p></div>';
  } else {
    regularTasks.forEach(task => {
      const card = createTaskCard(task, false);
      
      if (task.status === 'todo') {
        todoList.appendChild(card);
      } else if (task.status === 'in-progress') {
        inProgressList.appendChild(card);
      } else if (task.status === 'done') {
        doneList.appendChild(card);
      }
    });
  }
}

// 创建任务卡片
function createTaskCard(task, isIdea) {
  const card = document.createElement('div');
  card.className = `task-card priority-${task.priority}${isIdea ? ' idea-card' : ''}`;
  card.onclick = (e) => {
    // 如果点击的是结果预览区域，直接打开结果弹窗
    if (e.target.closest('.task-result-preview')) {
      e.stopPropagation();
      currentTaskId = task.id;
      currentTaskResult = task.result;
      currentTaskTitle = task.title;
      console.log('点击结果预览，result 内容:', task.result ? '有内容，长度:' + task.result.length : '无内容');
      viewResult();
    } else {
      openModal(task);
    }
  };
  
  const priorityEmoji = { high: '🔴', medium: '🟡', low: '🟢' };
  const hasResult = task.result && task.result.trim().length > 0;
  
  card.innerHTML = `
    <div class="task-card-header">
      <div class="task-title">${isIdea ? '💡 ' : ''}${escapeHtml(task.title)} ${hasResult ? '<span style="font-size:0.75rem; background:#86efac; color:#065f46; padding:2px 6px; border-radius:4px; margin-left:8px;">✅ 有结果</span>' : ''}</div>
    </div>
    <div class="task-meta">
      ${task.assignee ? `<span class="task-assignee">👤 ${escapeHtml(task.assignee)}</span>` : ''}
      ${task.dueDate ? `<span class="task-due-date">📅 ${task.dueDate}</span>` : ''}
      <span>${priorityEmoji[task.priority] || '🟡'} 优先级</span>
    </div>
    ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
    ${hasResult ? `<div class="task-result-preview">📝 <strong>结果摘要：</strong>${escapeHtml(task.result.substring(0, 100))}${task.result.length > 100 ? '...' : ''} <span style="color:#059669; font-weight:600; margin-left:8px;">👉 点击查看详情</span></div>` : ''}
  `;
  
  return card;
}

// 从文本中提取文件路径
function extractFilePaths(text) {
  if (!text) return [];
  // 匹配 /root/.openclaw/workspace/ 开头的文件路径，排除 markdown 符号
  const regex = /(\/root\/\.openclaw\/workspace\/[^\s\)\]"'<>`]+)/g;
  let matches = text.match(regex) || [];
  
  // 清理路径末尾的标点符号
  matches = matches.map(path => path.replace(/[.,;:!?]+$/, ''));
  
  return [...new Set(matches)]; // 去重
}

// 渲染附件下载区域
function renderAttachments(task) {
  const attachments = [];
  
  // 从描述中提取
  if (task.description) {
    extractFilePaths(task.description).forEach(path => {
      attachments.push({ path, source: '描述' });
    });
  }
  
  // 从结果中提取
  if (task.result) {
    extractFilePaths(task.result).forEach(path => {
      attachments.push({ path, source: '结果' });
    });
  }
  
  // 从更新中提取
  if (task.updates) {
    task.updates.forEach((update, index) => {
      extractFilePaths(update.content).forEach(path => {
        attachments.push({ path, source: `更新${index + 1}` });
      });
    });
  }
  
  // 去重
  const uniqueAttachments = [];
  const seen = new Set();
  attachments.forEach(att => {
    if (!seen.has(att.path)) {
      seen.add(att.path);
      uniqueAttachments.push(att);
    }
  });
  
  return uniqueAttachments;
}

// 下载文件
async function downloadFile(filePath, fileName) {
  try {
    const encodedPath = encodeURIComponent(filePath);
    const response = await fetch(`${API_URL}/api/tasks/${currentTaskId}/download/${encodedPath}`, {
      headers: { 'x-session-token': sessionToken }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '下载失败');
    }
    
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('下载失败:', error);
    alert(`下载失败：${error.message}`);
  }
}

// 打开模态框
function openModal(task) {
  currentTaskId = task.id;
  document.getElementById('modalTaskId').value = task.id;
  document.getElementById('modalTaskType').value = task.type || 'task';
  document.getElementById('modalTitleInput').value = task.title;
  document.getElementById('modalType').value = task.type || 'task';
  document.getElementById('modalStatus').value = task.status;
  document.getElementById('modalPriority').value = task.priority;
  document.getElementById('modalAssignee').value = task.assignee || '';
  document.getElementById('modalDueDate').value = task.dueDate || '';
  document.getElementById('modalDescription').value = task.description || '';
  document.getElementById('modalResult').value = task.result || '';
  
  // 渲染附件下载区域
  const attachments = renderAttachments(task);
  const attachmentsContainer = document.getElementById('modalAttachments');
  
  if (attachments.length > 0) {
    let html = '<div style="margin-top: 15px; padding: 12px; background: #f0f9ff; border: 1px solid #7dd3fc; border-radius: 8px;">';
    html += '<h4 style="margin: 0 0 10px 0; color: #0369a1; font-size: 0.95rem;">📎 相关报告/文件</h4>';
    html += '<div style="display: flex; flex-direction: column; gap: 8px;">';
    attachments.forEach(att => {
      const fileName = att.path.split('/').pop();
      html += `
        <button onclick="downloadFile('${att.path.replace(/'/g, "\\'")}', '${fileName.replace(/'/g, "\\'")}')"
           style="display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: white; border: 1px solid #e0f2fe; border-radius: 6px; cursor: pointer; transition: all 0.2s; width: 100%; text-align: left;"
           onmouseover="this.style.background='#e0f2fe'" onmouseout="this.style.background='white'">
          <span style="font-size: 1.2rem;">📄</span>
          <div style="flex: 1;">
            <div style="font-weight: 500; font-size: 0.9rem;">${fileName}</div>
            <div style="font-size: 0.75rem; color: #64748b;">来源：${att.source}</div>
          </div>
          <span style="font-size: 0.85rem; color: #0284c7;">⬇️ 下载</span>
        </button>
      `;
    });
    html += '</div></div>';
    attachmentsContainer.innerHTML = html;
    attachmentsContainer.style.display = 'block';
  } else {
    attachmentsContainer.style.display = 'none';
  }
  
  document.getElementById('taskModal').style.display = 'block';
}

// 关闭模态框
function closeModal() {
  document.getElementById('taskModal').style.display = 'none';
  currentTaskId = null;
}

// 打开进度更新模态框
async function openUpdateModal() {
  if (!currentTaskId) return;
  
  document.getElementById('updateModalTitle').textContent = `📝 任务进度更新`;
  document.getElementById('updatesHistory').innerHTML = '<p style="text-align:center; color:#999;">加载中...</p>';
  document.getElementById('updateModal').style.display = 'block';
  
  // 加载更新历史
  await loadUpdatesHistory();
}

// 加载更新历史
async function loadUpdatesHistory() {
  try {
    console.log('加载更新历史，currentTaskId:', currentTaskId);
    
    if (!currentTaskId) {
      document.getElementById('updatesHistory').innerHTML = '<p style="text-align:center; color:#ef4444;">错误：任务 ID 为空</p>';
      return;
    }
    
    const response = await fetch(`${API_URL}/api/tasks/${currentTaskId}`, {
      headers: { 'x-session-token': sessionToken }
    });
    
    console.log('响应状态:', response.status);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const task = await response.json();
    console.log('任务数据:', task);
    
    const updates = task.updates || [];
    const container = document.getElementById('updatesHistory');
    
    if (updates.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>暂无进度更新</p><p>添加第一个进度更新，开始协作吧！</p></div>';
      return;
    }
    
    // 按时间倒序显示（最新的在前）
    const sortedUpdates = [...updates].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    let html = '';
    sortedUpdates.forEach(update => {
      const statusEmoji = {
        'in-progress': '🔄',
        'feedback-requested': '⏳',
        'review-requested': '👀',
        'done': '✅'
      };
      const statusLabel = {
        'in-progress': '进行中',
        'feedback-requested': '等待反馈',
        'review-requested': '请求审核',
        'done': '已完成'
      };
      
      const date = new Date(update.timestamp).toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      html += `
        <div class="update-item" style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin-bottom: 15px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
            <div>
              <span style="font-size: 0.75rem; background: #f3f4f6; padding: 2px 8px; border-radius: 4px;">${statusEmoji[update.status] || '📝'} ${statusLabel[update.status] || '更新'}</span>
              <span style="font-size: 0.85rem; color: #666; margin-left: 10px;">🕐 ${date}</span>
            </div>
            <span style="font-size: 0.85rem; color: #666;">👤 ${update.author || 'AI'}</span>
          </div>
          <div class="update-content" style="color: #333; line-height: 1.6; white-space: pre-wrap; max-height: 300px; overflow-y: auto; background: #f9fafb; padding: 12px; border-radius: 6px; border: 1px solid #e5e7eb;">${escapeHtml(update.content)}</div>
          ${update.feedback ? `
            <div class="update-feedback" style="margin-top: 10px; padding: 10px; background: #fef3c7; border-left: 3px solid #f59e0b; border-radius: 4px;">
              <strong style="color: #92400e;">💬 反馈：</strong>
              <span style="color: #78350f;">${escapeHtml(update.feedback)}</span>
            </div>
          ` : ''}
        </div>
      `;
    });
    
    container.innerHTML = html;
  } catch (error) {
    console.error('加载更新历史失败:', error);
    document.getElementById('updatesHistory').innerHTML = `<p style="text-align:center; color:#ef4444;">加载失败：${error.message}</p><p style="text-align:center; color:#999; font-size:0.85rem;">请打开浏览器控制台查看详细信息</p>`;
  }
}

// 提交进度更新
async function submitUpdate() {
  const content = document.getElementById('newUpdateContent').value;
  const status = document.getElementById('newUpdateStatus').value;
  
  if (!content || content.trim().length === 0) {
    alert('请填写更新内容');
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/api/tasks/${currentTaskId}/updates`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-token': sessionToken
      },
      body: JSON.stringify({ content, status, author: 'AI' })
    });
    
    if (response.ok) {
      document.getElementById('newUpdateContent').value = '';
      document.getElementById('newUpdateStatus').value = 'in-progress';
      await loadUpdatesHistory();
      alert('✅ 进度更新已添加');
    } else {
      throw new Error('添加失败');
    }
  } catch (error) {
    console.error('添加更新失败:', error);
    alert('添加更新失败，请重试');
  }
}

// 关闭进度更新模态框
function closeUpdateModal() {
  document.getElementById('updateModal').style.display = 'none';
}

// 下载报告
async function downloadReport() {
  if (!currentTaskId) return;
  
  try {
    const response = await fetch(`${API_URL}/api/tasks/${currentTaskId}`, {
      headers: { 'x-session-token': sessionToken }
    });
    const task = await response.json();
    
    // 构建报告内容
    let reportContent = `# 📋 任务报告：${task.title}\n\n`;
    reportContent += `**任务 ID**: ${task.id}\n`;
    reportContent += `**状态**: ${task.status === 'done' ? '✅ 已完成' : task.status === 'in-progress' ? '🔄 进行中' : task.status === 'todo' ? '📝 待办' : '💡 Idea'}\n`;
    reportContent += `**优先级**: ${task.priority === 'high' ? '🔴 高' : task.priority === 'medium' ? '🟡 中' : '🟢 低'}\n`;
    reportContent += `**负责人**: ${task.assignee || '未分配'}\n`;
    if (task.dueDate) {
      reportContent += `**截止日期**: ${task.dueDate}\n`;
    }
    reportContent += `\n---\n\n`;
    
    // 任务描述
    if (task.description) {
      reportContent += `## 📖 任务描述\n\n${task.description}\n\n---\n\n`;
    }
    
    // 进度更新
    if (task.updates && task.updates.length > 0) {
      reportContent += `## 📊 进度更新\n\n`;
      const sortedUpdates = [...task.updates].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      sortedUpdates.forEach((update, index) => {
        const statusEmoji = {
          'in-progress': '🔄',
          'feedback-requested': '⏳',
          'review-requested': '👀',
          'done': '✅'
        };
        const date = new Date(update.timestamp).toLocaleString('zh-CN');
        reportContent += `### ${statusEmoji[update.status] || '📝'} 更新 ${index + 1} - ${date}\n\n`;
        reportContent += `${update.content}\n\n`;
        if (update.feedback) {
          reportContent += `**💬 反馈**: ${update.feedback}\n\n`;
        }
        reportContent += `---\n\n`;
      });
    }
    
    // 任务结果
    if (task.result && task.result.trim().length > 0) {
      reportContent += `## ✅ 任务结果\n\n${task.result}\n\n`;
    }
    
    reportContent += `\n---\n*报告生成时间：${new Date().toLocaleString('zh-CN')}*`;
    
    // 创建下载
    const blob = new Blob([reportContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${task.title.replace(/[^\w\u4e00-\u9fa5]/g, '_')}_报告_${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('下载报告失败:', error);
    alert('下载报告失败，请重试');
  }
}

// 保存任务
async function saveTask() {
  if (!currentTaskId) return;
  
  const updates = {
    title: document.getElementById('modalTitleInput').value,
    type: document.getElementById('modalType').value,
    status: document.getElementById('modalStatus').value,
    priority: document.getElementById('modalPriority').value,
    assignee: document.getElementById('modalAssignee').value,
    dueDate: document.getElementById('modalDueDate').value,
    description: document.getElementById('modalDescription').value,
    result: document.getElementById('modalResult').value
  };
  
  // 如果状态改为 done，自动将最后一个更新标记为完成
  if (updates.status === 'done') {
    try {
      const response = await fetch(`${API_URL}/api/tasks/${currentTaskId}`, {
        headers: { 'x-session-token': sessionToken }
      });
      const task = await response.json();
      if (task.updates && task.updates.length > 0) {
        const lastUpdate = task.updates[task.updates.length - 1];
        if (lastUpdate.status !== 'done') {
          await fetch(`${API_URL}/api/tasks/${currentTaskId}/updates/${lastUpdate.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'x-session-token': sessionToken
            },
            body: JSON.stringify({ status: 'done' })
          });
        }
      }
    } catch (e) {
      console.error('更新最后状态失败:', e);
    }
  }

  try {
    const response = await fetch(`${API_URL}/api/tasks/${currentTaskId}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'x-session-token': sessionToken
      },
      body: JSON.stringify(updates)
    });

    if (response.ok) {
      closeModal();
      loadTasks();
      loadStats();
    } else if (response.status === 401) {
      window.location.href = '/login.html';
    } else {
      throw new Error('更新失败');
    }
  } catch (error) {
    console.error('更新任务失败:', error);
    alert('更新任务失败，请重试');
  }
}

// 删除任务
async function deleteTask() {
  if (!currentTaskId) return;
  
  const taskType = document.getElementById('modalTaskType').value;
  const confirmMsg = taskType === 'idea' 
    ? '确定要删除这个 Idea 吗？' 
    : '确定要删除这个任务吗？';
  
  if (!confirm(confirmMsg)) return;

  try {
    const response = await fetch(`${API_URL}/api/tasks/${currentTaskId}`, {
      method: 'DELETE',
      headers: { 'x-session-token': sessionToken }
    });

    if (response.ok) {
      closeModal();
      loadTasks();
      loadStats();
    } else if (response.status === 401) {
      window.location.href = '/login.html';
    } else {
      throw new Error('删除失败');
    }
  } catch (error) {
    console.error('删除任务失败:', error);
    alert('删除任务失败，请重试');
  }
}

// 点击模态框外部关闭
window.onclick = (event) => {
  const taskModal = document.getElementById('taskModal');
  const resultModal = document.getElementById('resultModal');
  const updateModal = document.getElementById('updateModal');
  const addTaskModal = document.getElementById('addTaskModal');
  const addIdeaModal = document.getElementById('addIdeaModal');
  
  if (event.target === taskModal) {
    closeModal();
  }
  if (event.target === resultModal) {
    closeResultModal();
  }
  if (event.target === updateModal) {
    closeUpdateModal();
  }
  if (event.target === addTaskModal) {
    closeAddTaskModal();
  }
  if (event.target === addIdeaModal) {
    closeAddIdeaModal();
  }
};

// 查看任务结果
function viewResult() {
  // 优先从 textarea 读取内容（如果 currentTaskResult 为空）
  const resultFromTextarea = document.getElementById('modalResult').value;
  const resultToShow = currentTaskResult || resultFromTextarea;
  
  if (!resultToShow || resultToShow.trim().length === 0) {
    alert('暂无结果内容');
    return;
  }
  
  // 更新当前结果
  currentTaskResult = resultToShow;
  
  document.getElementById('resultModalTitle').textContent = `📝 ${currentTaskTitle || '任务'} - 结果总结`;
  
  // 将 Markdown 格式转换为 HTML（简单处理）
  let htmlContent = escapeHtml(currentTaskResult);
  
  // 处理标题
  htmlContent = htmlContent.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  htmlContent = htmlContent.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  htmlContent = htmlContent.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  
  // 处理粗体
  htmlContent = htmlContent.replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>');
  
  // 处理列表
  htmlContent = htmlContent.replace(/^- (.*$)/gim, '<li>$1</li>');
  htmlContent = htmlContent.replace(/^- \[ \] (.*$)/gim, '<li style="color:#666;">⬜ $1</li>');
  htmlContent = htmlContent.replace(/^- \[x\] (.*$)/gim, '<li style="color:#059669;">✅ $1</li>');
  
  // 处理代码块
  htmlContent = htmlContent.replace(/```([\s\S]*?)```/gim, '<pre style="background:#f3f4f6; padding:12px; border-radius:6px; overflow-x:auto;">$1</pre>');
  
  // 处理行内代码
  htmlContent = htmlContent.replace(/`([^`]+)`/gim, '<code style="background:#f3f4f6; padding:2px 6px; border-radius:3px;">$1</code>');
  
  // 处理换行
  htmlContent = htmlContent.replace(/\n/gim, '<br>');
  
  // 包裹在列表中（如果有 li 标签）
  if (htmlContent.includes('<li>')) {
    htmlContent = htmlContent.replace(/(<li.*?>.*?<\/li>\n?)+/gim, '<ul style="margin:10px 0; padding-left:20px;">$&</ul>');
  }
  
  document.getElementById('resultContent').innerHTML = `<div class="result-markdown">${htmlContent}</div>`;
  document.getElementById('resultModal').style.display = 'block';
}

// 关闭结果模态框
function closeResultModal() {
  document.getElementById('resultModal').style.display = 'none';
  currentTaskResult = null;
  currentTaskTitle = null;
}

// HTML 转义
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
