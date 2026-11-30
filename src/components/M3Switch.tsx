import {Check} from 'lucide-react';
import {motion} from 'motion/react';

interface M3SwitchProps {
  checked: boolean;
  reducedMotion?: boolean;
  label?: string;
}

export function M3Switch({checked, reducedMotion = false, label}: M3SwitchProps) {
  return (
    <span
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-150"
      style={{
        backgroundColor: checked
          ? 'var(--md-sys-color-primary)'
          : 'var(--md-sys-color-surface-container-highest)',
        boxShadow: checked ? 'none' : 'inset 0 0 0 1.5px var(--md-sys-color-outline)',
      }}
    >
      <motion.span
        layout
        transition={
          reducedMotion
            ? {duration: 0}
            : {type: 'spring', stiffness: 520, damping: 32}
        }
        className="flex items-center justify-center rounded-full"
        style={{
          width: checked ? 20 : 14,
          height: checked ? 20 : 14,
          marginLeft: checked ? 'auto' : 2,
          marginRight: checked ? 0 : 'auto',
          backgroundColor: checked
            ? 'var(--md-sys-color-on-primary)'
            : 'var(--md-sys-color-outline)',
          color: 'var(--md-sys-color-primary)',
        }}
      >
        {checked && <Check className="h-3 w-3 stroke-[3]" />}
      </motion.span>
    </span>
  );
}
