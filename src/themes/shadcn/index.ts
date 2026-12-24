import { buildCustomColorScheme } from 'themes/utils';

/** A dark color scheme inspired by the zinc palette of shadcn/ui. */
const theme = buildCustomColorScheme({
    palette: {
        mode: 'dark',
        primary: {
            main: '#fafafa',
            light: '#ffffff',
            dark: '#d4d4d8',
            contrastText: '#18181b',
            // The channels are not derived from the custom colors, so the defaults of MUI would add a blue tint
            mainChannel: '250 250 250',
            lightChannel: '255 255 255',
            darkChannel: '212 212 216',
            contrastTextChannel: '24 24 27'
        },
        secondary: {
            main: '#fafafa',
            light: '#ffffff',
            dark: '#d4d4d8',
            contrastText: '#18181b',
            mainChannel: '250 250 250',
            lightChannel: '255 255 255',
            darkChannel: '212 212 216',
            contrastTextChannel: '24 24 27'
        },
        background: {
            default: '#09090b',
            paper: '#18181b',
            defaultChannel: '9 9 11',
            paperChannel: '24 24 27'
        },
        text: {
            primary: '#fafafa',
            secondary: '#a1a1aa'
        },
        action: {
            focus: 'rgba(255, 255, 255, 0.12)',
            hover: 'rgba(255, 255, 255, 0.07)',
            selectedOpacity: 0.12
        },
        divider: 'rgba(255, 255, 255, 0.1)',
        error: {
            main: '#dc2626',
            light: '#f87171',
            dark: '#991b1b',
            contrastText: '#fafafa'
        },
        AppBar: {
            defaultBg: '#09090b'
        },
        Button: {
            inheritContainedBg: '#27272a',
            inheritContainedHoverBg: '#3f3f46'
        },
        FilledInput: {
            bg: 'rgba(255, 255, 255, 0.045)',
            hoverBg: 'rgba(255, 255, 255, 0.07)'
        },
        SnackbarContent: {
            bg: '#18181b',
            color: '#fafafa'
        }
    }
});

export default theme;
