import { KnowledgeSource } from '../KnowledgeSource';
import { Blackboard } from '../Blackboard';

export class DiscountCalculator implements KnowledgeSource {
  name = 'DiscountCalculator';

  execute(bb: Blackboard) {
    const cart = bb.get('cart');
    const rules = bb.get('rules') || [];
    const applied: any[] = [];
    for (const r of rules) {
      try {
        if (r.expr.interpret({ user: bb.get('user'), cart, products: bb.get('products') })) {
          if (r.action && r.action.apply) {
            applied.push({ ruleId: r.id, result: r.action.apply({ user: bb.get('user'), cart, products: bb.get('products') }) });
          } else {
            applied.push({ ruleId: r.id, result: null });
          }
        }
      } catch (e) {
        applied.push({ ruleId: r.id, error: String(e) });
      }
    }
    return applied;
  }
}
