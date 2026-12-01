import { formatWidgetState } from './widgetState';
import { pushHydrationWidget } from './widgetBridge';

describe('widget state', () => {
  it('formats ml, percent, and streak', () => {
    expect(formatWidgetState(500, 2000, 3)).toEqual({ ml: 500, goalMl: 2000, percent: 25, streak: 3 });
  });

  it('caps percent at 100 and drops empty goals', () => {
    expect(formatWidgetState(2500, 2000, 4).percent).toBe(100);
    expect(formatWidgetState(250, 0, 1)).toEqual({ ml: 250, goalMl: 0, percent: 0, streak: 1 });
  });

  it('treats junk numbers as zero', () => {
    expect(formatWidgetState(Number.NaN, Number.POSITIVE_INFINITY, -2)).toEqual({ ml: 0, goalMl: 0, percent: 0, streak: 0 });
  });

  it('does not throw when the native widget API is unavailable', () => {
    expect(() => pushHydrationWidget(formatWidgetState(250, 2000, 1))).not.toThrow();
    expect(pushHydrationWidget(formatWidgetState(250, 2000, 1))).toBe(false);
  });
});
