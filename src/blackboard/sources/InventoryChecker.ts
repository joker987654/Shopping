import { KnowledgeSource } from '../KnowledgeSource';
import { Blackboard } from '../Blackboard';

export class InventoryChecker implements KnowledgeSource {
  name = 'InventoryChecker';

  execute(bb: Blackboard) {
    const products = bb.get('products') || [];
    const cart = bb.get('cart') || { items: [] };
    const issues: any[] = [];
    for (const it of cart.items) {
      const p = products.find((x: any) => x.id === it.productId);
      if (!p) {
        issues.push({ productId: it.productId, issue: 'not-found' });
      } else if (p.inventory !== undefined && p.inventory < it.qty) {
        issues.push({ productId: it.productId, issue: 'insufficient', available: p.inventory });
      }
    }
    return issues;
  }
}
