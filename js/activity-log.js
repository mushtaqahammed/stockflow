/**
 * activity-log.js
 * Responsibility: chronological record of user actions across the application.
 *
 * Other modules call recordActivity() to add an entry. The Activity Log page
 * renders entries newest-first from LocalStorage.
 */

import { storage, createId } from './storage.js';

const MAX_ACTIVITIES = 200;

const TYPE_LABELS = {
  'order-created': 'New order created',
  'order-status': 'Order status updated',
  'order-cancelled': 'Order cancelled',
  'stock-restored': 'Stock restored',
  'stock-increased': 'Stock increased',
  'stock-decreased': 'Stock decreased',
  'threshold-updated': 'Low-stock threshold updated',
  'product-created': 'Product added',
  'product-updated': 'Product updated',
  'product-deleted': 'Product deleted',
  general: 'Activity',
};

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? 'Unknown time' : dateFormatter.format(date);
}

/**
 * Adds one activity entry and persists it.
 * Every entry has a unique id, a description, and an ISO timestamp.
 */
export function recordActivity(description, type = 'general') {
  const activity = {
    id: createId('ACT'),
    description: String(description),
    type,
    timestamp: new Date().toISOString(),
  };

  const activities = [activity, ...storage.getActivities()].slice(0, MAX_ACTIVITIES);
  storage.saveActivities(activities);

  return activity;
}

function createTimelineItem(activity) {
  const item = document.createElement('li');
  item.className = 'timeline-item';

  const title = document.createElement('h3');
  title.className = 'timeline-title';
  title.textContent = TYPE_LABELS[activity.type] ?? TYPE_LABELS.general;

  const description = document.createElement('p');
  description.className = 'timeline-description';
  description.textContent = activity.description;

  const time = document.createElement('span');
  time.className = 'timeline-time';
  time.textContent = formatTimestamp(activity.timestamp);

  item.append(title, description, time);
  return item;
}

function renderActivityList() {
  const list = document.querySelector('#activity-list');
  const emptyState = document.querySelector('#activity-empty');
  const count = document.querySelector('#activity-count');

  if (!list) {
    return;
  }

  const activities = storage.getActivities();

  if (count) {
    count.textContent = `${activities.length} event${activities.length === 1 ? '' : 's'}`;
  }

  if (activities.length === 0) {
    list.replaceChildren();
    list.hidden = true;
    if (emptyState) {
      emptyState.hidden = false;
    }
    return;
  }

  list.hidden = false;
  if (emptyState) {
    emptyState.hidden = true;
  }

  list.replaceChildren(...activities.map(createTimelineItem));
}

export const activityLog = {
  name: 'activityLog',

  init() {
    renderActivityList();
  },
};
