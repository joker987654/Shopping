import { PriceCondition, TagCondition, CategoryCondition } from './rule-engine/conditions';
import { AndExpression } from './rule-engine/CompositeExpressions';
import { DiscountAction, SuggestionAction } from './rule-engine/actions';

export const sampleData = {
  user: { id: 'u1', name: 'Alice', tags: ['student'] },
  products: [
    { id: 'p1', name: 'Laptop', category: 'electronics', price: 1200 },
    { id: 'p2', name: 'Headphones', category: 'electronics', price: 80 }
  ],
  cart: {
    items: [ { productId: 'p1', qty: 1 }, { productId: 'p2', qty: 1 } ],
    total: 1280
  },
  rules: [
    {
      id: 'r1',
      name: 'Student + Price > 1000 -> 30% off',
      expr: new AndExpression(new TagCondition('student'), new PriceCondition(1000)),
      action: new DiscountAction(30),
      meta: { discountPercent: 30 }
    },
    {
      id: 'r2',
      name: 'Electronics bundle suggestion',
      expr: new CategoryCondition('electronics'),
      action: new SuggestionAction('Consider adding headphones for bundle deal'),
      meta: { suggestion: 'Consider adding headphones for bundle deal' }
    }
  ]
};
