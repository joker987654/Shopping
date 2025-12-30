import { RuleExpression } from './RuleExpression';

import { Action } from './RuleExpression';

type RuleDef = {
  id: string;
  name: string;
  expr: RuleExpression;
  action?: Action;
  meta?: any;
};

export class RuleEngine {
  evaluate(rules: RuleDef[], context: any) {
    const suggestions: any[] = [];
    for (const r of rules) {
      try {
        if (r.expr.interpret(context)) {
          const actionResult = r.action ? r.action.apply(context) : null;
          suggestions.push({ id: r.id, name: r.name, meta: r.meta || null, actionResult });
        }
      } catch (e) {
        console.error('Rule eval error', r.id, e);
      }
    }
    return suggestions;
  }
}
