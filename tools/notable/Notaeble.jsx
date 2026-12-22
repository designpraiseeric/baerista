// Notaeble by DesignPraise
// Required Notice: Copyright (c) 2026 DivinePraise Eric, trading as DesignPraise (https://designpraiseeric.pages.dev)
// Licensed under the PolyForm Shield License 1.0.0: https://polyformproject.org/licenses/shield/1.0.0
// Names and logos: https://designpraiseeric.pages.dev/license/

/*
 * Notaeble.jsx — v3.0.0   (formerly Notable)
 * Notes and a sketch pad, docked inside After Effects.
 *
 *  · Named notes, saved as you type and kept between sessions; pin, search, and tie notes to a comp or project
 *  · Checklists ([ ] / [x]) you can tick, and timecodes you can click to jump the playhead
 *  · Copy, or post a note as a text layer, into a text layer, as a marker, or as markers at its timecodes
 *  · Each note has its own sketch: pen, eraser, select and move, line / rectangle / ellipse, taper,
 *    a comp-shaped frame with safe areas, and a traced comp frame to draw over
 *  · Smoothness sets both how the pen steadies while you draw and how many points the shape gets
 *  · Sketch → Comp: one layer, one per stroke or per colour, or masks on a layer; animate on with Trim Paths
 *  · Lay it out as tabs, stacked, side by side or one section, or let it choose from the panel's shape;
 *    "Notaeble Note" and "Notaeble Sketch" are the two halves as separate panels, kept in step
 *
 * Install: copy into the ScriptUI Panels folder, then Window > Notaeble.jsx
 * Author: DesignPraise (@designpraiseeric) · MIT License
 */

