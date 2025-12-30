import { RuleExpression } from './RuleExpression';

export class AndExpression implements RuleExpression {
  constructor(private a: RuleExpression, private b: RuleExpression) {}
  interpret(context: any): boolean {
    return this.a.interpret(context) && this.b.interpret(context);
  }
}

export class OrExpression implements RuleExpression {
  constructor(private a: RuleExpression, private b: RuleExpression) {}
  interpret(context: any): boolean {
    return this.a.interpret(context) || this.b.interpret(context);
  }
}

export class NotExpression implements RuleExpression {
  constructor(private a: RuleExpression) {}
  interpret(context: any): boolean {
    return !this.a.interpret(context);
  }
}
