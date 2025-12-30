import { describe, it, expect } from 'vitest';
import { RuleEngine } from '../src/rule-engine/RuleEngine';
import { AndExpression } from '../src/rule-engine/CompositeExpressions';
import { TagCondition, PriceCondition, CategoryCondition } from '../src/rule-engine/conditions';
import { DiscountAction, SuggestionAction } from '../src/rule-engine/actions';

describe('RuleEngine', () => {
  it('applies discount action when tag+price rule matches', () => {
    const rules: any[] = [
      { id: 'r1', name: 'student discount', expr: new AndExpression(new TagCondition('student'), new PriceCondition(100)), action: new DiscountAction(10) }
    ];
    const engine = new RuleEngine();
    const context = { user: { tags: ['student'] }, cart: { total: 200 }, products: [] };
    const res = engine.evaluate(rules, context);
    expect(res.length).toBe(1);
    expect(res[0].actionResult).toEqual({ discountAmount: 20, newTotal: 180 });
  });

  it('returns suggestions for category rule', () => {
    const rules: any[] = [
      { id: 'r2', name: 'electronics suggestion', expr: new CategoryCondition('electronics'), action: new SuggestionAction('Add headphones') }
    ];
    const engine = new RuleEngine();
    const context = { user: {}, cart: { items: [{ productId: 'p1' }] }, products: [{ id: 'p1', category: 'electronics' }] };
    const res = engine.evaluate(rules, context);
    expect(res.length).toBe(1);
    expect(res[0].actionResult).toEqual({ suggestion: 'Add headphones' });
  });
});