(function (thisObj) {
    var NB_MODE = "all";   //@@NB_MODE@@
    //@@VARIANTS: note=Notaeble Note.jsx; sketch=Notaeble Sketch.jsx@@
    var TOOL = NB_MODE === "note" ? "Notaeble Note" : NB_MODE === "sketch" ? "Notaeble Sketch" : "Notaeble";
    var VERSION = "3.0.9";
    var FILE_NAME = TOOL + ".jsx";

    // ── DesignPraise core (brand mark + update check) ── injected by build.py; edit lib/dp-core.jsxinc ──
    var DP = (function () {
        var REGISTRY = "https://raw.githubusercontent.com/designpraiseeric/baerista/main/registry.json";
        var RAW_BASE = "https://raw.githubusercontent.com/designpraiseeric/baerista/main/";
        var SITE = "https://designpraiseeric.pages.dev/";
        var ART_BASE = "https://designpraiseeric.pages.dev/img/seasons/icon/";
        var SECTION = "DesignPraise_Updates";
        var CHECK_EVERY_HOURS = 12;
        var IS_WIN = $.os.indexOf("Windows") !== -1;
        var SELF = File($.fileName);
        var MARK_LILAC = "\x89\x50\x4E\x47\x0D\x0A\x1A\x0A\x00\x00\x00\x0D\x49\x48\x44\x52\x00\x00\x00\x11\x00\x00\x00\x14\x08\x06\x00\x00\x00\x6B\xA0\xD6\x49\x00\x00\x00\x06\x62\x4B\x47\x44\x00\xFF\x00\xFF\x00\xFF\xA0\xBD\xA7\x93\x00\x00\x01\xB7\x49\x44\x41\x54\x38\x8D\xED\x92\xBD\x6B\x14\x61\x18\xC4\x7F\xCF\x7B\xBB\xC2\x19\x85\xC4\x10\x0B\x0B\xED\x63\x25\x56\x41\x3C\xB0\xB0\x11\xC4\x46\x83\x64\x4F\xA2\xCD\x06\xC4\xC2\x13\x34\x5E\xB6\x49\xC4\x05\x2B\x03\x89\x08\xA7\x95\x92\x0D\x72\x8A\x12\x10\x05\xC5\x22\xA5\x76\x56\x5A\xC4\x46\x10\xB1\x50\xFC\xCC\xC1\xED\xC7\xD8\x28\x84\xBB\xCB\xFD\x05\x99\x76\x86\x79\x86\x99\x07\xB6\xD0\x09\xEB\x47\x36\x67\xB5\x2B\x4D\x59\x02\xBE\x01\x2B\x41\x6C\x0F\x7B\xE9\x5C\x3F\x93\x76\x9B\x29\xC4\x83\x20\xB6\xAA\x8C\x1F\x49\xA4\x0B\x42\x5D\x87\x3D\x80\x66\x4D\xE5\xB4\xCC\x15\x8C\xE3\x40\x09\xE3\xBD\x3C\x2E\x5B\xCA\x41\x8C\x47\x00\xAE\x60\x50\x46\x90\x44\x9C\x5F\x46\x5F\x0A\x58\xA8\xC6\xF6\x04\xC0\x35\x42\xF9\xD9\x76\x9E\x61\xFC\xF1\xD7\x39\x1C\xC4\x76\x40\x39\xB7\xD4\x26\x07\x06\xFD\x9C\xEF\x49\xA4\x19\xE0\x54\x06\x27\xAB\xB1\x8D\x66\x19\x93\x4E\x9C\x5D\x8E\x74\x09\xC0\x92\x48\x21\xB0\x2F\x88\x2D\xEA\x8C\x99\x44\x7A\x65\xA2\x26\xE3\xEE\x1E\x9F\x43\x47\x66\x2D\xFB\xCF\x35\x42\xF9\x3B\x46\x78\xED\xFB\x1C\x73\x26\x8E\xAA\x20\xD9\xA4\x96\xA1\xDC\xA8\x20\x1E\x6F\x34\x00\x98\xBA\x63\x29\x62\x25\x6B\x53\xE9\x5B\x2C\x22\x73\xC6\x6E\x0C\xBF\x9F\xCC\xC9\x78\x69\x8E\xA0\x93\x58\xAA\x6B\x14\xC7\x3A\xF0\x19\xE3\x6B\x27\xDF\x08\xE5\x63\x9C\x00\x56\xAD\x11\xCA\xDF\x39\xC2\x8B\x42\x3C\xDD\xD6\xE2\xF6\xF8\xBC\xB5\x92\x48\x15\x60\xB1\x10\xE7\xCC\x31\x86\xC8\x5D\xC1\xDB\xD4\xF1\x71\x32\xB6\x4F\xF7\xA7\xB5\xD7\x2B\xB1\x88\xB1\x3A\x11\xDB\x4D\xEB\x9A\x58\x0C\x01\x6F\x4A\x8E\x6B\xA7\xAF\xDB\xBB\x24\xD2\x8C\xE0\x03\xE2\xA7\x19\x57\x81\x01\x83\x5F\x1B\x27\xF6\x00\xC6\xE7\xAD\x05\xCC\x01\x73\xF7\xEA\x1A\xF6\x1C\x17\x25\x7E\xFF\x4B\x3E\xA6\x9C\xE6\x99\x1B\xB6\x06\x3C\xEF\xD5\x49\xCF\xB7\x6F\xD6\x54\x4E\x07\xA8\x53\xB0\xDF\x8C\xB5\x89\xD8\xA6\xFB\x0E\xB0\x85\x2E\xFC\x05\x4D\xC0\xAC\x92\xFB\x83\x0E\x54\x00\x00\x00\x00\x49\x45\x4E\x44\xAE\x42\x60\x82";
        var MARK_WHITE = "\x89\x50\x4E\x47\x0D\x0A\x1A\x0A\x00\x00\x00\x0D\x49\x48\x44\x52\x00\x00\x00\x11\x00\x00\x00\x14\x08\x06\x00\x00\x00\x6B\xA0\xD6\x49\x00\x00\x00\x06\x62\x4B\x47\x44\x00\xFF\x00\xFF\x00\xFF\xA0\xBD\xA7\x93\x00\x00\x01\x2B\x49\x44\x41\x54\x38\x8D\xED\x92\xAD\x4B\xC3\x51\x18\x85\x9F\xFB\xC3\x85\x35\x3F\x50\x14\x3F\x92\x45\x05\x8B\x49\x85\x35\x05\x93\x18\xC4\x20\x18\x4D\xA6\x29\xC8\x56\x0C\xE2\xDF\x61\x99\x2C\x28\xC2\x10\x2C\x2A\xB2\x24\x82\x68\xB2\x69\x16\x83\xD5\xE2\xE0\xB1\xDC\xC1\xCF\x7D\x89\xE6\x9D\x74\xEF\x7B\x0E\xE7\x7D\xEF\x79\x2F\x74\xF1\x27\xA8\xFD\xEA\xA5\x5A\x52\xD7\xFF\x6B\x52\x50\xB7\xE2\x79\x59\xDD\x51\x43\xA3\x2E\x89\x82\xAC\x7A\xA0\x3E\xA8\x4F\x6A\x59\x1D\x03\xE6\x80\xBB\xA8\xED\x05\x36\x81\x67\xF5\x56\x5D\x4B\x77\xCB\xC4\xE2\x9E\x9A\x8D\xB5\x45\x75\x44\xBD\x56\x07\xD5\xA2\x7A\xAA\x8E\x46\x7E\x42\xAD\xA8\xF9\xBA\xC9\xB6\x7A\xD4\xE6\x39\x37\xEA\xAC\x7A\xAF\xF6\x34\x70\x19\xF5\x51\x1D\x4E\x80\x25\xE0\xA4\x4D\x2C\x7D\x40\x0E\x38\x0F\x21\xD4\xD2\x44\x08\xE1\x0B\xA8\x00\xB9\xE4\x97\x6C\x6B\xC0\x10\x90\xE9\x24\x4A\x80\xAB\x18\x58\xE3\x53\xA6\x81\x4F\xE0\x0D\xF8\x68\xC1\x67\x80\x55\xA0\x9A\x00\xC7\xC0\x82\xBA\x9B\x0A\x36\x07\x94\x81\x7C\x6C\xA4\x3A\x9F\x0E\x16\x38\x03\x4A\x21\x84\xF7\xBA\x6B\x7A\xC5\xAF\x71\xC5\x53\x91\x2B\xAA\x1B\xEA\x8A\x5A\x8D\x9A\x9F\x2B\x6E\x31\xE6\x80\x7A\xA8\x8E\xC7\xFB\x85\x3A\xD9\x29\x93\xA6\xDF\x57\x9F\x0C\x28\x00\x33\xC0\x4B\x08\x61\xBF\x93\x49\x17\xCD\xF8\x06\xA5\x9D\xF5\xDC\x62\x8A\x2B\xB7\x00\x00\x00\x00\x49\x45\x4E\x44\xAE\x42\x60\x82";

        var DPSeasons = (function () {
    var DAY = 86400000;

    function ymd(y, m, d) { return new Date(y, m - 1, d, 12, 0, 0); }   // noon, so DST never shifts the day
    function add(dt, n) { return new Date(dt.getTime() + n * DAY); }
    function same(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
    function within(dt, a, b) { var t = ymd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()).getTime(); return t >= a.getTime() && t <= b.getTime(); }

    // Western Easter (Anonymous Gregorian algorithm).
    function easter(y) {
        var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
        var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
        var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
        var month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
        return ymd(y, month, day);
    }
    // nth Sunday of a month (n = 1..5)
    function nthSunday(y, m, n) { var first = ymd(y, m, 1); return add(first, (7 - first.getDay()) % 7 + (n - 1) * 7); }
    // Advent Sunday: the fourth Sunday before Christmas Day.
    function adventSunday(y) { var xmas = ymd(y, 12, 25); var back = xmas.getDay() === 0 ? 7 : xmas.getDay(); return add(xmas, -back - 21); }

    // Islamic (tabular) calendar -> local Date. Moon sighting in Nigeria can move the real day by one,
    // so the Eid greetings below run from the day before to the day after.
    function hijri(y, m, d) {
        var jd = d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + 1948438.5;
        var t = new Date((jd - 2440587.5) * DAY);
        return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
    }
    // Every date in Gregorian year gy that is month/day in the Hijri calendar (usually one; about every 33 years, two).
    function hijriIn(gy, m, d) {
        var hy = Math.floor((gy - 622) * 33 / 32), out = [];
        for (var k = hy - 1; k <= hy + 2; k++) { var dt = hijri(k, m, d); if (dt.getFullYear() === gy) out.push(dt); }
        return out;
    }

    var NG_GREEN = "#03ee63", AMBER = "#ffa800", LILAC = "#a57bff", AQUA = "#03eed8", MUTE = "";

    // Colours for each day: [main, second, third]. The main colour is the accent everywhere (gem, text, tints).
    // Church days follow the liturgical colours (violet, white and gold, red, black); civic days use Nigeria's green.
    var COLORS = {
        advent:      ["#7c4dff", "#ffc44d", "#2f9e64"],   // violet, candle flame, wreath
        christmas:   ["#ffb400", "#d6283f", "#1f9d6b"],   // gold, red, evergreen
        watchnight:  ["#ffd35a", "#27306e", "#a57bff"],   // lamp gold, midnight
        newyear:     ["#03d9c5", "#ffa800", "#7c4dff"],   // dawn aqua, sun
        epiphany:    ["#ffc93c", "#3a4fd0", "#a57bff"],   // star gold, night blue
        mothering:   ["#f06595", "#ffc2d6", "#40c057"],   // rose, blossom, stem
        palmsunday:  ["#2fb344", "#a9e34b", "#c92a2a"],   // palm greens, passion red
        goodfriday:  ["#9b2335", "#3b3546", "#b9b0d6"],   // crimson, ash
        easter:      ["#ffb400", "#2fb36b", "#ff8fa3"],   // gold, new life, dawn
        ascension:   ["#4dabf7", "#ffd35a", "#d0ebff"],   // sky, glory
        pentecost:   ["#f03e3e", "#ff922b", "#ffd43b"],   // flame reds
        trinity:     ["#7c4dff", "#4dabf7", "#ffc93c"],   // three in one
        reformation: ["#e03131", "#e9d8b4", "#5c3d1e"],   // Reformation red, parchment, ink
        remembrance: ["#e03131", "#2b2b33", "#2f9e64"],   // poppy, black, green
        workers:     ["#f76707", "#868e96", "#ffd43b"],   // safety orange, steel
        children:    ["#fab005", "#4dabf7", "#ff6b6b"],   // play colours
        democracy:   ["#12b886", "#ffffff", "#ffd43b"],   // green-white
        fathers:     ["#1c7ed6", "#2f9e44", "#ffa800"],   // blue, oak
        independence:["#12b886", "#ffffff", "#0b7a4b"],   // green-white-green
        teachers:    ["#ffa800", "#7c4dff", "#03d9c5"],   // chalk and light
        eidfitr:     ["#16a34a", "#ffc44d", "#e9d8b4"],   // green, gold, table
        eidadha:     ["#16a34a", "#ffc44d", "#e9d8b4"]
    };

    // Ordered by priority: the first match wins when two days meet.
    function table(y) {
        var e = easter(y), adv = adventSunday(y);
        var fitr = hijriIn(y, 10, 1), adha = hijriIn(y, 12, 10);
        var list = [
            { id: "goodfriday", kind: "solemn", from: add(e, -2), to: add(e, -2), title: "Good Friday", accent: MUTE,
              line: "Remembering the cross, where Christ gave himself for us.",
              ref: "Isaiah 53:5", verse: "But he was pierced for our transgressions; he was crushed for our iniquities; upon him was the chastisement that brought us peace, and with his wounds we are healed." },
            { id: "easter", kind: "feast", from: e, to: add(e, 1), title: "Happy Easter", accent: AMBER,
              line: "Christ is risen. Death did not have the last word.",
              ref: "Matthew 28:6", verse: "He is not here, for he has risen, as he said." },
            { id: "palmsunday", kind: "feast", from: add(e, -7), to: add(e, -7), title: "Palm Sunday", accent: LILAC,
              line: "The King came riding in humility.",
              ref: "Matthew 21:9", verse: "Hosanna to the Son of David! Blessed is he who comes in the name of the Lord! Hosanna in the highest!" },
            { id: "ascension", kind: "feast", from: add(e, 39), to: add(e, 39), title: "Ascension Day", accent: LILAC,
              line: "Christ reigns, and he is coming again.",
              ref: "Acts 1:11", verse: "This Jesus, who was taken up from you into heaven, will come in the same way as you saw him go into heaven." },
            { id: "pentecost", kind: "feast", from: add(e, 49), to: add(e, 50), title: "Pentecost", accent: AMBER,
              line: "Celebrating the gift of the Holy Spirit.",
              ref: "Acts 2:4", verse: "And they were all filled with the Holy Spirit." },
            { id: "trinity", kind: "feast", from: add(e, 56), to: add(e, 56), title: "Trinity Sunday", accent: LILAC,
              line: "One God, Father, Son and Holy Spirit.",
              ref: "2 Corinthians 13:14", verse: "The grace of the Lord Jesus Christ and the love of God and the fellowship of the Holy Spirit be with you all." },
            { id: "christmas", kind: "feast", from: ymd(y, 12, 24), to: ymd(y, 12, 30), title: "Merry Christmas", accent: AMBER,
              line: "God with us. Joy to you and yours this Christmas.",
              ref: "Luke 2:11", verse: "For unto you is born this day in the city of David a Savior, who is Christ the Lord." },
            { id: "advent", kind: "season", from: adv, to: ymd(y, 12, 23), title: "Advent", accent: LILAC,
              line: "Waiting, with hope, for the coming of Christ.",
              ref: "Isaiah 9:2", verse: "The people who walked in darkness have seen a great light; those who dwelt in a land of deep darkness, on them has light shone." },
            { id: "watchnight", kind: "season", from: ymd(y, 12, 31), to: ymd(y, 12, 31), title: "Goodbye, " + y, accent: AQUA,
              line: "Thank you for this year. See you in the next.",
              ref: "Psalm 90:12", verse: "So teach us to number our days that we may get a heart of wisdom." },
            { id: "newyear", kind: "feast", from: ymd(y, 1, 1), to: ymd(y, 1, 3), title: "Happy New Year", accent: AQUA,
              line: "A new year to make good things, by God’s mercy.",
              ref: "Lamentations 3:22–23", verse: "The steadfast love of the LORD never ceases; his mercies never come to an end; they are new every morning; great is your faithfulness." },
            { id: "epiphany", kind: "feast", from: ymd(y, 1, 6), to: ymd(y, 1, 6), title: "Epiphany", accent: AMBER,
              line: "The light of Christ, shown to every nation.",
              ref: "Isaiah 60:3", verse: "And nations shall come to your light, and kings to the brightness of your rising." },
            { id: "reformation", kind: "feast", from: ymd(y, 10, 31), to: ymd(y, 10, 31), title: "Reformation Day", accent: AMBER,
              line: "Giving thanks for the recovery of the gospel of grace.",
              ref: "Romans 1:17", verse: "The righteous shall live by faith." },
            { id: "mothering", kind: "civic", from: add(e, -21), to: add(e, -21), title: "Happy Mothering Sunday", accent: LILAC,
              line: "To every mother: thank you.",
              ref: "Proverbs 31:28", verse: "Her children rise up and call her blessed." },
            { id: "fathers", kind: "civic", from: nthSunday(y, 6, 3), to: nthSunday(y, 6, 3), title: "Happy Father’s Day", accent: LILAC,
              line: "To every father: thank you.",
              ref: "Psalm 103:13", verse: "As a father shows compassion to his children, so the LORD shows compassion to those who fear him." },
            { id: "independence", kind: "civic", from: ymd(y, 10, 1), to: ymd(y, 10, 1), title: "Happy Independence Day, Nigeria", accent: NG_GREEN,
              line: "Praying for peace and good leadership across our land.",
              ref: "Psalm 33:12", verse: "Blessed is the nation whose God is the LORD." },
            { id: "democracy", kind: "civic", from: ymd(y, 6, 12), to: ymd(y, 6, 12), title: "Happy Democracy Day", accent: NG_GREEN,
              line: "Praying for justice and freedom in Nigeria.",
              ref: "Proverbs 14:34", verse: "Righteousness exalts a nation, but sin is a reproach to any people." },
            { id: "workers", kind: "civic", from: ymd(y, 5, 1), to: ymd(y, 5, 1), title: "Happy Workers’ Day", accent: NG_GREEN,
              line: "Here’s to everyone who builds, mends and makes.",
              ref: "Colossians 3:23", verse: "Whatever you do, work heartily, as for the Lord and not for men." },
            { id: "children", kind: "civic", from: ymd(y, 5, 27), to: ymd(y, 5, 27), title: "Happy Children’s Day", accent: NG_GREEN,
              line: "Every child is a gift.",
              ref: "Psalm 127:3", verse: "Behold, children are a heritage from the LORD, the fruit of the womb a reward." },
            { id: "remembrance", kind: "solemn", from: ymd(y, 1, 15), to: ymd(y, 1, 15), title: "Armed Forces Remembrance Day", accent: "",
              line: "Remembering those who served and gave their lives for Nigeria.",
              ref: "John 15:13", verse: "Greater love has no one than this, that someone lay down his life for his friends." },
            { id: "teachers", kind: "civic", from: ymd(y, 10, 5), to: ymd(y, 10, 5), title: "Happy Teachers\u2019 Day", accent: "",
              line: "To everyone who teaches, and to the ones who taught me: thank you.",
              ref: "Proverbs 9:9", verse: "Give instruction to a wise man, and he will be still wiser; teach a righteous man, and he will increase in learning." }
        ];
        // Neighbourly greetings for Nigeria's Muslim public holidays: a wish of peace to neighbours,
        // with a verse on loving one's neighbour. (Eid-el-Maulud is left out: it honours Muhammad as prophet.)
        for (var f = 0; f < fitr.length; f++) list.push({ id: "eidfitr", kind: "neighbour", from: add(fitr[f], -1), to: add(fitr[f], 1), title: "Eid al-Fitr", accent: "",
              line: "Wishing our Muslim neighbours a peaceful holiday with family and friends.",
              ref: "Romans 12:18", verse: "If possible, so far as it depends on you, live peaceably with all." });
        for (var a = 0; a < adha.length; a++) list.push({ id: "eidadha", kind: "neighbour", from: add(adha[a], -1), to: add(adha[a], 1), title: "Eid al-Adha", accent: "",
              line: "Wishing our Muslim neighbours a peaceful holiday with family and friends.",
              ref: "Matthew 22:39", verse: "You shall love your neighbor as yourself." });
        // Neighbour greetings sit after the church year but before the civic days (Children's Day can share a date with Eid).
        var ordered = [], late = [];
        for (var i = 0; i < list.length; i++) {
            var it = list[i];
            if (it.kind === "civic" || it.id === "remembrance") late.push(it); else ordered.push(it);
        }
        list = ordered.concat(late);
        for (var j = 0; j < list.length; j++) {
            var c = COLORS[list[j].id];
            list[j].colors = c;
            list[j].accent = c[0];
        }
        return list;
    }

    function get(date) {
        var dt = date || new Date();
        var list = table(dt.getFullYear());
        for (var i = 0; i < list.length; i++) {
            var s = list[i];
            if (within(dt, s.from, s.to)) {
                var out = {};
                for (var k in s) if (s.hasOwnProperty(k)) out[k] = s[k];
                if (s.id === "advent") {
                    var week = Math.floor((ymd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()).getTime() - s.from.getTime()) / (7 * DAY)) + 1;
                    out.title = "Advent · week " + week;
                    out.week = week;
                }
                out.key = s.id + "-" + dt.getFullYear();   // stable per season per year (for "dismissed" flags)
                return out;
            }
        }
        return null;
    }

    // "2026-12-25" -> Date at local noon (for previews and tests).
    function parse(s) {
        var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || ""));
        return m ? ymd(+m[1], +m[2], +m[3]) : null;
    }

    // Every greeting in a year, in date order (handy for checking the calendar).
    function year(y) {
        var list = table(y), out = [];
        for (var i = 0; i < list.length; i++) out.push(list[i]);
        out.sort(function (a, b) { return a.from.getTime() - b.from.getTime(); });
        return out;
    }

    return { get: get, parse: parse, year: year, easter: easter, same: same };
})();

        function sh(cmd) { try { return system.callSystem(cmd) || ""; } catch (e) { return ""; } }

        function netAllowed() {
            try { return app.preferences.getPrefAsLong("Main Pref Section", "Pref_SCRIPTING_FILE_NETWORK_SECURITY") === 1; }
            catch (e) { return false; }
        }

        function openURL(url) {
            if (!netAllowed()) {
                alert("To open links, turn on Preferences > Scripting & Expressions >\n\"Allow Scripts to Write Files and Access Network\".\n\n" + url);
                return;
            }
            if (IS_WIN) sh('cmd.exe /c start "" "' + url + '"');
            else sh('open "' + url + '"');
        }

        function fetchText(url) {
            return sh((IS_WIN ? "curl.exe" : "curl") + ' -fsSL -m 8 "' + url + '"');
        }

        function cmpVersion(a, b) {
            var x = String(a).split("."), y = String(b).split(".");
            for (var i = 0; i < Math.max(x.length, y.length); i++) {
                var p = parseInt(x[i] || "0", 10), q = parseInt(y[i] || "0", 10);
                if (p !== q) return p > q ? 1 : -1;
            }
            return 0;
        }

        // Reads one tool's entry from registry.json without eval.
        // file: when a tool ships several panels (e.g. Notaeble Note.jsx), the one this panel is.
        function findEntry(json, id, file) {
            var start = json.indexOf('"id": "' + id + '"');
            if (start < 0) start = json.indexOf('"id":"' + id + '"');
            if (start < 0) return null;
            var next = json.indexOf('"id":', start + 6);
            var block = json.substring(start, next < 0 ? json.length : next);
            function grab(key, from) {
                var m = new RegExp('"' + key + '"\\s*:\\s*"([^"]*)"').exec(from || block);
                return m ? m[1] : null;
            }
            var fileBlock = null;
            if (file) {
                var at = block.indexOf("/" + file + '"');
                if (at >= 0) { var open = block.lastIndexOf("{", at), close = block.indexOf("}", at); if (open >= 0 && close > at) fileBlock = block.substring(open, close); }
            }
            return { version: grab("version"), path: grab("path", fileBlock), sha256: grab("sha256", fileBlock), changelog: grab("changelog") || "" };
        }

        function sha256Of(file) {
            var out;
            if (IS_WIN) {
                out = sh('certutil -hashfile "' + file.fsName + '" SHA256');
                var lines = out.split(/\r?\n/);
                return lines.length > 1 ? lines[1].replace(/\s/g, "").toLowerCase() : "";
            }
            out = sh('shasum -a 256 "' + file.fsName + '"');
            return out.split(" ")[0].toLowerCase();
        }

        function installUpdate(meta, entry) {
            var msg = meta.name + " " + entry.version + " is available (you have " + meta.version + ").";
            if (entry.changelog) msg += "\n\n" + entry.changelog;
            if (!confirm(msg + "\n\nUpdate now?")) return;

            var tmp = File(Folder.temp.fsName + "/dp_" + meta.id + "_" + entry.version + ".jsx");
            sh((IS_WIN ? "curl.exe" : "curl") + ' -fsSL -m 30 -o "' + tmp.fsName + '" "' + RAW_BASE + entry.path + '"');
            if (!tmp.exists) { alert("The download didn't complete. Check your connection and try again."); return; }
            if (entry.sha256 && sha256Of(tmp) !== entry.sha256.toLowerCase()) {
                tmp.remove();
                alert("The downloaded file didn't match its checksum, so nothing was changed.");
                return;
            }
            if (tmp.copy(SELF.fsName)) {
                tmp.remove();
                alert(meta.name + " is now " + entry.version + ".\nClose this panel and reopen it from the Window menu.");
            } else {
                alert("After Effects couldn't overwrite the script (the folder may need admin rights).\n" +
                      "The new version is saved here — copy it over the old one:\n\n" + tmp.fsName);
                if (!IS_WIN) sh('open -R "' + tmp.fsName + '"');
            }
        }

        function check(meta, badge, force) {
            if (!netAllowed()) return;
            var key = meta.id + "_last";
            var now = new Date().getTime();
            try {
                if (!force && app.settings.haveSetting(SECTION, key)) {
                    var last = parseFloat(app.settings.getSetting(SECTION, key));
                    if (now - last < CHECK_EVERY_HOURS * 3600000) {
                        // Still show a known pending update without hitting the network.
                        if (app.settings.haveSetting(SECTION, meta.id + "_pending")) {
                            var pv = app.settings.getSetting(SECTION, meta.id + "_pending");
                            if (cmpVersion(pv, meta.version) > 0) showBadge(badge, pv);
                        }
                        return;
                    }
                }
                app.settings.saveSetting(SECTION, key, String(now));
            } catch (e) {}

            var json = fetchText(REGISTRY);
            if (!json) return;
            var entry = findEntry(json, meta.id, meta.file);
            if (!entry || !entry.version) return;
            try { app.settings.saveSetting(SECTION, meta.id + "_pending", entry.version); } catch (e2) {}
            badge._entry = entry;
            if (cmpVersion(entry.version, meta.version) > 0) showBadge(badge, entry.version);
        }

        function showBadge(badge, v) {
            badge.text = "Update to " + v;
            badge.visible = true;
            try { badge.parent.layout.layout(true); } catch (e) {}
        }

        function lum(hex) {
            var n = parseInt(String(hex || "#000").replace("#", ""), 16);
            return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
        }
        function hexPen(g, hex) {
            var n = parseInt(String(hex).replace("#", ""), 16);
            return g.newPen(g.PenType.SOLID_COLOR, [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255], 1);
        }

        // Today's greeting (Christian year + Nigerian public days), or null.
        // To preview a date: app.settings.saveSetting("DesignPraise_Updates", "season_date", "2026-12-25").
        function season() {
            var when = null;
            try { if (app.settings.haveSetting(SECTION, "season_date")) when = DPSeasons.parse(app.settings.getSetting(SECTION, "season_date")); } catch (e) {}
            try { return DPSeasons.get(when || new Date()); } catch (e2) { return null; }
        }

        /** On special days: a small glowing dot in the footer's corner. Hover for the day, click for the verse
         *  (and to hide it until the panel is opened again). Takes no room of its own. */
        function bubble(row) {
            var s = season();
            if (!s) return null;
            var cs = s.colors || [s.accent], pick = null, best = 0;
            for (var ci = 0; ci < cs.length; ci++) { var L = lum(cs[ci]); if (L > best && L < 0.95) { best = L; pick = cs[ci]; } if (ci === 0 && L > 0.3) break; }
            var rgb = (function (h) { var m = /^#?([0-9a-f]{6})$/i.exec(String(pick || s.accent || "#a57bff")); var n = m ? parseInt(m[1], 16) : 0xa57bff; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; })();
            var b = row.add("group");
            b.preferredSize = [14, 14]; b.minimumSize = [14, 14]; b.maximumSize = [14, 14];
            b.alignment = ["right", "center"];
            b.helpTip = s.title + "  \u00b7  " + s.ref + "\n" + s.line + "\n\nClick for the verse.";
            b.onDraw = function () {
                var g = this.graphics;
                try {
                    // soft glow, then the dot
                    var rings = [[0, 14, 0.14], [2, 10, 0.3], [3.5, 7, 1]];
                    for (var k = 0; k < rings.length; k++) {
                        g.newPath(); g.ellipsePath(rings[k][0], rings[k][0], rings[k][1], rings[k][1]);
                        g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], rings[k][2]]));
                    }
                } catch (e) {}
            };
            b.addEventListener("click", function () {
                var d = new Window("dialog", s.title);
                d.orientation = "column"; d.alignChildren = ["fill", "top"]; d.margins = 14; d.spacing = 8;
                var t = d.add("statictext", undefined, s.title + "  \u00b7  " + s.ref);
                try { t.graphics.font = ScriptUI.newFont("dialog", "BOLD", 12); } catch (eF) {}
                d.add("statictext", undefined, s.line, { multiline: true }).preferredSize.width = 300;
                d.add("statictext", undefined, "\u201c" + s.verse + "\u201d\n\u2014 " + s.ref + " (ESV)", { multiline: true }).preferredSize.width = 300;
                var cr = d.add("statictext", undefined, "Scripture quotations are from the ESV\u00ae Bible (The Holy Bible, English Standard Version\u00ae), \u00a9 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.", { multiline: true });
                cr.preferredSize = [300, 44];
                try { cr.graphics.font = ScriptUI.newFont("dialog", "REGULAR", 9); cr.graphics.foregroundColor = cr.graphics.newPen(cr.graphics.PenType.SOLID_COLOR, [0.55, 0.55, 0.6], 1); } catch (eC) {}
                var btns = d.add("group"); btns.alignment = ["right", "top"];
                var hide = btns.add("button", undefined, "Hide for now");
                hide.helpTip = "Hide the dot until this panel is opened again";
                btns.add("button", undefined, "OK", { name: "ok" });
                hide.onClick = function () { b.visible = false; b.maximumSize = [0, 0]; try { row.parent.layout.layout(true); row.parent.layout.resize(); } catch (eL) {} d.close(); };
                d.show();
            });
            return b;
        }

        /** Adds the footer (update button + dp mark) to a ScriptUI container. */
        function footer(parent, meta) {
            var row = parent.add("group");
            row.orientation = "row";
            row.alignment = ["fill", "bottom"];
            row.alignChildren = ["left", "center"];
            row.margins = [0, 2, 0, 0];

            var badge = row.add("button", undefined, "Update");
            badge.visible = false;
            badge.helpTip = "A newer version is available";
            badge.onClick = function () {
                if (!badge._entry) {
                    var json = fetchText(REGISTRY);
                    badge._entry = json ? findEntry(json, meta.id, meta.file) : null;
                }
                if (badge._entry) installUpdate(meta, badge._entry);
            };

            var ver = row.add("statictext", undefined, meta.name + " " + meta.version);
            ver.graphics.font = ScriptUI.newFont("dialog", "REGULAR", 9);
            try { ver.graphics.foregroundColor = ver.graphics.newPen(ver.graphics.PenType.SOLID_COLOR, [0.55, 0.55, 0.6], 1); } catch (e) {}

            var spacer = row.add("group");
            spacer.alignment = ["fill", "center"];

            bubble(row);
            var mark = row.add("iconbutton", undefined, ScriptUI.newImage(MARK_LILAC, MARK_LILAC, MARK_WHITE, MARK_WHITE), { style: "toolbutton" });
            mark.alignment = ["right", "center"];
            mark.helpTip = "designpraise — click to visit the site";
            mark.onClick = function () { openURL(SITE); };

            // Tell Baerista this panel is open, so clicking its tile again doesn't close it. Keyed by file name
            // (what the Window menu lists); After Effects runs every panel in the same engine, so $.global is shared.
            try {
                var reg = $.global.__dpPanels || ($.global.__dpPanels = {});
                var host = parent; try { if (parent.window) host = parent.window; } catch (eW) {}
                var fname = ""; try { fname = File($.fileName).name; } catch (eF) {}
                if (!fname && meta.file) fname = meta.file;
                if (fname) reg[decodeURI(fname).toLowerCase()] = host;
            } catch (eR) {}

            // Test harness hook (only defined while Baerista's test script runs).
            if (typeof $.global.__dpTestHook === "function") { try { $.global.__dpTestHook(meta.id, parent); } catch (eH) {} }

            // Check after the panel has drawn, so opening it never waits on the network.
            var cbName = "__dpUpd_" + meta.id;
            $.global[cbName] = function () { check(meta, badge, false); };
            try { app.scheduleTask("try{$.global." + cbName + "();}catch(e){}", 1500, false); } catch (e3) {}
            return row;
        }

        return { footer: footer, openURL: openURL, site: SITE, season: season };
    })();
    // ── end DesignPraise core ──


    // @@NB_CORE_BEGIN — pure helpers (no After Effects, no ScriptUI); tested in Node by tests/notaeble.test.js
    //
    // Sketch points are stored flat [x0, y0, x1, y1, …] in frame units: the drawing frame is 1 wide,
    // and asp (its height ÷ width) tall. So a drawing keeps its shape whatever size the panel is.

    var NB_REF = 1000;   // curve fitting works in a frame 1000 px wide, so tolerances read as pixels

    // Smoothness 0…100 → how far (ref px) the fitted curve may stray from the drawn line.
    function nbTolerance(sm) {
        sm = Math.max(0, Math.min(100, sm));
        return 0.6 * Math.pow(45, sm / 100);          // 0.6 px (raw) … 27 px (silky)
    }

    // While drawing: the pen follows the cursor on a lead, more loosely the smoother the setting.
    function nbStabilize(prevX, prevY, x, y, sm) {
        var follow = 1 - 0.88 * Math.max(0, Math.min(100, sm)) / 100;   // 1 = no smoothing
        return [prevX + (x - prevX) * follow, prevY + (y - prevY) * follow];
    }
    // When the pen lifts, the lagging tip catches up with where the cursor actually stopped.
    function nbCatchUp(p, x, y, sm) {
        var lx = p[p.length - 2], ly = p[p.length - 1], d = Math.sqrt((x - lx) * (x - lx) + (y - ly) * (y - ly));
        if (d < 1e-6) return;
        var n = Math.min(12, Math.max(1, Math.round(sm / 10)));
        for (var i = 1; i <= n; i++) { var t = i / n; t = 1 - (1 - t) * (1 - t); p.push(lx + (x - lx) * t, ly + (y - ly) * t); }
    }

    function nbPts(flat, scale) {          // flat array → [[x, y], …] scaled, dropping repeats
        var out = [], s = scale || 1;
        for (var i = 0; i + 1 < flat.length; i += 2) {
            var x = flat[i] * s, y = flat[i + 1] * s, L = out[out.length - 1];
            if (!L || Math.abs(L[0] - x) > 1e-9 || Math.abs(L[1] - y) > 1e-9) out.push([x, y]);
        }
        return out;
    }
    function nbFlat(pts, scale) { var out = [], s = scale || 1; for (var i = 0; i < pts.length; i++) out.push(pts[i][0] / s, pts[i][1] / s); return out; }

    function v2sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
    function v2add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
    function v2scale(a, s) { return [a[0] * s, a[1] * s]; }
    function v2dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }
    function v2len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1]); }
    function v2norm(a) { var l = v2len(a); return l > 1e-12 ? [a[0] / l, a[1] / l] : [0, 0]; }
    function v2dist(a, b) { return v2len(v2sub(a, b)); }

    // Keeps points at least minD apart (always keeps the first and the last).
    function nbThin(pts, minD) {
        if (pts.length < 3) return pts.slice(0);
        var out = [pts[0]];
        for (var i = 1; i < pts.length - 1; i++) if (v2dist(pts[i], out[out.length - 1]) >= minD) out.push(pts[i]);
        if (out.length > 1 && v2dist(pts[pts.length - 1], out[out.length - 1]) < minD * 0.5) out.pop();
        out.push(pts[pts.length - 1]);
        return out;
    }

    // Sharp corners (kept as corners at low smoothness; rounded off when it's smoother).
    function nbCorners(pts, sm) {
        var out = [];
        if (sm > 60 || pts.length < 5) return out;
        var reach = 6 + sm * 0.12, limit = Math.cos((80 - sm * 0.3) * Math.PI / 180);   // cos of the turn that counts as a corner
        var cand = [];
        for (var i = 1; i < pts.length - 1; i++) {
            var a = i, b = i;
            while (a > 0 && v2dist(pts[a], pts[i]) < reach) a--;
            while (b < pts.length - 1 && v2dist(pts[b], pts[i]) < reach) b++;
            if (a === i || b === i) continue;
            var u = v2norm(v2sub(pts[i], pts[a])), w = v2norm(v2sub(pts[b], pts[i]));
            var c = v2dot(u, w);
            if (c < limit) cand.push({ i: i, c: c });
        }
        // keep the sharpest point of each run of candidates
        for (var k = 0; k < cand.length; k++) {
            var best = cand[k], j = k;
            while (j + 1 < cand.length && cand[j + 1].i - cand[j].i <= 2) { j++; if (cand[j].c < best.c) best = cand[j]; }
            if (best.i > 1 && best.i < pts.length - 2 && (!out.length || best.i - out[out.length - 1] > 2)) out.push(best.i);
            k = j;
        }
        return out;
    }

    // ── Schneider's curve fitting ("An Algorithm for Automatically Fitting Digitized Curves", Graphics Gems 1990)
    function bez(p, t) {
        var mt = 1 - t;
        return [mt * mt * mt * p[0][0] + 3 * mt * mt * t * p[1][0] + 3 * mt * t * t * p[2][0] + t * t * t * p[3][0],
                mt * mt * mt * p[0][1] + 3 * mt * mt * t * p[1][1] + 3 * mt * t * t * p[2][1] + t * t * t * p[3][1]];
    }
    function bezD1(p, t) {
        var mt = 1 - t;
        return [3 * mt * mt * (p[1][0] - p[0][0]) + 6 * mt * t * (p[2][0] - p[1][0]) + 3 * t * t * (p[3][0] - p[2][0]),
                3 * mt * mt * (p[1][1] - p[0][1]) + 6 * mt * t * (p[2][1] - p[1][1]) + 3 * t * t * (p[3][1] - p[2][1])];
    }
    function bezD2(p, t) {
        return [6 * (1 - t) * (p[2][0] - 2 * p[1][0] + p[0][0]) + 6 * t * (p[3][0] - 2 * p[2][0] + p[1][0]),
                6 * (1 - t) * (p[2][1] - 2 * p[1][1] + p[0][1]) + 6 * t * (p[3][1] - 2 * p[2][1] + p[1][1])];
    }
    function chordParams(d, first, last) {
        var u = [0], i;
        for (i = first + 1; i <= last; i++) u.push(u[u.length - 1] + v2dist(d[i], d[i - 1]));
        var L = u[u.length - 1] || 1;
        for (i = 0; i < u.length; i++) u[i] /= L;
        return u;
    }
    function generateBezier(d, first, last, u, t1, t2) {
        var p0 = d[first], p3 = d[last], C = [[0, 0], [0, 0]], X = [0, 0], i;
        for (i = 0; i < u.length; i++) {
            var t = u[i], mt = 1 - t;
            var a1 = v2scale(t1, 3 * mt * mt * t), a2 = v2scale(t2, 3 * mt * t * t);
            C[0][0] += v2dot(a1, a1); C[0][1] += v2dot(a1, a2); C[1][0] = C[0][1]; C[1][1] += v2dot(a2, a2);
            var base = v2add(v2scale(p0, mt * mt * mt + 3 * mt * mt * t), v2scale(p3, 3 * mt * t * t + t * t * t));
            var tmp = v2sub(d[first + i], base);
            X[0] += v2dot(a1, tmp); X[1] += v2dot(a2, tmp);
        }
        var det = C[0][0] * C[1][1] - C[1][0] * C[0][1];
        var al = det === 0 ? 0 : (X[0] * C[1][1] - X[1] * C[0][1]) / det;
        var ar = det === 0 ? 0 : (C[0][0] * X[1] - C[1][0] * X[0]) / det;
        var segLen = v2dist(p0, p3), eps = 1e-6 * segLen;
        if (al < eps || ar < eps || al > segLen * 2 || ar > segLen * 2) { al = ar = segLen / 3; }   // fall back to a gentle curve
        return [p0, v2add(p0, v2scale(t1, al)), v2add(p3, v2scale(t2, ar)), p3];
    }
    function reparam(d, first, last, u, b) {
        var out = [];
        for (var i = 0; i < u.length; i++) {
            var t = u[i], q = bez(b, t), q1 = bezD1(b, t), q2 = bezD2(b, t), diff = v2sub(q, d[first + i]);
            var num = v2dot(diff, q1), den = v2dot(q1, q1) + v2dot(diff, q2);
            var nt = den === 0 ? t : t - num / den;
            out.push(Math.max(0, Math.min(1, nt)));
        }
        return out;
    }
    function maxErr(d, first, last, b, u) {
        var worst = 0, at = Math.floor((last - first + 1) / 2);
        for (var i = first + 1; i < last; i++) {
            var e = v2dist(bez(b, u[i - first]), d[i]);
            if (e > worst) { worst = e; at = i; }
        }
        return { e: worst, i: at };
    }
    function fitCubic(d, first, last, t1, t2, tol, out, depth) {
        if (last - first === 1) {
            var dist = v2dist(d[first], d[last]) / 3;
            out.push([d[first], v2add(d[first], v2scale(t1, dist)), v2add(d[last], v2scale(t2, dist)), d[last]]);
            return;
        }
        var u = chordParams(d, first, last), b = generateBezier(d, first, last, u, t1, t2), m = maxErr(d, first, last, b, u);
        if (m.e < tol) { out.push(b); return; }
        if (m.e < tol * 4) {
            for (var it = 0; it < 8; it++) {
                u = reparam(d, first, last, u, b); b = generateBezier(d, first, last, u, t1, t2); m = maxErr(d, first, last, b, u);
                if (m.e < tol) { out.push(b); return; }
            }
        }
        if (depth > 40) { out.push(b); return; }
        var split = Math.max(first + 1, Math.min(last - 1, m.i));
        var tc = v2norm(v2sub(d[split - 1], d[split + 1]));
        if (tc[0] === 0 && tc[1] === 0) tc = v2norm(v2sub(d[split - 1], d[split]));
        fitCubic(d, first, split, t1, tc, tol, out, depth + 1);
        fitCubic(d, split, last, [-tc[0], -tc[1]], t2, tol, out, depth + 1);
    }
    function endTangent(d, from, step, last) {
        // look a little way along the line, so one jittery point doesn't set the direction
        var p = d[from], q = d[from + step], k = from + step;
        while (k !== last && v2dist(p, d[k]) < 6) { k += step; q = d[k]; }
        return v2norm(v2sub(q, p));
    }

    // Fits one pen stroke (flat frame units) → cubic segments in frame units, as AE-style vertices + tangents.
    function nbFit(flat, sm) {
        var raw = nbPts(flat, NB_REF);
        if (raw.length === 0) return { v: [], i: [], o: [] };
        if (raw.length === 1) return { v: [[raw[0][0] / NB_REF, raw[0][1] / NB_REF]], i: [[0, 0]], o: [[0, 0]] };
        var tol = nbTolerance(sm);
        var d = nbThin(raw, Math.min(2.5, 0.4 + tol * 0.25));
        if (d.length === 2) return { v: [[d[0][0] / NB_REF, d[0][1] / NB_REF], [d[1][0] / NB_REF, d[1][1] / NB_REF]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] };
        var cuts = [0].concat(nbCorners(d, sm), [d.length - 1]), segs = [];
        for (var c = 0; c + 1 < cuts.length; c++) {
            var a = cuts[c], b = cuts[c + 1];
            if (b - a < 1) continue;
            fitCubic(d, a, b, endTangent(d, a, 1, b), endTangent(d, b, -1, a), tol, segs, 0);
        }
        var V = [], I = [], O = [], s = 1 / NB_REF;
        for (var k = 0; k < segs.length; k++) {
            var sg = segs[k];
            if (k === 0) { V.push(v2scale(sg[0], s)); I.push([0, 0]); O.push(v2scale(v2sub(sg[1], sg[0]), s)); }
            else O[O.length - 1] = v2scale(v2sub(sg[1], sg[0]), s);
            V.push(v2scale(sg[3], s)); I.push(v2scale(v2sub(sg[2], sg[3]), s)); O.push([0, 0]);
        }
        return { v: V, i: I, o: O };
    }

    // A fitted path back to a polyline (frame units), for drawing in the panel.
    function nbSample(fit, step) {
        var out = [], V = fit.v;
        if (!V.length) return out;
        out.push(V[0][0], V[0][1]);
        for (var k = 0; k + 1 < V.length; k++) {
            var b = [V[k], v2add(V[k], fit.o[k]), v2add(V[k + 1], fit.i[k + 1]), V[k + 1]];
            var L = v2dist(b[0], b[1]) + v2dist(b[1], b[2]) + v2dist(b[2], b[3]);
            var n = Math.max(2, Math.min(40, Math.ceil(L / (step || 0.006))));
            for (var j = 1; j <= n; j++) { var q = bez(b, j / n); out.push(q[0], q[1]); }
        }
        return out;
    }

    // Shapes as AE paths (frame units). Line: 2 points; rect / ellipse: from corner p[0..1] to p[2..3].
    var NB_KAPPA = 0.5522847498;
    function nbShapePath(st) {
        var p = st.p;
        if (st.k === "line") return { v: [[p[0], p[1]], [p[2], p[3]]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]], closed: false };
        var x0 = Math.min(p[0], p[2]), x1 = Math.max(p[0], p[2]), y0 = Math.min(p[1], p[3]), y1 = Math.max(p[1], p[3]);
        if (st.k === "rect") return { v: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], i: [[0, 0], [0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0], [0, 0]], closed: true };
        var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, kx = rx * NB_KAPPA, ky = ry * NB_KAPPA;
        return { v: [[cx, y0], [x1, cy], [cx, y1], [x0, cy]], i: [[-kx, 0], [0, -ky], [kx, 0], [0, ky]], o: [[kx, 0], [0, ky], [-kx, 0], [0, -ky]], closed: true };
    }
    function nbPath(st) {   // any stroke → AE-style path (frame units)
        if (st.k && st.k !== "pen") return nbShapePath(st);
        var f = nbFit(st.p, st.sm === undefined ? 40 : st.sm); f.closed = false;
        if (st.cl && f.v.length >= 3) {
            // a path drawn back to its own start: the last point is the first, so drop it and close the shape,
            // smoothing the seam unless it was drawn as a corner
            var n = f.v.length - 1, i0 = f.i[n], o0 = f.o[0];
            f.v.pop(); f.i.pop(); f.o.pop(); f.i[0] = i0; f.closed = true;
            var li = Math.sqrt(i0[0] * i0[0] + i0[1] * i0[1]), lo = Math.sqrt(o0[0] * o0[0] + o0[1] * o0[1]);
            if (li > 1e-9 && lo > 1e-9) {
                var dot = (-i0[0] * o0[0] - i0[1] * o0[1]) / (li * lo);
                if (dot > 0.5) {   // under ~60° apart: one smooth direction through the seam
                    var dx = o0[0] / lo - i0[0] / li, dy = o0[1] / lo - i0[1] / li, dl = Math.sqrt(dx * dx + dy * dy) || 1;
                    dx /= dl; dy /= dl;
                    f.o[0] = [dx * lo, dy * lo]; f.i[0] = [-dx * li, -dy * li];
                }
            }
        }
        return f;
    }
    function nbPolyline(st) {   // any stroke → polyline for drawing / hit-testing (frame units)
        var path = nbPath(st), out = nbSample(path, 0.005);
        if (path.closed && path.v.length) {
            var n = path.v.length - 1, b = [path.v[n], v2add(path.v[n], path.o[n]), v2add(path.v[0], path.i[0]), path.v[0]];
            for (var j = 1; j <= 16; j++) { var q = bez(b, j / 16); out.push(q[0], q[1]); }
        }
        return out;
    }

    // Shift while drawing: lines snap to 45°, rects to squares, ellipses to circles.
    function nbConstrain(kind, x0, y0, x1, y1) {
        var dx = x1 - x0, dy = y1 - y0;
        if (kind === "line" || kind === "pen") {
            var a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), r = Math.sqrt(dx * dx + dy * dy);
            return [x0 + Math.cos(a) * r, y0 + Math.sin(a) * r];
        }
        var m = Math.max(Math.abs(dx), Math.abs(dy));
        return [x0 + (dx < 0 ? -m : m), y0 + (dy < 0 ? -m : m)];
    }

    // ── geometry for the eraser and the select tool
    function nbBBox(flat) {
        var b = [Infinity, Infinity, -Infinity, -Infinity];
        for (var i = 0; i + 1 < flat.length; i += 2) {
            if (flat[i] < b[0]) b[0] = flat[i]; if (flat[i] > b[2]) b[2] = flat[i];
            if (flat[i + 1] < b[1]) b[1] = flat[i + 1]; if (flat[i + 1] > b[3]) b[3] = flat[i + 1];
        }
        return b;
    }
    function segDist(px, py, ax, ay, bx, by) {
        var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
        t = Math.max(0, Math.min(1, t));
        var x = ax + t * dx - px, y = ay + t * dy - py;
        return Math.sqrt(x * x + y * y);
    }
    function nbPolyDist(flat, x, y) {
        if (flat.length < 2) return Infinity;
        if (flat.length < 4) return Math.sqrt((flat[0] - x) * (flat[0] - x) + (flat[1] - y) * (flat[1] - y));
        var best = Infinity;
        for (var i = 0; i + 3 < flat.length; i += 2) best = Math.min(best, segDist(x, y, flat[i], flat[i + 1], flat[i + 2], flat[i + 3]));
        return best;
    }
    // Rubs out the parts of a pen line within r of (x, y): returns what's left, as 0, 1 or more lines.
    // The line is first resampled so no gap between points is wider than r/2, so the cut is clean.
    function nbErase(flat, x, y, r) {
        var dense = [], i;
        for (i = 0; i + 1 < flat.length; i += 2) {
            if (i >= 2) {
                var ax = flat[i - 2], ay = flat[i - 1], bx = flat[i], by = flat[i + 1], L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
                var n = Math.ceil(L / (r * 0.5));
                for (var j = 1; j < n; j++) dense.push(ax + (bx - ax) * j / n, ay + (by - ay) * j / n);
            }
            dense.push(flat[i], flat[i + 1]);
        }
        var pieces = [], cur = [], hit = false;
        for (i = 0; i + 1 < dense.length; i += 2) {
            var dx = dense[i] - x, dy = dense[i + 1] - y;
            if (dx * dx + dy * dy <= r * r) { hit = true; if (cur.length >= 4) pieces.push(cur); cur = []; }
            else cur.push(dense[i], dense[i + 1]);
        }
        if (cur.length >= 4) pieces.push(cur);
        return hit ? pieces : null;      // null: not touched
    }
    // Join ends: a new pen or line stroke that starts or ends within tol of another open stroke's start or end
    // snaps exactly onto it; with a pen stroke of the same colour, width and taper the two become one path.
    // Changes list and st in place. Returns { stroke: the stroke to add (null if st was merged into one already
    // in list), joined: how many ends snapped }.
    function nbJoinEnds(list, st, tol) {
        if (!st || (st.k && st.k !== "pen" && st.k !== "line") || !st.p || st.p.length < 4) return { stroke: st, joined: 0 };
        function open(s) { return s && s !== st && !s.cl && (!s.k || s.k === "pen" || s.k === "line") && s.p && s.p.length >= 4; }
        function end(s, e) { var p = s.p; return e === 0 ? [p[0], p[1]] : [p[p.length - 2], p[p.length - 1]]; }
        function near(x, y, skip) {
            var best = null, bd = tol;
            for (var i = 0; i < list.length; i++) {
                var s = list[i]; if (!open(s) || s === skip) continue;
                for (var e = 0; e < 2; e++) { var q = end(s, e), d = Math.sqrt((q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y)); if (d <= bd) { bd = d; best = { s: s, e: e }; } }
            }
            return best;
        }
        function same(a, b) {
            if ((a.k && a.k !== "pen") || (b.k && b.k !== "pen")) return false;
            var ca = a.c || [0, 0, 0], cb = b.c || [0, 0, 0];
            return Math.abs(ca[0] - cb[0]) < 0.01 && Math.abs(ca[1] - cb[1]) < 0.01 && Math.abs(ca[2] - cb[2]) < 0.01 &&
                Math.abs((a.w || 0) - (b.w || 0)) <= 0.02 * Math.max(a.w || 0, b.w || 0, 1e-9) && !!a.tp === !!b.tp;
        }
        function reverse(p) { var o = []; for (var i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; }
        var n = st.p.length, a = near(st.p[0], st.p[1], null), b = near(st.p[n - 2], st.p[n - 1], null), joined = 0;
        if (a) { var qa = end(a.s, a.e); st.p[0] = qa[0]; st.p[1] = qa[1]; joined++; }
        if (b) { var qb = end(b.s, b.e); st.p[n - 2] = qb[0]; st.p[n - 1] = qb[1]; joined++; }
        var target = st;
        if (a && same(a.s, st)) {           // carry on from that stroke's end
            if (a.e === 0) a.s.p = reverse(a.s.p);
            a.s.p = a.s.p.concat(st.p.slice(2));
            target = a.s;
            if (b && b.s === a.s) b = null;   // it closed the loop on itself: the point already snapped
        }
        if (b && b.s !== target && same(b.s, target)) {   // and runs on into the stroke it ends at
            var B = b.s, bp = b.e === 1 ? reverse(B.p) : B.p;
            target.p = target.p.concat(bp.slice(2));
            for (var i = 0; i < list.length; i++) if (list[i] === B) { list.splice(i, 1); break; }
        }
        // drawn back to its own start: the path closes
        var tp2 = target.p, m = tp2.length;
        if ((!target.k || target.k === "pen") && m >= 8 && !target.cl) {
            var dx0 = tp2[m - 2] - tp2[0], dy0 = tp2[m - 1] - tp2[1];
            if (Math.sqrt(dx0 * dx0 + dy0 * dy0) <= tol && nbFlatLen(tp2) > 4 * tol) { tp2[m - 2] = tp2[0]; tp2[m - 1] = tp2[1]; target.cl = true; joined++; }
        }
        return { stroke: target === st ? st : null, joined: joined };
    }
    function nbFlatLen(p) { var L = 0; for (var i = 2; i + 1 < p.length; i += 2) L += Math.sqrt((p[i] - p[i - 2]) * (p[i] - p[i - 2]) + (p[i + 1] - p[i - 1]) * (p[i + 1] - p[i - 1])); return L; }
    function nbStrokeLen(path) {   // approximate length of an AE-style path, for timing "animate on"
        var L = 0, V = path.v;
        for (var k = 0; k + 1 < V.length; k++) {
            var b = [V[k], v2add(V[k], path.o[k]), v2add(V[k + 1], path.i[k + 1]), V[k + 1]];
            L += (v2dist(b[0], b[3]) + v2dist(b[0], b[1]) + v2dist(b[1], b[2]) + v2dist(b[2], b[3])) / 2;
        }
        if (path.closed && V.length) L += v2dist(V[V.length - 1], V[0]);
        return L;
    }

    // ── notes: checklists and time links
    function nbChecklist(line) {   // "[ ] buy milk" / "[x] done" / "- [ ] item" → { done, text, pre } or null
        var m = /^(\s*(?:[-*•]\s*)?)\[( |x|X)\]\s?(.*)$/.exec(line);
        return m ? { done: m[2] !== " ", text: m[3], pre: m[1] } : null;
    }
    function nbToggleLine(line) {
        var c = nbChecklist(line);
        return c ? c.pre + (c.done ? "[ ] " : "[x] ") + c.text : line;
    }
    // Timecodes in a line: 0:00:12:05 (h:m:s:f), 00:12:05 (m:s:f), 1:30 (m:s), 12.5s. Returns [{s, text, at}].
    function nbFindTimes(line, fps) {
        var out = [], re = /(^|[^\d:;.])(\d{1,2}(?:[:;]\d{1,2}){1,3}|\d+(?:\.\d+)?s)(?![\d:;])/g, m;
        fps = fps || 25;
        while ((m = re.exec(line)) !== null) {
            var t = nbParseTime(m[2], fps);
            if (t !== null) out.push({ s: t, text: m[2], at: m.index + m[1].length });
        }
        return out;
    }
    function nbParseTime(s, fps) {
        fps = fps || 25;
        var sec = /^(\d+(?:\.\d+)?)s$/.exec(s);
        if (sec) return parseFloat(sec[1]);
        var parts = s.split(/[:;]/), n = [];
        for (var i = 0; i < parts.length; i++) n.push(parseInt(parts[i], 10));
        if (n.length === 4) { if (n[2] > 59 || n[1] > 59 || n[3] >= Math.ceil(fps)) return null; return n[0] * 3600 + n[1] * 60 + n[2] + n[3] / fps; }
        if (n.length === 3) { if (n[1] > 59 || n[2] >= Math.ceil(fps)) return null; return n[0] * 60 + n[1] + n[2] / fps; }
        if (n.length === 2) { if (n[1] > 59) return null; return n[0] * 60 + n[1]; }
        return null;
    }
    function nbTimecode(t, fps) {   // seconds → 0:00:00:00, as After Effects shows it
        fps = fps || 25;
        var f = Math.round(t * fps), r = Math.round(fps), ff = f % r, s = Math.floor(f / r);
        function two(x) { return (x < 10 ? "0" : "") + x; }
        return Math.floor(s / 3600) + ":" + two(Math.floor(s / 60) % 60) + ":" + two(s % 60) + ":" + two(ff);
    }

    // ── notes list: search, scope, pins
    function nbMatches(note, q) {
        if (!q) return true;
        q = q.toLowerCase();
        return (note.name || "").toLowerCase().indexOf(q) >= 0 || (note.text || "").toLowerCase().indexOf(q) >= 0;
    }
    function nbInScope(note, filter, ctx) {   // filter: "all" | "project" | "comp"; ctx: { proj, compId }
        if (filter === "all" || !filter) return true;
        if (!note.scope) return false;
        if (filter === "project") return !!ctx.proj && note.scope.proj === ctx.proj;
        return !!ctx.proj && note.scope.proj === ctx.proj && note.scope.compId === ctx.compId;
    }
    // Which notes to list, in order: pinned first, then as created.
    function nbVisible(notes, q, filter, ctx) {
        var pinned = [], rest = [];
        for (var i = 0; i < notes.length; i++) {
            if (!nbMatches(notes[i], q) || !nbInScope(notes[i], filter, ctx)) continue;
            (notes[i].pin ? pinned : rest).push(i);
        }
        return pinned.concat(rest);
    }

    // ── keeping two panels (or two copies of After Effects' panels) in step
    // Every note carries when its text (tT), sketch (sT) and details (mT) last changed; deleted notes
    // leave a tombstone. Merging two copies keeps the newest of each part, so typing in one panel and
    // drawing in another never undoes either.
    function nbClone(o) {
        if (o === null || typeof o !== "object") return o;
        if (o instanceof Array) { var a = []; for (var i = 0; i < o.length; i++) a.push(nbClone(o[i])); return a; }
        var c = {}; for (var k in o) if (o.hasOwnProperty(k) && k.charAt(0) !== "_") c[k] = nbClone(o[k]); return c;
    }
    function nbMerge(mine, disk) {
        if (!disk || !disk.notes) return mine;
        var out = nbClone(mine), byId = {}, i, k;
        var dead = {};
        var tombs = (mine.deleted || []).concat(disk.deleted || []);
        for (i = 0; i < tombs.length; i++) if (!dead[tombs[i].id] || dead[tombs[i].id] < tombs[i].at) dead[tombs[i].id] = tombs[i].at;
        for (i = 0; i < out.notes.length; i++) byId[out.notes[i].id] = out.notes[i];
        for (i = 0; i < disk.notes.length; i++) {
            var d = disk.notes[i], m = byId[d.id];
            if (!m) { m = nbClone(d); out.notes.push(m); byId[d.id] = m; continue; }
            if ((d.tT || 0) > (m.tT || 0)) { m.text = d.text; m.tT = d.tT; }
            if ((d.sT || 0) > (m.sT || 0)) { m.strokes = nbClone(d.strokes); m.sT = d.sT; m.asp = d.asp; }
            if ((d.mT || 0) > (m.mT || 0)) { m.name = d.name; m.pin = d.pin; m.scope = nbClone(d.scope); m.trace = nbClone(d.trace); m.mT = d.mT; if (d.asp) m.asp = d.asp; }
        }
        var kept = [];
        for (i = 0; i < out.notes.length; i++) {
            var n = out.notes[i], last = Math.max(n.tT || 0, n.sT || 0, n.mT || 0, n.cT || 0);
            if (!(dead[n.id] && dead[n.id] >= last)) kept.push(n);
        }
        out.notes = kept;
        out.deleted = [];
        for (k in dead) if (dead.hasOwnProperty(k)) out.deleted.push({ id: k, at: dead[k] });
        if ((disk.pT || 0) > (mine.pT || 0)) { out.prefs = nbClone(disk.prefs); out.pT = disk.pT; }
        if ((disk.cT || 0) > (mine.cT || 0)) { out.current = disk.current; out.cT = disk.cT; }
        out.ui = nbClone(disk.ui || {}); if (mine.ui) for (k in mine.ui) if (mine.ui.hasOwnProperty(k) && (!out.ui[k] || (mine.ui[k].t || 0) >= (out.ui[k].t || 0))) out.ui[k] = nbClone(mine.ui[k]);
        if (!out.notes.length) out.notes.push(mine.notes[0] ? nbClone(mine.notes[0]) : { id: "n1", name: "Note 1", text: "", strokes: [] });
        return out;
    }

    // Older Notable data (2.x) → Notaeble 3: ids, timestamps, frame units, widths as a share of the frame.
    function nbMigrate(d, now) {
        if (!d || !d.notes) return null;
        if (d.v === 3) return d;
        var out = { v: 3, notes: [], deleted: [], current: null, cT: now, pT: now, ui: {},
            prefs: { pen: d.pen || [0.647, 0.482, 1], brush: d.brush || 2, guide: d.guide !== false, sm: 40, taper: false, tool: "pen", erase: "part",
                     match: true, safe: false, theme: "auto", filter: "all",
                     send: { layers: "one", target: "shape", place: "centre", animate: false, dur: 1.5 } } };
        for (var i = 0; i < d.notes.length; i++) {
            var o = d.notes[i], n = { id: "n" + now.toString(36) + i, name: o.name || ("Note " + (i + 1)), text: o.text || "", strokes: [], pin: false, scope: null, tT: now, sT: now, mT: now };
            var maxY = 0.5625;
            for (var s = 0; s < (o.strokes || []).length; s++) {
                var st = o.strokes[s], p = st.p || [];
                for (var j = 1; j < p.length; j += 2) if (p[j] + 0.02 > maxY) maxY = p[j] + 0.02;
                n.strokes.push({ id: n.id + "s" + s, k: "pen", c: st.c || [1, 1, 1], w: (st.w || 2) / 300, sm: 25, tp: false, p: p.slice(0) });
            }
            n.asp = Math.min(1.5, maxY);
            out.notes.push(n);
            if (i === (d.current || 0)) out.current = n.id;
        }
        if (!out.notes.length) return null;
        if (!out.current) out.current = out.notes[0].id;
        if (d.noteH) out.ui.all = { layout: "auto", split: 0.42, t: now };
        return out;
    }

    // ── storage text. ExtendScript's toSource() leaves line breaks raw inside strings, which eval then refuses,
    //    so Notaeble writes its own source text and mends files written with toSource (Notable 2, early copies).
    function nbQuote(str) {
        var out = '"', i, c, h;
        for (i = 0; i < str.length; i++) {
            c = str.charAt(i);
            if (c === '"') out += '\\"';
            else if (c === "\\") out += "\\\\";
            else if (c === "\n") out += "\\n";
            else if (c === "\r") out += "\\r";
            else if (c === "\t") out += "\\t";
            else {
                h = str.charCodeAt(i);
                if (h < 32 || h === 0x2028 || h === 0x2029 || h === 0x7f) { h = h.toString(16); while (h.length < 4) h = "0" + h; out += "\\u" + h; }
                else out += c;
            }
        }
        return out + '"';
    }
    function nbSerialize(v) {
        var t = typeof v, i, parts, k;
        if (v === null || v === undefined) return "null";
        if (t === "number") return isFinite(v) ? String(v) : "0";
        if (t === "boolean") return v ? "true" : "false";
        if (t === "string") return nbQuote(v);
        if (t === "function") return "null";
        if (v instanceof Array) {
            parts = [];
            for (i = 0; i < v.length; i++) parts.push(nbSerialize(v[i]));
            return "[" + parts.join(",") + "]";
        }
        parts = [];
        for (k in v) {
            if (!v.hasOwnProperty(k) || typeof v[k] === "function" || v[k] === undefined) continue;
            parts.push(nbQuote(k) + ":" + nbSerialize(v[k]));
        }
        return "{" + parts.join(",") + "}";
    }
    function nbSource(v) { return "(" + nbSerialize(v) + ")"; }
    function nbRepairSource(src) {
        if (!src) return src;
        var out = "", q = null, esc = false, i, c;
        for (i = 0; i < src.length; i++) {
            c = src.charAt(i);
            if (q) {
                if (esc) { esc = false; out += c; continue; }
                if (c === "\\") { esc = true; out += c; continue; }
                if (c === q) { q = null; out += c; continue; }
                if (c === "\n") { out += "\\n"; continue; }
                if (c === "\r") { out += "\\r"; continue; }
                if (c === "\u2028") { out += "\\u2028"; continue; }
                if (c === "\u2029") { out += "\\u2029"; continue; }
                out += c;
            } else {
                if (c === '"' || c === "'") q = c;
                out += c;
            }
        }
        if (out.charCodeAt(0) === 0xfeff) out = out.substr(1);
        return out;
    }
    // @@NB_CORE_END


    var IS_WIN = $.os.indexOf("Windows") !== -1;
    var BRUSHES = [1, 2, 3, 5, 8, 13, 21];
    var PRESETS = [
        [0.647, 0.482, 1.000], [1.000, 1.000, 1.000], [1.000, 0.659, 0.000], [0.012, 0.933, 0.847],
        [0.851, 0.012, 0.933], [0.933, 0.851, 0.012], [0.012, 0.933, 0.388], [0.392, 0.012, 0.933], [0.10, 0.06, 0.24]
    ];
    var THEMES = {
        night: { canvas: [0.043, 0.020, 0.125], outside: [0.024, 0.012, 0.075], frame: [0.647, 0.482, 1.0], safe: [0.647, 0.482, 1.0, 0.45], grip: [0.20, 0.17, 0.30], dot: [0.65, 0.55, 0.95], tab: [0.647, 0.482, 1.0], tabText: [0.92, 0.9, 1.0], mute: [0.55, 0.52, 0.65], sel: [1.0, 0.659, 0.0] },
        day:   { canvas: [0.969, 0.961, 0.988], outside: [0.86, 0.85, 0.90], frame: [0.392, 0.012, 0.933], safe: [0.392, 0.012, 0.933, 0.4], grip: [0.80, 0.78, 0.88], dot: [0.39, 0.10, 0.85], tab: [0.392, 0.012, 0.933], tabText: [0.10, 0.06, 0.24], mute: [0.45, 0.42, 0.55], sel: [0.85, 0.45, 0.0] }
    };
    var NOW = function () { return new Date().getTime(); };
    var uidN = 0;
    function uid(p) { uidN++; return (p || "n") + NOW().toString(36) + uidN.toString(36) + Math.floor(Math.random() * 1296).toString(36); }

    // ════════════════════════════════════════════════════════════════
    //  Storage — one file in the user's data folder, shared by the three panels
    // ════════════════════════════════════════════════════════════════
    // A test run may point the data elsewhere, but only while its hook is attached: a test that stopped half-way
    // must never leave a panel you open yourself writing to a scratch folder.
    var TESTING = typeof $.global.__dpTestHook === "function" && !!$.global.__nbDataRoot;
    var DP_HOME = TESTING ? $.global.__nbDataRoot : (Folder.userData.fsName + "/DesignPraise");
    var dataFolder = Folder(DP_HOME + "/Notaeble");
    var dataFile = File(dataFolder.fsName + "/notes.dat");
    var oldFile = File(DP_HOME + "/Notable/notes.dat");
    var lastDiskTime = 0, dirty = false, lastSave = 0;
    // What this panel last read or wrote. File times only tick once a second on some disks, so a write by
    // another panel inside that second is caught by comparing the text itself.
    var lastSig = "", lastText = null, lastSigAt = 0;
    function diskSig() { try { var f = File(dataFile.fsName); return f.exists ? fileTime(f) + ":" + f.length : "none"; } catch (e) { return "?"; } }
    function noteDisk(text) { lastText = text; lastSig = diskSig(); lastSigAt = NOW(); lastDiskTime = fileTime(dataFile); }
    function diskChanged() {
        if (diskSig() !== lastSig) return true;
        if (NOW() - lastSigAt < 2500) { var t = readFile(dataFile); return t !== null && t !== lastText; }
        return false;
    }

    function readFile(f) {
        try { if (!f.exists) return null; f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close(); return s; } catch (e) { try { f.close(); } catch (e2) {} return null; }
    }
    function parseData(src) {
        if (!src) return null;
        try { var d = eval(nbRepairSource(src)); return (d && d.notes) ? d : null; } catch (e) { return null; }
    }
    function freshData() {
        var t = NOW(), n = { id: uid("n"), name: "Note 1", text: "", strokes: [], pin: false, scope: null, asp: 0.5625, tT: t, sT: t, mT: t, cT: t };
        return nbMigrate({ notes: [{ name: "Note 1", text: "", strokes: [] }] }, t) || { v: 3, notes: [n], current: n.id };
    }
    function fileTime(f) { try { f = File(f.fsName); return f.exists && f.modified ? f.modified.getTime() : 0; } catch (e) { return 0; } }
    function loadDisk() {
        var src = readFile(dataFile), d = parseData(src);
        if (d) { noteDisk(src); return nbMigrate(d, NOW()) || d; }
        return null;
    }
    function load() {
        var d = loadDisk();
        if (!d) { d = nbMigrate(parseData(readFile(oldFile)), NOW()); if (d) writeDisk(d); }   // first run after Notable 2
        if (!d) d = freshData();
        return normalise(d);
    }
    function normalise(d) {
        d.v = 3; d.deleted = d.deleted || []; d.ui = d.ui || {};
        var p = d.prefs = d.prefs || {};
        function def(k, v) { if (p[k] === undefined) p[k] = v; }
        def("pen", PRESETS[0]); def("brush", 2); def("guide", true); def("sm", 40); def("taper", false); def("tool", "pen"); def("erase", "part");
        def("match", true); def("safe", false); def("theme", "auto"); def("filter", "all"); def("view", "write"); def("showTrace", true);
        p.send = p.send || {};
        var s = p.send; if (!s.layers) s.layers = "one"; if (!s.target) s.target = "shape"; if (!s.place) s.place = "centre"; if (s.animate === undefined) s.animate = false; if (!s.dur) s.dur = 1.5; if (s.selOnly === undefined) s.selOnly = true;
        for (var i = 0; i < d.notes.length; i++) {
            var n = d.notes[i];
            if (!n.id) n.id = uid("n");
            if (!n.strokes) n.strokes = [];
            if (!n.asp) n.asp = 0.5625;
            for (var j = 0; j < n.strokes.length; j++) if (!n.strokes[j].id) n.strokes[j].id = uid("s");
        }
        if (!d.current || !noteById(d, d.current)) d.current = d.notes[0].id;
        return d;
    }
    function noteById(d, id) { for (var i = 0; i < d.notes.length; i++) if (d.notes[i].id === id) return d.notes[i]; return null; }
    function writeDisk(d) {
        try {
            if (!dataFolder.exists) dataFolder.create();
            var text = nbSource(nbClone(d));
            dataFile.encoding = "UTF-8"; dataFile.open("w"); dataFile.write(text); dataFile.close();
            noteDisk(text);
            return true;
        } catch (e) { try { dataFile.close(); } catch (e2) {} return false; }
    }

    var data = load();

    // Saving merges with whatever the other Notaeble panels wrote since, so nothing is lost.
    function save() {
        flushText();
        var disk = diskChanged() ? loadDisk() : null;
        if (disk) {
            var merged = normalise(nbMerge(data, disk));
            var changed = merged.notes.length !== data.notes.length;
            data = merged;
            if (changed) { try { refreshPicker(); } catch (e) {} }
        }
        writeDisk(data);
        dirty = false; lastSave = NOW();
    }
    function markDirty() { dirty = true; if (NOW() - lastSave > 1500) save(); }
    function touch(n, what) { n[what] = NOW(); }

    function note() { return noteById(data, data.current) || data.notes[0]; }
    function pref(k) { return data.prefs[k]; }
    function setPref(k, v) { data.prefs[k] = v; data.pT = NOW(); markDirty(); }
    function ui() { var u = data.ui[NB_MODE]; if (!u) u = data.ui[NB_MODE] = { layout: NB_MODE === "all" ? "auto" : NB_MODE, split: 0.42, tab: "note", swap: false, t: 0 }; return u; }
    function setUI(k, v) { ui()[k] = v; ui().t = NOW(); markDirty(); }

    // ════════════════════════════════════════════════════════════════
    //  The renamed panel cleans up after the old one
    // ════════════════════════════════════════════════════════════════
    var SELF = File($.fileName);
    function tidyOldNotable() {
        var notes = [];
        try {
            // Updated in place by Notable 2's own update button: move to the new name.
            if (SELF.name === "Notable.jsx" && NB_MODE === "all" && !TESTING) {
                var dest = File(SELF.parent.fsName + "/Notaeble.jsx");
                if (SELF.copy(dest.fsName)) { SELF.remove(); notes.push("moved"); }
            }
            var folders = [];
            if (TESTING) folders.push(Folder($.global.__nbDataRoot + "/ScriptUI Panels"));
            else {
                try { folders.push(Folder(Folder.appPackage.parent.fsName + "/Scripts/ScriptUI Panels")); } catch (e1) {}
                try { folders.push(Folder(app.path + "/Scripts/ScriptUI Panels")); } catch (e2) {}
                try { folders.push(Folder(Folder.userData.fsName + "/Adobe/After Effects/" + app.version.split(".")[0] + ".0/Scripts/ScriptUI Panels")); } catch (e3) {}
                try { folders.push(Folder(DP_HOME + "/Baerista/tools")); } catch (e4) {}
            }
            for (var i = 0; i < folders.length; i++) {
                var f = File(folders[i].fsName + "/Notable.jsx");
                if (!f.exists || f.fsName === SELF.fsName) continue;
                var head = (readFile(f) || "").slice(0, 400);
                if (/Notable\.jsx — v2/.test(head) && f.remove()) notes.push("removed");
            }
        } catch (e) {}
        return notes;
    }
    var tidied = tidyOldNotable();

    // ════════════════════════════════════════════════════════════════
    //  Theme: follows Baerista's choice (it leaves a note for us), else After Effects' panels are dark
    // ════════════════════════════════════════════════════════════════
    function themeName() {
        var t = pref("theme");
        if (t === "night" || t === "day") return t;
        var bar = readFile(File(DP_HOME + "/theme.txt"));
        if (bar && /day/.test(bar)) return "day";
        return "night";
    }
    function TH() { return THEMES[themeName()]; }

    // ════════════════════════════════════════════════════════════════
    //  Comp, project and the time links
    // ════════════════════════════════════════════════════════════════
    function activeComp() { try { var c = app.project.activeItem; return (c instanceof CompItem) ? c : null; } catch (e) { return null; } }
    function scopeCtx() {
        var c = activeComp(), proj = "";
        try { proj = app.project.file ? app.project.file.fsName : ""; } catch (e) {}
        return { proj: proj, compId: c ? c.id : null, compName: c ? c.name : "" };
    }
    function frameAspect(n) {
        var c = pref("match") ? activeComp() : null;
        return c ? c.height / c.width : (n.asp || 0.5625);
    }

    // ════════════════════════════════════════════════════════════════
    //  UI — the window holds a top area (rebuilt when the layout changes) and the footer
    // ════════════════════════════════════════════════════════════════
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", TOOL, undefined, { resizeable: true });
    try { win.minimumSize = [240, 220]; win.maximumSize = [5000, 5000]; } catch (e) {}   // the panel itself is always free to resize
    win.orientation = "column";
    win.alignChildren = ["fill", "fill"];
    win.spacing = 6;
    win.margins = 8;
    var top = win.add("group");
    top.orientation = "column";
    top.alignment = ["fill", "fill"];
    top.alignChildren = ["fill", "top"];
    top.spacing = 6;
    DP.footer(win, { id: "notable", name: TOOL, version: VERSION, file: FILE_NAME });

    var W = {};            // widgets of the current build
    var query = "";        // the search box
    var optsOpen = false;  // Sketch → Comp options shown
    var built = null;      // { layout, cls } it was built for
    var drag = null;       // splitter drag

    function panelSize() { try { return [win.size[0], win.size[1]]; } catch (e) { return [320, 600]; } }
    // Which arrangement fits the panel now.
    function effectiveLayout() {
        if (NB_MODE !== "all") return NB_MODE;
        var L = ui().layout;
        if (L !== "auto") return L;
        var s = panelSize();
        if (s[0] >= 620 && s[0] >= s[1] * 1.15) return "side";
        if (s[1] >= 520) return "stacked";
        return "tabs";
    }
    // Width class of a section: compact (< 420), regular, wide (≥ 640): decides how its controls are arranged.
    // (Measured against After Effects' own control widths: a compact build fits a 300 px panel.)
    function sizeClass(w) { return w < 420 ? "s" : (w >= 640 ? "l" : "m"); }
    function sectionWidths(layout) {
        var s = panelSize(), w = s[0] - 16;
        if (layout === "side") { var a = Math.round((w - 10) * ui().split); return [a, w - 10 - a]; }
        return [w, w];
    }

    function rebuild() {
        flushText();
        while (top.children.length) top.remove(top.children[0]);
        W = {}; inputNote = null;
        var layout = effectiveLayout(), sw = sectionWidths(layout);
        var cls = sizeClass(Math.max(sw[0], sw[1])), ncls = sizeClass(ui().swap ? sw[1] : sw[0]), scls = sizeClass(ui().swap ? sw[0] : sw[1]);
        if (layout === "tabs" || layout === "stacked") { ncls = scls = cls; }
        built = { layout: layout, n: ncls, s: scls, merged: scls === "l" && !!ui().canvasH };

        buildHeader(sizeClass(panelSize()[0] - 16));
        var body = top.add("group");
        body.alignment = ["fill", "fill"];
        body.alignChildren = ["fill", "fill"];
        body.spacing = 0;
        body.margins = 0;
        W.body = body;

        var order = ui().swap ? ["sketch", "note"] : ["note", "sketch"];
        if (layout === "tabs") {
            body.orientation = "column";
            buildTabs(body);
            // only the open tab is built: ScriptUI lays out a stack of two big sections badly
            if (ui().tab === "sketch") W.sketchSec = buildSketch(body, scls); else W.noteSec = buildNote(body, ncls);
        } else if (layout === "stacked" || layout === "side") {
            body.orientation = layout === "side" ? "row" : "column";
            W.first = order[0] === "note" ? (W.noteSec = buildNote(body, ncls)) : (W.sketchSec = buildSketch(body, scls));
            W.grip = buildGrip(body, layout === "side");
            if (order[1] === "note") W.noteSec = buildNote(body, ncls); else W.sketchSec = buildSketch(body, scls);
        } else if (layout === "note") { body.orientation = "column"; W.noteSec = buildNote(body, ncls); }
        else { body.orientation = "column"; W.sketchSec = buildSketch(body, scls); }

        refreshPicker();
        showNote();
        applySizes();
    }

    // ── header: the note picker, search, scope, layout and more
    function buildHeader(cls) {
        var h = top.add("group"); h.orientation = "column"; h.alignChildren = ["fill", "top"]; h.spacing = 4;
        W.header = h;
        var r1 = h.add("group"); r1.orientation = "row"; r1.alignChildren = ["left", "center"]; r1.spacing = 3;
        W.picker = r1.add("dropdownlist", undefined, []); W.picker.alignment = ["fill", "center"]; W.picker.preferredSize.width = 110;
        var small = cls === "s";
        W.newBtn = r1.add("button", undefined, "+"); W.newBtn.preferredSize = [26, 22]; W.newBtn.helpTip = "New note";
        W.renBtn = r1.add("button", undefined, small ? "✎" : "Rename"); W.renBtn.helpTip = "Rename this note"; if (small) W.renBtn.preferredSize = [26, 22];
        W.pinBtn = r1.add("button", undefined, "☆"); W.pinBtn.preferredSize = [26, 22];
        W.delBtn = r1.add("button", undefined, small ? "✕" : "Delete"); W.delBtn.helpTip = "Delete this note and its sketch"; if (small) W.delBtn.preferredSize = [26, 22];

        var r2 = h.add("group"); r2.orientation = "row"; r2.alignChildren = ["left", "center"]; r2.spacing = 3;
        W.search = r2.add("edittext", undefined, query); W.search.alignment = ["fill", "center"]; W.search.helpTip = "Search names and text";
        W.search.preferredSize.width = 60;
        W.scope = r2.add("dropdownlist", undefined, small ? ["All", "Project", "Comp"] : ["All notes", "This project", "This comp"]);
        W.scope.selection = { all: 0, project: 1, comp: 2 }[pref("filter")] || 0;
        W.scope.helpTip = "Show all notes, or only the ones tied to this project or comp";
        W.linkBtn = r2.add("button", undefined, small ? "⛓" : "Tie"); W.linkBtn.helpTip = "Tie this note to the active comp (click again to untie)";
        if (small) W.linkBtn.preferredSize = [26, 22];
        if (NB_MODE === "all") {
            W.layoutDD = r2.add("dropdownlist", undefined, ["Auto", "Tabs", "Stacked", "Side by side", "Note only", "Sketch only"]);
            W.layoutDD.selection = 0;
            var L = ["auto", "tabs", "stacked", "side", "note", "sketch"];
            for (var i = 0; i < L.length; i++) if (L[i] === ui().layout) W.layoutDD.selection = i;
            W.layoutDD.helpTip = "How Note and Sketch share the panel";
            W.layoutDD.preferredSize.width = small ? 70 : 100;
        }
        W.more = r2.add("dropdownlist", undefined, ["⋯", "Swap sides", "-", "Export notes…", "Import notes…", "-", "Theme: Auto", "Theme: Night", "Theme: Day"]);
        W.more.selection = 0; W.more.preferredSize.width = 44; W.more.helpTip = "More";
        wireHeader();
    }

    function buildTabs(parent) {
        var row = parent.add("group"); row.orientation = "row"; row.alignment = ["fill", "top"]; row.spacing = 2; row.margins = [0, 0, 0, 4];
        W.tabRow = row;
        W.tabs = [];
        var names = ["note", "sketch"], labels = ["Note", "Sketch"];
        for (var i = 0; i < 2; i++) W.tabs.push(makeTab(row, names[i], labels[i]));
    }
    function makeTab(row, name, label) {
        var t = row.add("panel"); t.preferredSize = [80, 24]; t.minimumSize = [56, 24]; t.maximumSize = [140, 24]; t.helpTip = "Show " + label;
        t.onDraw = function () {
            var g = t.graphics, s = t.size, th = TH(), on = ui().tab === name || (name === "note" && ui().tab !== "sketch");
            if (!s || s[0] <= 0) return;
            if (on) { g.newPath(); g.rectPath(0, s[1] - 3, s[0], 3); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, th.tab)); }
            var f = ScriptUI.newFont("dialog", on ? "BOLD" : "REGULAR", 12);
            var pen = g.newPen(g.PenType.SOLID_COLOR, on ? th.tabText : th.mute, 1), m = g.measureString(label, f);
            g.drawString(label, pen, (s[0] - m[0]) / 2, (s[1] - 3 - m[1]) / 2, f);
        };
        t.addEventListener("mousedown", function () { if ((ui().tab === "sketch") === (name === "sketch")) return; flushText(); setUI("tab", name); rebuild(); });
        return t;
    }

    function buildGrip(parent, vertical) {
        var g = parent.add("panel");
        g.helpTip = "Drag to resize";
        if (vertical) { g.preferredSize = [10, 40]; g.minimumSize.width = g.maximumSize.width = 10; g.alignment = ["left", "fill"]; }
        else { g.preferredSize = [40, 10]; g.minimumSize.height = g.maximumSize.height = 10; g.alignment = ["fill", "top"]; }
        g.onDraw = function () {
            var gr = this.graphics, s = this.size, th = TH();
            if (!s || s[0] <= 0) return;
            var dot = gr.newBrush(gr.BrushType.SOLID_COLOR, th.dot);
            for (var k = -1; k <= 1; k++) {
                gr.newPath();
                if (vertical) gr.ellipsePath(s[0] / 2 - 1.5, s[1] / 2 + k * 7 - 1.5, 3, 3); else gr.ellipsePath(s[0] / 2 + k * 7 - 1.5, s[1] / 2 - 1.5, 3, 3);
                gr.fillPath(dot);
            }
        };
        g.addEventListener("mousedown", function (ev) {
            var s = W.body.size;
            delete ui().canvasH;   // the divider takes over from a canvas height set by hand
            drag = { vertical: vertical, start: vertical ? ev.screenX : ev.screenY, split: ui().split, total: vertical ? s[0] : s[1] };
        });
        return g;
    }
    // The canvas's own bottom edge: drag it down for a bigger canvas (the tool rows tuck away and the note
    // gives up room as needed), up to give the room back. Double-click hands the size back to the layout.
    var cdrag = null;
    function buildCanvasGrip(parent) {
        var g = parent.add("panel");
        g.helpTip = "Drag to make the canvas taller or shorter (double-click: automatic)";
        g.preferredSize = [40, 8]; g.minimumSize.height = g.maximumSize.height = 8; g.alignment = ["fill", "top"];
        g.onDraw = function () {
            var gr = this.graphics, sz = this.size, th = TH();
            if (!sz || sz[0] <= 0) return;
            var pen = gr.newPen(gr.PenType.SOLID_COLOR, th.dot, 2);
            gr.newPath(); gr.moveTo(sz[0] / 2 - 14, sz[1] / 2); gr.lineTo(sz[0] / 2 + 14, sz[1] / 2); gr.strokePath(pen);
        };
        g.addEventListener("mousedown", function (ev) {
            if (ev.detail === 2) { delete ui().canvasH; cdrag = null; ui().t = NOW(); save(); if (built && built.merged) rebuild(); else applySizes(); return; }
            cdrag = { start: ev.screenY, h: W.canvas ? W.canvas.size[1] : 100 };
        });
        return g;
    }
    // Listened for on the panel's contents, not the window: mouse listeners on the window itself took the
    // window's edges away from the person trying to drag them.
    top.addEventListener("mousemove", function (ev) {
        if (cdrag) { ui().canvasH = Math.max(50, Math.round(cdrag.h + ev.screenY - cdrag.start)); applySizes(); return; }
        if (!drag) return;
        var d = (drag.vertical ? ev.screenX : ev.screenY) - drag.start, usable = Math.max(1, drag.total - 10);
        ui().split = Math.max(0.12, Math.min(0.88, drag.split + d / usable));
        applySizes();
    });
    top.addEventListener("mouseup", function () {
        if (cdrag) {
            cdrag = null; ui().t = NOW(); save();
            if (built && built.s === "l" && !!ui().canvasH !== !!built.merged) rebuild();   // rows rearrange for the bigger canvas
            return;
        }
        endGesture();
        if (!drag) return;
        drag = null; ui().t = NOW(); save();
        if (built && built.merged && !ui().canvasH) { rebuild(); return; }
        if (built && built.layout === "side") { var sw = sectionWidths("side"); if (sizeClass(ui().swap ? sw[1] : sw[0]) !== built.n || sizeClass(ui().swap ? sw[0] : sw[1]) !== built.s) rebuild(); }
    });

    // ── the note section
    function buildNote(parent, cls) {
        var sec = parent.add("group"); sec.orientation = "column"; sec.alignment = ["fill", "fill"]; sec.alignChildren = ["fill", "top"]; sec.spacing = 4; sec.margins = 0;
        var bar = sec.add("group"); bar.orientation = "row"; bar.alignChildren = ["left", "center"]; bar.spacing = 3;
        var small = cls === "s";
        W.viewBtn = bar.add("button", undefined, pref("view") === "check" ? (small ? "Write" : "Write") : (small ? "Tick" : "Tick list"));
        W.viewBtn.helpTip = "Switch between writing the note and ticking its checklist / clicking its timecodes";
        W.itemBtn = bar.add("button", undefined, small ? "+☐" : "+ Item"); W.itemBtn.helpTip = "Add a checklist item ([ ] …)";
        W.timeBtn = bar.add("button", undefined, small ? "+⏱" : "+ Time"); W.timeBtn.helpTip = "Add the playhead's time to the note";
        W.fsDown = bar.add("button", undefined, "A−"); W.fsDown.preferredSize = [30, 22]; W.fsDown.helpTip = "Smaller text";
        W.fsUp = bar.add("button", undefined, "A+"); W.fsUp.preferredSize = [30, 22]; W.fsUp.helpTip = "Bigger text";
        var post = cls !== "l" ? sec.add("group") : bar;
        if (cls !== "l") { post.orientation = "row"; post.alignChildren = ["left", "center"]; post.spacing = 3; }
        W.copyBtn = post.add("button", undefined, "Copy"); W.copyBtn.helpTip = "Copy this note to the clipboard";
        W.postDD = post.add("dropdownlist", undefined, ["Text layer", "Into selected text layer", "Comp marker", "Layer marker", "Markers at its timecodes"]);
        W.postDD.selection = Math.min(4, pref("post") || 0); W.postDD.preferredSize.width = small ? 90 : 120;
        W.postBtn = post.add("button", undefined, "Post");

        // the text box and the tick list share one slot (a stack), so the hidden one takes no room
        W.noteBox = sec.add("group"); W.noteBox.orientation = "stack"; W.noteBox.alignment = ["fill", "fill"]; W.noteBox.alignChildren = ["fill", "fill"];
        W.noteInput = W.noteBox.add("edittext", undefined, "", { multiline: true, wantReturn: true, scrollable: true });
        W.noteInput.alignment = ["fill", "fill"]; W.noteInput.minimumSize = [80, 20];
        W.checkList = W.noteBox.add("listbox", undefined, []);
        W.checkList.alignment = ["fill", "fill"]; W.checkList.minimumSize = [80, 20];
        // After Effects draws its own text boxes at one size whatever font they're given, so a chosen text size
        // is shown in a view Notaeble draws itself; click it to edit (the edit box is at the usual size).
        W.bigView = W.noteBox.add("group"); W.bigView.orientation = "row"; W.bigView.alignment = ["fill", "fill"]; W.bigView.alignChildren = ["fill", "fill"]; W.bigView.spacing = 2;
        W.bigCanvas = W.bigView.add("panel"); W.bigCanvas.alignment = ["fill", "fill"]; W.bigCanvas.minimumSize = [60, 20];
        W.bigSB = W.bigView.add("scrollbar", undefined, 0, 0, 0); W.bigSB.alignment = ["right", "fill"]; W.bigSB.preferredSize.width = 14; W.bigSB.minimumSize.width = 14; W.bigSB.maximumSize.width = 14;
        applyTextSize();

        W.guideCb = sec.add("checkbox", undefined, small ? "Text layers as guides" : "Text layers as guide layers (won't render)");
        W.guideCb.value = pref("guide") !== false;
        wireNote();
        return sec;
    }

    // ── the sketch section
    function buildSketch(parent, cls) {
        var sec = parent.add("group"); sec.orientation = "column"; sec.alignment = ["fill", "fill"]; sec.alignChildren = ["fill", "top"]; sec.spacing = 4; sec.margins = 0;
        var small = cls === "s", wide = cls === "l";
        W.canvas = sec.add("panel");
        W.canvas.alignment = ["fill", "fill"]; W.canvas.minimumSize = [120, 90]; W.canvas.preferredSize = [300, 200];
        W.canvasGrip = buildCanvasGrip(sec);

        function row(p) { var r = p.add("group"); r.orientation = "row"; r.alignChildren = ["left", "center"]; r.spacing = 3; return r; }
        var r1 = row(sec);
        W.toolBtns = {};
        var tools = [["pen", "✎", "Pen"], ["erase", "⌫", "Eraser"], ["select", "⬚", "Select: click or drag a box; drag to move, the corner to scale"], ["line", "╱", "Line (Shift: 45°)"], ["rect", "▭", "Rectangle (Shift: square)"], ["ellipse", "◯", "Ellipse (Shift: circle)"], ["zoom", "⊕", "Zoom: click to zoom in there, drag up or down to zoom smoothly; two-finger click (right-click) zooms out"], ["pan", "✋", "Pan the zoomed canvas (double-click: whole frame)"]];
        for (var i = 0; i < tools.length; i++) W.toolBtns[tools[i][0]] = makeToolButton(r1, tools[i][0], tools[i][1], tools[i][2]);
        var r1b = wide ? r1 : row(sec);
        W.undoBtn = r1b.add("button", undefined, "↶"); W.undoBtn.preferredSize = [28, 22]; W.undoBtn.helpTip = "Undo";
        W.redoBtn = r1b.add("button", undefined, "↷"); W.redoBtn.preferredSize = [28, 22]; W.redoBtn.helpTip = "Redo";
        W.delSelBtn = r1b.add("button", undefined, small ? "✕" : "Delete"); W.delSelBtn.helpTip = "Delete the selected strokes"; if (small) W.delSelBtn.preferredSize = [28, 22];
        W.allBtn = r1b.add("button", undefined, "All"); W.allBtn.helpTip = "Select every stroke"; W.allBtn.preferredSize = [34, 22];
        W.clearBtn = r1b.add("button", undefined, small ? "⌧" : "Clear"); W.clearBtn.helpTip = "Clear this sketch"; if (small) W.clearBtn.preferredSize = [28, 22];
        var zr = small ? row(sec) : r1b;
        W.zoomOut = zr.add("button", undefined, "−"); W.zoomOut.preferredSize = [24, 22]; W.zoomOut.helpTip = "Zoom out";
        W.zoomReset = zr.add("button", undefined, "100%"); W.zoomReset.preferredSize = [48, 22]; W.zoomReset.helpTip = "Fit the whole frame (100%)";
        W.zoomIn = zr.add("button", undefined, "+"); W.zoomIn.preferredSize = [24, 22]; W.zoomIn.helpTip = "Zoom in (then pan with ✋, or Alt-drag)";

        var r2 = row(sec);
        W.swatches = [];
        for (var p = 0; p < PRESETS.length; p++) W.swatches.push(makeSwatch(r2, PRESETS[p], small ? 15 : 18));
        W.hex = r2.add("edittext", undefined, rgbToHex(pref("pen"))); W.hex.characters = 7; W.hex.helpTip = "Hex colour — press Enter";

        var r3 = wide ? row(sec) : row(sec);
        r3.add("statictext", undefined, small ? "Size" : "Brush");
        W.brushDD = r3.add("dropdownlist", undefined, ["1", "2", "3", "5", "8", "13", "21"]);
        var bi = 1; for (var b = 0; b < BRUSHES.length; b++) if (BRUSHES[b] === pref("brush")) bi = b;
        W.brushDD.selection = bi; W.brushDD.helpTip = "Brush size (px in the panel; it scales with the comp)";
        W.eraseDD = r3.add("dropdownlist", undefined, ["Rub out part", "Whole strokes"]);
        W.eraseDD.selection = pref("erase") === "whole" ? 1 : 0; W.eraseDD.helpTip = "Eraser: rub out the part you touch, or whole strokes";
        W.taperCb = r3.add("checkbox", undefined, "Taper"); W.taperCb.value = !!pref("taper"); W.taperCb.helpTip = "Strokes thin out at their ends";
        W.joinCb = r3.add("checkbox", undefined, small ? "Join" : "Join ends"); W.joinCb.value = pref("join") !== false;
        W.joinCb.helpTip = "A new stroke that starts or ends right by another stroke's end snaps onto it, and joins it into one path when it's the same colour and brush. Drawn back to its own start, a path closes.";

        var r4 = row(sec);
        r4.add("statictext", undefined, small ? "Smooth" : "Smoothness");
        W.smooth = r4.add("slider", undefined, pref("sm"), 0, 100);
        W.smooth.alignment = ["fill", "center"]; W.smooth.preferredSize.width = small ? 70 : 120;
        W.smoothVal = r4.add("statictext", undefined, "000 · 999 pts"); W.smoothVal.characters = small ? 9 : 13;
        W.smooth.helpTip = "Raw … Silky: how the pen steadies while you draw, and how many points the comp shape gets. With strokes selected, it re-smooths them.";

        var r5 = row(sec);
        W.matchCb = r5.add("checkbox", undefined, small ? "Comp frame" : "Comp frame"); W.matchCb.value = !!pref("match"); W.matchCb.helpTip = "Draw inside a frame shaped like the active comp";
        W.safeCb = r5.add("checkbox", undefined, "Safe"); W.safeCb.value = !!pref("safe"); W.safeCb.helpTip = "Show action- and title-safe areas";
        W.traceBtn = r5.add("button", undefined, small ? "Trace" : "Trace frame"); W.traceBtn.helpTip = "Put the comp's current frame behind the sketch, faintly, to draw over";
        W.traceCb = r5.add("checkbox", undefined, small ? "" : "Show"); W.traceCb.value = pref("showTrace") !== false; W.traceCb.helpTip = "Show the traced frame";

        W.optRows = [r5, r3, r4];   // tucked under Options when the panel is short
        // Asked for a taller canvas in a wide panel: Sketch → Comp and Options move up beside the colours,
        // which gives the canvas a whole row more.
        var merge = wide && !!ui().canvasH;
        W.merged = merge;
        var r6 = merge ? r2 : row(sec);
        if (merge) { var gap = r2.add("group"); gap.alignment = ["fill", "center"]; }
        W.sendBtn = r6.add("button", undefined, "Sketch → Comp"); W.sendBtn.helpTip = "Make shape layers (or masks) from the sketch";
        W.optBtn = r6.add("button", undefined, optsOpen ? "Options ▴" : "Options ▾");
        if (merge) { W.sendBtn.alignment = W.optBtn.alignment = ["right", "center"]; W.sendBtn.maximumSize.width = 130; W.optBtn.maximumSize.width = 100; }
        W.opts = sec.add("group"); W.opts.orientation = "column"; W.opts.alignChildren = ["fill", "top"]; W.opts.spacing = 3;
        var o1 = row(W.opts);
        o1.add("statictext", undefined, "Make");
        W.layersDD = o1.add("dropdownlist", undefined, small ? ["One layer", "Per stroke", "Per colour"] : ["One layer", "A layer per stroke", "A layer per colour"]);
        var o1b = wide ? o1 : row(W.opts);
        if (!wide) o1b.add("statictext", undefined, "As");
        W.targetDD = o1b.add("dropdownlist", undefined, small ? ["Shape layers", "Masks"] : ["Shape layers", "Masks on the selected layer"]);
        W.targetDD.helpTip = "Shape layers, or masks on the selected layer";
        var o2 = row(W.opts);
        o2.add("statictext", undefined, "Place");
        W.placeDD = o2.add("dropdownlist", undefined, small ? ["Centre", "At layer"] : ["Comp centre", "At the selected layer"]);
        W.placeDD.helpTip = "At the comp centre, or at the selected layer";
        var o2b = wide ? o2 : row(W.opts);
        W.selOnlyCb = o2b.add("checkbox", undefined, small ? "Selected only" : "Only selected strokes"); W.selOnlyCb.helpTip = "When strokes are selected, send just those";
        var o3 = row(W.opts);
        W.animCb = o3.add("checkbox", undefined, wide ? "Animate on (Trim Paths), in drawing order, over" : "Animate on, over");
        W.animCb.helpTip = "Each stroke draws on with Trim Paths, one after another in the order you drew them, from the playhead";
        W.durField = o3.add("edittext", undefined, String(pref("send").dur)); W.durField.characters = 4;
        o3.add("statictext", undefined, "s");
        var s = pref("send");
        W.layersDD.selection = { one: 0, stroke: 1, colour: 2 }[s.layers] || 0;
        W.targetDD.selection = s.target === "mask" ? 1 : 0;
        W.placeDD.selection = s.place === "layer" ? 1 : 0;
        W.animCb.value = !!s.animate; W.selOnlyCb.value = s.selOnly !== false;
        W.opts.visible = !!optsOpen; if (!optsOpen) { W.opts.maximumSize = [0, 0]; W.opts.preferredSize = [0, 0]; }
        wireSketch();
        return sec;
    }

    function makeToolButton(parent, name, glyph, tip) {
        var b = parent.add("panel"); b.preferredSize = b.minimumSize = b.maximumSize = [26, 22]; b.helpTip = tip;
        b.onDraw = function () {
            var g = b.graphics, s = b.size, th = TH(), on = pref("tool") === name;
            if (!s || s[0] <= 0) return;
            if (on) { g.newPath(); g.rectPath(0, 0, s[0], s[1]); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, th.tab)); }
            var f = ScriptUI.newFont("dialog", "REGULAR", 13), pen = g.newPen(g.PenType.SOLID_COLOR, on ? [1, 1, 1] : th.tabText, 1), m = g.measureString(glyph, f);
            g.drawString(glyph, pen, (s[0] - m[0]) / 2, (s[1] - m[1]) / 2, f);
        };
        b.addEventListener("mousedown", function () { setTool(name); });
        return b;
    }
    function setTool(name) {
        setPref("tool", name);
        if (name !== "select") sel = {};
        for (var k in W.toolBtns) if (W.toolBtns.hasOwnProperty(k)) { W.toolBtns[k].hide(); W.toolBtns[k].show(); }
        redraw(); updateSmoothLabel();
    }
    function makeSwatch(parent, rgb, size) {
        var sw = parent.add("panel"); sw.preferredSize = sw.minimumSize = sw.maximumSize = [size, size]; sw.helpTip = rgbToHex(rgb);
        sw.onDraw = function () {
            var g = sw.graphics, s = sw.size;
            g.newPath(); g.rectPath(0, 0, s[0], s[1]); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], 1]));
            if (sameColor(rgb, pref("pen"))) { g.newPath(); g.rectPath(1, 1, s[0] - 2, s[1] - 2); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, TH().sel, 2)); }
        };
        sw.addEventListener("mousedown", function () { setPen(rgb); });
        return sw;
    }

    // ════════════════════════════════════════════════════════════════
    //  Sizes: share the body between the two sections by the split
    // ════════════════════════════════════════════════════════════════
    // A floating window keeps the size the user gave it; layout(true) alone would snap it to its preferred size.
    var shown = false;
    var inLayout = false;   // setting win.size fires onResize: never let that come back round
    function layoutKeepingSize() {
        if (inLayout) return;
        inLayout = true;
        try {
            var keep = (shown && win instanceof Window) ? [win.size[0], win.size[1]] : null;
            // the window's limits are taken at layout time, so they are set before it: wide open, so the person
            // dragging an edge is never held back
            var minH = 220;   // never a floor that fights someone making the panel small
            if (win instanceof Window) { try { win.minimumSize = [240, minH]; win.maximumSize = [5000, 5000]; } catch (e) {} }
            if (keep) {
                // An open floating window laid out as a whole snaps to its contents' natural size for a moment (the
                // flicker) and takes the edge away from someone dragging it. So the panel's main group is told the
                // exact size it has in the window first: the contents' natural size is then the window's own size
                // and the layout pass leaves the window where it is.
                var mg = win.margins, ml = 8, mt = 8, mr = 8, mb = 8;
                try { if (typeof mg === "number") { ml = mt = mr = mb = mg; } else { ml = mg[0]; mt = mg[1]; mr = mg[2]; mb = mg[3]; } } catch (e) {}
                var below = 0;
                for (var ci = 0; ci < win.children.length; ci++) { var wc = win.children[ci]; if (wc !== top && wc.visible !== false) below += wc.size[1] + win.spacing; }
                // a full layout pass works out every group's size afresh, ignoring preferred sizes, so the main group
                // is held by its limits for the pass and let go straight after
                var tw = Math.max(100, keep[0] - ml - mr), th = Math.max(100, keep[1] - mt - mb - below);
                try { top.minimumSize = [tw, th]; top.maximumSize = [tw, th]; top.preferredSize = [tw, th]; } catch (e) {}
                try { win.preferredSize = keep; } catch (e) {}
                try { win.layout.layout(true); } catch (e) {}
                try { top.minimumSize = [100, 100]; top.maximumSize = [10000, 10000]; } catch (e) {}
                try { win.minimumSize = [240, minH]; win.maximumSize = [5000, 5000]; } catch (e) {}
                if (win.size[0] !== keep[0] || win.size[1] !== keep[1]) { try { win.size = keep; } catch (e) {} }
                try { win.layout.resize(); } catch (e) {}
            } else {
                try { win.layout.layout(true); } catch (e) {}
                try { win.layout.resize(); } catch (e) {}
            }
        } finally { inLayout = false; }
    }
    function relayout() { layoutKeepingSize(); redraw(); }
    function noteFiller() { return W.noteBox; }
    // ScriptUI falls back to every child's minimum the moment preferred sizes don't add up, so the pieces inside
    // get exact sizes; the window and body stay free (small minimum), so the panel can always be dragged bigger or smaller.
    function want(g, h) { if (!g) return; h = Math.max(0, Math.round(h)); g.minimumSize.height = g.maximumSize.height = g.preferredSize.height = h; }
    function wantW(g, w, floor) { if (!g) return; w = Math.max(0, Math.round(w)); g.preferredSize.width = w; g.minimumSize.width = Math.min(floor || 0, w); g.maximumSize.width = 10000; }
    function showOpt(on) { for (var k = 0; k < (W.optRows || []).length; k++) { var r = W.optRows[k]; r.visible = on; r.maximumSize = on ? [10000, 10000] : [0, 0]; r.minimumSize = [0, 0]; if (on && r.rowH) { r.minimumSize.height = r.preferredSize.height = r.rowH; } else r.preferredSize = on ? [-1, -1] : [0, 0]; } }
    function sectionsOf() {
        var secs = [];
        if (W.noteSec) secs.push({ sec: W.noteSec, fill: noteFiller(), min: 40 });
        if (W.sketchSec) secs.push({ sec: W.sketchSec, fill: W.canvas, min: 60 });
        return secs;
    }
    // Measure once per build (and when Options opens or closes): how tall each section's rows are at their
    // natural size, and the footer and header. Resizing then only does arithmetic, with one layout pass.
    function measure() {
        var secs = sectionsOf(), i, e;
        if (W.optRows) showOpt(true);
        for (i = 0; i < secs.length; i++) {
            e = secs[i];
            e.sec.alignment = ["fill", "top"];
            e.sec.minimumSize.height = 0; e.sec.maximumSize.height = 10000; e.sec.preferredSize.height = -1;
            for (var r = 0; r < e.sec.children.length; r++) { var rc = e.sec.children[r]; if (rc !== e.fill && rc.type === "group" && rc.visible) rc.preferredSize = [-1, -1]; }
            want(e.fill, 20, 20);
            if (e.fill === W.noteBox) { want(W.noteInput, 20, 20); want(W.checkList, 20, 20); if (W.bigView) want(W.bigView, 20, 20); }
        }
        layoutKeepingSize();
        var m = { rest: {}, tuck: 0, below: 0, head: (W.body && W.body.location) ? W.body.location[1] : (W.header ? W.header.size[1] + top.spacing : 0), tabs: W.tabRow ? W.tabRow.size[1] : 0 };
        for (i = 0; i < secs.length; i++) {
            e = secs[i]; m.rest[e.sec === W.noteSec ? "note" : "sketch"] = Math.max(0, e.sec.size[1] - e.fill.size[1]); e.sec.alignment = ["fill", "fill"];
            // pin each row at the height it has now, its natural one: ScriptUI otherwise keeps a squeezed
            // height from some earlier layout and stacks the rows on top of each other
            for (var q = 0; q < e.sec.children.length; q++) {
                var row = e.sec.children[q];
                if (row === e.fill || row.type !== "group" || !row.visible) continue;
                row.rowH = row.size[1]; row.minimumSize.height = row.preferredSize.height = row.rowH;
            }
        }
        if (W.optRows) for (i = 0; i < W.optRows.length; i++) m.tuck += W.optRows[i].size[1];   // a hidden row still keeps its spacing in ScriptUI
        for (i = 0; i < win.children.length; i++) { var wc = win.children[i]; if (wc !== top && wc.visible !== false) m.below += wc.size[1] + win.spacing; }   // footer and season line
        W.m = m;
    }
    function applySizes(remeasure, live) {
        if (!built) return;
        if (remeasure || !W.m) measure();
        var m = W.m, ws = win.size, i, e;
        var bw = ws[0] - 16, bh = Math.max(60, ws[1] - 16 - m.below - m.head - 2);   // 2 px to spare: an exact fit that misses by one falls apart
        wantW(W.body, bw, 100); W.body.preferredSize.height = bh; W.body.minimumSize.height = Math.min(100, bh); W.body.maximumSize.height = 10000;
        var L = built.layout, restN = m.rest.note || 0, restFull = m.rest.sketch || 0;
        var NOTE_MIN = 40, CANVAS_MIN = 50;
        // where the sketch would land if the split were followed, to decide whether its frame/brush rows tuck away
        var sketchShare = bh;
        if (L === "stacked") sketchShare = (bh - 10) * (W.first === W.sketchSec ? ui().split : 1 - ui().split);
        else if (L === "tabs") sketchShare = bh - m.tabs;
        var restS = restFull;
        var cw = (W.sketchSec && ui().canvasH) ? ui().canvasH : 0;
        if (cw) {
            // a canvas height set by dragging its bottom edge: tuck the tool rows if that's what it takes, and in a
            // stacked layout move the split so the sketch gets the room (the note keeps its minimum)
            var tuckIt = !optsOpen && restFull + cw > (L === "stacked" ? bh - 10 - (restN + 40) : (L === "tabs" ? bh - m.tabs : bh));
            var rs = tuckIt ? restFull - m.tuck : restFull;
            if (L === "stacked") {
                var tot = Math.max(1, bh - 10), sh = Math.max(rs + 50, Math.min(tot - (restN + 40), rs + cw));
                var frac = Math.max(0.12, Math.min(0.88, sh / tot));
                ui().split = W.first === W.sketchSec ? frac : 1 - frac;
                sketchShare = tot * frac;
            }
        }
        if (W.sketchSec && W.optRows) {
            var show = optsOpen || sketchShare - restFull >= 90;
            if (cw) show = optsOpen || !tuckIt;
            // stacked and short: tuck them too rather than cut the last rows off
            if (!optsOpen && L === "stacked" && restN + 40 + restFull + 50 + 10 > bh) show = false;
            if (show !== !!W.optRows[0].visible) showOpt(show);
            if (!show) restS -= m.tuck;
            W.tucked = !show;
        }
        var needN = restN + NOTE_MIN, needS = restS + CANVAS_MIN, hN = bh, hS = bh;
        if (L === "stacked" || L === "side") {
            var vertical = L === "side", total = (vertical ? bw : bh) - 10;
            var firstIsNote = W.first === W.noteSec;
            var minA = vertical ? 160 : (firstIsNote ? needN : needS), minB = vertical ? 160 : (firstIsNote ? needS : needN);
            var a = Math.round(Math.max(minA, Math.min(total - minB, total * ui().split)));
            var second = firstIsNote ? W.sketchSec : W.noteSec, b2 = Math.max(minB, total - a);   // when it can't all fit, it runs past the bottom rather than piling rows on top of each other
            if (vertical) {
                W.first.minimumSize.width = W.first.maximumSize.width = W.first.preferredSize.width = a;
                second.minimumSize.width = second.maximumSize.width = second.preferredSize.width = b2;
                hN = Math.max(bh, needN); hS = Math.max(bh, needS);
            } else { hN = firstIsNote ? a : b2; hS = firstIsNote ? b2 : a; }
        } else {
            var avail = L === "tabs" ? bh - m.tabs : bh;
            hN = Math.max(avail, needN); hS = Math.max(avail, needS);
        }
        var secs = sectionsOf();
        for (i = 0; i < secs.length; i++) {
            e = secs[i];
            var isNote = e.sec === W.noteSec, H = isNote ? hN : hS, rest = isNote ? restN : restS;
            var f = Math.max(isNote ? NOTE_MIN : CANVAS_MIN, H - rest);
            want(e.fill, f);
            if (e.fill === W.noteBox) { want(W.noteInput, f); want(W.checkList, f); if (W.bigView) want(W.bigView, f); }
            want(e.sec, rest + f);
        }
        if (live) { try { win.layout.resize(); } catch (e2) {} }
        else relayout();
    }
    // live: an edge is still being dragged. Then nothing is rebuilt and the window's size is never touched
    // (either one breaks the drag); the pieces are just re-fitted. The full fit runs once the drag pauses.
    function onResize(live) {
        if (!built) return;
        var layout = effectiveLayout();
        var sw = sectionWidths(layout), n, s;
        if (layout === "side") { n = sizeClass(ui().swap ? sw[1] : sw[0]); s = sizeClass(ui().swap ? sw[0] : sw[1]); }
        else n = s = sizeClass(sw[0]);
        var changed = layout !== built.layout || n !== built.n || s !== built.s;
        if (live) { if (!changed) applySizes(false, true); return; }
        if (changed) { rebuild(); return; }
        applySizes();
    }
    // While an edge is being dragged, re-fit at most ~30 times a second; the final size always gets a full fit.
    // While an edge is dragged nothing calls into After Effects (even scheduling a task cut the drag short):
    // the window only re-flows. The full fit runs from the panel's own timer once the size has held still,
    // or at once when the pointer comes back over the panel.
    var fitPending = false, fitSize = "";
    function fitIfSettled(force) {
        if (!fitPending) return;
        var now = win.size[0] + "x" + win.size[1];
        if (!force && now !== fitSize) { fitSize = now; return; }   // still moving: look again next tick
        fitPending = false;
        try { onResize(false); } catch (e) {}
    }
    var docked = !(win instanceof Window);
    win.onResizing = win.onResize = function () {
        if (inLayout) return;
        // Docked, After Effects does the resizing itself, so the panel is fitted fully every time.
        // Docked: cheap sizing on every step, and the full fit (which may rebuild rows) once the size has held
        // still for a moment. Docked panels can't snap their window, so a fit landing mid-drag is harmless.
        if (docked) {
            try { onResize(true); } catch (e) {}
            var fn = "__nbFit_" + NB_MODE;
            $.global[fn] = function () { try { onResize(false); } catch (e2) {} };
            try { if ($.global[fn + "_task"]) app.cancelTask($.global[fn + "_task"]); } catch (e3) {}
            try { $.global[fn + "_task"] = app.scheduleTask("try{$.global." + fn + "();}catch(e){}", 220, false); } catch (e4) { try { onResize(false); } catch (e5) {} }
            return;
        }
        fitPending = true; fitSize = "";
        try { onResize(true); } catch (e) {}   // floating: sizes worked out for the new size, then one cheap re-flow
    };
    try { top.addEventListener("mouseover", function () { if (fitPending) fitIfSettled(true); }); } catch (e) {}

    // ════════════════════════════════════════════════════════════════
    //  Header logic
    // ════════════════════════════════════════════════════════════════
    var visible = [];    // indices of the notes the picker lists
    function refreshPicker() {
        if (!W.picker) return;
        visible = nbVisible(data.notes, query, pref("filter"), scopeCtx());
        W.picker.removeAll();
        var at = -1;
        for (var i = 0; i < visible.length; i++) {
            var n = data.notes[visible[i]];
            W.picker.add("item", (n.pin ? "★ " : "") + n.name + (n.scope ? "  ·  " + (n.scope.compName || "project") : ""));
            if (n.id === data.current) at = i;
        }
        if (!visible.length) W.picker.add("item", query ? "(no matching notes)" : "(no notes here yet — + makes one)");
        W.picker._silent = true;
        W.picker.selection = at >= 0 ? at : 0;
        W.picker._silent = false;
        if (at < 0 && visible.length) { data.current = data.notes[visible[0]].id; data.cT = NOW(); }
        var n0 = note();
        W.pinBtn.text = n0.pin ? "★" : "☆"; W.pinBtn.helpTip = n0.pin ? "Unpin" : "Pin this note to the top";
        W.linkBtn.helpTip = n0.scope ? "Tied to " + (n0.scope.compName || "this project") + " — click to untie" : "Tie this note to the active comp (it then shows under This comp / This project)";
        W.delBtn.enabled = data.notes.length > 1;
    }
    function wireHeader() {
        W.picker.onChange = function () {
            if (W.picker._silent || !W.picker.selection || !visible.length) return;
            flushText();
            data.current = data.notes[visible[W.picker.selection.index]].id; data.cT = NOW();
            sel = {}; markDirty(); showNote(); refreshPicker();
        };
        W.newBtn.onClick = function () {
            flushText();
            var t = NOW(), ctx = scopeCtx(), n = { id: uid("n"), name: "Note " + (data.notes.length + 1), text: "", strokes: [], pin: false, scope: null, asp: frameAspect(note()), tT: t, sT: t, mT: t, cT: t };
            if (pref("filter") !== "all" && ctx.proj) n.scope = { proj: ctx.proj, compId: pref("filter") === "comp" ? ctx.compId : null, compName: pref("filter") === "comp" ? ctx.compName : "" };
            data.notes.push(n); data.current = n.id; data.cT = t;
            query = ""; if (W.search) W.search.text = "";
            save(); refreshPicker(); showNote();
            if (W.noteInput && W.noteInput.visible) W.noteInput.active = true;
        };
        W.renBtn.onClick = function () {
            var n = note(), name = prompt("Name this note:", n.name, "Rename note");
            if (name === null) return;
            name = name.replace(/^\s+|\s+$/g, ""); if (!name) return;
            n.name = name; touch(n, "mT"); save(); refreshPicker();
        };
        W.pinBtn.onClick = function () { var n = note(); n.pin = !n.pin; touch(n, "mT"); save(); refreshPicker(); };
        W.delBtn.onClick = function () {
            if (data.notes.length < 2) return;
            var n = note();
            if (!confirm("Delete \"" + n.name + "\" and its sketch?")) return;
            for (var i = 0; i < data.notes.length; i++) if (data.notes[i].id === n.id) { data.notes.splice(i, 1); break; }
            data.deleted.push({ id: n.id, at: NOW() });
            data.current = data.notes[0].id; data.cT = NOW();
            save(); refreshPicker(); showNote();
        };
        W.search.onChanging = function () { query = W.search.text; refreshPicker(); showNote(); };
        W.scope.onChange = function () {
            if (!W.scope.selection) return;
            setPref("filter", ["all", "project", "comp"][W.scope.selection.index]);
            if (pref("filter") !== "all" && !scopeCtx().proj) alert("Save the project first: notes are tied to a project by its file.");
            refreshPicker(); showNote();
        };
        W.linkBtn.onClick = function () {
            var n = note(), ctx = scopeCtx();
            if (n.scope) { n.scope = null; }
            else {
                if (!ctx.proj) { alert("Save the project first: notes are tied to a project by its file."); return; }
                n.scope = { proj: ctx.proj, compId: ctx.compId, compName: ctx.compName };
            }
            touch(n, "mT"); save(); refreshPicker();
        };
        if (W.layoutDD) W.layoutDD.onChange = function () {
            if (!W.layoutDD.selection) return;
            setUI("layout", ["auto", "tabs", "stacked", "side", "note", "sketch"][W.layoutDD.selection.index]);
            rebuild();
        };
        W.more.onChange = function () {
            if (!W.more.selection || W.more.selection.index === 0) return;
            var t = W.more.selection.text;
            W.more.selection = 0;
            if (t === "Swap sides") { setUI("swap", !ui().swap); rebuild(); }
            else if (t === "Export notes…") exportNotes();
            else if (t === "Import notes…") importNotes();
            else if (t.indexOf("Theme: ") === 0) { setPref("theme", t.slice(7).toLowerCase()); save(); repaintAll(); }
        };
    }

    var inputNote = null;   // the note the text box is showing, so its text never lands in another note
    function showNote() {
        var n = note();
        if (W.noteInput) { W.noteInput.text = n.text; inputNote = n.id; fillChecklist(); drawBig(); }
        if (W.canvas) { updateSmoothLabel(); redraw(); }
    }
    function flushText() {
        if (!W.noteInput || !W.noteInput.visible || !inputNote) return;
        var n = noteById(data, inputNote);
        if (n && W.noteInput.text !== n.text) { n.text = W.noteInput.text; touch(n, "tT"); dirty = true; }
    }

    // ════════════════════════════════════════════════════════════════
    //  Note logic
    // ════════════════════════════════════════════════════════════════
    function fillChecklist() {
        if (!W.checkList) return;
        W.checkList.removeAll();
        var lines = note().text.split(/\r\n|\r|\n/), fps = (activeComp() || { frameRate: 25 }).frameRate;
        W._lines = lines;
        for (var i = 0; i < lines.length; i++) {
            var c = nbChecklist(lines[i]), t = nbFindTimes(lines[i], fps);
            var label = c ? (c.done ? "☑  " : "☐  ") + c.text : (lines[i] || " ");
            if (t.length) label = (c ? label : "     " + label) + "   ▶ " + t[0].text;
            else if (!c) label = "     " + label;
            W.checkList.add("item", label);
        }
    }
    function wireNote() {
        W.noteInput.onChanging = function () { flushText(); markDirty(); };
        W.noteInput.onChange = function () { flushText(); save(); };
        W.viewBtn.onClick = function () {
            flushText();
            var check = pref("view") !== "check";
            setPref("view", check ? "check" : "write"); save();
            rebuild();
        };
        W.itemBtn.onClick = function () {
            flushText();
            var n = note(), t = n.text;
            n.text = t + (t && !/\n$/.test(t) ? "\n" : "") + "[ ] "; touch(n, "tT"); showNote(); save();
            if (bigText() && pref("view") !== "check") { W.editing = true; applyTextSize(); relayout(); }
            if (W.noteInput.visible) W.noteInput.active = true;
        };
        W.fsUp.onClick = function () { textSizeStep(textSize() >= 18 ? 2 : 1); };
        W.fsDown.onClick = function () { textSizeStep(textSize() > 18 ? -2 : -1); };
        W.bigCanvas.onDraw = function () { try { paintBig(); } catch (e) {} };
        W.bigCanvas.addEventListener("mousedown", bigClick);
        W.bigSB.onChanging = W.bigSB.onChange = function () { W.bigScroll = W.bigSB.value; drawBig(); };
        W.noteInput.onDeactivate = function () {   // done editing: back to the big text
            if (!W.editing) return;
            flushText(); save(); W.editing = false; applyTextSize(); relayout();
        };
        W.timeBtn.onClick = function () {
            var c = activeComp(); if (!c) { alert("Open a composition first."); return; }
            flushText();
            var n = note(), tc = nbTimecode(c.time, c.frameRate);
            n.text = n.text + (n.text && !/\n$/.test(n.text) ? "\n" : "") + tc + " "; touch(n, "tT"); showNote(); save();
        };
        // In the tick list: click a [ ] item to tick it; click a line with a timecode to jump there.
        W.checkList.onChange = function () {
            if (!W.checkList.selection || W._silentList) return;
            var i = W.checkList.selection.index, line = W._lines[i], c = nbChecklist(line), times = nbFindTimes(line, (activeComp() || { frameRate: 25 }).frameRate);
            if (c) {
                W._lines[i] = nbToggleLine(line);
                var n = note(); n.text = W._lines.join("\n"); touch(n, "tT"); save();
                W._silentList = true; fillChecklist(); W._silentList = false;
            } else if (times.length) jumpTo(times[0].s);
            W._silentList = true; try { W.checkList.selection = null; } catch (e) {} W._silentList = false;
        };
        W.checkList.onDoubleClick = function () {
            if (!W.checkList.selection) return;
            var line = W._lines[W.checkList.selection.index], times = nbFindTimes(line, (activeComp() || { frameRate: 25 }).frameRate);
            if (times.length) jumpTo(times[0].s);
        };
        W.guideCb.onClick = function () { setPref("guide", W.guideCb.value); save(); };
        W.postDD.onChange = function () { if (W.postDD.selection) setPref("post", W.postDD.selection.index); };
        W.copyBtn.onClick = copyNote;
        W.postBtn.onClick = postNote;
    }
    function jumpTo(s) {
        var c = activeComp(); if (!c) { alert("Open a composition to jump to a time."); return; }
        c.time = Math.max(0, Math.min(c.duration, s - c.displayStartTime));
    }

    // Clipboard through the OS, because After Effects intercepts Cmd/Ctrl+C in panels.
    function copyNote() {
        flushText();
        var t = note().text;
        if (!t) { alert("This note is empty."); return; }
        var ok = false;
        try {
            var f = File(Folder.temp.fsName + "/dp_notaeble_clip.txt");
            f.encoding = "UTF-8"; f.lineFeed = IS_WIN ? "Windows" : "Unix";
            f.open("w"); f.write(t); f.close();
            if (IS_WIN) system.callSystem('powershell -NoProfile -Command "Get-Content -Raw -Encoding UTF8 \'' + f.fsName + '\' | Set-Clipboard"');
            else system.callSystem('/bin/sh -c \'LANG=en_US.UTF-8 pbcopy < "' + f.fsName + '"\'');
            f.remove(); ok = true;
        } catch (e) {}
        if (!ok) alert("Copy needs Preferences > Scripting & Expressions >\n\"Allow Scripts to Write Files and Access Network\" turned on.");
    }
    function postNote() {
        flushText();
        var comp = activeComp();
        if (!comp) { alert("Open a composition first."); return; }
        var t = note().text;
        if (!t || !t.replace(/\s+/g, "")) { alert("This note is empty."); return; }
        var mode = W.postDD.selection.index, selL = comp.selectedLayers;
        app.beginUndoGroup("Notaeble · Post note");
        try {
            if (mode === 0) {
                var layer = comp.layers.addText(t);
                layer.name = "Note · " + t.split(/\r|\n/)[0].slice(0, 24);
                layer.guideLayer = W.guideCb.value;
            } else if (mode === 1) {
                if (!selL.length || !(selL[0] instanceof TextLayer)) { alert("Select a text layer first."); return; }
                var st = selL[0].property("ADBE Text Properties").property("ADBE Text Document"), doc = st.value;
                doc.text = t;
                if (st.numKeys > 0) st.setValueAtTime(comp.time, doc); else st.setValue(doc);
            } else if (mode === 4) {
                var lines = t.split(/\r\n|\r|\n/), made = 0;
                var target = comp.markerProperty || (selL.length ? selL[0].property("ADBE Marker") : null);
                if (!target) { alert("Comp markers need After Effects 2023 or newer: select a layer to put them on instead."); return; }
                for (var i = 0; i < lines.length; i++) {
                    var times = nbFindTimes(lines[i], comp.frameRate);
                    if (!times.length) continue;
                    var label = lines[i].replace(times[0].text, "").replace(/^\s*(?:[-*•]\s*)?(?:\[[ xX]\]\s*)?/, "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
                    target.setValueAtTime(Math.max(0, times[0].s - comp.displayStartTime), new MarkerValue(label || times[0].text));
                    made++;
                }
                if (!made) alert("This note has no timecodes to place (like 00:12:05 or 1:30).");
            } else {
                var mv = new MarkerValue(t);
                if (mode === 2) {
                    if (!comp.markerProperty) { alert("Comp markers need After Effects 2023 or newer. Use Layer marker instead."); return; }
                    comp.markerProperty.setValueAtTime(comp.time, mv);
                } else {
                    if (!selL.length) { alert("Select a layer first."); return; }
                    selL[0].property("ADBE Marker").setValueAtTime(comp.time, mv);
                }
            }
        } catch (e) { alert("Couldn't post the note: " + e.toString()); }
        finally { app.endUndoGroup(); }
    }

    // ════════════════════════════════════════════════════════════════
    //  Sketch logic
    // ════════════════════════════════════════════════════════════════
    var current = null;      // the stroke being drawn
    var sel = {};            // selected stroke ids
    var gesture = null;      // select tool: { kind: "box"|"move"|"scale", … }
    var hist = {};           // undo / redo per note id (this session only)
    var fitCache = {};       // stroke id + smoothness → polyline

    // Zoom and pan, per note, for this panel session. z: 1 = the whole frame fits; cx, cy: the frame point
    // (frame units) at the canvas's centre.
    var views = {}, ZOOMS = [0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8];
    function view() { var id = note().id; return views[id] || (views[id] = { z: 1 }); }
    function frameRect() {   // the drawing frame inside the canvas, in canvas px (zoomed and panned)
        var s = W.canvas.size, asp = frameAspect(note()), m = 6;
        var w = s[0] - 2 * m, h = w * asp;
        if (h > s[1] - 2 * m) { h = s[1] - 2 * m; w = h / asp; }
        var v = view(), r = { x: (s[0] - w) / 2, y: (s[1] - h) / 2, w: w, h: h, asp: asp, z: v.z, bw: w };
        if (v.z !== 1 || v.cx !== undefined) {
            var cx = v.cx === undefined ? 0.5 : v.cx, cy = v.cy === undefined ? asp / 2 : v.cy, W2 = w * v.z;
            r.x = s[0] / 2 - cx * W2; r.y = s[1] / 2 - cy * W2; r.w = W2; r.h = W2 * asp;
        }
        return r;
    }
    function clampView(v, asp) {
        if (v.cx === undefined) return;
        v.cx = Math.max(0, Math.min(1, v.cx)); v.cy = Math.max(0, Math.min(asp, v.cy));
    }
    function zoomTo(z) {
        var v = view(), asp = frameAspect(note());
        v.z = Math.max(ZOOMS[0], Math.min(ZOOMS[ZOOMS.length - 1], z));
        if (v.z === 1) { delete v.cx; delete v.cy; }
        else if (v.cx === undefined) { v.cx = 0.5; v.cy = asp / 2; }
        updateZoomLabel(); redraw();
    }
    function zoomAt(z, cxPx, cyPx) {
        var fr = frameRect(), v = view(), s = W.canvas.size;
        var qx = (cxPx - fr.x) / fr.w, qy = (cyPx - fr.y) / fr.w;
        v.z = Math.max(ZOOMS[0], Math.min(ZOOMS[ZOOMS.length - 1], z));
        if (Math.abs(v.z - 1) < 1e-6) { v.z = 1; delete v.cx; delete v.cy; }
        else { var W2 = fr.bw * v.z; v.cx = qx - (cxPx - s[0] / 2) / W2; v.cy = qy - (cyPx - s[1] / 2) / W2; clampView(v, fr.asp); }
        updateZoomLabel(); redraw();
    }
    function nextZoom(z, dir) {
        var i;
        if (dir > 0) { for (i = 0; i < ZOOMS.length; i++) if (ZOOMS[i] > z + 1e-6) return ZOOMS[i]; return z; }
        for (i = ZOOMS.length - 1; i >= 0; i--) if (ZOOMS[i] < z - 1e-6) return ZOOMS[i]; return z;
    }
    function zoomStep(dir) {
        var z = view().z, i, next = z;
        if (dir > 0) { for (i = 0; i < ZOOMS.length; i++) if (ZOOMS[i] > z + 1e-6) { next = ZOOMS[i]; break; } }
        else { for (i = ZOOMS.length - 1; i >= 0; i--) if (ZOOMS[i] < z - 1e-6) { next = ZOOMS[i]; break; } }
        zoomTo(next);
    }
    function updateZoomLabel() { if (W.zoomReset) try { W.zoomReset.text = Math.round(view().z * 100) + "%"; } catch (e) {} }
    function toFrame(ev, fr) { return [(ev.clientX - fr.x) / fr.w, (ev.clientY - fr.y) / fr.w]; }

    function snapshot() {
        var n = note(), h = hist[n.id] || (hist[n.id] = { u: [], r: [] });
        h.u.push(nbClone(n.strokes)); if (h.u.length > 60) h.u.shift();
        h.r = [];
    }
    function changed() { var n = note(); touch(n, "sT"); n.asp = frameRect().asp; save(); redraw(); updateSmoothLabel(); }
    function redraw() { if (!W.canvas) return; try { W.canvas.hide(); W.canvas.show(); } catch (e) {} }
    function repaintAll() {
        redraw();
        var list = [].concat(W.tabs || [], W.swatches || []);
        for (var k in W.toolBtns || {}) if (W.toolBtns.hasOwnProperty(k)) list.push(W.toolBtns[k]);
        if (W.grip) list.push(W.grip);
        for (var i = 0; i < list.length; i++) { try { list[i].hide(); list[i].show(); } catch (e) {} }
    }

    function polyOf(st) {
        var key = st.id + "|" + (st.k || "pen") + "|" + (st.sm === undefined ? 40 : st.sm) + "|" + st.p.length + "|" + st.p[0] + "|" + st.p[st.p.length - 1];
        if (!fitCache[key]) fitCache[key] = nbPolyline(st);
        return fitCache[key];
    }
    function drawPoly(g, flat, fr, rgb, wpx, taper) {
        if (flat.length < 4) {
            if (flat.length >= 2) { g.newPath(); g.ellipsePath(fr.x + flat[0] * fr.w - wpx / 2, fr.y + flat[1] * fr.w - wpx / 2, wpx, wpx); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], 1])); }
            return;
        }
        if (!taper) {
            var pen = g.newPen(g.PenType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], 1], Math.max(1, wpx));
            g.newPath(); g.moveTo(fr.x + flat[0] * fr.w, fr.y + flat[1] * fr.w);
            for (var j = 2; j < flat.length; j += 2) g.lineTo(fr.x + flat[j] * fr.w, fr.y + flat[j + 1] * fr.w);
            g.strokePath(pen);
            return;
        }
        var n = flat.length / 2 - 1;
        for (var k = 0; k < n; k++) {
            var t = (k + 0.5) / n, f = Math.min(1, t / 0.25, (1 - t) / 0.25);
            var p = g.newPen(g.PenType.SOLID_COLOR, [rgb[0], rgb[1], rgb[2], 1], Math.max(1, wpx * (0.15 + 0.85 * f)));
            g.newPath(); g.moveTo(fr.x + flat[2 * k] * fr.w, fr.y + flat[2 * k + 1] * fr.w); g.lineTo(fr.x + flat[2 * k + 2] * fr.w, fr.y + flat[2 * k + 3] * fr.w);
            g.strokePath(p);
        }
    }
    function selBox() {
        var b = null, list = note().strokes;
        for (var i = 0; i < list.length; i++) {
            if (!sel[list[i].id]) continue;
            var bb = nbBBox(polyOf(list[i]));
            b = b ? [Math.min(b[0], bb[0]), Math.min(b[1], bb[1]), Math.max(b[2], bb[2]), Math.max(b[3], bb[3])] : bb;
        }
        return b;
    }
    function selCount() { var c = 0; for (var k in sel) if (sel.hasOwnProperty(k) && sel[k]) c++; return c; }

    var traceImg = {};   // file → ScriptUIImage
    function drawCanvas() {
        var cv = W.canvas, s = cv.size;
        if (!s || s[0] <= 0 || s[1] <= 0) return;
        var g = cv.graphics, th = TH(), fr = frameRect(), n = note();
        g.newPath(); g.rectPath(0, 0, s[0], s[1]); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, th.outside));
        g.newPath(); g.rectPath(fr.x, fr.y, fr.w, fr.h); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, th.canvas));
        // traced comp frame, faded
        if (n.trace && pref("showTrace") !== false) {
            try {
                var f = File(n.trace.file);
                if (f.exists) {
                    if (!traceImg[f.fsName]) traceImg[f.fsName] = ScriptUI.newImage(f);
                    g.drawImage(traceImg[f.fsName], fr.x, fr.y, fr.w, fr.h);
                    var c = th.canvas; g.newPath(); g.rectPath(fr.x, fr.y, fr.w, fr.h); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [c[0], c[1], c[2], 0.55]));
                }
            } catch (e) {}
        }
        if (pref("safe")) {
            var sp = g.newPen(g.PenType.SOLID_COLOR, th.safe, 1);
            g.newPath(); g.rectPath(fr.x + fr.w * 0.05, fr.y + fr.h * 0.05, fr.w * 0.9, fr.h * 0.9); g.strokePath(sp);
            g.newPath(); g.rectPath(fr.x + fr.w * 0.1, fr.y + fr.h * 0.1, fr.w * 0.8, fr.h * 0.8); g.strokePath(sp);
            g.newPath(); g.moveTo(fr.x + fr.w / 2 - 5, fr.y + fr.h / 2); g.lineTo(fr.x + fr.w / 2 + 5, fr.y + fr.h / 2); g.moveTo(fr.x + fr.w / 2, fr.y + fr.h / 2 - 5); g.lineTo(fr.x + fr.w / 2, fr.y + fr.h / 2 + 5); g.strokePath(sp);
        }
        var list = n.strokes;
        for (var i = 0; i < list.length; i++) drawPoly(g, polyOf(list[i]), fr, list[i].c, list[i].w * fr.w, list[i].tp);
        if (current) {
            var live = current.k === "pen" ? current.p : nbPolyline(current);
            drawPoly(g, live, fr, current.c, current.w * fr.w, current.tp);
        }
        // selection
        var b = pref("tool") === "select" ? selBox() : null;
        if (b) {
            var pen = g.newPen(g.PenType.SOLID_COLOR, th.sel, 1), x0 = fr.x + b[0] * fr.w - 4, y0 = fr.y + b[1] * fr.w - 4, x1 = fr.x + b[2] * fr.w + 4, y1 = fr.y + b[3] * fr.w + 4;
            g.newPath(); g.rectPath(x0, y0, x1 - x0, y1 - y0); g.strokePath(pen);
            g.newPath(); g.rectPath(x1 - 4, y1 - 4, 8, 8); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, th.sel));
        }
        if (gesture && gesture.kind === "box") {
            var bp = g.newPen(g.PenType.SOLID_COLOR, th.sel, 1), bx = Math.min(gesture.x0, gesture.x1), by = Math.min(gesture.y0, gesture.y1);
            g.newPath(); g.rectPath(fr.x + bx * fr.w, fr.y + by * fr.w, Math.abs(gesture.x1 - gesture.x0) * fr.w, Math.abs(gesture.y1 - gesture.y0) * fr.w); g.strokePath(bp);
        }
        // eraser ring
        if (pref("tool") === "erase" && W._hover) {
            var r = eraseRadius(fr) * fr.w;
            g.newPath(); g.ellipsePath(fr.x + W._hover[0] * fr.w - r, fr.y + W._hover[1] * fr.w - r, 2 * r, 2 * r); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, th.mute, 1));
        }
        g.newPath(); g.rectPath(fr.x, fr.y, fr.w, fr.h); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, [th.frame[0], th.frame[1], th.frame[2], 0.6], 1));
    }
    function eraseRadius(fr) { return Math.max(5, BRUSHES[W.brushDD.selection.index] * 1.5 + 4) / fr.w; }

    function strokeAt(x, y, fr) {   // topmost stroke within reach of (x, y), frame units
        var list = note().strokes, reach = 6 / fr.w;
        for (var i = list.length - 1; i >= 0; i--) {
            var d = nbPolyDist(polyOf(list[i]), x, y);
            if (d <= reach + list[i].w / 2) return list[i];
        }
        return null;
    }
    function eraseAt(x, y, fr) {
        var n = note(), r = eraseRadius(fr), out = [], hit = false, whole = pref("erase") === "whole";
        for (var i = 0; i < n.strokes.length; i++) {
            var st = n.strokes[i], pts = (st.k && st.k !== "pen") ? polyOf(st) : st.p;
            if (whole) { if (nbPolyDist(polyOf(st), x, y) <= r + st.w / 2) { hit = true; continue; } out.push(st); continue; }
            var pieces = nbErase(pts, x, y, r + st.w / 2);
            if (pieces === null) { out.push(st); continue; }
            hit = true;
            // a closed path cut once comes back as its two ends meeting at the seam: they're one piece
            if (st.cl && pieces.length >= 2 && pieces[0][0] === pts[0] && pieces[0][1] === pts[1] && pieces[pieces.length - 1][pieces[pieces.length - 1].length - 2] === pts[pts.length - 2]) {
                var last = pieces.pop(); pieces[0] = last.concat(pieces[0].slice(2));
            }
            for (var k = 0; k < pieces.length; k++) out.push({ id: uid("s"), k: "pen", c: st.c, w: st.w, sm: (st.k && st.k !== "pen") ? 0 : st.sm, tp: st.tp, p: pieces[k] });
        }
        if (hit) n.strokes = out;
        return hit;
    }

    // Text size for the writing area and the tick list (pref "fs": points; 0 = the panel's own size).
    var FS_MIN = 9, FS_MAX = 32, FS_BASE = 12;
    function textSize() { return pref("fs") || FS_BASE; }
    function bigText() { return textSize() !== FS_BASE; }
    // Which of the three share the slot: the edit box, the native tick list, or the drawn view.
    function applyTextSize() {
        if (!W.noteInput) return;
        var check = pref("view") === "check", big = bigText();
        W.noteInput.visible = !check && (!big || !!W.editing);
        W.checkList.visible = check && !big;
        if (W.bigView) W.bigView.visible = big && (check || !W.editing);
        var size = textSize();
        if (W.fsDown) { W.fsDown.enabled = size > FS_MIN; W.fsUp.enabled = size < FS_MAX; W.fsDown.helpTip = "Smaller text (now " + size + " pt)"; W.fsUp.helpTip = "Bigger text (now " + size + " pt)"; }
        drawBig();
    }
    function textSizeStep(d) {
        flushText();
        var size = Math.max(FS_MIN, Math.min(FS_MAX, textSize() + d));
        setPref("fs", size === FS_BASE ? 0 : size); W.editing = false; W.bigScroll = 0;
        applyTextSize(); relayout();
    }
    function drawBig() { if (W.bigCanvas && W.bigView && W.bigView.visible) { try { W.bigCanvas.hide(); W.bigCanvas.show(); } catch (e) {} } }
    // Lines laid out for the drawn view: wrapped words, each piece with its colour role, and per source line
    // the rows it took (for clicks in the tick list).
    // After Effects measures text at its default size whatever font it's given (it draws at the right size),
    // so measurements are scaled by the chosen size.
    function measureText(g, str, font) { var m = g.measureString(str, font), k = textSize() / FS_BASE; return [m[0] * k, m[1] * k]; }
    function layoutBig(g, width, font) {
        var check = pref("view") === "check", lines = note().text.split(/\r\n|\r|\n/), fps = (activeComp() || { frameRate: 25 }).frameRate;
        var rows = [], lh = measureText(g, "Ag", font)[1] + Math.max(2, Math.round(textSize() * 0.25)), space = measureText(g, " ", font)[0];
        var box = check ? measureText(g, "☐ ", font)[0] : 0;
        for (var li = 0; li < lines.length; li++) {
            var line = lines[li], c = check ? nbChecklist(line) : null, txt = c ? c.text : line, times = nbFindTimes(line, fps), done = !!(c && c.done);
            var words = txt.split(/ /), cur = [], curW = 0, first = true, indent = check ? box : 0;
            var isTime = {}; for (var t = 0; t < times.length; t++) isTime[times[t].text] = true;
            function flush() { rows.push({ line: li, first: first, check: c, pieces: cur, done: done }); cur = []; curW = 0; first = false; }
            for (var w = 0; w < words.length; w++) {
                var word = words[w], ww = measureText(g, word || " ", font)[0];
                if (cur.length && curW + space + ww > width - indent) flush();
                cur.push({ t: word, w: ww, time: !!isTime[word.replace(/[.,;:)]+$/, "")] }); curW += (cur.length > 1 ? space : 0) + ww;
            }
            flush();
        }
        return { rows: rows, lh: lh, space: space, box: box };
    }
    function paintBig() {
        var cv = W.bigCanvas, g = cv.graphics, sz = cv.size, th = TH();
        if (!sz || sz[0] <= 0) return;
        var night = themeName() !== "day", pad = 6, font = ScriptUI.newFont("dialog", "REGULAR", textSize());
        g.newPath(); g.rectPath(0, 0, sz[0], sz[1]); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, night ? [0.09, 0.09, 0.1] : [1, 1, 1]));
        var L = layoutBig(g, sz[0] - 2 * pad, font), total = L.rows.length * L.lh + 2 * pad;
        var maxScroll = Math.max(0, total - sz[1]);
        W.bigScroll = Math.max(0, Math.min(maxScroll, W.bigScroll || 0));
        try { W.bigSB.maxvalue = maxScroll; W.bigSB.value = W.bigScroll; W.bigSB.visible = maxScroll > 0; W.bigSB.stepdelta = L.lh; W.bigSB.jumpdelta = Math.max(L.lh, sz[1] - L.lh); } catch (e) {}
        var ink = g.newPen(g.PenType.SOLID_COLOR, th.tabText, 1), mute = g.newPen(g.PenType.SOLID_COLOR, th.mute, 1), link = g.newPen(g.PenType.SOLID_COLOR, th.tab, 1);
        W._bigRows = [];
        var empty = !note().text;
        if (empty) { g.drawString(pref("view") === "check" ? "Nothing to tick yet" : "Click to write", mute, pad, pad, font); }
        for (var r = 0; r < L.rows.length; r++) {
            var row = L.rows[r], y = pad + r * L.lh - W.bigScroll;
            W._bigRows.push({ y0: y, y1: y + L.lh, line: row.line });
            if (y + L.lh < 0 || y > sz[1]) continue;
            var x = pad;
            if (row.check && row.first) g.drawString(row.done ? "☑" : "☐", row.done ? mute : ink, x, y, font);
            if (row.check || pref("view") === "check") x += L.box;
            for (var k = 0; k < row.pieces.length; k++) {
                var pc = row.pieces[k], pen = row.done ? mute : (pc.time ? link : ink);
                g.drawString(pc.t, pen, x, y, font);
                if (row.done && pc.t) { var sy = y + L.lh * 0.5; g.newPath(); g.moveTo(x, sy); g.lineTo(x + pc.w, sy); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, th.mute, 1)); }
                x += pc.w + L.space;
            }
        }
    }
    function bigClick(ev) {
        if (pref("view") !== "check") {   // writing: open the edit box
            W.editing = true; applyTextSize(); relayout();
            try { W.noteInput.active = true; } catch (e) {}
            return;
        }
        var rows = W._bigRows || [], li = -1;
        for (var i = 0; i < rows.length; i++) if (ev.clientY >= rows[i].y0 && ev.clientY < rows[i].y1) { li = rows[i].line; break; }
        if (li < 0) return;
        var lines = note().text.split(/\r\n|\r|\n/), line = lines[li], c = nbChecklist(line), times = nbFindTimes(line, (activeComp() || { frameRate: 25 }).frameRate);
        if (c) { lines[li] = nbToggleLine(line); var n = note(); n.text = lines.join("\n"); touch(n, "tT"); save(); showNote(); }
        else if (times.length) jumpTo(times[0].s);
    }

    function wireSketch() {
        var cv = W.canvas;
        cv.onDraw = function () { try { drawCanvas(); } catch (e) {} };
        cv.addEventListener("mousedown", function (ev) {
            var fr = frameRect(), pt = toFrame(ev, fr), tool = pref("tool");
            // two-finger click (right button) with any tool: zoom out where you clicked
            if (ev.button === 2) { zoomAt(nextZoom(view().z, -1), ev.clientX, ev.clientY); return; }
            // ⊕ zoom tool: click to zoom in there; drag up or down to zoom smoothly around that spot
            if (tool === "zoom") { gesture = { kind: "zoom", sx: ev.clientX, sy: ev.clientY, z0: view().z, moved: false }; return; }
            // ✋ double-click: back to the whole frame
            if (tool === "pan" && ev.detail === 2) { zoomTo(1); return; }
            if (tool === "pan" || ev.altKey) {
                var v0 = view(); if (v0.cx === undefined) { v0.cx = 0.5; v0.cy = fr.asp / 2; }
                gesture = { kind: "pan", sx: ev.clientX, sy: ev.clientY, cx: v0.cx, cy: v0.cy };
                return;
            }
            var wpx = BRUSHES[W.brushDD.selection.index];
            if (tool === "pen" || tool === "line" || tool === "rect" || tool === "ellipse") {
                current = { id: uid("s"), k: tool, c: pref("pen").slice(0), w: wpx / fr.bw, sm: pref("sm"), tp: !!pref("taper"), p: tool === "pen" ? [pt[0], pt[1]] : [pt[0], pt[1], pt[0], pt[1]], _raw: pt };
            } else if (tool === "erase") {
                snapshot(); W._erased = false;
                if (eraseAt(pt[0], pt[1], fr)) { W._erased = true; redraw(); }
                gesture = { kind: "erase" };
            } else if (tool === "select") {
                var b = selBox(), hitHandle = b && Math.abs(pt[0] - (b[2] + 4 / fr.w)) < 7 / fr.w && Math.abs(pt[1] - (b[3] + 4 / fr.w)) < 7 / fr.w;
                if (hitHandle) { snapshot(); gesture = { kind: "scale", ox: b[0], oy: b[1], sx: b[2] - b[0], sy: b[3] - b[1], from: nbClone(note().strokes), x0: pt[0], y0: pt[1] }; return; }
                var st = strokeAt(pt[0], pt[1], fr);
                if (st) {
                    if (ev.shiftKey) { sel[st.id] = !sel[st.id]; redraw(); return; }
                    if (!sel[st.id]) { sel = {}; sel[st.id] = true; }
                    snapshot(); gesture = { kind: "move", x0: pt[0], y0: pt[1], from: nbClone(note().strokes) };
                } else {
                    if (!ev.shiftKey) sel = {};
                    gesture = { kind: "box", x0: pt[0], y0: pt[1], x1: pt[0], y1: pt[1] };
                }
                redraw(); updateSmoothLabel();
            }
        });
        cv.addEventListener("mousemove", function (ev) {
            var fr = frameRect(), pt = toFrame(ev, fr);
            if (gesture && gesture.kind === "zoom") {
                var dy = gesture.sy - ev.clientY;
                if (Math.abs(dy) > 3) gesture.moved = true;
                if (gesture.moved) zoomAt(gesture.z0 * Math.pow(2, dy / 120), gesture.sx, gesture.sy);
                return;
            }
            if (gesture && gesture.kind === "pan") {
                var v1 = view(); v1.cx = gesture.cx - (ev.clientX - gesture.sx) / fr.w; v1.cy = gesture.cy - (ev.clientY - gesture.sy) / fr.w;
                clampView(v1, fr.asp); redraw(); return;
            }
            if (pref("tool") === "erase") { W._hover = pt; if (gesture && gesture.kind === "erase") { if (eraseAt(pt[0], pt[1], fr)) W._erased = true; } redraw(); return; }
            if (current) {
                if (current.k === "pen") {
                    var p = current.p;
                    if (ev.shiftKey && p.length >= 2) {   // straight line while Shift is held
                        var c = nbConstrain("pen", p[0], p[1], pt[0], pt[1]); current.p = [p[0], p[1], c[0], c[1]]; current._shift = true;
                    } else {
                        var lx = p[p.length - 2], ly = p[p.length - 1], q = nbStabilize(lx, ly, pt[0], pt[1], current.sm);
                        if (Math.abs(q[0] - lx) + Math.abs(q[1] - ly) > 0.4 / fr.w) p.push(q[0], q[1]);
                    }
                    current._raw = pt;
                } else {
                    var e = ev.shiftKey ? nbConstrain(current.k, current.p[0], current.p[1], pt[0], pt[1]) : pt;
                    current.p[2] = e[0]; current.p[3] = e[1];
                }
                redraw(); return;
            }
            if (!gesture) return;
            if (gesture.kind === "box") { gesture.x1 = pt[0]; gesture.y1 = pt[1]; redraw(); }
            else if (gesture.kind === "move") { moveSel(gesture, pt[0] - gesture.x0, pt[1] - gesture.y0); redraw(); }
            else if (gesture.kind === "scale") {
                // relative to where the corner was grabbed, so the first move doesn't jump
                var k = Math.max(0.05, Math.max((pt[0] - gesture.ox) / Math.max(1e-6, gesture.x0 - gesture.ox), (pt[1] - gesture.oy) / Math.max(1e-6, gesture.y0 - gesture.oy)));
                scaleSel(gesture, k); redraw();
            }
        });
        cv.addEventListener("mouseup", endGesture);

        W.zoomIn.onClick = function () { zoomStep(1); };
        W.zoomOut.onClick = function () { zoomStep(-1); };
        W.zoomReset.onClick = function () { zoomTo(1); };
        updateZoomLabel();
        W.undoBtn.onClick = function () {
            var n = note(), h = hist[n.id]; if (!h || !h.u.length) return;
            h.r.push(nbClone(n.strokes)); n.strokes = h.u.pop(); sel = {}; changed();
        };
        W.redoBtn.onClick = function () {
            var n = note(), h = hist[n.id]; if (!h || !h.r.length) return;
            h.u.push(nbClone(n.strokes)); n.strokes = h.r.pop(); sel = {}; changed();
        };
        W.delSelBtn.onClick = function () {
            if (!selCount()) { alert("Select strokes first (the ⬚ tool)."); return; }
            snapshot(); var n = note(), keep = [];
            for (var i = 0; i < n.strokes.length; i++) if (!sel[n.strokes[i].id]) keep.push(n.strokes[i]);
            n.strokes = keep; sel = {}; changed();
        };
        W.allBtn.onClick = function () { var n = note(); sel = {}; for (var i = 0; i < n.strokes.length; i++) sel[n.strokes[i].id] = true; if (pref("tool") !== "select") setTool("select"); else { redraw(); updateSmoothLabel(); } };
        W.clearBtn.onClick = function () {
            if (!note().strokes.length) return;
            if (!confirm("Clear this note's sketch? (Undo brings it back.)")) return;
            snapshot(); note().strokes = []; sel = {}; changed();
        };
        W.brushDD.onChange = function () { if (W.brushDD.selection) setPref("brush", BRUSHES[W.brushDD.selection.index]); };
        W.eraseDD.onChange = function () { if (W.eraseDD.selection) setPref("erase", W.eraseDD.selection.index ? "whole" : "part"); };
        W.taperCb.onClick = function () {
            setPref("taper", W.taperCb.value);
            if (selCount()) { snapshot(); var n = note(); for (var i = 0; i < n.strokes.length; i++) if (sel[n.strokes[i].id]) n.strokes[i].tp = W.taperCb.value; changed(); }
        };
        W.joinCb.onClick = function () { setPref("join", W.joinCb.value); };
        W.smooth.onChanging = function () {
            var v = Math.round(W.smooth.value);
            data.prefs.sm = v;
            if (selCount()) {   // re-smooth the selection live
                var n = note();
                if (!W._smSnap) { snapshot(); W._smSnap = true; }
                for (var i = 0; i < n.strokes.length; i++) if (sel[n.strokes[i].id] && (!n.strokes[i].k || n.strokes[i].k === "pen")) n.strokes[i].sm = v;
                redraw();
            }
            updateSmoothLabel();
        };
        W.smooth.onChange = function () { W._smSnap = false; data.pT = NOW(); if (selCount()) changed(); else save(); };
        W.hex.addEventListener("enterKey", function () { var rgb = hexToRgb(W.hex.text); if (!rgb) { alert("Use a hex colour like #A57BFF."); return; } setPen(rgb); });
        W.matchCb.onClick = function () { setPref("match", W.matchCb.value); save(); redraw(); };
        W.safeCb.onClick = function () { setPref("safe", W.safeCb.value); save(); redraw(); };
        W.traceCb.onClick = function () { setPref("showTrace", W.traceCb.value); save(); redraw(); };
        W.traceBtn.onClick = traceFrame;
        W.optBtn.onClick = function () { optsOpen = !optsOpen; W.opts.visible = optsOpen; W.opts.maximumSize = optsOpen ? [10000, 10000] : [0, 0]; W.opts.preferredSize = optsOpen ? [-1, -1] : [0, 0]; W.optBtn.text = optsOpen ? "Options ▴" : "Options ▾"; applySizes(true); };
        function sendPref(k, v) { var s = pref("send"); s[k] = v; data.pT = NOW(); markDirty(); }
        W.layersDD.onChange = function () { if (W.layersDD.selection) sendPref("layers", ["one", "stroke", "colour"][W.layersDD.selection.index]); };
        W.targetDD.onChange = function () { if (W.targetDD.selection) sendPref("target", W.targetDD.selection.index ? "mask" : "shape"); };
        W.placeDD.onChange = function () { if (W.placeDD.selection) sendPref("place", W.placeDD.selection.index ? "layer" : "centre"); };
        W.animCb.onClick = function () { sendPref("animate", W.animCb.value); };
        W.selOnlyCb.onClick = function () { sendPref("selOnly", W.selOnlyCb.value); };
        W.durField.onChange = function () { var v = parseFloat(W.durField.text); if (!(v > 0)) { v = 1.5; W.durField.text = "1.5"; } sendPref("dur", v); };
        W.sendBtn.onClick = function () { save(); sendToComp(); };
    }
    function endGesture() {
        if (gesture && gesture.kind === "pan") { gesture = null; return; }
        if (gesture && gesture.kind === "zoom") { var gz = gesture; gesture = null; if (!gz.moved) zoomAt(nextZoom(view().z, 1), gz.sx, gz.sy); return; }
        if (current) {
            var st = current; current = null;
            if (st.k === "pen" && !st._shift && st._raw) nbCatchUp(st.p, st._raw[0], st._raw[1], st.sm);
            delete st._raw; delete st._shift;
            var ok = st.k === "pen" ? st.p.length >= 2 : (Math.abs(st.p[2] - st.p[0]) + Math.abs(st.p[3] - st.p[1]) > 0.002);
            if (ok) {
                snapshot();
                // Join ends: within ~8 px of another stroke's start or end, this one snaps on (and joins it into one
                // path when it's the same colour, width and taper)
                if (pref("join") !== false && W.canvas) {
                    var jr = nbJoinEnds(note().strokes, st, 8 / Math.max(1, frameRect().w));
                    if (jr.stroke) note().strokes.push(jr.stroke);
                } else note().strokes.push(st);
                changed();
            } else redraw();
            return;
        }
        if (!gesture) return;
        var g = gesture; gesture = null;
        if (g.kind === "erase") { if (W._erased) changed(); else { var h = hist[note().id]; if (h) h.u.pop(); } return; }
        if (g.kind === "box") {
            var x0 = Math.min(g.x0, g.x1), x1 = Math.max(g.x0, g.x1), y0 = Math.min(g.y0, g.y1), y1 = Math.max(g.y0, g.y1), list = note().strokes;
            for (var i = 0; i < list.length; i++) { var b = nbBBox(polyOf(list[i])); if (b[2] >= x0 && b[0] <= x1 && b[3] >= y0 && b[1] <= y1) sel[list[i].id] = true; }
            redraw(); updateSmoothLabel();
            return;
        }
        changed();
    }
    function moveSel(g, dx, dy) {
        var n = note();
        for (var i = 0; i < n.strokes.length; i++) {
            if (!sel[n.strokes[i].id]) continue;
            var p0 = g.from[i].p, p = [];
            for (var j = 0; j + 1 < p0.length; j += 2) p.push(p0[j] + dx, p0[j + 1] + dy);
            n.strokes[i].p = p;
        }
    }
    function scaleSel(g, k) {
        var n = note();
        for (var i = 0; i < n.strokes.length; i++) {
            if (!sel[n.strokes[i].id]) continue;
            var p0 = g.from[i].p, p = [];
            for (var j = 0; j + 1 < p0.length; j += 2) p.push(g.ox + (p0[j] - g.ox) * k, g.oy + (p0[j + 1] - g.oy) * k);
            n.strokes[i].p = p; n.strokes[i].w = g.from[i].w * k;
        }
    }
    function setPen(rgb) {
        setPref("pen", rgb.slice(0));
        if (W.hex) W.hex.text = rgbToHex(rgb);
        for (var i = 0; i < (W.swatches || []).length; i++) { W.swatches[i].hide(); W.swatches[i].show(); }
        if (selCount()) { snapshot(); var n = note(); for (var j = 0; j < n.strokes.length; j++) if (sel[n.strokes[j].id]) n.strokes[j].c = rgb.slice(0); changed(); }
    }
    // "40 · 23 pts": the smoothness, and how many points the comp shape will have.
    function updateSmoothLabel() {
        if (!W.smoothVal) return;
        var n = note(), pts = 0, any = selCount() > 0;
        for (var i = 0; i < n.strokes.length; i++) {
            if (any && !sel[n.strokes[i].id]) continue;
            pts += nbPath(n.strokes[i]).v.length;
        }
        W.smoothVal.text = Math.round(pref("sm")) + " · " + pts + " pts";
        W.smooth.value = pref("sm");
    }

    // ── Trace: the comp's current frame behind the sketch
    function traceFrame() {
        var c = activeComp(); if (!c) { alert("Open a composition first."); return; }
        var n = note(), f = File(dataFolder.fsName + "/trace_" + n.id + ".png");
        try {
            if (!dataFolder.exists) dataFolder.create();
            if (f.exists) f.remove();
            c.saveFrameToPng(c.time, f);
            var waited = 0;
            while ((!File(f.fsName).exists || File(f.fsName).length < 100) && waited < 8000) { $.sleep(100); waited += 100; }
            if (!File(f.fsName).exists) { alert("After Effects didn't save the frame. Try again, or check that the comp has something to show."); return; }
            $.sleep(150);
            delete traceImg[f.fsName];
            n.trace = { file: f.fsName, comp: c.name, t: c.time };
            if (pref("match") !== true) { setPref("match", true); if (W.matchCb) W.matchCb.value = true; }
            touch(n, "mT"); save(); redraw();
        } catch (e) { alert("Couldn't trace the frame: " + e.toString()); }
    }

    // ════════════════════════════════════════════════════════════════
    //  Sketch → Comp
    // ════════════════════════════════════════════════════════════════
    function m2Mul(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
    function m2Inv(m) { var d = m[0] * m[3] - m[1] * m[2]; if (Math.abs(d) < 1e-12) return null; var a = m[3] / d, b = -m[1] / d, c = -m[2] / d, e = m[0] / d; return [a, b, c, e, -(a * m[4] + c * m[5]), -(b * m[4] + e * m[5])]; }
    function m2Apply(m, p) { return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; }
    function m2Lin(m, v) { return [m[0] * v[0] + m[2] * v[1], m[1] * v[0] + m[3] * v[1]]; }
    function layerMatrix(L, t) {   // layer space → comp space (2D)
        var tr = L.property("ADBE Transform Group"), P;
        try { P = tr.property("ADBE Position").dimensionsSeparated ? [tr.property("ADBE Position_0").valueAtTime(t, false), tr.property("ADBE Position_1").valueAtTime(t, false)] : tr.property("ADBE Position").valueAtTime(t, false); }
        catch (e) { P = tr.property("ADBE Position").valueAtTime(t, false); }
        var A = tr.property("ADBE Anchor Point").valueAtTime(t, false), S = tr.property("ADBE Scale").valueAtTime(t, false);
        var R = (L.threeDLayer ? tr.property("ADBE Rotate Z") : tr.property("ADBE Rotate Z")).valueAtTime(t, false) * Math.PI / 180;
        var c = Math.cos(R), s = Math.sin(R), sx = S[0] / 100, sy = S[1] / 100;
        var m = [c * sx, s * sx, -s * sy, c * sy, 0, 0];
        m[4] = P[0] - (m[0] * A[0] + m[2] * A[1]); m[5] = P[1] - (m[1] * A[0] + m[3] * A[1]);
        if (L.parent) m = m2Mul(layerMatrix(L.parent, t), m);
        return m;
    }
    // The sketch as paths in comp pixels, with the stroke each came from.
    function compPaths(comp, strokes, asp) {
        var out = [], cw = comp.width, offY = (comp.height - asp * cw) / 2;
        for (var i = 0; i < strokes.length; i++) {
            var st = strokes[i], path = nbPath(st);
            if (!path.v.length) continue;
            var v = [], ii = [], oo = [];
            for (var j = 0; j < path.v.length; j++) { v.push([path.v[j][0] * cw, path.v[j][1] * cw + offY]); ii.push([path.i[j][0] * cw, path.i[j][1] * cw]); oo.push([path.o[j][0] * cw, path.o[j][1] * cw]); }
            if (v.length === 1) { v.push([v[0][0] + 0.01, v[0][1]]); ii.push([0, 0]); oo.push([0, 0]); }   // a dot
            out.push({ st: st, v: v, i: ii, o: oo, closed: !!path.closed, len: nbStrokeLen(path) * cw });
        }
        return out;
    }
    // After Effects invalidates property objects when a sibling is added, so everything is looked up afresh by index.
    function addStroke(contents, P, k) {
        var st = P.st;
        var gi = contents.addProperty("ADBE Vector Group").propertyIndex;
        function G() { return contents.property(gi); }
        function I() { return G().property("ADBE Vectors Group"); }
        G().name = (st.k && st.k !== "pen" ? { line: "Line", rect: "Rectangle", ellipse: "Ellipse" }[st.k] : "Stroke") + " " + k;
        var shape = new Shape(); shape.vertices = P.v; shape.inTangents = P.i; shape.outTangents = P.o; shape.closed = P.closed;
        I().addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(shape);
        var ti = P.anim ? I().addProperty("ADBE Vector Filter - Trim").propertyIndex : 0;
        var si = I().addProperty("ADBE Vector Graphic - Stroke").propertyIndex;
        var s = I().property(si);
        var trim = ti ? I().property(ti) : null;
        s.property("ADBE Vector Stroke Color").setValue(st.c);
        s.property("ADBE Vector Stroke Width").setValue(Math.max(0.5, st.w * P.cw));
        try { s.property("ADBE Vector Stroke Line Cap").setValue(2); s.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {}
        if (st.tp) {
            try {
                var tg = s.property("ADBE Vector Stroke Taper");
                tg.property("ADBE Vector Taper Start Length").setValue(25); tg.property("ADBE Vector Taper End Length").setValue(25);
                try { tg.property("ADBE Vector Taper Start Width").setValue(15); tg.property("ADBE Vector Taper End Width").setValue(15); } catch (e3) {}
            } catch (e2) {}
        }
        if (ti) {
            var end = I().property(ti).property("ADBE Vector Trim End");
            end.setValueAtTime(P.t0, 0); end.setValueAtTime(P.t1, 100);
        }
        return G();
    }
    function sendToComp() {
        var comp = activeComp();
        if (!comp) { alert("Open a composition first."); return; }
        var n = note(), opt = pref("send"), all = n.strokes, strokes = [];
        if (opt.selOnly !== false && selCount()) { for (var i = 0; i < all.length; i++) if (sel[all[i].id]) strokes.push(all[i]); }
        else strokes = all.slice(0);
        if (!strokes.length) { alert("Nothing to send — draw something first."); return; }
        var asp = pref("match") ? comp.height / comp.width : (n.asp || frameAspect(n));
        var paths = compPaths(comp, strokes, asp);
        var target = null, selL = comp.selectedLayers;
        if (opt.target === "mask" || opt.place === "layer") {
            if (!selL.length) { alert("Select a layer first (for masks, or to place the sketch at it)."); return; }
            target = selL[0];
        }
        // where the sketch's centre goes
        var shift = [0, 0];
        if (opt.place === "layer" && target) {
            var A = target.property("ADBE Transform Group").property("ADBE Anchor Point").valueAtTime(comp.time, false);
            var at = m2Apply(layerMatrix(target, comp.time), A);
            shift = [at[0] - comp.width / 2, at[1] - comp.height / 2];
        }
        for (var q = 0; q < paths.length; q++) for (var j = 0; j < paths[q].v.length; j++) { paths[q].v[j][0] += shift[0]; paths[q].v[j][1] += shift[1]; }
        // timing for "animate on": strokes play one after another, each for its share of the length
        var total = 0; for (q = 0; q < paths.length; q++) total += Math.max(1, paths[q].len);
        var t = comp.time, dur = Math.max(1 / comp.frameRate, opt.dur || 1.5);
        for (q = 0; q < paths.length; q++) {
            var share = Math.max(1, paths[q].len) / total * dur;
            paths[q].anim = !!opt.animate && opt.target !== "mask"; paths[q].t0 = t; paths[q].t1 = t + share; paths[q].cw = comp.width; t += share;
        }
        app.beginUndoGroup("Notaeble · Sketch to comp");
        var made = 0;
        try {
            if (opt.target === "mask") {
                var inv = m2Inv(layerMatrix(target, comp.time));
                if (!inv) { alert("That layer is scaled to nothing, so it can't take masks."); return; }
                var parade = target.property("ADBE Mask Parade");
                for (q = 0; q < paths.length; q++) {
                    var P = paths[q], mv = [], mi = [], mo = [];
                    for (j = 0; j < P.v.length; j++) { mv.push(m2Apply(inv, P.v[j])); mi.push(m2Lin(inv, P.i[j])); mo.push(m2Lin(inv, P.o[j])); }
                    var mi2 = parade.addProperty("ADBE Mask Atom").propertyIndex;
                    parade = target.property("ADBE Mask Parade");
                    var mask = parade.property(mi2);
                    mask.name = "Sketch " + (q + 1);
                    var sh = new Shape(); sh.vertices = mv; sh.inTangents = mi; sh.outTangents = mo; sh.closed = P.closed;
                    mask.property("ADBE Mask Shape").setValue(sh);
                    try { mask.maskMode = MaskMode.NONE; } catch (e1) {}
                    try { mask.color = P.st.c; } catch (e2) {}
                    made++;
                }
            } else {
                var groups = [], key, byKey = {};
                for (q = 0; q < paths.length; q++) {
                    if (opt.layers === "stroke") key = "s" + q;
                    else if (opt.layers === "colour") key = rgbToHex(paths[q].st.c);
                    else key = "all";
                    if (!byKey[key]) { byKey[key] = []; groups.push(key); }
                    byKey[key].push(paths[q]);
                }
                for (var gi = 0; gi < groups.length; gi++) {
                    var layer = comp.layers.addShape();
                    var nm = "Sketch · " + n.name;
                    if (opt.layers === "stroke") nm += " · " + (gi + 1); else if (opt.layers === "colour") nm += " · " + groups[gi];
                    layer.name = nm;
                    // shape layers start at the comp centre with their anchor at 0, so paths are relative to it
                    var root = layer.property("ADBE Root Vectors Group"), list = byKey[groups[gi]];
                    for (q = 0; q < list.length; q++) {
                        var R = list[q], rel = { st: R.st, v: [], i: R.i, o: R.o, closed: R.closed, anim: R.anim, t0: R.t0, t1: R.t1, cw: R.cw };
                        for (j = 0; j < R.v.length; j++) rel.v.push([R.v[j][0] - comp.width / 2, R.v[j][1] - comp.height / 2]);
                        addStroke(root, rel, q + 1);
                    }
                    made++;
                }
            }
        } catch (e) { alert("Couldn't send the sketch: " + e.toString()); }
        finally { app.endUndoGroup(); }
        return made;
    }

    // ════════════════════════════════════════════════════════════════
    //  Export / import
    // ════════════════════════════════════════════════════════════════
    function exportNotes() {
        save();
        var f = File.saveDialog("Export Notaeble notes", IS_WIN ? "Notaeble notes:*.notaeble" : undefined);
        if (!f) return;
        if (!/\.notaeble$/i.test(f.name)) f = File(f.fsName + ".notaeble");
        var out = { format: "notaeble", v: 3, exported: new Date().toString(), notes: nbClone(data.notes) };
        for (var i = 0; i < out.notes.length; i++) delete out.notes[i].trace;
        try { f.encoding = "UTF-8"; f.open("w"); f.write(nbSource(out)); f.close(); alert("Exported " + out.notes.length + " note" + (out.notes.length === 1 ? "" : "s") + " to\n" + f.fsName); }
        catch (e) { alert("Couldn't write the file: " + e.toString()); }
    }
    function importNotes() {
        var f = File.openDialog("Import Notaeble notes", IS_WIN ? "Notaeble notes:*.notaeble;All files:*.*" : undefined);
        if (!f) return;
        var d = parseData(readFile(f));
        if (d && d.v !== 3) d = nbMigrate(d, NOW());   // a Notable 2 notes.dat works too
        if (!d || !d.notes || !d.notes.length) { alert("That file doesn't hold Notaeble notes."); return; }
        var names = {}, t = NOW(), added = 0;
        for (var i = 0; i < data.notes.length; i++) names[data.notes[i].name] = true;
        for (i = 0; i < d.notes.length; i++) {
            var n = nbClone(d.notes[i]);
            n.id = uid("n"); n.tT = n.sT = n.mT = n.cT = t; n.trace = null;
            for (var j = 0; j < (n.strokes || []).length; j++) n.strokes[j].id = uid("s");
            if (names[n.name]) n.name += " (imported)";
            names[n.name] = true;
            data.notes.push(n); added++;
        }
        data = normalise(data);
        save(); refreshPicker(); showNote();
        alert("Imported " + added + " note" + (added === 1 ? "" : "s") + ".");
    }

    // ════════════════════════════════════════════════════════════════
    //  Keeping the three panels in step: watch the notes file
    // ════════════════════════════════════════════════════════════════
    var pollName = "__nbPoll_" + NB_MODE;
    $.global[pollName] = function () {

        try {
            if (current || gesture || drag) return;
            if (!diskChanged()) { if (dirty && NOW() - lastSave > 1000) save(); return; }   // edits never wait for the next keystroke
            var disk = loadDisk(); if (!disk) return;
            flushText();
            var before = note().id, beforeText = note().text, beforeLen = note().strokes.length, beforeCount = data.notes.length;
            data = normalise(nbMerge(data, disk));
            if (dirty) writeDisk(data);
            var n = note();
            if (n.id !== before || data.notes.length !== beforeCount) { refreshPicker(); showNote(); }
            else {
                if (W.noteInput && n.text !== beforeText && !W.noteInput.active) { W.noteInput.text = n.text; fillChecklist(); }
                if (W.canvas) redraw();
            }
        } catch (e) {}
    };
    try {
        if ($.global[pollName + "_task"]) app.cancelTask($.global[pollName + "_task"]);
        $.global[pollName + "_task"] = app.scheduleTask("try{$.global." + pollName + "();}catch(e){}", 900, true);
    } catch (e) {}
    $.global["__nbFlush_" + NB_MODE] = function () { if (dirty) save(); };

    // ════════════════════════════════════════════════════════════════
    //  Helpers
    // ════════════════════════════════════════════════════════════════
    function sameColor(a, b) { return a && b && Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01 && Math.abs(a[2] - b[2]) < 0.01; }
    function rgbToHex(rgb) {
        function h(c) { var s = Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).toUpperCase(); return s.length === 1 ? "0" + s : s; }
        return "#" + h(rgb[0]) + h(rgb[1]) + h(rgb[2]);
    }
    function hexToRgb(hex) {
        var m = /^\s*#?([0-9a-fA-F]{6})\s*$/.exec(hex);
        if (!m) return null;
        var n = parseInt(m[1], 16);
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }

    // Test harness hook (only while Baerista's test script runs).
    if (typeof $.global.__dpTestHook === "function") {
        try {
            $.global.__dpTestHook("notaeble_api", {
                data: function () { return data; }, note: note, ui: ui, built: function () { return built; }, W: function () { return W; },
                rebuild: rebuild, onResize: onResize, setTool: setTool, sendToComp: sendToComp, save: save, load: load, poll: $.global[pollName],
                frameRect: frameRect, setPref: setPref, setUI: setUI, select: function (ids) { sel = {}; for (var i = 0; i < ids.length; i++) sel[ids[i]] = true; },
                tidied: tidied, refreshPicker: refreshPicker, selIds: function () { var o = []; for (var k in sel) if (sel.hasOwnProperty(k) && sel[k]) o.push(k); return o; }, gesture: function () { return gesture; }, mode: NB_MODE, endGesture: endGesture, eraseAt: eraseAt, traceFrame: traceFrame,
                setCurrent: function (st) { current = st; }, fillChecklist: fillChecklist, postNote: postNote, win: win, showNote: showNote, exportNotes: exportNotes
            });
        } catch (eH) {}
    }

    // ════════════════════════════════════════════════════════════════
    //  Start
    // ════════════════════════════════════════════════════════════════
    win.onClose = function () { try { flushText(); save(); } catch (e) {} return true; };   // never let a failed save keep the window open
    if (win instanceof Window) { win.preferredSize = [380, 640]; win.layout.layout(true); win.center(); win.show(); shown = true; }
    else { win.layout.layout(true); win.layout.resize(); }
    rebuild();
    if (docked) { try { win.layout.resize(); onResize(false); } catch (eD) {} }
    // Opened as a floating window because After Effects hasn't listed the panel in its Window menu yet (it reads
    // ScriptUI Panels only when it starts): say so where it's seen, so nobody thinks it can't dock.
    if (win instanceof Window) {
        try { var me = File($.fileName); if (me.exists && /ScriptUI Panels/i.test(me.parent.fsName) && !app.findMenuCommandId(me.name)) win.text = TOOL + " — restart After Effects once to dock it"; } catch (eT) {}
    }
    if (tidied.length && tidied[0] === "moved") alert("Notable is now Notaeble.\nReopen it from Window › Notaeble.jsx (restart After Effects if it isn't listed yet). Your notes and sketches came along.");
})(this);
