import { KnowledgeSource } from '../KnowledgeSource';
import { Blackboard } from '../Blackboard';

export class PersonalizationEngine implements KnowledgeSource {
  name = 'PersonalizationEngine';

  execute(bb: Blackboard) {
    const user = bb.get('user') || {};
    const suggestions: any[] = [];
    if ((user.tags || []).includes('student')) {
      suggestions.push({ reason: 'student', suggestion: 'Apply STUDENT2024 coupon' });
    }
    // example: suggest categories based on simple history (stub)
    if ((user.history || []).length) {
      suggestions.push({ reason: 'history', suggestion: 'Recommended for you: accessories' });
    }
    return suggestions;
  }
}
