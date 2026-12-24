/** Words that mark the start of the technical part of a release name. */
const RELEASE_WORDS = new Set([
    '480p', '576p', '720p', '1080i', '1080p', '2160p', '4k', 'uhd',
    'web-dl', 'webdl', 'web-dlrip', 'webdlrip', 'webrip', 'web-rip',
    'bdrip', 'bdremux', 'brrip', 'bluray', 'blu-ray', 'remux',
    'dvdrip', 'hdtv', 'hdtvrip',
    'h264', 'h265', 'x264', 'x265', 'hevc', 'xvid'
]);

const isReleaseWord = (word: string) => (
    RELEASE_WORDS.has(word.replace(/[()]/g, '').toLowerCase())
);

/**
 * Makes a release style folder name readable.
 * For example: `Run.Away.S01.1080p.NF.WEBRip.H.265-[Group]` -> `Run Away S01`.
 */
export function getReadableFolderName(name: string): string {
    const withoutTags = name.replace(/\[[^[\]]*\]/g, ' ').trim();
    // Dots and underscores are only separators when the name does not use spaces
    const separator = /\s/.test(withoutTags) ? /\s/ : /[._]/;
    const words = withoutTags.split(separator).filter(Boolean);
    const releaseInfoIndex = words.findIndex(isReleaseWord);
    const title = releaseInfoIndex === -1 ? words : words.slice(0, releaseInfoIndex);

    return title.join(' ') || name;
}
