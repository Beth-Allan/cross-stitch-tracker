/**
 * The Popover and Command stand-ins for a test that drives `SearchableSelect`: the list is always
 * open and rendered in place, because cmdk and the popover need DOM APIs jsdom does not have.
 *
 * One module stands in for both, since their names do not collide:
 *
 * ```ts
 * vi.mock("@/components/ui/command", () => import("@/__tests__/mocks/popover-command"));
 * vi.mock("@/components/ui/popover", () => import("@/__tests__/mocks/popover-command"));
 * ```
 */
import type { ComponentProps, ReactNode } from "react";

interface ChildrenProps {
  children: ReactNode;
}

export function Command({ children }: ChildrenProps) {
  return <div data-testid="command">{children}</div>;
}

export function CommandInput({
  value,
  onValueChange,
  placeholder,
}: {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      data-testid="command-input"
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

export function CommandList(props: ComponentProps<"div">) {
  return <div {...props} />;
}

export function CommandEmpty({ children }: ChildrenProps) {
  return <div>{children}</div>;
}

export function CommandGroup({
  forceMount: _forceMount,
  ...props
}: ComponentProps<"div"> & { forceMount?: boolean }) {
  return <div {...props} />;
}

export function CommandItem({
  onSelect,
  forceMount: _forceMount,
  value: _value,
  ...props
}: Omit<ComponentProps<"div">, "onSelect"> & {
  onSelect?: () => void;
  forceMount?: boolean;
  value?: string;
}) {
  return <div role="option" aria-selected={false} onClick={onSelect} {...props} />;
}

/** Not an `<hr>`: the chart form's own dividers are, and its test counts them. */
export function CommandSeparator() {
  return <div data-testid="command-separator" />;
}

export function Popover({ children }: ChildrenProps) {
  return <div>{children}</div>;
}

export function PopoverTrigger(props: ComponentProps<"button">) {
  return <button data-testid="popover-trigger" {...props} />;
}

export function PopoverContent({ children }: ChildrenProps) {
  return <div data-testid="popover-content">{children}</div>;
}
