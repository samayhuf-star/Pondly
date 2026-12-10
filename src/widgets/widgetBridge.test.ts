/* eslint-disable import/first -- jest.mock must run before the module under test is imported */
const mockUpdateSnapshot = jest.fn();
jest.mock('./HydrationWidget', () => ({ __esModule: true, default: { updateSnapshot: mockUpdateSnapshot } }));

import { WIDGETS_ENABLED } from '../config';
import { pushHydrationWidget } from './widgetBridge';
import { formatWidgetState } from './widgetState';

describe('pushHydrationWidget', () => {
  it('does not touch the native widget while widgets are switched off', () => {
    expect(WIDGETS_ENABLED).toBe(false);
    expect(pushHydrationWidget(formatWidgetState(500, 2450, 0))).toBe(false);
    expect(mockUpdateSnapshot).not.toHaveBeenCalled();
  });
});
