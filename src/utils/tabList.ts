import { KeyboardEvent } from 'react';

const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

/**
 * Keyboard for the tabs of a `role="tablist"`, set on each tab: the arrow keys move to the
 * previous or next tab, Home and End to the first and last, and the tab reached is selected
 * (automatic activation). Only the selected tab sits in the Tab order, so one Tab press moves
 * past the whole row.
 */
export function handleTabListKeyDown(event: KeyboardEvent<HTMLElement>): void {
  const { key } = event;
  if (!(key in STEP) && key !== 'Home' && key !== 'End') return;

  const tabList = event.currentTarget.closest('[role="tablist"]');
  if (!tabList) return;
  const tabs = Array.from(tabList.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])'));
  const current = tabs.indexOf(event.currentTarget);
  if (current === -1 || tabs.length === 0) return;

  event.preventDefault();
  let next = current;
  if (key === 'Home') next = 0;
  else if (key === 'End') next = tabs.length - 1;
  else next = (current + STEP[key] + tabs.length) % tabs.length;

  tabs[next].focus();
  tabs[next].click();
}
