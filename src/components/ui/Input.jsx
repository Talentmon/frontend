import React from "react";
import { cn } from "../../utils/cn";

const Input = React.forwardRef(({
    className,
    type = "text",
    label,
    description,
    error,
    required = false,
    id,
    ...props
}, ref) => {
    // Generate unique ID if not provided
    const inputId = id || `input-${Math.random()?.toString(36)?.substr(2, 9)}`;

    // Checkbox-specific styles
    if (type === "checkbox") {
        return (
            <input
                type="checkbox"
                className={cn("ui-input__box", className)}
                ref={ref}
                id={inputId}
                {...props}
            />
        );
    }

    // Radio button-specific styles
    if (type === "radio") {
        return (
            <input
                type="radio"
                className={cn("ui-input__box", "ui-input__box--radio", className)}
                ref={ref}
                id={inputId}
                {...props}
            />
        );
    }

    // For regular inputs with wrapper structure
    return (
        <div className="ui-input">
            {label && (
                <label
                    htmlFor={inputId}
                    className={cn("ui-input__label", error && "ui-input__label--error")}
                >
                    {label}
                    {required && <span className="ui-input__required">*</span>}
                </label>
            )}

            <input
                type={type}
                className={cn("ui-input__field", error && "ui-input__field--error", className)}
                ref={ref}
                id={inputId}
                {...props}
            />

            {description && !error && (
                <p className="ui-input__hint">
                    {description}
                </p>
            )}

            {error && (
                <p className="ui-input__error">
                    {error}
                </p>
            )}
        </div>
    );
});

Input.displayName = "Input";

export default Input;