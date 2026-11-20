import type { ActionSummary } from '@shared/actions/action-summary';
import { OrbitPartName } from '@shared/actions/orbit-part-name';

/**
 * Every part's action names, parts in their usual order and a part with none listed as empty, so
 * start-up can log what agents will be offered and say plainly when a part registered nothing.
 * @param actions The registered actions.
 * @returns Returns each part's action names, sorted.
 */
export function groupActionsByPart(
  actions: ReadonlyArray<ActionSummary>,
): ReadonlyMap<OrbitPartName, ReadonlyArray<string>> {
  const groups: Map<OrbitPartName, ReadonlyArray<string>> = new Map<OrbitPartName, ReadonlyArray<string>>();
  for (const part of Object.values(OrbitPartName)) {
    groups.set(
      part,
      actions
        .filter((action: ActionSummary): boolean => action.part === part)
        .map((action: ActionSummary): string => action.name)
        .sort(),
    );
  }
  return groups;
}
