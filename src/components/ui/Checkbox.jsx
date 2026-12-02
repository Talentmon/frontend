import React from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "../../utils/cn";

const Checkbox = React.forwardRef(({
    className,
    id,
    checked,
    indeterminate = false,
    disabled = false,
    required = false,
    label,
    description,
    error,
    size = "default",
    ...props
}, ref) => {
    // Generate unique ID if not provided
    const checkboxId = id || `checkbox-${Math.random()?.toString(36)?.substr(2, 9)}`;

    // Size variants (default: the filters' 18px box with 5px corners)
    const sizeClasses = {
        sm: "ui-check__box--sm",
        default: "ui-check__box--md",
        lg: "ui-check__box--lg"
    };

    return (
        <div className={cn("ui-check", description && "ui-check--top", className)}>
            <div className="ui-check__wrap">
                <input
                    type="checkbox"
                    ref={ref}
                    id={checkboxId}
                    checked={checked}
                    disabled={disabled}
                    required={required}
                    className="ui-check__input"
                    {...props}
                />

                <label
                    htmlFor={checkboxId}
                    className={cn(
                        "ui-check__box",
                        sizeClasses?.[size],
                        checked || indeterminate ? "ui-check__box--on" : "ui-check__box--off",
                        error && "ui-check__box--error",
                        disabled && "ui-check__box--disabled"
                    )}
                >
                    {checked && !indeterminate && <Check className="ui-check__mark" strokeWidth={3.5} />}
                    {indeterminate && <Minus className="ui-check__mark" strokeWidth={3.5} />}
                </label>
            </div>
            {(label || description || error) && (
                <div className="ui-check__text">
                    {label && (
                        <label
                            htmlFor={checkboxId}
                            className={cn("ui-check__label", error && "ui-check__label--error")}
                        >
                            {label}
                            {required && <span className="ui-check__required">*</span>}
                        </label>
                    )}

                    {description && !error && (
                        <p className="ui-check__hint">
                            {description}
                        </p>
                    )}

                    {error && (
                        <p className="ui-check__error">
                            {error}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
});

Checkbox.displayName = "Checkbox";

// Checkbox Group component
const CheckboxGroup = React.forwardRef(({
    className,
    children,
    label,
    description,
    error,
    required = false,
    disabled = false,
    ...props
}, ref) => {
    return (
        <fieldset
            ref={ref}
            disabled={disabled}
            className={cn("ui-check-group", className)}
            {...props}
        >
            {label && (
                <legend className={cn("ui-check-group__legend", error && "ui-check-group__legend--error")}>
                    {label}
                    {required && <span className="ui-check__required">*</span>}
                </legend>
            )}

            {description && !error && (
                <p className="ui-check__hint">
                    {description}
                </p>
            )}

            <div className="ui-check-group__items">
                {children}
            </div>

            {error && (
                <p className="ui-check__error">
                    {error}
                </p>
            )}
        </fieldset>
    );
});

CheckboxGroup.displayName = "CheckboxGroup";

export { Checkbox, CheckboxGroup };