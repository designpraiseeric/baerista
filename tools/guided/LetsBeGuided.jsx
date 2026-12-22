// Let's Be Guided by DesignPraise
// Required Notice: Copyright (c) 2026 DivinePraise Eric, trading as DesignPraise (https://designpraiseeric.pages.dev)
// Licensed under the PolyForm Shield License 1.0.0: https://polyformproject.org/licenses/shield/1.0.0
// Names and logos: https://designpraiseeric.pages.dev/license/

// LetsBeGuided.jsx
// After Effects ScriptUI panel: export a comp's guides and bring them into any other comp.
// Author: DesignPraise (@designpraiseeric) 🫶🏾
//
// 2.0 — what changed and why
//  * Orientation bug: AE 26.5+ reports guide orientation as GuideOrientationType constants whose
//    integers differ from the old 0 = horizontal / 1 = vertical. 1.x compared and added guides with
//    raw 0/1, so on new builds guides came back with the wrong (or mixed) orientation. Orientation is
//    now read and written through the constants when they exist, and every added guide is read back
//    and re-added another way if it landed wrong.
//  * Percentage and pinned guides (AE 26.5+) are read correctly instead of being treated as pixels.
//  * Placement modes: Match through nesting (a point in the source comp lands on the same visual
//    point in a precomp or parent at the playhead, any depth), Scale to fit, Same pixels, or Auto.
//  * Guide files are named after their comp, so you don't import a stale "guide1" by mistake.
//  * Works in unsaved projects (files go to Documents/Let's Be Guided).

