import { ENTERTAINMENT_LABEL } from '../domain/entertainment';
import { h } from './dom';

export function entertainmentBadge(): HTMLElement {
  return h('span', { className: 'badge', 'data-test': 'entertainment-label' }, ENTERTAINMENT_LABEL);
}
