import SvgIcon from '@mui/material/SvgIcon';
import React from 'react';

// Relative paths do not work here, because webpack resolves them from the location of the replaced module
import svgNodes from 'lib/lucide/svgNodes.json';

/** Icons that are used to show a value, like a rating, and are not readable as an outline. */
const FILLED_ICONS = new Set([ 'Star' ]);

const renderLucideIcon = (name, nodes) => React.createElement(
    'g',
    {
        fill: FILLED_ICONS.has(name) ? 'currentColor' : 'none',
        stroke: 'currentColor',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        strokeWidth: 2
    },
    nodes.map(([ tag, attributes ], index) => React.createElement(tag, { ...attributes, key: index }))
);

/**
 * Replaces the `createSvgIcon` function of MUI (see webpack.common.js), so every MUI icon that has a Lucide version is
 * rendered with it. Other icons keep their original shape.
 */
export default function createSvgIcon(path, displayName) {
    const nodes = svgNodes[displayName];
    const content = nodes ? renderLucideIcon(displayName, nodes) : path;

    const Component = (props, ref) => React.createElement(
        SvgIcon,
        { 'data-testid': `${displayName}Icon`, ref, ...props },
        content
    );
    Component.displayName = `${displayName}Icon`;
    Component.muiName = SvgIcon.muiName;

    const Icon = React.memo(React.forwardRef(Component));
    Icon.muiName = SvgIcon.muiName;
    return Icon;
}
