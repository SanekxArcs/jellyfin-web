import { describe, expect, it } from 'vitest';

import { getReadableFolderName } from './folderName';

describe('getReadableFolderName', () => {
    it.each([
        [ 'Run.Away.S01.1080p.NF.WEBRip.H.265-[Hurtom]', 'Run Away S01' ],
        [ 'Avatar.Seven.Havens.S01.1080p.AMZN.WEB-DL.DD5.1.H.264-SPiLNO', 'Avatar Seven Havens S01' ],
        [ 'Dead-End.Job.1080p.WEB.H264.[Ukr.Kor Sub.Ukr.Eng]', 'Dead-End Job' ],
        [ 'Avatar (2005) [QTV]', 'Avatar (2005)' ],
        [ 'Some Show (1080p)', 'Some Show' ]
    ])('should clean "%s"', (name, expected) => {
        expect(getReadableFolderName(name)).toBe(expected);
    });

    it.each([
        'Asterix. Collection',
        'New folder',
        'Charlotte\'s Web Stories',
        'Про моє переродження в слиз - Королівство Колеус'
    ])('should keep "%s"', name => {
        expect(getReadableFolderName(name)).toBe(name);
    });

    it('should fall back to the original name when nothing is left', () => {
        expect(getReadableFolderName('[Group]')).toBe('[Group]');
        expect(getReadableFolderName('1080p')).toBe('1080p');
    });
});
