import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  CheckSquare,
  Code2,
  GraduationCap,
  LayoutDashboard,
  RotateCcw,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import {
  MODULE_DEFINITIONS,
  type ModuleDefinition,
  type ModuleId,
} from '../shared/modules';

export interface RegisteredModule extends ModuleDefinition {
  icon: LucideIcon;
}

const MODULE_ICONS: Record<ModuleId, LucideIcon> = {
  dashboard: LayoutDashboard,
  'daily-tracker': CheckSquare,
  'dsa-practice': Code2,
  'subject-tracker': BookOpen,
  'revision-tracker': RotateCcw,
  'study-calendar': CalendarDays,
  'college-work': GraduationCap,
  companies: Building2,
  analytics: BarChart3,
  settings: Settings,
};

export const REGISTERED_MODULES: readonly RegisteredModule[] = MODULE_DEFINITIONS.map(
  (def) => ({
    ...def,
    icon: MODULE_ICONS[def.id],
  })
);

export function getRegisteredModule(id: ModuleId): RegisteredModule {
  const found = REGISTERED_MODULES.find((m) => m.id === id);
  if (!found) {
    return REGISTERED_MODULES[0];
  }
  return found;
}
