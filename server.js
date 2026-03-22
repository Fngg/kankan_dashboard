const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5000;
const DATA_FILE = path.join(__dirname, 'tasks.json');
const AUTH_FILE = path.join(__dirname, 'auth.json');

// 认证配置
const ADMIN_TOKEN = process.env.DASHBOARD_TOKEN || 'kankan2026';

// 最大 Idea 数量限制
const MAX_IDEAS = 10;

// 会话存储
const sessions = new Map();

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 生成会话 token
function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

// 认证中间件（可选，对 API 进行保护）
function requireAuth(req, res, next) {
  const token = req.headers['x-auth-token'];
  if (!token || token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: '未授权访问' });
  }
  next();
}

// 加载任务数据
function loadTasks() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('加载任务失败:', e);
  }
  return [];
}

// 保存任务数据
function saveTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// 初始化任务数据
let tasks = loadTasks();

// API 路由

// 登录接口
app.post('/api/login', (req, res) => {
  const { token } = req.body;
  if (token === ADMIN_TOKEN) {
    const sessionToken = generateSessionToken();
    sessions.set(sessionToken, {
      loginTime: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 天过期
    });
    res.json({ success: true, token: sessionToken });
  } else {
    res.status(401).json({ error: '认证失败' });
  }
});

// 验证会话
app.get('/api/verify', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  if (!sessionToken) {
    return res.status(401).json({ valid: false });
  }
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    sessions.delete(sessionToken);
    return res.status(401).json({ valid: false });
  }
  res.json({ valid: true });
});

// 登出
app.post('/api/logout', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  if (sessionToken) {
    sessions.delete(sessionToken);
  }
  res.json({ success: true });
});

// 获取所有任务（需要认证）
app.get('/api/tasks', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  res.json(tasks);
});

// 获取单个任务（需要认证）
app.get('/api/tasks/:id', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  const { id } = req.params;
  const task = tasks.find(t => t.id === id);
  if (!task) {
    return res.status(404).json({ error: '任务不存在' });
  }
  res.json(task);
});

// 下载任务相关文件（需要认证）
app.get('/api/tasks/:id/download/:fileName', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  
  const { fileName } = req.params;
  const fs = require('fs');
  const path = require('path');
  
  // 解码文件名（URL 编码）
  const decodedFileName = decodeURIComponent(fileName);
  
  console.log('下载请求 - 原始 fileName:', fileName);
  console.log('下载请求 - 解码后:', decodedFileName);
  
  // 安全检查：确保文件在 workspace 内
  const workspaceRoot = '/root/.openclaw/workspace';
  const fullPath = path.resolve(decodedFileName);
  
  console.log('下载请求 - 完整路径:', fullPath);
  console.log('下载请求 - 文件是否存在:', fs.existsSync(fullPath));
  
  if (!fullPath.startsWith(workspaceRoot)) {
    return res.status(403).json({ error: '文件路径不允许访问' });
  }
  
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: `文件不存在：${fullPath}` });
  }
  
  const ext = path.extname(fullPath).toLowerCase();
  const mimeTypes = {
    '.md': 'text/markdown',
    '.txt': 'text/plain',
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.json': 'application/json',
    '.csv': 'text/csv'
  };
  
  const mimeType = mimeTypes[ext] || 'application/octet-stream';
  const fileContent = fs.readFileSync(fullPath);
  
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(fullPath)}"`);
  res.send(fileContent);
});

// 获取所有 Idea（需要认证）
app.get('/api/ideas', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  const ideas = tasks.filter(t => t.type === 'idea');
  res.json(ideas);
});

// 创建新任务（需要认证）
app.post('/api/tasks', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  const { title, description, priority, assignee, dueDate, type } = req.body;
  const newTask = {
    id: uuidv4(),
    type: type || 'task',
    title: title || '新任务',
    description: description || '',
    status: type === 'idea' ? 'idea' : 'todo',
    priority: priority || 'medium',
    assignee: assignee || '',
    dueDate: dueDate || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  tasks.push(newTask);
  saveTasks(tasks);
  res.status(201).json(newTask);
});

