import { describe, expect, it } from 'vitest';
import { evaluateAmountExpression } from './TransactionAmountKeypad';

describe('evaluateAmountExpression', () => {
  it('evaluates a simple live addition', () => {
    expect(evaluateAmountExpression('45+15')).toBe(60);
  });

  it('honors operator precedence', () => {
    expect(evaluateAmountExpression('45+15*2')).toBe(75);
  });

  it('rejects incomplete and invalid expressions', () => {
    expect(evaluateAmountExpression('45+')).toBeNull();
    expect(evaluateAmountExpression('45/0')).toBeNull();
    expect(evaluateAmountExpression('45+abc')).toBeNull();
  });
});
