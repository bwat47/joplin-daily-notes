import {
    buildDailyNoteTarget,
    formatDate,
    formatTime,
    parseIsoDate,
    toIsoDate,
    validateFolderName,
} from './dateFormat';

describe('dateFormat', () => {
    test('formats the documented hierarchical example', () => {
        const date = new Date(2023, 0, 1);

        expect(formatDate(date, 'YYYY/MMMM/YYYY-MMM-DD')).toBe('2023/January/2023-Jan-01');
        expect(buildDailyNoteTarget(date, 'YYYY/MMMM/YYYY-MMM-DD')).toEqual({
            isoDate: '2023-01-01',
            folderSegments: ['2023', 'January'],
            title: '2023-Jan-01',
        });
    });

    test('supports bracketed literals and advanced date tokens', () => {
        expect(formatDate(new Date(2024, 1, 29), '[Day]-Do-[Q]Q-[Week]WW')).toBe('Day-29th-Q1-Week09');
    });

    test.each([
        ['', /Date format cannot be empty/],
        ['YYYY-HH-DD', /Unsupported date format token near "HH"/],
        ['YYYY-[month', /Date format contains an unclosed \[literal\]/],
    ])('rejects invalid format %j', (format, pattern) => {
        expect(() => formatDate(new Date(2024, 0, 1), format)).toThrow(pattern);
    });

    test.each(['DDD', 'YYYYYY', 'MMMMM', 'ddddd', 'QQ', 'WWW'])('rejects unsupported repeated token %j', (format) => {
        expect(() => formatDate(new Date(2024, 0, 1), format)).toThrow(
            new RegExp(`Unsupported repeated date format token "${format}"`)
        );
    });

    test.each([
        ['YYYYMMDD', '20240229'],
        ['[DDD]-YYYYMMDD', 'DDD-20240229'],
    ])('allows adjacent supported tokens and bracketed repeated letters in %j', (format, expected) => {
        expect(formatDate(new Date(2024, 1, 29), format)).toBe(expected);
    });

    test('formats time-of-day tokens against the supplied moment', () => {
        const moment = new Date(2024, 0, 7, 9, 5, 3);

        expect(formatTime(moment, 'HH:mm')).toBe('09:05');
        expect(formatTime(moment, 'h:mm:ss a')).toBe('9:05:03 am');
        expect(formatTime(moment, '[at] h A')).toBe('at 9 AM');
    });

    test.each([
        ['', /Time format cannot be empty/],
        ['YYYY', /Unsupported time format token near "YYYY"/],
        ['HH-DD', /Unsupported time format token near "DD"/],
        ['HHH', /Unsupported repeated time format token "HHH"/],
        ['AA', /Unsupported repeated time format token "AA"/],
        ['HH:[mm', /Time format contains an unclosed \[literal\]/],
    ])('rejects invalid time format %j', (format, pattern) => {
        expect(() => formatTime(new Date(2024, 0, 7, 9, 5), format)).toThrow(pattern);
    });

    test.each([
        ['YYYY//MM-DD', /empty notebook or note name/],
        ['YYYY/../MM-DD', /invalid "\." or "\.\." path segment/],
        ['YYYY/[ .. ]/MM-DD', /invalid "\." or "\.\." path segment/],
    ])('rejects invalid generated path %j', (format, pattern) => {
        expect(() => buildDailyNoteTarget(new Date(2024, 0, 1), format)).toThrow(pattern);
    });

    test('trims whitespace from generated notebook segments and the note title', () => {
        expect(buildDailyNoteTarget(new Date(2024, 0, 5), 'YYYY / MM-DD')).toEqual({
            isoDate: '2024-01-05',
            folderSegments: ['2024'],
            title: '01-05',
        });
        expect(buildDailyNoteTarget(new Date(2024, 0, 5), '[ ]YYYY-MM-DD[ ]').title).toBe('2024-01-05');
    });

    test('validates and normalizes the top-level notebook name', () => {
        expect(validateFolderName('  Daily Notes  ')).toBe('Daily Notes');
        expect(() => validateFolderName('Notes/Daily')).toThrow(/single top-level notebook name/);
        expect(() => validateFolderName('   ')).toThrow(/cannot be empty/);
    });

    test('parses ISO dates in local time and rejects impossible dates', () => {
        const leapDay = parseIsoDate('2024-02-29');
        expect(toIsoDate(leapDay)).toBe('2024-02-29');
        expect(leapDay.getHours()).toBe(0);
        expect(() => parseIsoDate('2023-02-29')).toThrow(/Invalid calendar date: "2023-02-29"/);
        expect(() => parseIsoDate('2024-2-01')).toThrow(/Invalid calendar date: "2024-2-01"/);
    });
});
