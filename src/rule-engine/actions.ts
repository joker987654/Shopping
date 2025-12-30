import { Action } from './RuleExpression';

export class DiscountAction implements Action {
  constructor(private percent: number) {}
  apply(context: any) {
    const discount = (context.cart.total * this.percent) / 100;
    return { discountAmount: discount, newTotal: context.cart.total - discount };
  }
}

export class SuggestionAction implements Action {
  constructor(private text: string) {}
  apply(_context: any) {
    return { suggestion: this.text };
  }
}
