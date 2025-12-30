import { RuleExpression } from './RuleExpression';

export class PriceCondition implements RuleExpression {
  constructor(private minPrice: number) {}
  interpret(context: any): boolean {
    return context.cart.total > this.minPrice;
  }
}

export class TagCondition implements RuleExpression {
  constructor(private tag: string) {}
  interpret(context: any): boolean {
    return (context.user.tags || []).includes(this.tag);
  }
}

export class CategoryCondition implements RuleExpression {
  constructor(private category: string) {}
  interpret(context: any): boolean {
    return (context.cart.items || []).some((i: any) => {
      const p = context.products.find((x: any) => x.id === i.productId);
      return p && p.category === this.category;
    });
  }
}
