import { describe, it, expect } from 'vitest';
import { Blackboard } from '../src/blackboard/Blackboard';
import { DiscountCalculator } from '../src/blackboard/sources/DiscountCalculator';
import { InventoryChecker } from '../src/blackboard/sources/InventoryChecker';
import { PersonalizationEngine } from '../src/blackboard/sources/PersonalizationEngine';
import { PriceCondition, TagCondition } from '../src/rule-engine/conditions';
import { AndExpression } from '../src/rule-engine/CompositeExpressions';
import { DiscountAction } from '../src/rule-engine/actions';

describe('Blackboard & KnowledgeSources', () => {
  it('calculates discounts via DiscountCalculator', () => {
    const user = { tags: ['student'] };
    const cart = { total: 200 };
    const rules: any[] = [ { id: 'r1', name: 'student discount', expr: new AndExpression(new TagCondition('student'), new PriceCondition(100)), action: new DiscountAction(10) } ];
    const bb = new Blackboard({ user, cart, products: [], rules });
    const calc = new DiscountCalculator();
    const res = calc.execute(bb);
    expect(res.length).toBe(1);
    expect(res[0].result).toEqual({ discountAmount: 20, newTotal: 180 });
  });

  it('finds inventory issues', () => {
    const products = [{ id: 'p1', inventory: 0 }];
    const cart = { items: [{ productId: 'p1', qty: 1 }] };
    const bb = new Blackboard({ products, cart });
    const inv = new InventoryChecker();
    const issues = inv.execute(bb);
    expect(issues.length).toBe(1);
    expect(issues[0].issue).toBe('insufficient');
  });

  it('returns personalization suggestions', () => {
    const user = { tags: ['student'], history: ['viewed laptop'] };
    const bb = new Blackboard({ user });
    const pe = new PersonalizationEngine();
    const s = pe.execute(bb);
    expect(s.length).toBeGreaterThan(0);
  });
});
