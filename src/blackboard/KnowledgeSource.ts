import { Blackboard } from './Blackboard';

export interface KnowledgeSource {
  name: string;
  execute(blackboard: Blackboard): any;
}