// 创建新 Idea（需要认证，限制最多 10 个）
app.post('/api/ideas', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  
  // 检查 Idea 数量限制
  const existingIdeas = tasks.filter(t => t.type === 'idea');
  if (existingIdeas.length >= MAX_IDEAS) {
    return res.status(400).json({ 
      error: `Idea 数量已达上限（最多${MAX_IDEAS}个）`,
      currentCount: existingIdeas.length,
      maxCount: MAX_IDEAS
    });
  }
  
  const { title, description, priority } = req.body;
  const newIdea = {
    id: uuidv4(),
    type: 'idea',
    status: 'idea',
    title: title || '新 Idea',
    description: description || '',
    priority: priority || 'medium',
    assignee: '',
    dueDate: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  tasks.push(newIdea);
  saveTasks(tasks);
  res.status(201).json(newIdea);
});

// 更新任务（需要认证）
app.put('/api/tasks/:id', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  const { id } = req.params;
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) {
    return res.status(404).json({ error: '任务不存在' });
  }
  tasks[index] = {
    ...tasks[index],
    ...req.body,
    updatedAt: new Date().toISOString()
  };
  saveTasks(tasks);
  res.json(tasks[index]);
});

// 添加进度更新（需要认证）
app.post('/api/tasks/:id/updates', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  const { id } = req.params;
  const { content, status, author } = req.body;
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) {
    return res.status(404).json({ error: '任务不存在' });
  }
  
  const update = {
    id: `update-${Date.now()}`,
    timestamp: new Date().toISOString(),
    author: author || 'AI',
    content: content || '',
    status: status || 'in-progress',
    feedback: ''
  };
  
  if (!tasks[index].updates) {
    tasks[index].updates = [];
  }
  tasks[index].updates.push(update);
  tasks[index].updatedAt = new Date().toISOString();
  
  saveTasks(tasks);
  res.status(201).json(update);
});

// 更新进度更新的反馈（需要认证）
app.put('/api/tasks/:id/updates/:updateId', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  const { id, updateId } = req.params;
  const { feedback, status } = req.body;
  const taskIndex = tasks.findIndex(t => t.id === id);
  if (taskIndex === -1) {
    return res.status(404).json({ error: '任务不存在' });
  }
  
  const updateIndex = tasks[taskIndex].updates.findIndex(u => u.id === updateId);
  if (updateIndex === -1) {
    return res.status(404).json({ error: '更新不存在' });
  }
  
  if (feedback !== undefined) {
    tasks[taskIndex].updates[updateIndex].feedback = feedback;
  }
  if (status !== undefined) {
    tasks[taskIndex].updates[updateIndex].status = status;
  }
  tasks[taskIndex].updatedAt = new Date().toISOString();
  
  saveTasks(tasks);
  res.json(tasks[taskIndex].updates[updateIndex]);
});

// 删除任务（需要认证）
app.delete('/api/tasks/:id', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  const { id } = req.params;
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) {
    return res.status(404).json({ error: '任务不存在' });
  }
  tasks.splice(index, 1);
  saveTasks(tasks);
  res.json({ success: true });
});

// 获取统计信息（需要认证）
app.get('/api/stats', (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const session = sessions.get(sessionToken);
  if (!session || new Date(session.expiresAt) < new Date()) {
    return res.status(401).json({ error: '请先登录' });
  }
  const stats = {
    total: tasks.length,
    ideas: tasks.filter(t => t.type === 'idea').length,
    todo: tasks.filter(t => t.type === 'task' && t.status === 'todo').length,
    inProgress: tasks.filter(t => t.type === 'task' && t.status === 'in-progress').length,
    done: tasks.filter(t => t.type === 'task' && t.status === 'done').length,
    maxIdeas: MAX_IDEAS
  };
  res.json(stats);
});

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Kankan Dashboard 运行在 http://0.0.0.0:${PORT}`);
  console.log(`📊 本地访问：http://localhost:${PORT}`);
  console.log(`💡 Idea 数量限制：${MAX_IDEAS}个`);
});
