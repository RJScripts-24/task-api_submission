const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

describe('tasks API integration', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('GET /tasks', () => {
    it('returns 200 and an empty array when no tasks exist', async () => {
      const response = await request(app).get('/tasks');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('returns 200 and all tasks after several tasks are created', async () => {
      await request(app).post('/tasks').send({ title: 'Task one', status: 'todo' });
      await request(app).post('/tasks').send({ title: 'Task two', status: 'in_progress' });
      await request(app).post('/tasks').send({ title: 'Task three', status: 'done' });

      const response = await request(app).get('/tasks');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(3);
      expect(response.body[0].title).toBe('Task one');
      expect(response.body[1].title).toBe('Task two');
      expect(response.body[2].title).toBe('Task three');
    });
  });

  describe('GET /tasks with status filter', () => {
    it('returns only tasks with todo status', async () => {
      await request(app).post('/tasks').send({ title: 'Todo task', status: 'todo' });
      await request(app).post('/tasks').send({ title: 'Done task', status: 'done' });

      const response = await request(app).get('/tasks').query({ status: 'todo' });

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].status).toBe('todo');
      expect(response.body[0].title).toBe('Todo task');
    });

    it('returns an empty array when no task matches the status filter', async () => {
      await request(app).post('/tasks').send({ title: 'Done task', status: 'done' });

      const response = await request(app).get('/tasks').query({ status: 'todo' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('returns 200 and an empty array for an unknown status filter value', async () => {
      await request(app).post('/tasks').send({ title: 'Todo task', status: 'todo' });

      const response = await request(app).get('/tasks').query({ status: 'pending' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe('GET /tasks with pagination', () => {
    it('returns the first two tasks for page one with a limit of two', async () => {
      await request(app).post('/tasks').send({ title: 'Task one' });
      await request(app).post('/tasks').send({ title: 'Task two' });
      await request(app).post('/tasks').send({ title: 'Task three' });

      const response = await request(app).get('/tasks').query({ page: 1, limit: 2 });

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].title).toBe('Task one');
    });

    it('returns an empty array when page is beyond the available tasks', async () => {
      await request(app).post('/tasks').send({ title: 'Task one' });
      await request(app).post('/tasks').send({ title: 'Task two' });

      const response = await request(app).get('/tasks').query({ page: 5, limit: 2 });

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe('GET /tasks/stats', () => {
    it('returns status keys and correct counts including overdue', async () => {
      await request(app).post('/tasks').send({ title: 'Todo overdue', status: 'todo', dueDate: '2000-01-01' });
      await request(app).post('/tasks').send({ title: 'In progress task', status: 'in_progress' });
      await request(app).post('/tasks').send({ title: 'Done task', status: 'done' });

      const response = await request(app).get('/tasks/stats');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        todo: 1,
        in_progress: 1,
        done: 1,
        overdue: 1,
      });
    });
  });

  describe('POST /tasks', () => {
    it('returns 201 and the created task with provided fields', async () => {
      const response = await request(app).post('/tasks').send({
        title: 'Create task',
        description: 'Created through API',
        status: 'todo',
        priority: 'high',
        dueDate: '2030-01-01',
      });

      expect(response.status).toBe(201);
      expect(response.body.title).toBe('Create task');
      expect(response.body.description).toBe('Created through API');
      expect(response.body.status).toBe('todo');
      expect(response.body.priority).toBe('high');
      expect(response.body.dueDate).toBe('2030-01-01');
      expect(response.body.id).toBeDefined();
      expect(response.body.createdAt).toBeDefined();
    });

    it('returns 400 when title is missing', async () => {
      const response = await request(app).post('/tasks').send({ priority: 'low' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'title is required and must be a non-empty string' });
    });

    it('returns 400 when title is an empty string', async () => {
      const response = await request(app).post('/tasks').send({ title: '' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'title is required and must be a non-empty string' });
    });

    it('returns 400 when status is invalid', async () => {
      const response = await request(app).post('/tasks').send({ title: 'Task', status: 'pending' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'status must be one of: todo, in_progress, done' });
    });

    it('returns 400 when priority is invalid', async () => {
      const response = await request(app).post('/tasks').send({ title: 'Task', priority: 'urgent' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'priority must be one of: low, medium, high' });
    });

    it('returns 400 when dueDate is invalid', async () => {
      const response = await request(app).post('/tasks').send({ title: 'Task', dueDate: 'not-a-date' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'dueDate must be a valid ISO date string' });
    });
  });

  describe('PUT /tasks/:id', () => {
    it('returns 200 and updates task fields while preserving omitted fields', async () => {
      const created = await request(app).post('/tasks').send({
        title: 'Original title',
        description: 'Original description',
        priority: 'low',
      });

      const response = await request(app)
        .put(`/tasks/${created.body.id}`)
        .send({ title: 'Updated title', priority: 'high' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated title');
      expect(response.body.priority).toBe('high');
      expect(response.body.description).toBe('Original description');
    });

    it('returns 404 with task not found when id does not exist', async () => {
      const response = await request(app).put('/tasks/missing-id').send({ title: 'Updated title' });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Task not found' });
    });

    it('returns 400 when title is an empty string', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Existing task' });

      const response = await request(app).put(`/tasks/${created.body.id}`).send({ title: '' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'title must be a non-empty string' });
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('returns 204 with no body and removes the task', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Delete task' });

      const response = await request(app).delete(`/tasks/${created.body.id}`);
      const allTasks = await request(app).get('/tasks');

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect(allTasks.body).toEqual([]);
    });

    it('returns 404 when id does not exist', async () => {
      const response = await request(app).delete('/tasks/missing-id');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Task not found' });
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    it('returns 200 with done status and a completedAt timestamp', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Complete task' });

      const response = await request(app).patch(`/tasks/${created.body.id}/complete`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('done');
      expect(response.body.completedAt).not.toBeNull();
    });

    it('returns 404 when id does not exist', async () => {
      const response = await request(app).patch('/tasks/missing-id/complete');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Task not found' });
    });
  });

  describe('PATCH /tasks/:id/assign', () => {
    it('returns 200 and assigns the task to Alice', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Assign task' });

      const response = await request(app).patch(`/tasks/${created.body.id}/assign`).send({ assignee: 'Alice' });

      expect(response.status).toBe(200);
      expect(response.body.assignee).toBe('Alice');
    });

    it('returns 404 when assigning a non existent task', async () => {
      const response = await request(app).patch('/tasks/missing-id/assign').send({ assignee: 'Alice' });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Task not found' });
    });

    it('returns 400 when assignee is missing from the body', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Assign task' });

      const response = await request(app).patch(`/tasks/${created.body.id}/assign`).send({});

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'assignee is required and must be a non-empty string' });
    });

    it('returns 400 when assignee is an empty string', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Assign task' });

      const response = await request(app).patch(`/tasks/${created.body.id}/assign`).send({ assignee: '' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'assignee is required and must be a non-empty string' });
    });

    it('returns 400 when assignee is not a string', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Assign task' });

      const response = await request(app).patch(`/tasks/${created.body.id}/assign`).send({ assignee: 42 });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'assignee is required and must be a non-empty string' });
    });

    it('returns 200 and overwrites the assignee when the task is reassigned', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Assign task' });
      await request(app).patch(`/tasks/${created.body.id}/assign`).send({ assignee: 'Bob' });

      const response = await request(app).patch(`/tasks/${created.body.id}/assign`).send({ assignee: 'Alice' });

      expect(response.status).toBe(200);
      expect(response.body.assignee).toBe('Alice');
    });
  });
});
