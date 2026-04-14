const taskService = require('../src/services/taskService');

describe('taskService', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('create', () => {
    it('returns a task with provided fields and generated metadata', () => {
      const created = taskService.create({
        title: 'Write docs',
        description: 'Document all routes',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2030-01-01',
      });

      expect(created.title).toBe('Write docs');
      expect(created.description).toBe('Document all routes');
      expect(created.status).toBe('in_progress');
      expect(created.priority).toBe('high');
      expect(created.dueDate).toBe('2030-01-01');
      expect(created.completedAt).toBeNull();
      expect(typeof created.id).toBe('string');
      expect(created.id.length).toBeGreaterThan(0);
      expect(Number.isNaN(Date.parse(created.createdAt))).toBe(false);
    });

    it('applies default values when optional fields are omitted', () => {
      const created = taskService.create({ title: 'Default values task' });

      expect(created.status).toBe('todo');
      expect(created.priority).toBe('medium');
      expect(created.description).toBe('');
      expect(created.dueDate).toBeNull();
    });
  });

  describe('getAll', () => {
    it('returns an empty array when there are no tasks', () => {
      const tasks = taskService.getAll();

      expect(tasks).toEqual([]);
    });

    it('returns all created tasks in insertion order', () => {
      const first = taskService.create({ title: 'First task' });
      const second = taskService.create({ title: 'Second task' });

      const tasks = taskService.getAll();

      expect(tasks).toHaveLength(2);
      expect(tasks[0].id).toBe(first.id);
      expect(tasks[1].id).toBe(second.id);
    });

    it('returns a copy so mutating it does not change internal state', () => {
      taskService.create({ title: 'Only task' });

      const tasks = taskService.getAll();
      tasks.push({ id: 'external', title: 'Injected task' });

      const afterMutation = taskService.getAll();

      expect(afterMutation).toHaveLength(1);
      expect(afterMutation[0].title).toBe('Only task');
    });
  });

  describe('findById', () => {
    it('returns the matching task when the id exists', () => {
      const created = taskService.create({ title: 'Find me' });

      const found = taskService.findById(created.id);

      expect(found).toEqual(created);
    });

    it('returns undefined when the id does not exist', () => {
      const found = taskService.findById('missing-id');

      expect(found).toBeUndefined();
    });
  });

  describe('getByStatus', () => {
    it('returns only tasks whose status exactly equals the argument', () => {
      taskService.create({ title: 'Todo one', status: 'todo' });
      taskService.create({ title: 'In progress one', status: 'in_progress' });

      const result = taskService.getByStatus('todo');

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Todo one');
      expect(result[0].status).toBe('todo');
    });

    it('returns an empty array when no tasks match the status', () => {
      taskService.create({ title: 'Done one', status: 'done' });

      const result = taskService.getByStatus('todo');

      expect(result).toEqual([]);
    });

    it('does not return tasks when the filter is only a status substring', () => {
      taskService.create({ title: 'Todo one', status: 'todo' });
      taskService.create({ title: 'In progress one', status: 'in_progress' });

      const result = taskService.getByStatus('in');

      expect(result).toEqual([]);
    });

    it('does not include in progress tasks when filtering for todo tasks', () => {
      taskService.create({ title: 'Todo one', status: 'todo' });
      taskService.create({ title: 'In progress one', status: 'in_progress' });

      const result = taskService.getByStatus('todo');

      expect(result.find((task) => task.status === 'in_progress')).toBeUndefined();
    });
  });

  describe('getPaginated', () => {
    it('returns the first two tasks when requesting page one with a limit of two', () => {
      taskService.create({ title: 'Task one' });
      taskService.create({ title: 'Task two' });
      taskService.create({ title: 'Task three' });
      taskService.create({ title: 'Task four' });

      const page = taskService.getPaginated(1, 2);

      expect(page).toHaveLength(2);
      expect(page[0].title).toBe('Task one');
      expect(page[1].title).toBe('Task two');
    });

    it('returns the correct tasks for page one and page two with a limit of two', () => {
      taskService.create({ title: 'Task one' });
      taskService.create({ title: 'Task two' });
      taskService.create({ title: 'Task three' });
      taskService.create({ title: 'Task four' });

      const pageOne = taskService.getPaginated(1, 2);
      const pageTwo = taskService.getPaginated(2, 2);

      expect(pageOne).toHaveLength(2);
      expect(pageOne[0].title).toBe('Task one');
      expect(pageOne[1].title).toBe('Task two');
      expect(pageTwo).toHaveLength(2);
      expect(pageTwo[0].title).toBe('Task three');
      expect(pageTwo[1].title).toBe('Task four');
    });
  });

  describe('getStats', () => {
    it('returns correct status counts for created tasks', () => {
      taskService.create({ title: 'Todo task', status: 'todo' });
      taskService.create({ title: 'In progress task', status: 'in_progress' });
      taskService.create({ title: 'Done task', status: 'done' });

      const stats = taskService.getStats();

      expect(stats.todo).toBe(1);
      expect(stats.in_progress).toBe(1);
      expect(stats.done).toBe(1);
      expect(stats.overdue).toBe(0);
    });

    it('counts overdue only for non done tasks with past due dates', () => {
      taskService.create({ title: 'Overdue todo', status: 'todo', dueDate: '2000-01-01' });
      taskService.create({ title: 'Done in past', status: 'done', dueDate: '2000-01-01' });
      taskService.create({ title: 'No due date', status: 'in_progress' });

      const stats = taskService.getStats();

      expect(stats.overdue).toBe(1);
    });
  });

  describe('update', () => {
    it('returns the updated task with merged fields', () => {
      const created = taskService.create({ title: 'Original title', priority: 'low' });

      const updated = taskService.update(created.id, {
        title: 'Updated title',
        priority: 'high',
      });

      expect(updated.title).toBe('Updated title');
      expect(updated.priority).toBe('high');
      expect(updated.id).toBe(created.id);
    });

    it('returns null when the id does not exist', () => {
      const updated = taskService.update('missing-id', { title: 'No task' });

      expect(updated).toBeNull();
    });

    it('preserves fields that are not included in the update payload', () => {
      const created = taskService.create({
        title: 'Keep description',
        description: 'Original description',
      });

      const updated = taskService.update(created.id, { title: 'Changed title' });

      expect(updated.title).toBe('Changed title');
      expect(updated.description).toBe('Original description');
    });
  });

  describe('remove', () => {
    it('returns true and removes the task from the task list', () => {
      const created = taskService.create({ title: 'Delete me' });

      const removed = taskService.remove(created.id);
      const tasks = taskService.getAll();

      expect(removed).toBe(true);
      expect(tasks).toEqual([]);
    });

    it('returns false when the id does not exist', () => {
      const removed = taskService.remove('missing-id');

      expect(removed).toBe(false);
    });
  });

  describe('completeTask', () => {
    it('sets the status to done and completedAt to a non null ISO string', () => {
      const created = taskService.create({ title: 'Complete me' });

      const completed = taskService.completeTask(created.id);

      expect(completed.status).toBe('done');
      expect(completed.completedAt).not.toBeNull();
      expect(Number.isNaN(Date.parse(completed.completedAt))).toBe(false);
    });

    it('keeps the existing high priority after completion', () => {
      const created = taskService.create({
        title: 'Important task',
        priority: 'high',
      });

      const completed = taskService.completeTask(created.id);

      expect(completed.priority).toBe('high');
    });

    it('returns null when the id does not exist', () => {
      const completed = taskService.completeTask('missing-id');

      expect(completed).toBeNull();
    });
  });
});
