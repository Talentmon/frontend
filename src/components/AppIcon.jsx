import React from 'react';
import * as LucideIcons from 'lucide-react';
import { HelpCircle } from 'lucide-react';
import CartIcon from './ui/CartIcon';
import LinkedinIcon from './ui/LinkedinIcon';

// Our own drawings that stand in for a lucide name everywhere in the app
// (Linkedin: lucide 1 has no brand icons).
const CUSTOM_ICONS = {
    ShoppingCart: CartIcon,
    Linkedin: LinkedinIcon,
};

function Icon({
    name,
    size = 24,
    color = "currentColor",
    className = "",
    strokeWidth,
    ...props
}) {
    const CustomIcon = CUSTOM_ICONS[name];
    if (CustomIcon) {
        // Its own default stroke unless the caller sets one.
        return <CustomIcon size={size} color={color} className={className} {...(strokeWidth != null ? { strokeWidth } : {})} {...props} />;
    }

    const IconComponent = LucideIcons?.[name];

    if (!IconComponent) {
        return <HelpCircle size={size} color="gray" strokeWidth={strokeWidth ?? 2} className={className} {...props} />;
    }

    return <IconComponent
        size={size}
        color={color}
        strokeWidth={strokeWidth ?? 2}
        className={className}
        {...props}
    />;
}
export default Icon;
