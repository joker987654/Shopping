export interface RuleExpression {
  interpret(context: any): boolean;
}

export interface Action {
  apply(context: any): any;
}
