// components/ui/Select.jsx - Shadcn style Select
//
// The option list is portaled into document.body (position: fixed, placed
// via the trigger's getBoundingClientRect, re-read every frame while open -
// see useTrackedRect) instead of being an absolutely
// positioned child - some pages (e.g. candidate-profile/edit) wrap this in a
// card with `overflow: hidden` for rounded corners, which would otherwise
// clip the list as soon as it grows past the card edge. Near the bottom of
// the window it opens upward instead, so it never runs off-screen. The list
// is exactly as wide as the field and a long option wraps to a second line,
// unless `fitOptions` lets it grow to fit the longest option. The list
// carries `data-floating-menu` (as does Combobox's), so a popover holding a
// Select can tell a click in the list from a click outside itself.
//
// Keyboard: ArrowDown/ArrowUp open a closed list; while open they move the
// highlighted option (Home/End jump to the ends), Enter or Space picks it and
// Escape closes. A searchable list puts the cursor in its search box right
// away, and Enter there picks the highlighted option, or the first match.
import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "../../utils/cn";
import useListEscape from "../../hooks/useListEscape";
import Input from "./Input";
import useTrackedRect from "./useTrackedRect";
import { useClosing } from "./closing";

// The list is at most max-h-60 (240px) plus padding, and a search box when
// searchable. Open upward when that won't fit below but there's more room above.
const opensUp = (rect, searchable) => {
    const listHeight = 256 + (searchable ? 48 : 0);
    const below = window.innerHeight - rect.bottom;
    return below < listHeight && rect.top > below;
};

