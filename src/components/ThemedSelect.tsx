import { AICompanionBadge } from "./CompanionIdentity";
import { Select } from "radix-ui";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import "../themed-select.css";

export function ThemedSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
  placeholder,
}: {
  label: string;
  value: string;
  options: { value: string; label: string; isCompanion?: boolean }[];
  onChange: (value: string) => void;
  disabled?: boolean;
  /** Shown while nothing is chosen (only when no option has an empty value). */
  placeholder?: string;
}) {
  // The menu cannot hold an empty value, so "nothing chosen" travels as a
  // placeholder and comes back out as an empty string.
  const NONE = "__none__";
  const hasNone = options.some((option) => option.value === "");
  return (
    <Select.Root
      value={hasNone && value === "" ? NONE : value}
      onValueChange={(next) => onChange(next === NONE ? "" : next)}
      disabled={disabled}
    >
      <Select.Trigger className="themed-select-trigger" aria-label={label}>
        <Select.Value placeholder={placeholder} />
        <Select.Icon>
          <ChevronDown size={16} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className="themed-select-menu"
          position="popper"
          sideOffset={6}
          collisionPadding={12}
        >
          <Select.ScrollUpButton className="themed-select-scroll">
            <ChevronUp size={16} />
          </Select.ScrollUpButton>
          <Select.Viewport>
            {options.map((option) => (
              <Select.Item
                className="themed-select-option"
                value={option.value === "" ? NONE : option.value}
                key={option.value}
              >
                <Select.ItemText>
                  <span className="participant-name">
                    {option.label}
                    {option.isCompanion && <AICompanionBadge />}
                  </span>
                </Select.ItemText>
                <Select.ItemIndicator>
                  <Check size={16} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="themed-select-scroll">
            <ChevronDown size={16} />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
