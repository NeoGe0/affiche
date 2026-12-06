import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SliderField } from './SliderField';

const renderField = (props: Partial<Parameters<typeof SliderField>[0]> = {}) => {
  const onChange = vi.fn();
  render(
    <SliderField id="w" label="Width" value={15} min={0} max={100} unit="px" onChange={onChange} {...props} />
  );
  return onChange;
};

describe('SliderField', () => {
  it('steps by one unit with the buttons', async () => {
    const onChange = renderField();

    await userEvent.click(screen.getByRole('button', { name: 'Increase Width' }));
    await userEvent.click(screen.getByRole('button', { name: 'Decrease Width' }));

    expect(onChange.mock.calls).toEqual([[16], [14]]);
  });

  it('steps by the slider step', async () => {
    const onChange = renderField({ value: 1, min: 0.5, max: 10, step: 0.5 });

    await userEvent.click(screen.getByRole('button', { name: 'Increase Width' }));

    expect(onChange).toHaveBeenCalledWith(1.5);
  });

  it('disables a button at its end of the range', () => {
    renderField({ value: 100 });

    expect(screen.getByRole('button', { name: 'Increase Width' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease Width' })).toBeEnabled();
  });

  it('applies a typed value on Enter, not on each keystroke', async () => {
    const onChange = renderField();
    const field = screen.getByLabelText('Width value');

    await userEvent.type(field, '42');
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(42);
  });

  it('applies a typed value when the field loses focus', async () => {
    const onChange = renderField();

    await userEvent.type(screen.getByLabelText('Width value'), '30');
    await userEvent.tab();

    expect(onChange).toHaveBeenCalledWith(30);
  });

  it('clamps and snaps a typed value to the range and step', async () => {
    const onChange = renderField({ value: 50, max: 300, step: 10 });

    await userEvent.type(screen.getByLabelText('Width value'), '437{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(300);

    await userEvent.tab();
    await userEvent.type(screen.getByLabelText('Width value'), '44{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(40);
  });

  it('drops a typed value on Escape or when it is not a number', async () => {
    const onChange = renderField();
    const field = screen.getByLabelText('Width value');

    await userEvent.type(field, '80{Escape}');
    expect(field).toHaveValue('15');

    await userEvent.type(field, 'abc{Enter}');
    expect(field).toHaveValue('15');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('leaves the arrow keys to the slider', async () => {
    const onChange = renderField();

    await userEvent.type(screen.getByLabelText('Width value'), '{ArrowUp}{ArrowDown}');
    await userEvent.tab();

    expect(onChange).not.toHaveBeenCalled();
  });

  it('disables every control with the field', () => {
    renderField({ disabled: true });

    expect(screen.getByLabelText('Width')).toBeDisabled();
    expect(screen.getByLabelText('Width value')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Increase Width' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease Width' })).toBeDisabled();
  });
});
