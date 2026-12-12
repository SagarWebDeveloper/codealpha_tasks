import { cn, labelColor, PRIORITY_STYLES, ROLE_STYLES } from '../utils/format';

export function PriorityBadge({ priority = 'medium', withDot = true, className = '' }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
  return (
    <span className={cn('chip', style.chip, className)}>
      {withDot && <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />}
      {style.label}
    </span>
  );
}

export function LabelChip({ children, className = '' }) {
  return <span className={cn('chip', labelColor(String(children)), className)}>{children}</span>;
}

export function RoleBadge({ role = 'member', className = '' }) {
  return (
    <span className={cn('chip capitalize', ROLE_STYLES[role] || ROLE_STYLES.member, className)}>
      {role}
    </span>
  );
}

export default PriorityBadge;
