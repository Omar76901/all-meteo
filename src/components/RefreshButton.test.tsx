import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { RefreshButton } from './RefreshButton';

afterEach(cleanup);

const ago = (min: number) => new Date(Date.now() - min * 60_000 - 1000);

describe('RefreshButton', () => {
  test('shows how old the data is and refreshes on click', () => {
    const onRefresh = vi.fn();
    const { rerender } = render(<RefreshButton updatedAt={ago(0)} refreshing={false} onRefresh={onRefresh} />);
    expect(screen.getByText('Updated just now')).toBeTruthy();
    rerender(<RefreshButton updatedAt={ago(7)} refreshing={false} onRefresh={onRefresh} />);
    expect(screen.getByText('Updated 7 min ago')).toBeTruthy();
    rerender(<RefreshButton updatedAt={ago(130)} refreshing={false} onRefresh={onRefresh} />);
    expect(screen.getByText('Updated 2 h ago')).toBeTruthy();
    fireEvent.click(screen.getByRole('button'));
    expect(onRefresh).toHaveBeenCalledOnce();
  });
  test('is disabled while refreshing', () => {
    render(<RefreshButton updatedAt={ago(7)} refreshing onRefresh={() => {}} />);
    expect(screen.getByText('Updating…')).toBeTruthy();
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);
  });
});