const Select = React.forwardRef(({
    className,
    listClassName,
    options = [],
    value,
    defaultValue,
    placeholder = "Select an option",
    multiple = false,
    disabled = false,
    required = false,
    label,
    description,
    error,
    searchable = false,
    clearable = false,
    // Where the clear x sits: 'start' (before the value) or 'end' (by the arrow).
    clearPosition = "start",
    clearLabel, // the clear x's name for screen readers, e.g. "Clear categories"
    loading = false,
    id,
    name,
    onChange,
    onOpenChange,
    multipleLabel, // (count) => text shown when 2+ options are picked, e.g. "3 benefits selected"
    // Lets the list grow past the field to fit its longest option, for a small
    // pill trigger only as wide as its label (e.g. the company-list filters).
    fitOptions = false,
    // (option, where) => node: draws an option some other way than its plain
    // label, `where` being 'trigger' or 'list' (e.g. a currency's symbol tile
    // and bold code). Search still matches the label.
    renderLabel,
    onKeyDown,
    ...props
}, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [highlight, setHighlight] = useState(-1);
    const containerRef = useRef(null);
    const boxRef = useRef(null);
    // Where the field is, kept current every frame while the list is open.
    const rect = useTrackedRect(boxRef, isOpen);
    const listRef = useRef(null);
    const list = useClosing(listRef);
    const triggerRef = useRef(null);
    const searchRef = useRef(null);
    const instanceId = useId();
    const listId = `${instanceId}-list`;
    const optionId = (index) => `${instanceId}-opt-${index}`;

    const setTriggerRef = (node) => {
        triggerRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
    };

    // Generate unique ID if not provided
    const selectId = id || `select-${Math.random()?.toString(36)?.substr(2, 9)}`;

    // Filter options based on search
    const filteredOptions = searchable && searchTerm
        ? options?.filter(option =>
            option?.label?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
            (option?.value && option?.value?.toString()?.toLowerCase()?.includes(searchTerm?.toLowerCase()))
        )
        : options;

    // Get selected option(s) for display
    const getSelectedDisplay = () => {
        if (!value) return placeholder;

        if (multiple) {
            const selectedOptions = options?.filter(opt => value?.includes(opt?.value));
            if (selectedOptions?.length === 0) return placeholder;
            if (selectedOptions?.length === 1) return selectedOptions?.[0]?.label;
            return multipleLabel ? multipleLabel(selectedOptions.length) : `${selectedOptions?.length} items selected`;
        }

        const selectedOption = options?.find(opt => opt?.value === value);
        if (!selectedOption) return placeholder;
        return renderLabel ? renderLabel(selectedOption, 'trigger') : selectedOption?.label;
    };

    const closeDropdown = () => {
        setIsOpen(false);
        onOpenChange?.(false);
        setSearchTerm("");
        setHighlight(-1);
    };

    const openDropdown = (initialHighlight = -1) => {
        // Tell any other open Select to close before this one opens.
        window.dispatchEvent(new CustomEvent("ui-select-open", { detail: { id: instanceId } }));
        setHighlight(initialHighlight);
        setIsOpen(true);
        onOpenChange?.(true);
    };

    const handleToggle = () => {
        if (disabled) return;
        if (isOpen) {
            closeDropdown();
            return;
        }
        openDropdown();
    };

    // Next enabled option from `from` in direction `dir` (+1/-1); stays put
    // at either end of the list.
    const nextEnabled = (from, dir) => {
        const count = filteredOptions?.length || 0;
        for (let i = from + dir; i >= 0 && i < count; i += dir) {
            if (!filteredOptions?.[i]?.disabled) return i;
        }
        return from >= 0 && from < count ? from : -1;
    };

    // Arrow/Home/End movement shared by the trigger and the search box.
    const handleNavKey = (e) => {
        const count = filteredOptions?.length || 0;
        if (!count) return false;
        if (e.key === "ArrowDown") setHighlight((h) => nextEnabled(h, 1));
        else if (e.key === "ArrowUp") setHighlight((h) => nextEnabled(h < 0 ? count : h, -1));
        else if (e.key === "Home") setHighlight(nextEnabled(-1, 1));
        else if (e.key === "End") setHighlight(nextEnabled(count, -1));
        else return false;
        e.preventDefault();
        return true;
    };

    // Close on outside click, and when another Select opens.
    useEffect(() => {
        if (!isOpen) return undefined;

        const handleOutsideClick = (e) => {
            if (containerRef?.current?.contains(e?.target)) return;
            if (listRef?.current?.contains(e?.target)) return;
            closeDropdown();
        };
        const handleOtherSelectOpen = (e) => {
            if (e?.detail?.id !== instanceId) {
                closeDropdown();
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        window.addEventListener("ui-select-open", handleOtherSelectOpen);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            window.removeEventListener("ui-select-open", handleOtherSelectOpen);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-subscribes when the menu opens; closeDropdown is new every render
    }, [isOpen, instanceId]);

    useListEscape(isOpen, [containerRef, listRef], () => {
        closeDropdown();
        triggerRef.current?.focus({ preventScroll: true });
    });

    // A searchable list takes the cursor as soon as it's on screen.
    const listShown = isOpen && !!rect;
    useEffect(() => {
        if (listShown && searchable) searchRef.current?.focus({ preventScroll: true });
    }, [listShown, searchable]);

    useEffect(() => {
        if (!isOpen || highlight < 0) return;
        document.getElementById(optionId(highlight))?.scrollIntoView({ block: "nearest" });
        // optionId only depends on instanceId, which never changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, highlight]);

    const handleOptionSelect = (option) => {
        if (multiple) {
            const newValue = value || [];
            const updatedValue = newValue?.includes(option?.value)
                ? newValue?.filter(v => v !== option?.value)
                : [...newValue, option?.value];
            onChange?.(updatedValue);
        } else {
            onChange?.(option?.value);
            setIsOpen(false);
            onOpenChange?.(false);
        }
    };

    const handleClear = (e) => {
        e?.stopPropagation();
        onChange?.(multiple ? [] : '');
    };

    const handleSearchChange = (e) => {
        setSearchTerm(e?.target?.value);
        setHighlight(-1);
    };

    const pickAt = (index) => {
        const option = filteredOptions?.[index];
        if (!option || option.disabled) return;
        handleOptionSelect(option);
        if (!multiple) {
            setSearchTerm("");
            setHighlight(-1);
        }
    };

    const handleTriggerKeyDown = (e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || disabled) return;
        if (!isOpen) {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                openDropdown(searchable ? -1 : nextEnabled(-1, 1));
            }
            return;
        }
        if (e.key === "Escape") {
            e.preventDefault();
            closeDropdown();
            return;
        }
        if (handleNavKey(e)) return;
        if ((e.key === "Enter" || e.key === " ") && highlight >= 0) {
            e.preventDefault();
            pickAt(highlight);
        }
    };

    const handleSearchKeyDown = (e) => {
        if (e.key === "Escape") {
            e.preventDefault();
            closeDropdown();
            triggerRef.current?.focus();
            return;
        }
        if (handleNavKey(e)) return;
        if (e.key === "Enter") {
            e.preventDefault();
            const index = highlight >= 0 ? highlight : nextEnabled(-1, 1);
            if (index < 0) return;
            pickAt(index);
            // A single pick closes the list (and its search box), so hand
            // focus back to the trigger instead of losing it to <body>.
            if (!multiple) triggerRef.current?.focus();
        }
    };

    const isSelected = (optionValue) => {
        if (multiple) {
            return value?.includes(optionValue) || false;
        }
        return value === optionValue;
    };

    const hasValue = multiple ? value?.length > 0 : value !== undefined && value !== '';
    const showClear = clearable && hasValue && !loading && !disabled;
    const clearAtEnd = clearPosition === "end";

    return (
        <div ref={containerRef} className={cn("ui-select", className)}>
            {label && (
                <label
                    htmlFor={selectId}
                    className={cn("ui-select__label", error && "ui-select__label--error")}
                >
                    {label}
                    {required && <span className="ui-select__required">*</span>}
                </label>
            )}
            <div className="ui-select__box" ref={boxRef}>
                <button
                    ref={setTriggerRef}
                    id={selectId}
                    type="button"
                    role="combobox"
                    className={cn("ui-select__trigger", error && "ui-select__trigger--error", !hasValue && "ui-select__trigger--empty")}
                    onClick={handleToggle}
                    onKeyDown={handleTriggerKeyDown}
                    disabled={disabled}
                    aria-expanded={isOpen}
                    aria-haspopup="listbox"
                    aria-controls={isOpen ? listId : undefined}
                    aria-activedescendant={isOpen && highlight >= 0 ? optionId(highlight) : undefined}
                    {...props}
                >
                    <div className="ui-select__value">
                        {clearable && !clearAtEnd && hasValue && !loading && (
                            <button
                                type="button"
                                aria-label="Clear selection"
                                onClick={handleClear}
                                className="ui-select__clear"
                            >
                                <X className="ui-select__clear-icon" />
                            </button>
                        )}
                        <span className="ui-select__value-text">{getSelectedDisplay()}</span>
                    </div>

                    <div className="ui-select__end">
                        {loading && (
                            <svg className="ui-select__spinner" viewBox="0 0 24 24">
                                <circle className="ui-select__spinner-track" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                <path className="ui-select__spinner-head" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                        )}

                        {/* Room for the clear x, which sits over it (outside this button). */}
                        {showClear && clearAtEnd && <span className="ui-select__clear-room" aria-hidden="true" />}
                        <ChevronDown className={cn("ui-select__chevron", isOpen && "ui-select__chevron--open")} />
                    </div>
                </button>

                {/* Over the trigger's spare room just left of the arrow, not in it (a button can't hold a button). */}
                {showClear && clearAtEnd && (
                    <button
                        type="button"
                        aria-label={clearLabel || `Clear ${props["aria-label"] || label || placeholder}`}
                        title="Clear"
                        onClick={handleClear}
                        className="ui-select__clear-end"
                    >
                        <X className="ui-select__clear-end-icon" />
                    </button>
                )}

                {/* Hidden native select for form submission */}
                <select
                    name={name}
                    value={value || ''}
                    onChange={() => { }} // Controlled by our custom logic
                    className="ui-select__native"
                    tabIndex={-1}
                    multiple={multiple}
                    required={required}
                >
                    <option value="">Select...</option>
                    {options?.map(option => (
                        <option key={option?.value} value={option?.value}>
                            {option?.label}
                        </option>
                    ))}
                </select>

                {/* Dropdown */}
                {isOpen && rect && createPortal(
                    <div
                        ref={list}
                        data-floating-menu=""
                        style={{
                            position: "fixed",
                            ...(opensUp(rect, searchable)
                                ? { bottom: window.innerHeight - rect.top + 4, "--menu-from": "4px" }
                                : { top: rect.bottom + 4 }),
                            left: rect.left,
                            ...(fitOptions
                                ? { width: "max-content", minWidth: rect.width, maxWidth: "90vw" }
                                : { width: rect.width }),
                        }}
                        className={cn("ui-select__menu", listClassName)}
                    >
                        {searchable && (
                            <div className="ui-select__search">
                                <div className="ui-select__search-wrap">
                                    <Search className="ui-select__search-icon" />
                                    <Input
                                        ref={searchRef}
                                        placeholder="Search options…"
                                        value={searchTerm}
                                        onChange={handleSearchChange}
                                        onKeyDown={handleSearchKeyDown}
                                        role="combobox"
                                        aria-expanded="true"
                                        aria-controls={listId}
                                        aria-autocomplete="list"
                                        aria-activedescendant={highlight >= 0 ? optionId(highlight) : undefined}
                                        className="ui-select__search-input"
                                    />
                                </div>
                            </div>
                        )}

                        <div
                            id={listId}
                            role="listbox"
                            aria-multiselectable={multiple || undefined}
                            className="ui-select__list"
                        >
                            {filteredOptions?.length === 0 ? (
                                <div className="ui-select__empty">
                                    {searchTerm ? 'No options found' : 'No options available'}
                                </div>
                            ) : (
                                filteredOptions?.map((option, index) => {
                                    const previousGroup = index > 0 ? filteredOptions?.[index - 1]?.group : undefined;
                                    const showGroupHeader = option?.group && option?.group !== previousGroup;
                                    return (
                                        <React.Fragment key={option?.value}>
                                            {showGroupHeader && (
                                                <div className="ui-select__group">
                                                    {option?.group}
                                                </div>
                                            )}
                                            <div
                                                id={optionId(index)}
                                                role="option"
                                                aria-selected={isSelected(option?.value)}
                                                aria-disabled={option?.disabled || undefined}
                                                className={cn(
                                                    "ui-select__option",
                                                    !multiple && isSelected(option?.value) ? "ui-select__option--picked" : "ui-select__option--hover",
                                                    index === highlight && "ui-select__option--lit",
                                                    option?.disabled && "ui-select__option--disabled"
                                                )}
                                                onClick={() => pickAt(index)}
                                            >
                                                {multiple && (
                                                    <span
                                                        className={cn("ui-select__check", isSelected(option?.value) ? "ui-select__check--on" : "ui-select__check--off")}
                                                    >
                                                        {isSelected(option?.value) && (
                                                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                                <path d="M5 12.5l4.5 4.5L19 7.5" />
                                                            </svg>
                                                        )}
                                                    </span>
                                                )}
                                                <span className="ui-select__option-text" data-select-label="">{renderLabel ? renderLabel(option, 'list') : option?.label}</span>
                                                {option?.description && (
                                                    <span className="ui-select__option-hint">
                                                        {option?.description}
                                                    </span>
                                                )}
                                            </div>
                                        </React.Fragment>
                                    );
                                })
                            )}
                        </div>
                    </div>,
                    document.body
                )}
            </div>
            {description && !error && (
                <p className="ui-select__hint">
                    {description}
                </p>
            )}
            {error && (
                <p className="ui-select__error">
                    {error}
                </p>
            )}
        </div>
    );
});

Select.displayName = "Select";

export default Select;