(function(thisObj) {
    var scriptName = "Let's Be Guided";
    var VERSION = "2.0.3";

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


    // Older ExtendScript builds have no JSON object; guide files are plain data.
    var J = (typeof JSON !== "undefined") ? JSON : {
        stringify: function (v) { return v.toSource(); },
        parse: function (s) { return eval("(" + s + ")"); }
    };

    // ─── GUIDE API, ACROSS VERSIONS ──────────────────────────────────────
    var HAS_ORIENT_ENUM = (typeof GuideOrientationType !== "undefined");
    var HAS_POS_ENUM    = (typeof GuidePositionType !== "undefined");
    var HAS_OPTIONS     = (typeof GuideOptions !== "undefined");
    // A pinned guide's position is measured from the bottom (H) or right (V) edge (checked on AE 27.0).
    var PINNED_FROM_FAR_EDGE = true;

    function readGuide(comp, i) {
        var g = null;
        try { if (typeof comp.getGuideAsObject === "function") g = comp.getGuideAsObject(i); } catch (e) {}
        return g || comp.guides[i];
    }

    function guideIsH(g) {
        var o = g.orientationType;
        if (HAS_ORIENT_ENUM) {
            if (o === GuideOrientationType.HORIZONTAL) return true;
            if (o === GuideOrientationType.VERTICAL) return false;
        }
        return o === 0;                         // pre-26.5: 0 horizontal, 1 vertical
    }

    function guideIsPct(g) {
        return HAS_POS_ENUM && g.positionType === GuidePositionType.PERCENTAGE;
    }

    // Absolute pixel coordinate of a guide, measured from the comp's top (H) or left (V) edge.
    function guidePx(comp, g) {
        var isH = guideIsH(g), dim = isH ? comp.height : comp.width;
        var px = guideIsPct(g) ? g.position / 100 * dim : g.position;
        if (g.pinned === true && PINNED_FROM_FAR_EDGE) px = dim - px;
        return px;
    }

    // Add one guide and make sure it came out the right way round. Tries, in order:
    // GuideOptions (26.5+), addGuide(constant, pos), addGuide(0/1, pos).
    function addGuideSafe(comp, isH, value, opt) {
        opt = opt || {};
        var attempts = [];
        if (HAS_OPTIONS) attempts.push(function () {
            var o = new GuideOptions();
            o.orientationType = isH ? GuideOrientationType.HORIZONTAL : GuideOrientationType.VERTICAL;
            o.position = value;
            if (HAS_POS_ENUM) o.positionType = opt.pct ? GuidePositionType.PERCENTAGE : GuidePositionType.PIXEL;
            if (opt.pinned) o.pinned = true;
            if (opt.color) o.color = opt.color;
            comp.addGuide(o);
        });
        if (HAS_ORIENT_ENUM) attempts.push(function () {
            comp.addGuide(isH ? GuideOrientationType.HORIZONTAL : GuideOrientationType.VERTICAL, value);
        });
        attempts.push(function () { comp.addGuide(isH ? 0 : 1, value); });

        for (var k = 0; k < attempts.length; k++) {
            var before = comp.guides.length;
            try { attempts[k](); } catch (e) { continue; }
            if (comp.guides.length <= before) continue;
            var idx = comp.guides.length - 1;
            if (guideIsH(readGuide(comp, idx)) === isH) return true;
            comp.removeGuide(idx);                // wrong way round: undo and try the next way
        }
        return false;
    }

    function removeAllGuidesFromComp(comp) {
        for (var i = comp.guides.length - 1; i >= 0; i--) comp.removeGuide(i);
    }

    // ─── 2D AFFINE MATH (layer space -> comp space) ──────────────────────
    // m = [a, b, c, d, e, f] maps (x, y) to (a*x + c*y + e, b*x + d*y + f).
    function mMul(m, n) {
        return [m[0]*n[0] + m[2]*n[1],        m[1]*n[0] + m[3]*n[1],
                m[0]*n[2] + m[2]*n[3],        m[1]*n[2] + m[3]*n[3],
                m[0]*n[4] + m[2]*n[5] + m[4], m[1]*n[4] + m[3]*n[5] + m[5]];
    }
    function mInv(m) {
        var det = m[0]*m[3] - m[1]*m[2];
        if (Math.abs(det) < 1e-12) return null;   // a layer scaled to 0 can't be undone
        return [ m[3]/det, -m[1]/det, -m[2]/det, m[0]/det,
                (m[2]*m[5] - m[3]*m[4]) / det, (m[1]*m[4] - m[0]*m[5]) / det];
    }
    function mPt(m, x, y) { return [m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]]; }
    function mVec(m, x, y) { return [m[0]*x + m[2]*y, m[1]*x + m[3]*y]; }

    function val(prop, t) { return prop.valueAtTime(t, false); }

    // Matrix of a layer (and its parents) at comp time t. Collects warnings for things guides can't follow.
    function layerMatrix(layer, t, warn) {
        var tr = layer.transform;
        var a = val(tr.anchorPoint, t), s = val(tr.scale, t), p, rot;
        if (tr.position.dimensionsSeparated) {
            p = [val(tr.property("ADBE Position_0"), t), val(tr.property("ADBE Position_1"), t)];
        } else {
            p = val(tr.position, t);
        }
        if (layer.threeDLayer) {
            rot = val(tr.zRotation, t);
            var ori = val(tr.orientation, t);
            if (val(tr.xRotation, t) || val(tr.yRotation, t) || ori[0] || ori[1])
                warn.push("\"" + layer.name + "\" is tilted in 3D; tilt and perspective are ignored.");
            else if (p.length > 2 && p[2]) warn.push("\"" + layer.name + "\" has Z depth; a camera's perspective is ignored.");
        } else {
            rot = val(tr.rotation, t);
        }
        var r = rot * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
        var sx = s[0] / 100, sy = s[1] / 100;
        // T(p) · R(rot) · S(scale) · T(-anchor)
        var m = [cs*sx, sn*sx, -sn*sy, cs*sy, 0, 0];
        var off = mVec(m, -a[0], -a[1]);
        m[4] = off[0] + p[0]; m[5] = off[1] + p[1];
        if (layer.parent) m = mMul(layerMatrix(layer.parent, t, warn), m);
        return m;
    }

    // Layers leading from comp `outer` down to comp `inner`, selected layers tried first. null if unrelated.
    function findPath(outer, inner, depth) {
        if (depth > 12) return null;
        var order = [], i, seen = {};
        for (i = 0; i < outer.selectedLayers.length; i++) { order.push(outer.selectedLayers[i]); seen[outer.selectedLayers[i].index] = true; }
        for (i = 1; i <= outer.numLayers; i++) if (!seen[i]) order.push(outer.layer(i));
        for (i = 0; i < order.length; i++) {
            var L = order[i];
            if (!L.source || !(L.source instanceof CompItem)) continue;
            if (L.source === inner) return [L];
            var sub = findPath(L.source, inner, depth + 1);
            if (sub) return [L].concat(sub);
        }
        return null;
    }

    // Matrix mapping inner-comp pixels to outer-comp pixels along a path, at the outer comp's playhead.
    function pathMatrix(outer, path, warn) {
        var m = [1, 0, 0, 1, 0, 0], t = outer.time;
        for (var i = 0; i < path.length; i++) {
            var L = path[i];
            m = mMul(m, layerMatrix(L, t, warn));
            t = (typeof L.sourceTime === "function") ? L.sourceTime(t) : (t - L.startTime) * 100 / L.stretch;
        }
        return m;
    }

    function pathLabel(outer, path) {
        var s = outer.name;
        for (var i = 0; i < path.length; i++) s += " › " + path[i].name;
        return s;
    }

    // ─── UI ──────────────────────────────────────────────────────────────
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", scriptName, undefined, {resizeable: true});
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 8;
    win.margins = 16;

    var tipGroup = win.add("panel", undefined, "💡 Tip");
    tipGroup.orientation = "column";
    tipGroup.alignChildren = ["fill", "top"];
    tipGroup.margins = 12;
    tipGroup.add("statictext", undefined, "Match through nesting puts a guide point on the same spot in a precomp as in the comp it sits in, at the playhead. Moved the playhead or the layer? Hit Re-sync.", {multiline: true});

    var mainGrp = win.add("group");
    mainGrp.orientation = "column";
    mainGrp.alignChildren = ["fill", "top"];
    mainGrp.spacing = 10;

    var dropGrp = mainGrp.add("group");
    dropGrp.orientation = "row";
    dropGrp.alignChildren = ["fill", "center"];
    var guideDropdown = dropGrp.add("dropdownlist", undefined, []);
    guideDropdown.preferredSize.width = 180;
    var btnRefresh = dropGrp.add("button", undefined, "↻");
    btnRefresh.preferredSize.width = 30;
    btnRefresh.helpTip = "Refresh guide list";

    var modeGrp = mainGrp.add("group");
    modeGrp.orientation = "row";
    modeGrp.alignChildren = ["left", "center"];
    modeGrp.add("statictext", undefined, "Placement:");
    var MODES = ["auto", "match", "fit", "exact"];
    var modeDropdown = modeGrp.add("dropdownlist", undefined,
        ["Auto", "Match through nesting", "Scale to fit", "Same pixels"]);
    modeDropdown.selection = 0;
    modeDropdown.helpTip = "Auto: match through nesting when the comps are nested, otherwise scale to fit.";

    var btnGrp1 = mainGrp.add("group");
    btnGrp1.orientation = "row";
    btnGrp1.alignChildren = ["fill", "top"];
    var btnImport = btnGrp1.add("button", undefined, "Import Selected");
    var btnExport = btnGrp1.add("button", undefined, "Export Guides");
    btnImport.preferredSize.width = btnExport.preferredSize.width = 105;

    var btnGrp2 = mainGrp.add("group");
    btnGrp2.orientation = "row";
    btnGrp2.alignChildren = ["fill", "top"];
    var btnRename = btnGrp2.add("button", undefined, "Rename Selected");
    var btnClearFiles = btnGrp2.add("button", undefined, "Clear Guide Files");
    btnRename.preferredSize.width = btnClearFiles.preferredSize.width = 105;

    var btnGrp3 = mainGrp.add("group");
    btnGrp3.orientation = "row";
    btnGrp3.alignChildren = ["fill", "top"];
    var btnResync = btnGrp3.add("button", undefined, "Re-sync");
    btnResync.helpTip = "Replace this comp's guides with the last import, recalculated at the current playhead.";
    var btnClearCompGuides = btnGrp3.add("button", undefined, "Clear Comp Guides");
    btnResync.preferredSize.width = btnClearCompGuides.preferredSize.width = 105;

    var btnBatch = mainGrp.add("button", undefined, "Import to Selected Comps…");
    btnBatch.helpTip = "Select comps in the Project panel, then apply the chosen guide file to all of them.";

    // Make: generators and guides from layers
    var makePnl = win.add("panel", undefined, "Make");
    makePnl.orientation = "column";
    makePnl.alignChildren = ["fill", "top"];
    makePnl.margins = 12;
    var makeRow = makePnl.add("group");
    makeRow.alignChildren = ["fill", "center"];
    var GEN = ["Center cross", "Rule of thirds", "Golden ratio", "Safe zones (90% / 80%)",
               "Column grid…", "9:16 frame", "4:5 frame", "1:1 frame", "16:9 frame", "2.39:1 frame",
               "Selected layers' edges", "Selected layers' centres"];
    var genDropdown = makeRow.add("dropdownlist", undefined, GEN);
    genDropdown.selection = 0;
    genDropdown.preferredSize.width = 170;
    var btnMake = makeRow.add("button", undefined, "Add");
    btnMake.preferredSize.width = 45;

    // Tidy
    var tidyPnl = win.add("panel", undefined, "Tidy");
    tidyPnl.orientation = "column";
    tidyPnl.alignChildren = ["fill", "top"];
    tidyPnl.margins = 12;
    var tidyRow = tidyPnl.add("group");
    tidyRow.alignChildren = ["fill", "center"];
    var TIDY = ["Remove duplicates", "Round to whole pixels", "Mirror left ↔ right", "Mirror top ↔ bottom",
                "Nudge all…", "Bake to guide layer"];
    var tidyDropdown = tidyRow.add("dropdownlist", undefined, TIDY);
    tidyDropdown.selection = 0;
    tidyDropdown.preferredSize.width = 170;
    var btnTidy = tidyRow.add("button", undefined, "Apply");
    btnTidy.preferredSize.width = 45;

    var statusText = win.add("statictext", undefined, "Ready.", {multiline: true});
    statusText.alignment = ["fill", "top"];
    statusText.preferredSize.height = 34;
    function setStatus(msg) { statusText.text = msg; }

    // ─── FILES ───────────────────────────────────────────────────────────
    var currentFiles = [];
    var last = null;   // { file, mode } of the last import, for Re-sync

    function getGuideFolder() {
        if (app.project && app.project.file) return app.project.file.parent;
        var f = new Folder(Folder.myDocuments.fsName + "/Let's Be Guided");
        if (!f.exists) f.create();
        return f;
    }

    function displayName(file) { return decodeURI(file.name).replace(/\.guides$/, ""); }

    function refreshList(selectName) {
        var keep = selectName || (guideDropdown.selection ? guideDropdown.selection.text : null);
        guideDropdown.removeAll();
        currentFiles = [];
        var files = getGuideFolder().getFiles("*.guides");
        for (var i = 0; i < files.length; i++) {
            currentFiles.push(files[i]);
            guideDropdown.add("item", displayName(files[i]));
        }
        if (!guideDropdown.items.length) return;
        guideDropdown.selection = 0;
        for (var j = 0; j < guideDropdown.items.length; j++)
            if (guideDropdown.items[j].text === keep) { guideDropdown.selection = j; break; }
    }

    function safeName(s) { return s.replace(/[\\\/:*?"<>|]/g, "").replace(/^\s+|\s+$/g, "") || "guides"; }

    function getImportMode() {
        var dialog = new Window("dialog", "Import Guides");
        dialog.orientation = "column";
        dialog.alignChildren = "center";
        dialog.add("statictext", undefined, "Add to this comp's guides, or replace them?");
        var g = dialog.add("group");
        var bM = g.add("button", undefined, "Merge"), bO = g.add("button", undefined, "Overwrite"), bC = g.add("button", undefined, "Cancel");
        bM.preferredSize.width = bO.preferredSize.width = 80;
        var result = null;
        bM.onClick = function () { result = "merge"; dialog.close(); };
        bO.onClick = function () { result = "overwrite"; dialog.close(); };
        bC.onClick = function () { dialog.close(); };
        dialog.show();
        return result;
    }

    // Reads any guide file version into { src: {id, name, w, h} | null, guides: [{h, px, pct, raw, pinned, color}] }.
    function readGuideFile(file) {
        file.encoding = "UTF-8";
        file.open("r");
        var text = file.read();
        file.close();
        var data;
        try { data = J.parse(text); } catch (e) { data = null; }
        if (!data || !(data instanceof Array || data.guides instanceof Array))
            throw new Error("\"" + displayName(file) + "\" is damaged or isn't a guide file.");
        var src = null, list = data, out = [];
        if (data && data.guides) {
            list = data.guides;
            src = data.comp ? data.comp : { w: data.w, h: data.h };    // 2.0 : 1.1
        }
        for (var i = 0; i < list.length; i++) {
            var g = list[i];
            var isH = (g.o || g.type) === "h";
            out.push({ h: isH, px: (g.px !== undefined) ? g.px : g.pos,
                       pct: !!g.pct, raw: (g.raw !== undefined) ? g.raw : g.pos,
                       pinned: !!g.pinned, color: g.color || null });
        }
        return { src: src, guides: out };
    }

    // ─── PLACEMENT ───────────────────────────────────────────────────────
    function dedupeKey(isH, v) { return (isH ? "h" : "v") + Math.round(v * 100); }

    // Returns { list: [{h, value, pct, pinned, color}], note, warn[] }.
    function plan(comp, file, mode) {
        var srcW = (file.src && file.src.w) || comp.width;
        var srcH = (file.src && file.src.h) || comp.height;
        var srcComp = null, warn = [], list = [], i;
        if (file.src && file.src.id) {
            try { srcComp = app.project.itemByID(file.src.id); } catch (e) {}
            if (srcComp && !(srcComp instanceof CompItem)) srcComp = null;
        }

        // Find how the source comp and this comp are nested, either way round.
        var M = null, via = "", flat = false;
        if ((mode === "auto" || mode === "match") && srcComp && srcComp !== comp) {
            var path = findPath(srcComp, comp, 0);
            if (path) {                                    // source contains this comp: source → this = inverse
                M = mInv(pathMatrix(srcComp, path, warn));
                via = pathLabel(srcComp, path) + " at " + timeStr(srcComp);
            } else if ((path = findPath(comp, srcComp, 0))) { // this comp contains the source
                M = pathMatrix(comp, path, warn);
                via = pathLabel(comp, path) + " at " + timeStr(comp);
            }
            if (path && (!M || Math.abs(M[0]*M[3] - M[1]*M[2]) < 1e-9)) { M = null; flat = true; }
        }
        if (mode === "match" && !M) {
            if (flat) throw new Error("A layer between these comps is scaled to 0% at the playhead, so there's no point to match. Move the playhead, or use Scale to fit.");
            if (!srcComp) throw new Error("Match through nesting needs the comp these guides came from, and this file doesn't point to one in this project (it may be from 1.x or another project). Re-export from the source comp, or use Scale to fit.");
            if (srcComp === comp) mode = "exact";
            else throw new Error("\"" + srcComp.name + "\" and \"" + comp.name + "\" aren't nested in each other, so there's no point to match. Use Scale to fit.");
        }
        if (mode === "auto" && flat) warn.push("A layer between these comps is scaled to 0% at the playhead, so the guides were scaled to fit instead of matched.");
        if (mode === "auto") mode = M ? "match" : ((srcW !== comp.width || srcH !== comp.height) ? "fit" : "exact");

        if (mode === "exact" || mode === "fit") {
            var sx = mode === "fit" ? comp.width / srcW : 1, sy = mode === "fit" ? comp.height / srcH : 1;
            for (i = 0; i < file.guides.length; i++) {
                var g = file.guides[i];
                // A percentage guide already fits any size; keep it a percentage when the build supports it.
                var s = g.h ? sy : sx;
                if (g.pct && HAS_POS_ENUM && mode === "fit") list.push({ h: g.h, value: g.raw, pct: true, pinned: g.pinned, color: g.color });
                // A pinned guide keeps its distance from the far edge (scaled with the comp in Scale to fit).
                else if (g.pinned && HAS_OPTIONS) list.push({ h: g.h, value: ((g.h ? srcH : srcW) - g.px) * s, pct: false, pinned: true, color: g.color });
                else list.push({ h: g.h, value: g.px * s, pct: false, pinned: false, color: g.color });
            }
            return { list: list, warn: warn, note: mode === "fit" ? ("scaled from " + srcW + "×" + srcH) : "same pixels" };
        }

        // Match: carry each guide line across. Lines stay lines only if the mapping keeps them axis-aligned.
        var skewed = false, seen = {};
        for (i = 0; i < file.guides.length; i++) {
            var gd = file.guides[i];
            var p0 = gd.h ? mPt(M, 0, gd.px) : mPt(M, gd.px, 0);
            var d = gd.h ? mVec(M, 1, 0) : mVec(M, 0, 1);
            var len = Math.sqrt(d[0]*d[0] + d[1]*d[1]) || 1;
            var newH;
            if (Math.abs(d[1]) / len < 1e-4) newH = true;          // runs left-right
            else if (Math.abs(d[0]) / len < 1e-4) newH = false;    // runs up-down (a 90° turn swaps them)
            else { skewed = true; break; }
            var v = newH ? p0[1] : p0[0], k = dedupeKey(newH, v);
            if (!seen[k]) { seen[k] = true; list.push({ h: newH, value: v, pct: false, pinned: false, color: gd.color }); }
        }
        if (skewed) {
            // Rotated: lines can't stay parallel to the frame, but crossing points can land exactly.
            list = []; seen = {};
            var Hs = [], Vs = [], a, b;
            for (i = 0; i < file.guides.length; i++) (file.guides[i].h ? Hs : Vs).push(file.guides[i]);
            if (!Hs.length || !Vs.length) throw new Error("The layer path is rotated, so guides can't stay straight, and these guides don't cross each other, so there are no points to carry over.");
            for (a = 0; a < Hs.length; a++) for (b = 0; b < Vs.length; b++) {
                var pt = mPt(M, Vs[b].px, Hs[a].px), kh = dedupeKey(true, pt[1]), kv = dedupeKey(false, pt[0]);
                if (!seen[kv]) { seen[kv] = true; list.push({ h: false, value: pt[0], pct: false, pinned: false, color: Vs[b].color }); }
                if (!seen[kh]) { seen[kh] = true; list.push({ h: true, value: pt[1], pct: false, pinned: false, color: Hs[a].color }); }
            }
            warn.push("The path is rotated, so guides were placed through each crossing point instead of as the original lines.");
        }
        return { list: list, warn: warn, note: "matched through " + via };
    }

    function timeStr(c) { return timeToCurrentFormat(c.time, c.frameRate); }

    function doImport(comp, fileObj, mode, writeMode) {
        var file = readGuideFile(fileObj);
        var p = plan(comp, file, mode);                     // throws before anything changes
        app.beginUndoGroup("Import Guides");
        var added = 0, failed = 0;
        try {
            if (writeMode === "overwrite") removeAllGuidesFromComp(comp);
            for (var i = 0; i < p.list.length; i++) {
                var g = p.list[i];
                if (addGuideSafe(comp, g.h, g.value, g)) added++; else failed++;
            }
        } finally {
            app.endUndoGroup();
        }
        var msg = "Imported " + added + " guide(s) from " + displayName(fileObj) + ", " + p.note + ".";
        if (failed) msg += " " + failed + " couldn't be added.";
        setStatus(msg);
        if (p.warn.length) alert(scriptName + "\n\n" + uniq(p.warn).join("\n"));
    }

    function uniq(a) { var o = [], s = {}; for (var i = 0; i < a.length; i++) if (!s[a[i]]) { s[a[i]] = 1; o.push(a[i]); } return o; }

    function activeComp(msg) {
        var c = app.project.activeItem;
        if (!(c instanceof CompItem)) { alert(msg || "Please open a composition first."); return null; }
        return c;
    }

    // ─── ACTIONS ─────────────────────────────────────────────────────────
    refreshList();
    btnRefresh.onClick = function () { refreshList(); setStatus("List refreshed."); };

    btnExport.onClick = function () {
        try {
            var comp = activeComp();
            if (!comp) return;
            if (!comp.guides.length) { alert("No guides found in the active composition to export."); return; }

            var guides = [];
            for (var i = 0; i < comp.guides.length; i++) {
                var g = readGuide(comp, i), isH = guideIsH(g);
                var px = guidePx(comp, g);
                guides.push({ o: isH ? "h" : "v", px: px, frac: px / (isH ? comp.height : comp.width),
                              pct: guideIsPct(g), raw: g.position, pinned: g.pinned === true,
                              color: (g.color && g.color.length === 3) ? [g.color[0], g.color[1], g.color[2]] : null });
            }

            var folder = getGuideFolder(), base = safeName(comp.name), n = 1;
            var f = new File(folder.fsName + "/" + base + ".guides");
            while (f.exists) { n++; f = new File(folder.fsName + "/" + base + " " + n + ".guides"); }
            f.encoding = "UTF-8";
            if (!f.open("w")) { alert("Could not open file for writing:\n" + f.fsName); return; }
            f.write(J.stringify({ v: 2, app: app.version,
                comp: { id: comp.id, name: comp.name, w: comp.width, h: comp.height, time: comp.time },
                guides: guides }));
            f.close();

            refreshList(displayName(f));
            var hN = 0; for (i = 0; i < guides.length; i++) if (guides[i].o === "h") hN++;
            setStatus("Exported " + hN + " horizontal and " + (guides.length - hN) + " vertical guide(s) to " + displayName(f) +
                      (app.project.file ? "." : " in Documents/Let's Be Guided (project not saved)."));
        } catch (e) {
            alert("Export failed: " + e.toString() + (e.line ? (" (line " + e.line + ")") : ""));
        }
    };

    btnImport.onClick = function () {
        try {
            var comp = activeComp("Please open the composition to import guides into.");
            if (!comp) return;
            if (!guideDropdown.selection || !currentFiles.length) { alert("No guide file selected."); return; }
            var f = currentFiles[guideDropdown.selection.index];
            if (!f.exists) { refreshList(); alert("That guide file no longer exists. List refreshed."); return; }
            var writeMode = getImportMode();
            if (!writeMode) { setStatus("Import cancelled."); return; }
            var mode = MODES[modeDropdown.selection.index];
            doImport(comp, f, mode, writeMode);
            last = { file: f, mode: mode };
        } catch (e) {
            alert("Import failed: " + (e.message || e.toString()));
        }
    };

    btnResync.onClick = function () {
        try {
            if (!last || !last.file.exists) { alert("Import a guide file first, then Re-sync recalculates it at the playhead."); return; }
            var comp = activeComp();
            if (!comp) return;
            doImport(comp, last.file, last.mode, "overwrite");
        } catch (e) {
            alert("Re-sync failed: " + (e.message || e.toString()));
        }
    };

    btnRename.onClick = function () {
        try {
            if (!guideDropdown.selection || !currentFiles.length) { alert("No guide file selected."); return; }
            var f = currentFiles[guideDropdown.selection.index];
            if (!f.exists) { refreshList(); return; }
            var oldName = displayName(f);
            var newName = prompt("Rename this guide file to:", oldName, "Rename Guides");
            if (!newName || newName === oldName) return;
            newName = safeName(newName);
            if (new File(getGuideFolder().fsName + "/" + newName + ".guides").exists) { alert("A guide file named \"" + newName + "\" already exists."); return; }
            if (f.rename(newName + ".guides")) { refreshList(newName); setStatus("Renamed to " + newName + "."); }
            else alert("Couldn't rename. Make sure the file isn't open in another app.");
        } catch (e) {
            alert("Rename failed: " + e.toString());
        }
    };

    btnClearFiles.onClick = function () {
        try {
            var files = getGuideFolder().getFiles("*.guides");
            if (!files.length) { setStatus("No guide files to clear."); return; }
            if (!confirm("Delete all " + files.length + " guide file(s) in\n" + getGuideFolder().fsName + "?\nThis can't be undone.")) return;
            var removed = 0;
            for (var i = 0; i < files.length; i++) if (files[i].remove()) removed++;
            last = null;
            refreshList();
            setStatus("Cleared " + removed + " guide file(s).");
        } catch (e) {
            alert("Clear failed: " + e.toString());
        }
    };

    btnClearCompGuides.onClick = function () {
        try {
            var comp = activeComp();
            if (!comp) return;
            if (!comp.guides.length) { setStatus("This comp has no guides to clear."); return; }
            app.beginUndoGroup("Clear Comp Guides");
            removeAllGuidesFromComp(comp);
            app.endUndoGroup();
            setStatus("Cleared all guides from " + comp.name + ".");
        } catch (e) {
            alert("Clear failed: " + e.toString());
        }
    };

    // ─── BATCH ───────────────────────────────────────────────────────────
    btnBatch.onClick = function () {
        try {
            if (!guideDropdown.selection || !currentFiles.length) { alert("No guide file selected."); return; }
            var f = currentFiles[guideDropdown.selection.index], comps = [], i;
            for (i = 0; i < app.project.selection.length; i++)
                if (app.project.selection[i] instanceof CompItem) comps.push(app.project.selection[i]);
            if (!comps.length) { alert("Select one or more comps in the Project panel first."); return; }
            var writeMode = getImportMode();
            if (!writeMode) return;
            var mode = MODES[modeDropdown.selection.index], ok = 0, errs = [];
            var file = readGuideFile(f), warn = [];
            app.beginUndoGroup("Import Guides to Comps");
            try {
                for (i = 0; i < comps.length; i++) {
                    try {
                        var p = plan(comps[i], file, mode);
                        if (writeMode === "overwrite") removeAllGuidesFromComp(comps[i]);
                        for (var k = 0; k < p.list.length; k++) addGuideSafe(comps[i], p.list[k].h, p.list[k].value, p.list[k]);
                        warn = warn.concat(p.warn);
                        ok++;
                    } catch (e) { errs.push(comps[i].name + ": " + (e.message || e)); }
                }
            } finally { app.endUndoGroup(); }
            setStatus("Applied " + displayName(f) + " to " + ok + " of " + comps.length + " comp(s).");
            if (errs.length || warn.length) alert(scriptName + "\n\n" + uniq(errs.concat(warn)).join("\n"));
        } catch (e) {
            alert("Batch import failed: " + (e.message || e.toString()));
        }
    };

    // ─── MAKE ────────────────────────────────────────────────────────────
    function frameGuides(w, h, r) {                       // centred box of aspect r inside w×h
        if (w / h > r) { var bw = h * r; return [{ h: false, value: (w - bw) / 2 }, { h: false, value: (w + bw) / 2 }]; }
        var bh = w / r; return [{ h: true, value: (h - bh) / 2 }, { h: true, value: (h + bh) / 2 }];
    }

    function askGrid() {
        var d = new Window("dialog", "Column grid");
        d.alignChildren = ["fill", "top"];
        function row(label, def) {
            var g = d.add("group"); g.add("statictext", undefined, label).preferredSize.width = 90;
            var e = g.add("edittext", undefined, def); e.characters = 6; return e;
        }
        var eC = row("Columns", "12"), eR = row("Rows", "0"), eG = row("Gutter (px)", "20"), eM = row("Margin (px)", "80");
        var b = d.add("group"); b.alignment = "right";
        var ok = false;
        b.add("button", undefined, "OK", { name: "ok" }).onClick = function () { ok = true; d.close(); };
        b.add("button", undefined, "Cancel", { name: "cancel" });
        d.show();
        if (!ok) return null;
        return { c: Math.max(0, parseInt(eC.text, 10) || 0), r: Math.max(0, parseInt(eR.text, 10) || 0),
                 g: Math.max(0, parseFloat(eG.text) || 0), m: Math.max(0, parseFloat(eM.text) || 0) };
    }

    function gridAxis(len, n, gut, mar, isH, out) {
        if (n < 1) return;
        out.push({ h: isH, value: mar }); out.push({ h: isH, value: len - mar });
        var cell = (len - 2 * mar - gut * (n - 1)) / n;
        if (cell <= 0) throw new Error("Margins and gutters are wider than the comp.");
        for (var i = 1; i < n; i++) {
            var x = mar + i * cell + (i - 1) * gut;
            out.push({ h: isH, value: x });
            if (gut > 0) out.push({ h: isH, value: x + gut });
        }
    }

    // Comp-space bounds of a layer at the playhead (its four corners through the transform chain).
    function layerBounds(comp, L, warn) {
        var r;
        try { r = L.sourceRectAtTime(comp.time, false); } catch (e) { r = null; }
        if (!r || (!r.width && !r.height)) r = { left: 0, top: 0, width: L.width || comp.width, height: L.height || comp.height };
        var m = layerMatrix(L, comp.time, warn);
        var pts = [mPt(m, r.left, r.top), mPt(m, r.left + r.width, r.top), mPt(m, r.left, r.top + r.height), mPt(m, r.left + r.width, r.top + r.height)];
        var b = { l: pts[0][0], r: pts[0][0], t: pts[0][1], b: pts[0][1] };
        for (var i = 1; i < 4; i++) {
            b.l = Math.min(b.l, pts[i][0]); b.r = Math.max(b.r, pts[i][0]);
            b.t = Math.min(b.t, pts[i][1]); b.b = Math.max(b.b, pts[i][1]);
        }
        return b;
    }

    btnMake.onClick = function () {
        try {
            var comp = activeComp();
            if (!comp) return;
            var w = comp.width, h = comp.height, list = [], warn = [], kind = genDropdown.selection.text, i;
            switch (genDropdown.selection.index) {
                case 0: list = [{ h: false, value: w / 2 }, { h: true, value: h / 2 }]; break;
                case 1: list = [{ h: false, value: w / 3 }, { h: false, value: w * 2 / 3 }, { h: true, value: h / 3 }, { h: true, value: h * 2 / 3 }]; break;
                case 2: var phi = 0.381966;
                        list = [{ h: false, value: w * phi }, { h: false, value: w * (1 - phi) }, { h: true, value: h * phi }, { h: true, value: h * (1 - phi) }]; break;
                case 3: var fr = [0.05, 0.95, 0.1, 0.9];
                        for (i = 0; i < 4; i++) { list.push({ h: false, value: w * fr[i] }); list.push({ h: true, value: h * fr[i] }); } break;
                case 4: var gp = askGrid(); if (!gp) return;
                        gridAxis(w, gp.c, gp.g, gp.m, false, list); gridAxis(h, gp.r, gp.g, gp.m, true, list); break;
                case 5: list = frameGuides(w, h, 9 / 16); break;
                case 6: list = frameGuides(w, h, 4 / 5); break;
                case 7: list = frameGuides(w, h, 1); break;
                case 8: list = frameGuides(w, h, 16 / 9); break;
                case 9: list = frameGuides(w, h, 2.39); break;
                case 10: case 11:
                    if (!comp.selectedLayers.length) { alert("Select one or more layers first."); return; }
                    for (i = 0; i < comp.selectedLayers.length; i++) {
                        var b = layerBounds(comp, comp.selectedLayers[i], warn);
                        if (genDropdown.selection.index === 10)
                            list.push({ h: false, value: b.l }, { h: false, value: b.r }, { h: true, value: b.t }, { h: true, value: b.b });
                        else list.push({ h: false, value: (b.l + b.r) / 2 }, { h: true, value: (b.t + b.b) / 2 });
                    }
                    break;
            }
            app.beginUndoGroup("Make Guides");
            var added = 0;
            try { for (i = 0; i < list.length; i++) if (addGuideSafe(comp, list[i].h, list[i].value)) added++; }
            finally { app.endUndoGroup(); }
            setStatus("Added " + added + " guide(s): " + kind.replace("…", "") + ".");
            if (warn.length) alert(scriptName + "\n\n" + uniq(warn).join("\n"));
        } catch (e) {
            alert("Make failed: " + (e.message || e.toString()));
        }
    };

    // ─── TIDY ────────────────────────────────────────────────────────────
    function snapshot(comp) {
        var out = [];
        for (var i = 0; i < comp.guides.length; i++) {
            var g = readGuide(comp, i);
            out.push({ h: guideIsH(g), px: guidePx(comp, g), pct: guideIsPct(g), raw: g.position, pinned: g.pinned === true,
                       color: (g.color && g.color.length === 3) ? [g.color[0], g.color[1], g.color[2]] : null });
        }
        return out;
    }

    function rebuild(comp, list) {
        removeAllGuidesFromComp(comp);
        for (var i = 0; i < list.length; i++) {
            var g = list[i];
            var far = (g.h ? comp.height : comp.width) - g.px;   // pinned guides are set by distance from the far edge
            addGuideSafe(comp, g.h, g.pct ? g.raw : (g.pinned && HAS_OPTIONS ? far : g.px), g);
        }
    }

    function bakeToLayer(comp, guides) {
        var L = comp.layers.addShape();
        L.name = "Guides (baked)";
        L.guideLayer = true;
        L.label = 0;
        var root = L.property("ADBE Root Vectors Group");
        for (var i = 0; i < guides.length; i++) {
            var g = guides[i];
            var grp = root.addProperty("ADBE Vector Group");
            grp.name = (g.h ? "H " : "V ") + Math.round(g.px * 100) / 100;
            var vecs = grp.property("ADBE Vectors Group");
            var sh = new Shape();
            sh.vertices = g.h ? [[0, g.px], [comp.width, g.px]] : [[g.px, 0], [g.px, comp.height]];
            sh.closed = false;
            vecs.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(sh);
            var st = vecs.addProperty("ADBE Vector Graphic - Stroke");
            st.property("ADBE Vector Stroke Color").setValue(g.color || [0.18, 0.85, 1]);
            st.property("ADBE Vector Stroke Width").setValue(1);
        }
        // Shape layers sit centred on the comp; zero the offset so the lines land on the guides.
        L.transform.anchorPoint.setValue([0, 0]);
        L.transform.position.setValue([0, 0]);
        return L;
    }

    btnTidy.onClick = function () {
        try {
            var comp = activeComp();
            if (!comp) return;
            if (!comp.guides.length) { setStatus("This comp has no guides."); return; }
            var list = snapshot(comp), before = list.length, i, idx = tidyDropdown.selection.index;
            var dx = 0, dy = 0;
            if (idx === 4) {
                var s = prompt("Nudge all guides by x, y pixels (e.g. 10, -20):", "0, 0", "Nudge guides");
                if (!s) return;
                var parts = s.split(",");
                dx = parseFloat(parts[0]) || 0; dy = parseFloat(parts[1]) || 0;
            }
            app.beginUndoGroup("Tidy Guides");
            try {
                if (idx === 5) { bakeToLayer(comp, list); setStatus("Baked " + list.length + " guide(s) into a guide layer (it won't render)."); return; }
                var out = [], seen = {};
                for (i = 0; i < list.length; i++) {
                    var g = list[i];
                    if (idx === 0) {
                        var k = dedupeKey(g.h, g.px);
                        if (seen[k]) continue; seen[k] = true;
                    } else if (idx === 1) {
                        g.px = Math.round(g.px); g.pct = false;
                    } else if (idx === 2 && !g.h) {
                        g.px = comp.width - g.px; g.pct = false;
                    } else if (idx === 3 && g.h) {
                        g.px = comp.height - g.px; g.pct = false;
                    } else if (idx === 4) {
                        g.px += g.h ? dy : dx; g.pct = false;
                    }
                    out.push(g);
                }
                rebuild(comp, out);
                setStatus(TIDY[idx].replace("…", "") + ": " + before + " → " + out.length + " guide(s).");
            } finally { app.endUndoGroup(); }
        } catch (e) {
            alert("Tidy failed: " + (e.message || e.toString()));
        }
    };

    DP.footer(win, { id: "guided", name: scriptName, version: VERSION });

    win.onResizing = win.onResize = function () { win.layout.resize(); };
    if (win instanceof Window) { win.center(); win.show(); }
    else { win.layout.layout(true); win.layout.resize(); }

})(this);
