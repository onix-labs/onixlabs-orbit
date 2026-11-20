import { OrbitPartName } from '@shared/actions/orbit-part-name';

/**
 * Each part’s name, as the assistant and the parts’ Ask buttons show it.
 */
export const partLabels: ReadonlyMap<OrbitPartName, string> = new Map<OrbitPartName, string>([
  [OrbitPartName.Browser, 'Browser'],
  [OrbitPartName.Mail, 'Mail'],
  [OrbitPartName.Calendar, 'Calendar'],
  [OrbitPartName.Todos, 'To-dos'],
  [OrbitPartName.Notes, 'Notes'],
]);
