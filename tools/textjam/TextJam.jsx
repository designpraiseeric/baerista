// TextJam by DesignPraise
// Required Notice: Copyright (c) 2026 DivinePraise Eric, trading as DesignPraise (https://designpraiseeric.pages.dev)
// Licensed under the PolyForm Shield License 1.0.0: https://polyformproject.org/licenses/shield/1.0.0
// Names and logos: https://designpraiseeric.pages.dev/license/

/*
 * TextJam.jsx — v4.1.0
 * Letters, words, lines, shape groups or whole layers burst out, collide like solid objects, and
 * either settle back into place or stay where they fall.
 *
 * How it moves (TJ_CORE below, shared with the Node tests):
 *   · Launch from a point: pieces burst out from just around the middle, each heading towards its
 *     own side with some lift and spin. Launch from the layout: each piece starts where it sits and
 *     is held until its launch time or until something hits it; Burst kicks them outward.
 *   · In flight they have mass (bigger pieces push smaller ones harder), gravity, air drag and real
 *     collisions, with spin from glancing hits.
 *   · Colliders: any layers' outlines (bounds, masks, shape paths, or a track matte's) are obstacles
 *     or containers, sampled every frame, so a moving collider pushes pieces with its own speed.
 *   · Land on the layout: from its own moment each piece hands over to a smooth path that carries
 *     its momentum home and lands exactly, at rest, on the last frame. Stay where they fall: pure
 *     physics to the end; pieces come to rest on floors, shelves and each other.
 *   · Keys: one text animator per letter, word or line; a shape group's own transform; or a layer's
 *     own Position and Rotation. Everything is simulated in comp space, so parented, rotated and
 *     scaled layers work. Keyframes are thinned to what the motion needs.
 *
 * Author: DesignPraise (@designpraiseeric) · MIT License
 */

(function (thisObj) {
var TOOL = "TextJam", VERSION = "4.1.3";
var SETTINGS = "DesignPraise_TextJam";
var ANIM_PREFIX = "TextJam ";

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


// @@TJ_CORE_BEGIN
var TJ_PARAMS = [
    { key: "duration", label: "Duration (s)",      def: 2.5,  min: 0.5,   max: 10,   dec: 1 },
    { key: "stagger",  label: "Stagger (s)",       def: 0.02, min: 0,     max: 0.3,  dec: 2 },
    { key: "burst",    label: "Burst force",       def: 900,  min: 0,     max: 3000, dec: 0 },
    { key: "lift",     label: "Lift",              def: 0.35, min: 0,     max: 1,    dec: 2 },
    { key: "gravity",  label: "Gravity",           def: 500,  min: -1500, max: 3000, dec: 0 },
    { key: "spin",     label: "Spin (°/s)",        def: 180,  min: 0,     max: 1440, dec: 0 },
    { key: "bounce",   label: "Bounciness",        def: 0.5,  min: 0,     max: 1,    dec: 2 },
    { key: "settle",   label: "Settle (% of time)", def: 55,  min: 15,    max: 85,   dec: 0 },
    { key: "size",     label: "Collision size",    def: 1,    min: 0.2,   max: 2,    dec: 2 },
    { key: "seed",     label: "Seed",              def: 1,    min: 0,     max: 9999, dec: 0 }
];
var TJ_MODES = ["Letter", "Word", "Line"];

function tjDefaults() { var p = {}; for (var i = 0; i < TJ_PARAMS.length; i++) p[TJ_PARAMS[i].key] = TJ_PARAMS[i].def; return p; }
function tjClampParams(p) {
    var q = {};
    for (var i = 0; i < TJ_PARAMS.length; i++) {
        var d = TJ_PARAMS[i], v = parseFloat(p[d.key]);
        if (isNaN(v)) v = d.def;
        q[d.key] = Math.max(d.min, Math.min(d.max, v));
    }
    q.seed = Math.round(q.seed);
    return q;
}

function tjRandom(seed) {
    // Park–Miller, seeded; never returns exactly 0 or 1.
    var s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 0.5) / 2147483647; };
}

// Splits text into pieces. idx is the piece's index in After Effects' own counting for the
// matching range selector mode: Letter → characters excluding spaces, Word → words, Line → lines.
function tjSplit(text, mode) {
    var out = [], i, m, re, n = 0;
    if (mode === "Letter") {
        for (i = 0; i < text.length; i++) {
            var ch = text.charAt(i);
            if (/\s/.test(ch)) continue;
            out.push({ text: ch, startChar: i, endChar: i, idx: n++ });
        }
    } else if (mode === "Word") {
        re = /\S+/g;
        while ((m = re.exec(text)) !== null) out.push({ text: m[0], startChar: m.index, endChar: m.index + m[0].length - 1, idx: n++ });
    } else {
        var start = 0, line = 0;
        for (i = 0; i <= text.length; i++) {
            var c = i < text.length ? text.charAt(i) : "\r";
            if (c === "\r" || c === "\n" || c === "\u0003") {
                var s = text.substring(start, i);
                if (s.replace(/\s/g, "")) out.push({ text: s, startChar: start, endChar: i - 1, idx: line });
                if (c === "\r" && text.charAt(i + 1) === "\n") i++;
                start = i + 1; line++;
            }
        }
    }
    return out;
}

function tjSmooth(x) { if (x <= 0) return 0; if (x >= 1) return 1; return x * x * x * (x * (x * 6 - 15) + 10); }
// Smoother still (first three derivatives zero at both ends): used for the physics → path hand-over.
function tjSmooth7(x) { if (x <= 0) return 0; if (x >= 1) return 1; var x4 = x * x * x * x; return x4 * (35 + x * (-84 + x * (70 - 20 * x))); }

// rest: [{x,y}] resting centres (layer space). radii: collision radius per piece.
// Returns { frames, pos: [piece][frame] = [x, y], rot: [piece][frame] (degrees), launchFrame: [piece], stats }
// opts (optional): { bounds: {l, t, r, b} — the frame; pieces bounce off its edges,
//                    letterR: radius of a typical letter — bigger pieces spin proportionally less,
//                    halfSizes: [[halfWidth, halfHeight], …] — each piece's box, for edges and colliders,
//                    start: "point" (burst from the middle, default) or "layout" (each piece starts where
//                           it sits, held until its launch time or until something hits it),
//                    ending: "land" (glide home to the layout, default) or "stay" (pure physics to the end),
//                    baseAngles: [deg, …] — each piece's box angle at rest (a piece on a rotated layer);
//                           rotations returned are relative to it,
//                    colliders: { frames: [ [ {pts: [[x, y], …], inside: bool}, … ] per frame 0…frames ] } —
//                           outlines the pieces hit: obstacles keep pieces out, containers keep them in;
//                           they may move from frame to frame and push pieces with their own speed }
function tjSimulate(rest, radii, P, fps, opts) {
    opts = opts || {};
    var FR = opts.bounds || null;   // frame bounds (named apart from the grid's A/B lists)
    var n = rest.length, i, j;
    var frames = Math.max(2, Math.round(P.duration * fps));
    var T = frames / fps;                            // whole frames, so the last key lands on a frame
    var rng = tjRandom(P.seed);
    var stats = { collisions: 0, maxOverlap: 0, maxSpread: 0, finalSpread: 0, staggerScaled: false, colliderHits: 0, woken: 0 };
    var LAYOUT = opts.start === "layout", STAY = opts.ending === "stay";
    var BASE = opts.baseAngles || null;
    function baseA(i) { return BASE ? (BASE[i] || 0) : 0; }
    var COL = opts.colliders && opts.colliders.frames && opts.colliders.frames.length ? opts.colliders.frames : null;

    var ox = 0, oy = 0;
    for (i = 0; i < n; i++) { ox += rest[i].x; oy += rest[i].y; }
    ox /= n; oy /= n;
    var spread = 1, meanR = 0;
    for (i = 0; i < n; i++) { spread = Math.max(spread, Math.sqrt(Math.pow(rest[i].x - ox, 2) + Math.pow(rest[i].y - oy, 2))); meanR += radii[i]; }
    meanR /= n;
    var minR = radii[0];
    for (i = 1; i < n; i++) minR = Math.min(minR, radii[i]);
    // Substeps: enough that a fast piece moves less than half the smallest radius per step.
    var SUB = Math.max(3, Math.min(16, Math.ceil((P.burst * 1.35 + Math.abs(P.gravity) * 0.5) / fps / Math.max(1, minR * 0.5))));
    var dt = 1 / (fps * SUB);
    stats.maxSub = SUB;
    for (i = 0; i < n; i++) stats.finalSpread += Math.sqrt(Math.pow(rest[i].x - ox, 2) + Math.pow(rest[i].y - oy, 2)) / n;

    // Launch order shuffled; stagger squeezed so every piece is out early enough to settle
    // (by 40 % of the run, and earlier on short runs so each piece has a long way home).
    var order = [];
    for (i = 0; i < n; i++) order.push(i);
    for (i = n - 1; i > 0; i--) { j = Math.floor(rng() * (i + 1)); var tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
    var stag = P.stagger;
    var window_ = Math.min(0.4 * T, Math.max(0.1 * T, T - 1));
    if (n > 1 && stag * (n - 1) > window_) { stag = window_ / (n - 1); stats.staggerScaled = true; }
    var launchT = [], launchFrame = [];
    for (i = 0; i < n; i++) { launchT[order[i]] = i * stag; }
    for (i = 0; i < n; i++) launchFrame[i] = Math.round(launchT[i] * fps);

    // Start points: a sunflower disc around the centre, sized so pieces barely touch.
    var pos = [], vel = [], th = [], om = [], mass = [], launched = [], homeT0 = [];
    for (i = 0; i < n; i++) {
        var k = order[i], rr = meanR * 0.9 * Math.sqrt(i + 0.5);
        // Start on the side of the centre the piece belongs to, so neighbours stay neighbours.
        var ang = Math.atan2((rest[k].y - oy) / spread + (rng() - 0.5) * 0.3, (rest[k].x - ox) / spread + (rng() - 0.5) * 0.3);
        var sx = ox + Math.cos(ang) * rr, sy = oy + Math.sin(ang) * rr;
        if (LAYOUT) { sx = rest[k].x; sy = rest[k].y; }   // from the layout: each piece starts where it sits
        pos[k] = [sx, sy];
        // Heading: towards the piece's own side of the text, jittered, with lift.
        // Ordered fan: each piece heads out towards its own side (so the gather doesn't cross over),
        // with a little jitter, and lift.
        var hx = (rest[k].x - ox) / spread * 1.6 + (rng() - 0.5) * 0.45, hy = (rest[k].y - oy) / spread * 1.2 + (rng() - 0.5) * 0.6 - P.lift * 1.2;
        // From the layout the kick spreads the pieces outward from where they are (Burst 0: they just drop).
        if (LAYOUT) { hx = (rest[k].x - ox) / spread + (rng() - 0.5) * 0.5; hy = (rest[k].y - oy) / spread * 0.6 + (rng() - 0.5) * 0.5 - P.lift * 1.5; }
        var hl = Math.sqrt(hx * hx + hy * hy) || 1;
        var sp = P.burst * (0.65 + 0.7 * rng()) * (LAYOUT ? 0.5 : 1);
        vel[k] = [hx / hl * sp, hy / hl * sp];
        th[k] = 0;
        // Bigger pieces turn more slowly (a word spins far less than a letter).
        var spinScale = opts.letterR ? Math.min(1, Math.pow(opts.letterR / radii[k], 1.5)) : 1;
        om[k] = P.spin * (rng() * 2 - 1) * spinScale;
        mass[k] = radii[k] * radii[k];
        launched[k] = false;
    }
    // Settling: from its own moment each piece hands over from the physics to a smooth path that
    // starts with the piece's actual position, speed and acceleration and ends on its rest pose,
    // at rest, on the last frame (a 7th-order Hermite curve). The hand-over is cross-faded, so
    // momentum carries through: no freeze, no snap, and collisions fade out as it happens.
    var S = Math.min(0.85 * T, Math.max(T * P.settle / 100, Math.min(0.6, 0.8 * T)));
    var settleStart = T - S, fade = [], H0 = [];
    for (i = 0; i < n; i++) {
        homeT0[i] = STAY ? Infinity : Math.max(settleStart, launchT[i] + Math.min(0.25, T * 0.1));
        fade[i] = Math.max(4 / fps, (T - homeT0[i]) * 0.45);
        H0.push(null);
    }
    stats.hits = [];
    for (i = 0; i < n; i++) stats.hits.push({});
    var curFrame = 0, curT = 0;

    var outPos = [], outRot = [];
    for (i = 0; i < n; i++) { outPos.push([]); outRot.push([]); }

    function handover(i, t) { return H0[i] ? tjSmooth7((t - homeT0[i]) / fade[i]) : 0; }
    // Septic Hermite on u in [0, 1]: starts with the given value, slope and curvature (and no jerk),
    // ends on p1 with zero slope, curvature and jerk, so the last frames ease in very gently.
    function hermite(p0, v0, a0, p1, u) {
        var m = 1 - u, m4 = m * m * m * m, b0 = m4 * (1 + u * (4 + u * (10 + 20 * u)));
        return p0 * b0 + v0 * u * m4 * (1 + u * (4 + 10 * u)) + a0 * 0.5 * u * u * m4 * (1 + 4 * u) + p1 * (1 - b0);
    }
    function hermiteD(p0, v0, a0, p1, u) {          // d/du
        var u2 = u * u, u3 = u2 * u, k = 140 * u3 * (u - 1) * (u - 1) * (u - 1);
        return (p0 - p1) * k + v0 * (70 * u3 * u3 - 216 * u3 * u2 + 225 * u2 * u2 - 80 * u3 + 1) +
               a0 * (14 * u3 * u3 - 45 * u3 * u2 + 50 * u2 * u2 - 20 * u3 + u);
    }
    // Path state at time t: [x, y, angle, vx, vy, spin] (velocities per second).
    function settlePose(i, t) {
        var h = H0[i], D = T - h.t, u = Math.max(0, Math.min(1, (t - h.t) / D));
        return [hermite(h.x, h.vx * D, h.ax * D * D, rest[i].x, u),
                hermite(h.y, h.vy * D, h.ay * D * D, rest[i].y, u),
                hermite(h.th, h.om * D, 0, h.thEnd, u),
                hermiteD(h.x, h.vx * D, h.ax * D * D, rest[i].x, u) / D,
                hermiteD(h.y, h.vy * D, h.ay * D * D, rest[i].y, u) / D,
                hermiteD(h.th, h.om * D, 0, h.thEnd, u) / D];
    }

    // Smooth min/max (log-sum-exp, 6 px wide): equals the value well inside [lo, hi], eases to the edge near it.
    function softMin(a, b) { var k = 6, m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); }
    function softRange(v, lo, hi) { if (lo > hi) return (lo + hi) / 2; return -softMin(-softMin(v, hi), -lo); }
    var hNow = [], hPrev = [];
    function record(t) {
        var sp = 0;
        for (var r = 0; r < n; r++) {
            var x = pos[r][0], y = pos[r][1], a = th[r];
            if (H0[r] && hNow[r] >= 1) {
                var sp3 = settlePose(r, t); x = sp3[0]; y = sp3[1]; a = sp3[2];
                // A piece turning on its way home grows taller or wider; a soft edge eases it inward
                // only where it would cross (smooth, so no kink; no effect away from the edges).
                if (FR) { var ex = reachX(r, a), ey = reachY(r, a); x = softRange(x, FR.l + ex, FR.r - ex); y = softRange(y, FR.t + ey, FR.b - ey); }
            }
            if (t >= T - 1e-9 && !STAY) { x = rest[r].x; y = rest[r].y; a = H0[r] ? H0[r].thEnd : 0; }
            outPos[r].push([x, y]); outRot[r].push(a);
            sp += Math.sqrt(Math.pow(x - ox, 2) + Math.pow(y - oy, 2));
        }
        if (sp / n > stats.maxSpread) stats.maxSpread = sp / n;
    }

    function collide(a, b) {
        if (boxy[a] || boxy[b]) return collideBoxes(a, b);
        var dx = pos[b][0] - pos[a][0], dy = pos[b][1] - pos[a][1];
        var md = (radii[a] + radii[b]), pk = a + "," + b;
        if (Math.abs(dx) >= md || Math.abs(dy) >= md) { if (startOverlap[pk] !== undefined) delete startOverlap[pk]; return; }
        var d2 = dx * dx + dy * dy;
        if (d2 >= md * md) { if (startOverlap[pk] !== undefined) delete startOverlap[pk]; return; }
        // Neighbours that already overlap in the layout aren't pushed apart, but they can't get any
        // closer than they started either: until they separate they touch at (just inside) their starting distance.
        if (startOverlap[pk] !== undefined) { md = startOverlap[pk] * 0.85; if (d2 >= md * md) return; }   // (a little slack, so neighbours resting side by side don't chatter)
        if (!launched[a] && !launched[b]) return;     // two sleeping pieces: nothing happens
        if (!launched[a]) wake(a);
        if (!launched[b]) wake(b);
        var strength = (1 - hNow[a]) * (1 - hNow[b]);
        strength *= strength;                         // fades to nothing smoothly as pieces settle
        if (strength <= 1e-5) return;
        var d = Math.sqrt(d2), nx, ny;
        if (d < 1e-6) { var g = (a * 7.13 + b * 3.71) % (Math.PI * 2); nx = Math.cos(g); ny = Math.sin(g); d = 0; }
        else { nx = dx / d; ny = dy / d; }
        stats.collisions++;
        stats.hits[a][curFrame] = true; stats.hits[b][curFrame] = true;
        touching[a] = true; touching[b] = true;
        if (doze[a] || doze[b]) {
            var rv0 = (vel[a][0] - vel[b][0]) * nx + (vel[a][1] - vel[b][1]) * ny;
            if (rv0 > 30 || md - d > 0.25 * Math.min(radii[a], radii[b])) { rouse(a); rouse(b); }
        }
        var ia = doze[a] ? 0 : 1 / mass[a], ib = doze[b] ? 0 : 1 / mass[b], it = ia + ib;
        if (it <= 0) return;
        var ov = (md - d) * strength;
        if (ov > stats.maxOverlap) stats.maxOverlap = ov;
        // Deep overlaps (a piece launched on top of another) are pushed apart over a few frames, not in one.
        ov = Math.min(ov, 0.2 * Math.min(radii[a], radii[b]) + 1200 * dt);
        pos[a][0] -= nx * ov * ia / it; pos[a][1] -= ny * ov * ia / it;
        pos[b][0] += nx * ov * ib / it; pos[b][1] += ny * ov * ib / it;
        var rvx = vel[a][0] - vel[b][0], rvy = vel[a][1] - vel[b][1];
        var rn = rvx * nx + rvy * ny;
        if (rn > 0) {
            var J = (1 + P.bounce) * rn / it * strength;
            vel[a][0] -= J * ia * nx; vel[a][1] -= J * ia * ny;
            vel[b][0] += J * ib * nx; vel[b][1] += J * ib * ny;
            // Glancing hits add spin (degrees per second), lighter pieces spin more.
            var tang = (rvx * -ny + rvy * nx);
            om[a] += tang * 0.35 * strength * (radii[b] / (radii[a] + radii[b]));
            om[b] += tang * 0.35 * strength * (radii[a] / (radii[a] + radii[b]));
        }
    }

    // Frame edges: a piece's edge (85 % of its radius) bounces off them with the Bounciness.
    // How far a piece reaches from its centre along x and y at angle a (degrees): its rotated box,
    // or 85 % of its collision radius when no box is known.
    var HS = opts.halfSizes || null;
    // (Capped at half the frame, so a piece wider than the frame sits centred instead of jamming.)
    function reachX(i, a) { var v = radii[i] * 0.85; if (HS) { var r = (a + baseA(i)) * Math.PI / 180; v = Math.abs(HS[i][0] * Math.cos(r)) + Math.abs(HS[i][1] * Math.sin(r)); } return Math.min(v, (FR.r - FR.l) / 2); }
    function reachY(i, a) { var v = radii[i] * 0.85; if (HS) { var r = (a + baseA(i)) * Math.PI / 180; v = Math.abs(HS[i][0] * Math.sin(r)) + Math.abs(HS[i][1] * Math.cos(r)); } return Math.min(v, (FR.b - FR.t) / 2); }
    function bounceOffFrame(i) {
        var mx = reachX(i, th[i]), my = reachY(i, th[i]), touch = false, flip = false;
        if (pos[i][0] < FR.l + mx) { pos[i][0] = FR.l + mx; touch = true; if (vel[i][0] < 0) { vel[i][0] = -vel[i][0] * P.bounce; flip = true; } }
        if (pos[i][0] > FR.r - mx) { pos[i][0] = FR.r - mx; touch = true; if (vel[i][0] > 0) { vel[i][0] = -vel[i][0] * P.bounce; flip = true; } }
        if (pos[i][1] < FR.t + my) { pos[i][1] = FR.t + my; touch = true; if (vel[i][1] < 0) { vel[i][1] = -vel[i][1] * P.bounce; flip = true; } }
        if (pos[i][1] > FR.b - my) { pos[i][1] = FR.b - my; touch = true; if (vel[i][1] > 0) { vel[i][1] = -vel[i][1] * P.bounce; flip = true; } }
        if (flip) {
            om[i] *= 0.8; stats.wallHits = (stats.wallHits || 0) + 1;
            // Bounced during the hand-over: re-plan the path home from where it is now, at its new speed.
            if (H0[i] && hNow[i] < 1 && curT < T - 1e-6) {
                H0[i] = { t: curT, x: pos[i][0], y: pos[i][1], vx: vel[i][0], vy: vel[i][1], ax: -dragK * vel[i][0], ay: P.gravity - dragK * vel[i][1], th: th[i], om: om[i], thEnd: 360 * Math.round(th[i] / 360) };
                keepPathInFrame(i, H0[i]);
            }
        }
        if (touch) stats.hits[i][curFrame] = true;      // any contact with an edge is an impact, like a collision
    }
    // Keep the settling path inside the frame. The path is p0·b0 + p1·(1 − b0) + k·(v·D·b1 + a·D²·b2):
    // linear in k, the share of the hand-over speed and acceleration it keeps. Sampling it gives the
    // largest k (≤ 1) for which every point stays at least 85 % of a radius inside every edge.
    function keepPathInFrame(i, h) {
        var D = T - h.t, m;
        function share(p0, v, a, p1, lo, hi) {
            var k = 1;
            for (var q = 1; q <= 40; q++) {
                var u = q / 40, w = 1 - u, w4 = w * w * w * w, b0 = w4 * (1 + u * (4 + u * (10 + 20 * u)));
                var base = p0 * b0 + p1 * (1 - b0), vr = v * D * u * w4 * (1 + u * (4 + 10 * u)) + a * D * D * 0.5 * u * u * w4 * (1 + 4 * u);
                if (vr > 1e-9) k = Math.min(k, Math.max(0, (hi - m - base) / vr));
                else if (vr < -1e-9) k = Math.min(k, Math.max(0, (base - (lo + m)) / -vr));
            }
            return k;
        }
        // Margins: the widest the piece gets at any angle along its path home.
        var mX = 0, mY = 0;
        for (var qa = 0; qa <= 40; qa++) { var ang = hermite(h.th, h.om * D, 0, h.thEnd, qa / 40); mX = Math.max(mX, reachX(i, ang)); mY = Math.max(mY, reachY(i, ang)); }
        m = mX; var kx = share(h.x, h.vx, h.ax, rest[i].x, FR.l, FR.r);
        m = mY; var ky = share(h.y, h.vy, h.ay, rest[i].y, FR.t, FR.b);
        h.vx *= kx; h.ax *= kx; h.vy *= ky; h.ay *= ky;
    }

    // ── When pieces stay where they fall, wide pieces (words, lines: box more than 1.6× as wide as
    // tall) meet each other as rounded boxes, so they stack flat and tip over edges instead of rolling
    // like balls. Letters keep the round collisions. Boxes are scaled by Collision size.
    var HSp = opts.halfSizes || null, boxy = [], bhw = [], bhh = [], brc = [], bpts = [];
    for (i = 0; i < n; i++) {
        var w0 = HSp ? HSp[i][0] : radii[i], h0 = HSp ? HSp[i][1] : radii[i];
        boxy.push(!!HSp && STAY && w0 > 1.6 * h0);   // only where pieces stack and rest; the burst-and-land look keeps round hits
        var bw = w0 * P.size, bh = h0 * P.size, r0 = Math.max(1.5, 0.35 * Math.min(bw, bh)), iw0 = Math.max(0, bw - r0), ih0 = Math.max(0, bh - r0), pl = [];
        var nx0 = Math.max(1, Math.ceil(2 * iw0 / (1.6 * r0))), ny0 = Math.max(1, Math.ceil(2 * ih0 / (1.6 * r0)));
        for (var px0 = 0; px0 <= nx0; px0++) { var xx = -iw0 + 2 * iw0 * px0 / nx0; pl.push([xx, -ih0]); if (ih0 > 0) pl.push([xx, ih0]); }
        for (var py0 = 1; py0 < ny0; py0++) { var yy = -ih0 + 2 * ih0 * py0 / ny0; pl.push([-iw0, yy]); if (iw0 > 0) pl.push([iw0, yy]); }
        bhw.push(iw0); bhh.push(ih0); brc.push(r0); bpts.push(pl);
    }
    // Contacts of a's sample points (each a circle of radius brc[a]) with b's rounded box.
    function boxContacts(a, b, out) {
        var ga = (th[a] + baseA(a)) * Math.PI / 180, gb = (th[b] + baseA(b)) * Math.PI / 180, ca = Math.cos(ga), sa = Math.sin(ga), cb = Math.cos(gb), sb = Math.sin(gb);
        var R = brc[a] + brc[b];
        for (var k4 = 0; k4 < bpts[a].length; k4++) {
            var wx = pos[a][0] + bpts[a][k4][0] * ca - bpts[a][k4][1] * sa, wy = pos[a][1] + bpts[a][k4][0] * sa + bpts[a][k4][1] * ca;
            // into b's frame
            var lx = (wx - pos[b][0]) * cb + (wy - pos[b][1]) * sb, ly = -(wx - pos[b][0]) * sb + (wy - pos[b][1]) * cb;
            var qx = Math.max(-bhw[b], Math.min(bhw[b], lx)), qy = Math.max(-bhh[b], Math.min(bhh[b], ly));
            var ddx = lx - qx, ddy = ly - qy, dd = Math.sqrt(ddx * ddx + ddy * ddy), nlx, nly, pen;
            if (dd > 1e-9) { if (dd >= R) continue; pen = R - dd; nlx = ddx / dd; nly = ddy / dd; }
            else {   // the point is inside b's inner box: out through the nearest side
                var ex = bhw[b] - Math.abs(lx), ey = bhh[b] - Math.abs(ly);
                if (ex < ey) { nlx = lx < 0 ? -1 : 1; nly = 0; pen = ex + R; } else { nlx = 0; nly = ly < 0 ? -1 : 1; pen = ey + R; }
            }
            // normal (pushes a away from b) back in comp space; contact point between the surfaces
            var nx = nlx * cb - nly * sb, ny = nlx * sb + nly * cb;
            out.push({ x: wx - nx * brc[a], y: wy - ny * brc[a], nx: nx, ny: ny, pen: pen });
        }
    }
    function boxesOverlap(a, b) { var tmp = [], deep = -1; boxContacts(a, b, tmp); boxContacts(b, a, tmp); for (var q = 0; q < tmp.length; q++) deep = Math.max(deep, tmp[q].pen); return deep; }   // deepest overlap, −1 if none
    function collideBoxes(a, b) {
        var dx = pos[b][0] - pos[a][0], dy = pos[b][1] - pos[a][1], reachAB = Math.sqrt(bhw[a] * bhw[a] + bhh[a] * bhh[a]) + Math.sqrt(bhw[b] * bhw[b] + bhh[b] * bhh[b]) + brc[a] + brc[b], pk = a + "," + b;
        if (Math.abs(dx) >= reachAB || Math.abs(dy) >= reachAB || dx * dx + dy * dy >= reachAB * reachAB) { if (startOverlap[pk] !== undefined) delete startOverlap[pk]; return; }
        var cts = [];
        boxContacts(a, b, cts);
        var nA = cts.length;
        boxContacts(b, a, cts);
        if (!cts.length) { if (startOverlap[pk] !== undefined) delete startOverlap[pk]; return; }
        // Overlapping in the layout: only the overlap beyond the starting one pushes back.
        if (startOverlap[pk] !== undefined) {
            var so = startOverlap[pk], keep = [], nA2 = 0;
            for (var c2 = 0; c2 < cts.length; c2++) if (cts[c2].pen > so + 0.5) { cts[c2].pen -= so; keep.push(cts[c2]); if (c2 < nA) nA2++; }
            if (!keep.length) return;
            cts = keep; nA = nA2;
        }
        if (!launched[a] && !launched[b]) return;
        if (!launched[a]) wake(a);
        if (!launched[b]) wake(b);
        var strength = (1 - hNow[a]) * (1 - hNow[b]);
        strength *= strength;
        if (strength <= 1e-5) return;
        touching[a] = true; touching[b] = true;
        stats.collisions++; stats.hits[a][curFrame] = true; stats.hits[b][curFrame] = true;
        if (doze[a] || doze[b]) {
            var rvd = (vel[a][0] - vel[b][0]) * dx + (vel[a][1] - vel[b][1]) * dy;
            var deep = 0; for (var c0 = 0; c0 < cts.length; c0++) deep = Math.max(deep, cts[c0].pen);
            if (rvd > 30 * Math.sqrt(dx * dx + dy * dy) || deep > 0.5 * Math.min(brc[a], brc[b])) { rouse(a); rouse(b); }
        }
        var ima = doze[a] ? 0 : 1 / mass[a], imb = doze[b] ? 0 : 1 / mass[b];
        if (ima + imb <= 0) return;
        var iia = doze[a] ? 0 : 1 / inertia[a], iib = doze[b] ? 0 : 1 / inertia[b];
        // contacts from b's points push the other way
        for (var c1 = 0; c1 < cts.length; c1++) {
            var ct = cts[c1], sgn = c1 < nA ? 1 : -1, nx = ct.nx * sgn, ny = ct.ny * sgn;   // n pushes a away from b
            // gentle push-out with a small dead zone, so resting stacks don't creep along rounded corners
            var corr = Math.min(Math.max(0, ct.pen - 0.4) * 0.5, 0.8 * Math.min(brc[a], brc[b]) + 1200 * dt) * strength;
            if (cts.length > 2) corr *= 2 / cts.length;
            pos[a][0] += nx * corr * ima / (ima + imb); pos[a][1] += ny * corr * ima / (ima + imb);
            pos[b][0] -= nx * corr * imb / (ima + imb); pos[b][1] -= ny * corr * imb / (ima + imb);
            var rax = ct.x - pos[a][0], ray = ct.y - pos[a][1], rbx = ct.x - pos[b][0], rby = ct.y - pos[b][1];
            var wa = om[a] * Math.PI / 180, wb = om[b] * Math.PI / 180;
            var rvx = (vel[a][0] - wa * ray) - (vel[b][0] - wb * rby), rvy = (vel[a][1] + wa * rax) - (vel[b][1] + wb * rbx);
            var vn = rvx * nx + rvy * ny;
            if (vn >= 0) continue;
            var e_ = vn > -40 ? 0 : P.bounce, rna = rax * ny - ray * nx, rnb = rbx * ny - rby * nx;
            var jn = -(1 + e_) * vn / (ima + imb + rna * rna * iia + rnb * rnb * iib) * strength;
            vel[a][0] += jn * nx * ima; vel[a][1] += jn * ny * ima; wa += rna * jn * iia;
            vel[b][0] -= jn * nx * imb; vel[b][1] -= jn * ny * imb; wb -= rnb * jn * iib;
            var tx = -ny, ty = nx;
            rvx = (vel[a][0] - wa * ray) - (vel[b][0] - wb * rby); rvy = (vel[a][1] + wa * rax) - (vel[b][1] + wb * rbx);
            var vt = rvx * tx + rvy * ty, rta = rax * ty - ray * tx, rtb = rbx * ty - rby * tx;
            var jt = -vt / (ima + imb + rta * rta * iia + rtb * rtb * iib) * strength;
            if (jt > 0.4 * jn) jt = 0.4 * jn; if (jt < -0.4 * jn) jt = -0.4 * jn;
            vel[a][0] += jt * tx * ima; vel[a][1] += jt * ty * ima; wa += rta * jt * iia;
            vel[b][0] -= jt * tx * imb; vel[b][1] -= jt * ty * imb; wb -= rtb * jt * iib;
            om[a] = wa * 180 / Math.PI; om[b] = wb * 180 / Math.PI;
        }
    }

    // ── Waking (from the layout): a sleeping piece is held still until its launch time, or until
    // another piece or a collider hits it; then it moves from rest, without its launch kick.
    function wake(i) { if (launched[i]) return; launched[i] = true; launchT[i] = curT; launchFrame[i] = Math.max(0, curFrame - 1); vel[i] = [0, 0]; stats.woken++; }
    var startOverlap = {};
    if (LAYOUT) for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
        if (boxy[i] || boxy[j]) { var bo = boxesOverlap(i, j); if (bo >= 0) startOverlap[i + "," + j] = bo; continue; }
        var sdx = rest[j].x - rest[i].x, sdy = rest[j].y - rest[i].y, smd = radii[i] + radii[j];
        if (sdx * sdx + sdy * sdy < smd * smd) startOverlap[i + "," + j] = Math.max(1e-3, Math.sqrt(sdx * sdx + sdy * sdy));   // its starting distance
    }

    // ── Colliders. Each piece meets them as a rounded box: small circles around the inside of its
    // box (corners plus enough points along long edges), so a word lands flat and tips over an edge.
    var HS0 = opts.halfSizes || null, shp = [], inertia = [];
    for (i = 0; i < n; i++) {
        var hw = HS0 ? HS0[i][0] : radii[i] * 0.85, hh = HS0 ? HS0[i][1] : radii[i] * 0.85;
        var rc = Math.max(1.5, 0.35 * Math.min(hw, hh)), iw = Math.max(0, hw - rc), ih = Math.max(0, hh - rc), lp = [];
        var nxs = Math.max(1, Math.ceil(2 * iw / (1.6 * rc))), nys = Math.max(1, Math.ceil(2 * ih / (1.6 * rc)));
        for (var qx = 0; qx <= nxs; qx++) { var lx = -iw + 2 * iw * qx / nxs; lp.push([lx, -ih]); if (ih > 0) lp.push([lx, ih]); }
        for (var qy = 1; qy < nys; qy++) { var ly = -ih + 2 * ih * qy / nys; lp.push([-iw, ly]); if (iw > 0) lp.push([iw, ly]); }
        shp.push({ pts: lp, rc: rc, reach: Math.sqrt(hw * hw + hh * hh) });
        inertia.push(mass[i] * (hw * hw + hh * hh) / 3);
    }
    // Sleeping at rest (stay where they fall): a piece that has stopped against something for a
    // moment is held still, so stacks and floors don't jitter. A real hit or a moving collider wakes it.
    var doze = [], stillT = [], touching = [], anchor = [], minRc = 1e9;
    for (i = 0; i < n; i++) { doze.push(false); stillT.push(0); touching.push(false); anchor.push(null); minRc = Math.min(minRc, shp[i].rc); }
    function rouse(i) { if (doze[i]) { doze[i] = false; stillT[i] = 0; anchor[i] = null; } }
    // Outlines for this substep, between frame f − 1 and f (so moving colliders move smoothly), with
    // each vertex's velocity (px/s) when the outline keeps its vertex count.
    var curCol = [];
    function prepColliders(f, frac) {
        curCol = [];
        var A = COL[Math.max(0, Math.min(COL.length - 1, f - 1))], B = COL[Math.max(0, Math.min(COL.length - 1, f))];
        for (var c = 0; c < B.length; c++) {
            var pb = B[c].pts, pa = A[c] && A[c].pts && A[c].pts.length === pb.length ? A[c].pts : pb, pts = [], vv = [];
            var l = 1e9, r = -1e9, tp = 1e9, bt = -1e9;
            for (var v = 0; v < pb.length; v++) {
                var x = pa[v][0] + (pb[v][0] - pa[v][0]) * frac, y = pa[v][1] + (pb[v][1] - pa[v][1]) * frac;
                pts.push([x, y]); vv.push([(pb[v][0] - pa[v][0]) * fps, (pb[v][1] - pa[v][1]) * fps]);
                if (x < l) l = x; if (x > r) r = x; if (y < tp) tp = y; if (y > bt) bt = y;
            }
            if (pts.length >= 3) curCol.push({ pts: pts, vel: vv, inside: !!B[c].inside, l: l, r: r, t: tp, b: bt });
        }
    }
    // Closest point on an outline to (x, y), whether (x, y) is inside it, and the outline's velocity there.
    function polyQuery(pc, x, y) {
        var P_ = pc.pts, m = P_.length, best = 1e18, bx = 0, by = 0, bvx = 0, bvy = 0, ins = false;
        for (var e = 0, w = m - 1; e < m; w = e++) {
            var ax = P_[w][0], ay = P_[w][1], ex = P_[e][0] - ax, ey = P_[e][1] - ay, L2 = ex * ex + ey * ey;
            var u = L2 > 1e-12 ? ((x - ax) * ex + (y - ay) * ey) / L2 : 0;
            if (u < 0) u = 0; else if (u > 1) u = 1;
            var cx = ax + ex * u, cy = ay + ey * u, d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
            if (d2 < best) { best = d2; bx = cx; by = cy; bvx = pc.vel[w][0] + (pc.vel[e][0] - pc.vel[w][0]) * u; bvy = pc.vel[w][1] + (pc.vel[e][1] - pc.vel[w][1]) * u; }
            if (((ay > y) !== (P_[e][1] > y)) && (x < ax + (y - ay) * ex / (P_[e][1] - ay))) ins = !ins;
        }
        return { d: Math.sqrt(best), x: bx, y: by, vx: bvx, vy: bvy, inside: ins };
    }
    // Resolve one piece against every outline: push it out of obstacles (into containers) and
    // bounce, rub and spin it as a rigid box would. strength fades contacts during the hand-over.
    function hitColliders(i, strength) {
        var touched = false, rad = (th[i] + baseA(i)) * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad), S_ = shp[i];
        if (doze[i] && !colliderWakes(i, cs, sn)) { touching[i] = true; return true; }
        for (var c = 0; c < curCol.length; c++) {
            var pc = curCol[c], R = S_.reach + S_.rc;
            if (!pc.inside && (pos[i][0] < pc.l - R || pos[i][0] > pc.r + R || pos[i][1] < pc.t - R || pos[i][1] > pc.b + R)) continue;
            for (var k2 = 0; k2 < S_.pts.length; k2++) {
                var rx = S_.pts[k2][0] * cs - S_.pts[k2][1] * sn, ry = S_.pts[k2][0] * sn + S_.pts[k2][1] * cs;
                var px = pos[i][0] + rx, py = pos[i][1] + ry, q = polyQuery(pc, px, py), nx = 0, ny = 0, pen = 0;
                var bad = pc.inside ? !q.inside : q.inside;           // on the wrong side of the outline
                if (bad) { pen = q.d + S_.rc; if (q.d > 1e-9) { nx = (q.x - px) / q.d; ny = (q.y - py) / q.d; } }
                else if (q.d < S_.rc && q.d > 1e-9) { pen = S_.rc - q.d; nx = (px - q.x) / q.d; ny = (py - q.y) / q.d; }
                if (pen <= 0 || (nx === 0 && ny === 0)) continue;
                if (!launched[i]) wake(i);
                touched = true;
                // A piece found deep in an outline (it started there) slides out over a few frames
                // instead of jumping: at most ~1200 px/s, or a third of its contact circle per step.
                var corr = Math.min(pen > S_.rc ? pen : Math.max(0, pen - 0.3) * 0.6, Math.max(0.35 * S_.rc, 1200 * dt));
                pos[i][0] += nx * corr * strength; pos[i][1] += ny * corr * strength;
                var w_ = om[i] * Math.PI / 180, vcx = vel[i][0] - w_ * ry - q.vx, vcy = vel[i][1] + w_ * rx - q.vy, vn = vcx * nx + vcy * ny;
                if (vn < 0) {
                    var e_ = vn > -40 ? 0 : P.bounce, rn = rx * ny - ry * nx, im = 1 / mass[i], ii = 1 / inertia[i];
                    var jn = -(1 + e_) * vn / (im + rn * rn * ii) * strength;
                    vel[i][0] += jn * nx * im; vel[i][1] += jn * ny * im; w_ += rn * jn * ii;
                    // Friction along the surface, up to 0.4 × the normal impulse.
                    var tx = -ny, ty = nx;
                    vcx = vel[i][0] - w_ * ry - q.vx; vcy = vel[i][1] + w_ * rx - q.vy;
                    var vt = vcx * tx + vcy * ty, rt = rx * ty - ry * tx, jt = -vt / (im + rt * rt * ii) * strength;
                    if (jt > 0.4 * jn) jt = 0.4 * jn; if (jt < -0.4 * jn) jt = -0.4 * jn;
                    vel[i][0] += jt * tx * im; vel[i][1] += jt * ty * im; w_ += rt * jt * ii;
                    om[i] = w_ * 180 / Math.PI;
                    if (vn < -40) {
                        stats.colliderHits++;
                        // Bounced during the hand-over: re-plan the path home from here.
                        if (H0[i] && hNow[i] < 1 && curT < T - 1e-6) {
                            H0[i] = { t: curT, x: pos[i][0], y: pos[i][1], vx: vel[i][0], vy: vel[i][1], ax: -dragK * vel[i][0], ay: P.gravity - dragK * vel[i][1], th: th[i], om: om[i], thEnd: 360 * Math.round(th[i] / 360) };
                            if (FR) keepPathInFrame(i, H0[i]);
                        }
                    }
                }
                rad = (th[i] + baseA(i)) * Math.PI / 180; cs = Math.cos(rad); sn = Math.sin(rad);
            }
        }
        if (touched) { stats.hits[i][curFrame] = true; touching[i] = true; }
        return touched;
    }
    // A sleeping piece only wakes for a collider that is moving where it touches, or that has sunk into it.
    function colliderWakes(i, cs, sn) {
        var S_ = shp[i];
        for (var c = 0; c < curCol.length; c++) {
            var pc = curCol[c], R = S_.reach + S_.rc;
            if (!pc.inside && (pos[i][0] < pc.l - R || pos[i][0] > pc.r + R || pos[i][1] < pc.t - R || pos[i][1] > pc.b + R)) continue;
            for (var k3 = 0; k3 < S_.pts.length; k3++) {
                var rx = S_.pts[k3][0] * cs - S_.pts[k3][1] * sn, ry = S_.pts[k3][0] * sn + S_.pts[k3][1] * cs;
                var q = polyQuery(pc, pos[i][0] + rx, pos[i][1] + ry), wrong = pc.inside ? !q.inside : q.inside;
                if (!wrong && q.d >= S_.rc) continue;
                if (wrong || S_.rc - q.d > 1.5 || q.vx * q.vx + q.vy * q.vy > 25) { rouse(i); return true; }
            }
        }
        return false;
    }
    // When pieces stay where they fall, the frame is a container like any other (with friction), so
    // they can come to rest on its floor.
    if (STAY && FR) {
        var frPoly = { pts: [[FR.l, FR.t], [FR.r, FR.t], [FR.r, FR.b], [FR.l, FR.b]], inside: true };
        var base_ = COL || [];
        COL = [];
        for (var fc = 0; fc <= frames; fc++) COL.push((base_[Math.min(fc, base_.length - 1)] || []).concat([frPoly]));
    }

    var useGrid = n > 24, cell = meanR * 2.2;
    for (i = 0; i < n; i++) if (boxy[i]) cell = Math.max(cell, Math.sqrt(bhw[i] * bhw[i] + bhh[i] * bhh[i]) + brc[i]);
    var dragK = 0.9;                              // air drag per second
    var t = 0;
    record(0);
    for (var f = 1; f <= frames; f++) {
        curFrame = f;
        // Substeps for this frame: enough that nothing (piece or collider) moves more than ~70 % of the
        // smallest collision circle per step, so fast pieces can't skip through a thin outline.
        var vmax = 0, subF = SUB;
        for (i = 0; i < n; i++) if (launched[i] && !doze[i]) vmax = Math.max(vmax, Math.sqrt(vel[i][0] * vel[i][0] + vel[i][1] * vel[i][1]) + Math.abs(om[i]) * Math.PI / 180 * shp[i].reach + Math.abs(P.gravity) / fps);
        if (COL) {
            var CA = COL[f - 1], CB = COL[Math.min(f, COL.length - 1)];
            for (var cc = 0; cc < CB.length; cc++) if (CA[cc] && CA[cc].pts.length === CB[cc].pts.length) for (var cv = 0; cv < CB[cc].pts.length; cv++)
                vmax = Math.max(vmax, Math.sqrt(Math.pow(CB[cc].pts[cv][0] - CA[cc].pts[cv][0], 2) + Math.pow(CB[cc].pts[cv][1] - CA[cc].pts[cv][1], 2)) * fps);
            subF = Math.max(SUB, Math.min(64, Math.ceil(vmax / fps / Math.max(1, 0.7 * minRc))));
        } else if (FR && STAY) subF = Math.max(SUB, Math.min(64, Math.ceil(vmax / fps / Math.max(1, 0.7 * minRc))));
        dt = 1 / (fps * subF);
        if (subF > stats.maxSub) stats.maxSub = subF;
        for (var s = 0; s < subF; s++) {
            t = (f - 1) / fps + (s + 1) * dt; curT = t;
            if (COL) prepColliders(f, (s + 1) / subF);
            for (i = 0; i < n; i++) touching[i] = false;
            for (i = 0; i < n; i++) {
                if (!launched[i] && t >= launchT[i]) launched[i] = true;
                if (launched[i] && !H0[i] && t >= homeT0[i]) {
                    // Hand-over state: where the piece is, how fast, and how it is accelerating.
                    H0[i] = { t: t, x: pos[i][0], y: pos[i][1], vx: vel[i][0], vy: vel[i][1],
                              ax: -dragK * vel[i][0], ay: P.gravity - dragK * vel[i][1], th: th[i], om: om[i],
                              thEnd: 360 * Math.round(th[i] / 360) };   // settle at the nearest whole turn: never unwind more than half a turn
                    if (FR) keepPathInFrame(i, H0[i]);
                }
                hPrev[i] = hNow[i] === undefined ? 0 : hNow[i];
                hNow[i] = launched[i] ? handover(i, t) : 0;
            }
            for (i = 0; i < n; i++) {
                if (!launched[i] || doze[i] || (H0[i] && hPrev[i] >= 1)) continue;
                var drag = Math.exp(-dragK * dt);
                vel[i][0] = vel[i][0] * drag;
                vel[i][1] = vel[i][1] * drag + P.gravity * dt;
                pos[i][0] += vel[i][0] * dt;
                pos[i][1] += vel[i][1] * dt;
                if (FR && !STAY) bounceOffFrame(i);
                om[i] *= Math.exp(-0.6 * dt);
                th[i] += om[i] * dt;
                // Pull the state onto the settling path by this substep's share of the hand-over,
                // so after all substeps the blend equals hNow and the two never drift apart.
                if (H0[i] && hNow[i] > hPrev[i]) {
                    var dl = (hNow[i] - hPrev[i]) / (1 - hPrev[i]), pathNow = settlePose(i, t);
                    pos[i][0] += (pathNow[0] - pos[i][0]) * dl; pos[i][1] += (pathNow[1] - pos[i][1]) * dl; th[i] += (pathNow[2] - th[i]) * dl;
                    vel[i][0] += (pathNow[3] - vel[i][0]) * dl; vel[i][1] += (pathNow[4] - vel[i][1]) * dl; om[i] += (pathNow[5] - om[i]) * dl;
                }
            }
            // Colliders: awake pieces bounce off them; a sleeping piece wakes when one reaches it.
            if (COL) for (i = 0; i < n; i++) {
                if (launched[i] && H0[i] && hNow[i] >= 1) continue;
                if (!launched[i] && !LAYOUT) continue;
                var cst = launched[i] ? (1 - hNow[i]) : 1;
                if (cst > 1e-4) hitColliders(i, cst);
            }
            // Collisions (more passes for crowds).
            for (var pass = 0; pass < (n > 20 ? 3 : 2); pass++) {
                if (useGrid) {
                    var grid = {}, keys = [];
                    for (i = 0; i < n; i++) {
                        if ((!launched[i] && !LAYOUT) || hNow[i] >= 1) continue;
                        var gk = Math.floor(pos[i][0] / cell) + "," + Math.floor(pos[i][1] / cell);
                        if (!grid[gk]) { grid[gk] = []; keys.push(gk); }
                        grid[gk].push(i);
                    }
                    for (var q = 0; q < keys.length; q++) {
                        var parts = keys[q].split(","), cx = parseInt(parts[0], 10), cy = parseInt(parts[1], 10), A = grid[keys[q]];
                        for (var ddx = -1; ddx <= 1; ddx++) for (var ddy = -1; ddy <= 1; ddy++) {
                            var B = grid[(cx + ddx) + "," + (cy + ddy)];
                            if (!B) continue;
                            for (var ia2 = 0; ia2 < A.length; ia2++) for (var ib2 = 0; ib2 < B.length; ib2++) if (A[ia2] < B[ib2]) collide(A[ia2], B[ib2]);
                        }
                    }
                } else {
                    for (i = 0; i < n; i++) {
                        if ((!launched[i] && !LAYOUT) || hNow[i] >= 1) continue;
                        for (j = i + 1; j < n; j++) if ((launched[j] || LAYOUT) && hNow[j] < 1) collide(i, j);
                    }
                }
            }
            if (STAY) for (i = 0; i < n; i++) {
                if (!launched[i] || doze[i]) continue;
                if (touching[i]) om[i] *= Math.exp(-3 * dt);   // rolling resistance: rocking on a surface dies out
                // Asleep once it has stayed within 2 px and 1° of one spot for 0.2 s while touching
                // something (net movement, so a stack's tiny jitter doesn't keep it awake).
                var an = anchor[i];
                if (!touching[i] || !an || Math.abs(pos[i][0] - an[0]) > 2 || Math.abs(pos[i][1] - an[1]) > 2 || Math.abs(th[i] - an[2]) > 1) { anchor[i] = [pos[i][0], pos[i][1], th[i]]; stillT[i] = 0; }
                else stillT[i] += dt;
                if (stillT[i] > 0.2) { doze[i] = true; vel[i] = [0, 0]; om[i] = 0; anchor[i] = null; }
            }
        }
        // Collisions can push a piece through an edge after it was enforced: put it back.
        if (FR && !STAY) for (i = 0; i < n; i++) if (launched[i] && hNow[i] < 1) bounceOffFrame(i);
        record(f === frames ? T : f / fps);
    }
    stats.handover = H0;
    return { frames: frames + 1, pos: outPos, rot: outRot, launchFrame: launchFrame, stats: stats };
}

// Ramer–Douglas–Peucker on a sampled channel. vals: array of numbers or arrays.
// Returns the frame indices to key so that linear interpolation stays within tol everywhere.
function tjReduce(vals, tol, mustKeep) {
    var n = vals.length, keep = [], i;
    for (i = 0; i < n; i++) keep.push(false);
    keep[0] = true; keep[n - 1] = true;
    if (mustKeep) for (i = 0; i < mustKeep.length; i++) if (mustKeep[i] >= 0 && mustKeep[i] < n) keep[mustKeep[i]] = true;
    function dist(a, b) {
        if (a instanceof Array) { var s = 0; for (var d = 0; d < a.length; d++) s += (a[d] - b[d]) * (a[d] - b[d]); return Math.sqrt(s); }
        return Math.abs(a - b);
    }
    function lerp(a, b, u) {
        if (a instanceof Array) { var r = []; for (var d = 0; d < a.length; d++) r.push(a[d] + (b[d] - a[d]) * u); return r; }
        return a + (b - a) * u;
    }
    var stack = [];
    var anchors = [];
    for (i = 0; i < n; i++) if (keep[i]) anchors.push(i);
    for (i = 0; i < anchors.length - 1; i++) stack.push([anchors[i], anchors[i + 1]]);
    while (stack.length) {
        var seg = stack.pop(), a = seg[0], b = seg[1];
        if (b - a < 2) continue;
        var worst = -1, wd = tol;
        for (i = a + 1; i < b; i++) {
            var e = dist(vals[i], lerp(vals[a], vals[b], (i - a) / (b - a)));
            if (e > wd) { wd = e; worst = i; }
        }
        if (worst > 0) { keep[worst] = true; stack.push([a, worst]); stack.push([worst, b]); }
    }
    var out = [];
    for (i = 0; i < n; i++) if (keep[i]) out.push(i);
    return out;
}
// @@TJ_CORE_END

// ------------------------------------------------------------
// After Effects side
// ------------------------------------------------------------
function getSetting(k, d) { try { return app.settings.haveSetting(SETTINGS, k) ? app.settings.getSetting(SETTINGS, k) : d; } catch (e) { return d; } }
function setSetting(k, v) { try { app.settings.saveSetting(SETTINGS, k, String(v)); } catch (e) {} }

function textGroup(L) { return L.property("ADBE Text Properties"); }
function sourceTextProp(L) { return textGroup(L).property("ADBE Text Document"); }
function animatorsOf(L) { return textGroup(L).property("ADBE Text Animators"); }
function isShape(L) { try { return L.matchName === "ADBE Vector Layer"; } catch (e) { return false; } }
function isText(L) { return L instanceof TextLayer; }

// ── 2D transforms. A matrix [a, b, c, d, e, f] maps (x, y) to (a·x + c·y + e, b·x + d·y + f).
function mMul(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
function mApply(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
function mLinInv(m, x, y) { var det = m[0] * m[3] - m[1] * m[2]; if (Math.abs(det) < 1e-12) return [0, 0]; return [(m[3] * x - m[2] * y) / det, (-m[1] * x + m[0] * y) / det]; }
function mDet(m) { return m[0] * m[3] - m[1] * m[2]; }
// T(position) · R(rotation) · S(scale) · T(−anchor): After Effects' order for a 2D layer or a shape group.
function mTRS(px, py, rotDeg, sx, sy, ax, ay) {
    var r = rotDeg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), a = c * sx, b = s * sx, cc = -s * sy, d = c * sy;
    return [a, b, cc, d, px - (a * ax + cc * ay), py - (b * ax + d * ay)];
}
var M_ID = [1, 0, 0, 1, 0, 0];
function vAt(prop, t) { return prop.valueAtTime(t, false); }
function layerPosAt(L, t) {
    var P = L.property("ADBE Transform Group").property("ADBE Position");
    if (P.dimensionsSeparated) return [vAt(P.getSeparationFollower(0), t), vAt(P.getSeparationFollower(1), t)];
    var v = vAt(P, t); return [v[0], v[1]];
}
// Layer space → comp space at time t, through any parents. null for a 3D layer (or a 3D parent),
// unless flat: then a 3D layer is read as if flat (X/Y position, scale and Z rotation; no camera).
function is3DChain(L) { for (var q = L; q; q = q.parent) if (q.threeDLayer) return true; return false; }
function layerMatrix(L, t, flat) {
    if (L.threeDLayer && !flat) return null;
    var tr = L.property("ADBE Transform Group"), p = layerPosAt(L, t), a = vAt(tr.property("ADBE Anchor Point"), t), sc = vAt(tr.property("ADBE Scale"), t), r = vAt(tr.property("ADBE Rotate Z"), t);
    var m = mTRS(p[0], p[1], r, sc[0] / 100, sc[1] / 100, a[0], a[1]);
    if (L.parent) { var pm = layerMatrix(L.parent, t, flat); if (!pm) return null; m = mMul(pm, m); }
    return m;
}
function parentMatrix(L, t, flat) { return L.parent ? layerMatrix(L.parent, t, flat) : M_ID; }
function propMoves(pr) { try { return pr.numKeys > 0 || (pr.expressionEnabled && pr.expression !== ""); } catch (e) { return false; } }
// Does the layer's placement in the comp change over time (its transform or a parent's)?
function layerMoves(L) {
    var tr = L.property("ADBE Transform Group"), P = tr.property("ADBE Position");
    var props = [tr.property("ADBE Anchor Point"), tr.property("ADBE Scale"), tr.property("ADBE Rotate Z")];
    if (P.dimensionsSeparated) { props.push(P.getSeparationFollower(0)); props.push(P.getSeparationFollower(1)); } else props.push(P);
    for (var i = 0; i < props.length; i++) if (propMoves(props[i])) return true;
    return L.parent ? layerMoves(L.parent) : false;
}
function groupXform(g) { return g.property("ADBE Vector Transform Group"); }
function groupLocal(g, t) {
    var tr = groupXform(g), p = vAt(tr.property("ADBE Vector Position"), t), a = vAt(tr.property("ADBE Vector Anchor"), t), sc = vAt(tr.property("ADBE Vector Scale"), t), r = vAt(tr.property("ADBE Vector Rotation"), t);
    return mTRS(p[0], p[1], r, sc[0] / 100, sc[1] / 100, a[0], a[1]);
}
function groupsIn(container) {   // the shape groups directly inside a contents group
    var out = [];
    if (!container) return out;
    for (var i = 1; i <= container.numProperties; i++) { var p = container.property(i); if (p.matchName === "ADBE Vector Group") out.push({ prop: p, index: i }); }
    return out;
}
function rootContents(L) { return L.property("ADBE Root Vectors Group"); }

// ── Pieces. Each one knows where it rests in the comp, its box, and how to key itself.
//   text  — one text animator per letter, word or line
//   group — a shape group's own transform (top-level groups or the groups inside them)
//   layer — the layer's own Position and Rotation
// Positions are keyed so the piece turns about its own centre without touching any anchor point.
function boxInComp(m, cx, cy, w, h) {
    var c = mApply(m, cx, cy), ax = Math.sqrt(m[0] * m[0] + m[1] * m[1]), ay = Math.sqrt(m[2] * m[2] + m[3] * m[3]);
    return { x: c[0], y: c[1], hw: Math.max(0.5, w * 0.5 * ax), hh: Math.max(0.5, h * 0.5 * ay), angle: Math.atan2(m[1], m[0]) * 180 / Math.PI };
}
function enabledStates(groups) { var s = []; for (var i = 0; i < groups.length; i++) s.push(groups[i].prop.enabled); return s; }
function setEnabled(groups, states) { for (var i = 0; i < groups.length; i++) try { groups[i].prop.enabled = states[i]; } catch (e) {} }

function collectPieces(comp, layers, textMode, shapeMode, t0, notes) {
    var pieces = [];
    for (var li = 0; li < layers.length; li++) {
        var L = layers[li];
        var textPieces = isText(L) && textMode !== "Whole layer", flat3D = textPieces && is3DChain(L);
        if (!textPieces && L.threeDLayer) { notes.push(L.name + ": 3D shape and solid layers aren't supported (skipped)"); continue; }
        var M = layerMatrix(L, t0, flat3D);
        if (!M) { notes.push(L.name + ": has a 3D parent (skipped)"); continue; }
        if (flat3D) notes.push(L.name + ": 3D, so it's placed as if flat (Keep in frame and colliders ignore depth and the camera)");
        if (textPieces) {
            var text = sourceTextProp(L).value.text;
            if (!text.replace(/\s/g, "")) { notes.push(L.name + ": empty"); continue; }
            var tp = tjSplit(text, SPLIT[textMode] || "Letter");
            if (tp.length > 400) { notes.push(L.name + ": " + tp.length + " pieces is too many; try Words or Lines"); continue; }
            var meas = measurePieces(L, tp);
            for (var i = 0; i < tp.length; i++) {
                // the collision box is as tall as the glyphs, so stacked pieces rest on each other's ink, not inside it
                var b = boxInComp(M, meas.pos[i].x, meas.pos[i].y, meas.widths[i], Math.min(meas.inkH, meas.lineH));
                pieces.push({ kind: "text", layer: L, piece: tp[i], mode: textMode, restL: [meas.pos[i].x, meas.pos[i].y], x: b.x, y: b.y, hw: b.hw, hh: b.hh, angle: b.angle, lineH: meas.lineH * Math.sqrt(Math.abs(mDet(M))), boxText: meas.boxText });
            }
        } else if (isShape(L) && shapeMode !== "Whole layer") {
            var tops = groupsIn(rootContents(L)), targets = [];
            for (var g = 0; g < tops.length; g++) {
                var subs = shapeMode === "Sub-groups" ? groupsIn(tops[g].prop.property("ADBE Vectors Group")) : [];
                if (subs.length) for (var sg = 0; sg < subs.length; sg++) targets.push({ prop: subs[sg].prop, path: [tops[g].index, subs[sg].index], parentGroups: [tops[g].prop], siblings: subs, top: tops[g] });
                else targets.push({ prop: tops[g].prop, path: [tops[g].index], parentGroups: [], siblings: tops, top: tops[g] });
            }
            if (!targets.length) { notes.push(L.name + ": no shape groups (use Whole layer)"); continue; }
            var topStates = enabledStates(tops), skippedAnim = 0;
            for (var k = 0; k < targets.length; k++) {
                var tg = targets[k], tr = groupXform(tg.prop);
                if (propMoves(tr.property("ADBE Vector Position")) || propMoves(tr.property("ADBE Vector Rotation"))) {
                    if (!isOurGroup(L, tg.path)) { skippedAnim++; continue; }
                }
                if (!tg.prop.enabled) continue;
                // Measure the group alone: everything else switched off for a moment.
                var subStates = tg.siblings !== tops ? enabledStates(tg.siblings) : null, only = [];
                for (var q = 0; q < tops.length; q++) only.push(tops[q] === tg.top);
                setEnabled(tops, only);
                if (subStates) { var only2 = []; for (var q2 = 0; q2 < tg.siblings.length; q2++) only2.push(tg.siblings[q2].prop === tg.prop); setEnabled(tg.siblings, only2); }
                var r = null; try { r = L.sourceRectAtTime(t0, false); } catch (eR) {}
                setEnabled(tops, topStates);
                if (subStates) setEnabled(tg.siblings, subStates);
                if (!r || r.width <= 0 || r.height <= 0) continue;
                var bg = boxInComp(M, r.left + r.width / 2, r.top + r.height / 2, r.width, r.height);
                pieces.push({ kind: "group", layer: L, group: tg.prop, path: tg.path, parentGroups: tg.parentGroups, x: bg.x, y: bg.y, hw: bg.hw, hh: bg.hh, angle: bg.angle });
            }
            if (skippedAnim) notes.push(L.name + ": " + skippedAnim + " group" + (skippedAnim === 1 ? " has" : "s have") + " its own position or rotation animation (skipped)");
        } else {
            var trL = L.property("ADBE Transform Group"), PP = trL.property("ADBE Position");
            var moving = propMoves(trL.property("ADBE Rotate Z")) || (PP.dimensionsSeparated ? (propMoves(PP.getSeparationFollower(0)) || propMoves(PP.getSeparationFollower(1))) : propMoves(PP));
            if (moving && !isOurLayer(L)) { notes.push(L.name + ": has its own position or rotation animation (skipped)"); continue; }
            var rl = null; try { rl = L.sourceRectAtTime(t0, false); } catch (eL) {}
            if (!rl || rl.width <= 0) { try { rl = { left: 0, top: 0, width: L.source.width, height: L.source.height }; } catch (eS) { rl = null; } }
            if (!rl || rl.width <= 0 || rl.height <= 0) { notes.push(L.name + ": nothing to measure (skipped)"); continue; }
            var bl = boxInComp(M, rl.left + rl.width / 2, rl.top + rl.height / 2, rl.width, rl.height);
            pieces.push({ kind: "layer", layer: L, x: bl.x, y: bl.y, hw: bl.hw, hh: bl.hh, angle: bl.angle });
        }
    }
    return pieces;
}

// ── Colliders. Each is a layer whose outline the pieces hit, sampled every frame so it can move.
var OUTLINES = ["Auto", "Bounds", "Masks", "Shape paths", "Track matte"];
var SIDES = ["Obstacle", "Container"];
function cubicPts(p0, p1, p2, p3, n, out) {
    for (var s = 0; s < n; s++) {
        var u = s / n, m = 1 - u;
        out.push([m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0],
                  m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]]);
    }
}
// A Shape (mask or path) as points. Curved segments get 8 points, straight ones 1, so the count
// stays the same from frame to frame. An open path becomes a thin closed outline (pieces hit the line).
function shapePts(sh) {
    var v = sh.vertices, it = sh.inTangents, ot = sh.outTangents, n = v.length, out = [];
    if (n < 2) return out;
    var segs = sh.closed ? n : n - 1;
    for (var i = 0; i < segs; i++) {
        var j = (i + 1) % n, a = v[i], b = v[j];
        var p1 = [a[0] + ot[i][0], a[1] + ot[i][1]], p2 = [b[0] + it[j][0], b[1] + it[j][1]];
        var curved = Math.abs(ot[i][0]) + Math.abs(ot[i][1]) + Math.abs(it[j][0]) + Math.abs(it[j][1]) > 1e-6;
        cubicPts(a, p1, p2, b, curved ? 8 : 1, out);
    }
    if (!sh.closed) { out.push([v[n - 1][0], v[n - 1][1]]); for (var k = out.length - 2; k > 0; k--) out.push([out[k][0], out[k][1]]); }
    return out;
}
function xformPts(m, pts) { var o = []; for (var i = 0; i < pts.length; i++) o.push(mApply(m, pts[i][0], pts[i][1])); return o; }
function rectPts(l, t, w, h) { return [[l, t], [l + w, t], [l + w, t + h], [l, t + h]]; }
function ellipsePts(cx, cy, rx, ry, n) { var o = []; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }
// Every path inside a shape layer's contents (paths, rectangles, ellipses, stars), through group transforms.
function shapePaths(contents, m, t, out) {
    for (var i = 1; i <= contents.numProperties; i++) {
        var p = contents.property(i);
        if (!p.enabled) continue;
        var mn = p.matchName;
        if (mn === "ADBE Vector Group") shapePaths(p.property("ADBE Vectors Group"), mMul(m, groupLocal(p, t)), t, out);
        else if (mn === "ADBE Vector Shape - Group") { var sp = shapePts(vAt(p.property("ADBE Vector Shape"), t)); if (sp.length >= 2) out.push({ pts: xformPts(m, sp), open: !vAt(p.property("ADBE Vector Shape"), t).closed }); }
        else if (mn === "ADBE Vector Shape - Rect") { var sz = vAt(p.property("ADBE Vector Rect Size"), t), ps = vAt(p.property("ADBE Vector Rect Position"), t); out.push({ pts: xformPts(m, rectPts(ps[0] - sz[0] / 2, ps[1] - sz[1] / 2, sz[0], sz[1])) }); }
        else if (mn === "ADBE Vector Shape - Ellipse") { var es = vAt(p.property("ADBE Vector Ellipse Size"), t), ep = vAt(p.property("ADBE Vector Ellipse Position"), t); out.push({ pts: xformPts(m, ellipsePts(ep[0], ep[1], es[0] / 2, es[1] / 2, 32)) }); }
        else if (mn === "ADBE Vector Shape - Star") {
            var np = Math.max(3, Math.round(vAt(p.property("ADBE Vector Star Points"), t))), st = vAt(p.property("ADBE Vector Star Type"), t), spos = vAt(p.property("ADBE Vector Star Position"), t);
            var ro = vAt(p.property("ADBE Vector Star Outer Radius"), t), ri = st === 1 ? vAt(p.property("ADBE Vector Star Inner Radius"), t) : ro, rot0 = vAt(p.property("ADBE Vector Star Rotation"), t) * Math.PI / 180, sp2 = [];
            var cnt = st === 1 ? np * 2 : np;
            for (var k = 0; k < cnt; k++) { var ang = rot0 - Math.PI / 2 + k / cnt * Math.PI * 2, rr = st === 1 && k % 2 ? ri : ro; sp2.push([spos[0] + Math.cos(ang) * rr, spos[1] + Math.sin(ang) * rr]); }
            out.push({ pts: xformPts(m, sp2) });
        }
    }
}
function activeMasks(L) {
    var out = [], mp = null;
    try { mp = L.property("ADBE Mask Parade"); } catch (e) {}
    if (!mp) return out;
    for (var i = 1; i <= mp.numProperties; i++) { var mk = mp.property(i); if (mk.maskMode !== MaskMode.NONE && mk.enabled !== false) out.push(mk); }
    return out;
}
function trackMatteOf(L) {
    var m = null, inv = false;
    try { if (L.trackMatteLayer) m = L.trackMatteLayer; } catch (e) {}
    if (!m) { try { if (L.hasTrackMatte && L.index > 1) m = L.containingComp.layer(L.index - 1); } catch (e2) {} }
    try { inv = L.trackMatteType === TrackMatteType.ALPHA_INVERTED || L.trackMatteType === TrackMatteType.LUMA_INVERTED; } catch (e3) {}
    return m ? { layer: m, inverted: inv } : null;
}
// The outlines of one collider at time t, in comp space: [{pts, inside}].
function colliderOutlines(spec, t, depth) {
    var L = spec.layer, outline = spec.outline, inside = spec.side === "Container", out = [];
    if (outline === "Track matte") {
        var tm = trackMatteOf(L);
        if (!tm || (depth || 0) > 2) return out;
        return colliderOutlines({ layer: tm.layer, outline: "Auto", side: tm.inverted ? (inside ? "Obstacle" : "Container") : spec.side }, t, (depth || 0) + 1);
    }
    var M = layerMatrix(L, t, true);   // a 3D collider is read as if flat
    if (!M) return out;
    var masks = outline === "Auto" || outline === "Masks" ? activeMasks(L) : [];
    if (masks.length) {
        for (var i = 0; i < masks.length; i++) {
            var sh = vAt(masks[i].property("ADBE Mask Shape"), t), pts = shapePts(sh);
            if (pts.length >= 3) out.push({ pts: xformPts(M, pts), inside: masks[i].inverted ? !inside : inside });
        }
        return out;
    }
    if (outline === "Masks") return out;
    if ((outline === "Auto" || outline === "Shape paths") && isShape(L)) {
        var paths = [];
        shapePaths(rootContents(L), M, t, paths);
        for (var j = 0; j < paths.length; j++) if (paths[j].pts.length >= 3) out.push({ pts: paths[j].pts, inside: paths[j].open ? false : inside });
        if (paths.length || outline === "Shape paths") return out;
    }
    if (outline === "Shape paths") return out;
    var r = null;
    try { r = L.sourceRectAtTime(t, false); } catch (e) {}
    if (!r || r.width <= 0) { try { r = { left: 0, top: 0, width: L.source.width, height: L.source.height }; } catch (e2) { r = null; } }
    if (r && r.width > 0 && r.height > 0) out.push({ pts: xformPts(M, rectPts(r.left, r.top, r.width, r.height)), inside: inside });
    return out;
}
function sampleColliders(specs, t0, fps, frames) {
    var out = [];
    for (var f = 0; f <= frames; f++) {
        var t = t0 + f / fps, all = [];
        for (var c = 0; c < specs.length; c++) { var o = colliderOutlines(specs[c], t); for (var k = 0; k < o.length; k++) all.push(o[k]); }
        out.push(all);
    }
    return out;
}

// Where each piece rests, in layer space, measured on a scratch copy of the layer.
// Each typed line is measured with the layer's own justification (its left edge), every prefix
// of the line left-justified (its running width); a piece's centre is the line's left edge plus
// the middle of its span. Exact for point text, to within kerning; box text that wraps by
// itself is measured by its typed line breaks only (stats.boxText tells the caller).
function measurePieces(layer, pieces) {
    var doc0 = sourceTextProp(layer).value;
    var full = doc0.text, just = doc0.justification, isBox = false;
    try { isBox = doc0.boxText; } catch (e0) {}
    var dup = layer.duplicate();
    var wasOn = layer.enabled;
    var res = null;
    try {
        layer.enabled = false;
        var an = animatorsOf(dup);
        for (var a = an.numProperties; a >= 1; a--) an.property(a).remove();
        var st = sourceTextProp(dup);
        try { st.expression = ""; } catch (e1) {}
        for (var k = st.numKeys; k >= 1; k--) st.removeKey(k);
        try { dup.startTime = layer.startTime; dup.inPoint = layer.inPoint; dup.outPoint = layer.outPoint; } catch (e2) {}
        var tm = layer.inPoint;
        var rect = function (str, j) { var d = doc0; d.text = str; if (j !== undefined) d.justification = j; st.setValue(d); return dup.sourceRectAtTime(tm, false); };

        var lines = [], starts = [], re = /\r\n|\r|\n|\u0003/g, m, last = 0;
        while ((m = re.exec(full)) !== null) { lines.push(full.substring(last, m.index)); starts.push(last); last = m.index + m[0].length; }
        lines.push(full.substring(last)); starts.push(last);
        var block = rect(full, just), lineH = block.height / lines.length;
        var info = [], inkH = 0;
        for (var li = 0; li < lines.length; li++) {
            if (!lines[li].replace(/\s/g, "")) { info.push(null); continue; }
            var lr = rect(lines[li], just), widths = [];
            inkH = Math.max(inkH, lr.height);   // the glyphs' own height (lineH also holds the leading on several lines)
            for (var c = 1; c <= lines[li].length; c++) widths.push(rect(lines[li].substring(0, c), ParagraphJustification.LEFT_JUSTIFY).width);
            // Leading spaces don't widen a left-justified rect; offset by the trimmed line's start instead.
            info.push({ left: lr.left, widths: widths, cy: block.top + lineH * (li + 0.5) });
        }
        var pos = [], wid = [];
        for (var i = 0; i < pieces.length; i++) {
            var e = pieces[i], L = 0;
            while (L + 1 < starts.length && starts[L + 1] <= e.startChar) L++;
            var inf = info[L];
            if (!inf) { pos.push({ x: block.left + block.width / 2, y: block.top + lineH * (L + 0.5) }); wid.push(lineH); continue; }
            var s0 = e.startChar - starts[L], s1 = Math.min(e.endChar - starts[L], inf.widths.length - 1);
            var w0 = s0 > 0 ? inf.widths[s0 - 1] : 0, w1 = inf.widths[s1];
            pos.push({ x: inf.left + (w0 + w1) / 2, y: inf.cy });
            wid.push(Math.max(1, w1 - w0));
        }
        res = { pos: pos, widths: wid, lineH: lineH, inkH: inkH || lineH * 0.8, boxText: isBox };
    } finally {
        try { dup.remove(); } catch (e3) {}
        layer.enabled = wasOn;
    }
    return res;
}


function isOurAnimator(name) { return name.indexOf(ANIM_PREFIX) === 0 || name.indexOf("Physics_") === 0 || name.indexOf("FadeIn_") === 0; }
// TextJam animators or v3 sliders on a text layer that has no record (older versions)
function hasOldJam(L) {
    var an = animatorsOf(L), i;
    for (i = 1; i <= an.numProperties; i++) if (isOurAnimator(an.property(i).name)) return true;
    var fx = L.property("ADBE Effect Parade");
    for (i = 1; i <= fx.numProperties; i++) if (fx.property(i).name.indexOf("Physics: ") === 0) return true;
    return false;
}

// ── Records: the settings and what TextJam keyed, on the layer's comment as one line.
//   "TextJam 4: text=Letters; shapes=Groups; start=…; launch=point; end=land; frame=1; duration=2.5; …;
//    colliders=…; align=x,y; keyed=g:1.2@x,y,r|L@x,y,r"
function stripRecord(c) { return String(c).replace(/(^|\r?\n)TextJam \d+:[^\r\n]*/g, "").replace(/^\s+|\s+$/g, ""); }
function readRecord(layer) {
    var m = /TextJam \d+:([^\r\n]*)/.exec(layer.comment || "");
    if (!m) return null;
    var out = {}, bits = m[1].split(";");
    for (var i = 0; i < bits.length; i++) { var kv = bits[i].split("="); if (kv.length === 2) out[kv[0].replace(/\s/g, "")] = kv[1].replace(/^\s+|\s+$/g, ""); }
    // v4.0 records said mode=Letter|Word|Line
    if (!out.text && out.mode) out.text = { Letter: "Letters", Word: "Words", Line: "Lines" }[out.mode] || "Letters";
    return out;
}
function writeRecord(layer, opt, extra) {
    var parts = ["text=" + opt.textMode, "shapes=" + opt.shapeMode, "start=" + opt.startAt, "launch=" + opt.launch, "end=" + opt.ending, "frame=" + (opt.keepInFrame ? 1 : 0)];
    for (var i = 0; i < TJ_PARAMS.length; i++) parts.push(TJ_PARAMS[i].key + "=" + opt.P[TJ_PARAMS[i].key]);
    var cs = [];
    for (var c = 0; c < (opt.colliders || []).length; c++) cs.push(encodeURIComponent(opt.colliders[c].layer.name) + "~" + opt.colliders[c].outline + "~" + opt.colliders[c].side);
    if (cs.length) parts.push("colliders=" + cs.join("|"));
    if (extra.align) parts.push("align=" + extra.align[0] + "," + extra.align[1]);
    if (extra.keyed && extra.keyed.length) parts.push("keyed=" + extra.keyed.join("|"));
    var cm = stripRecord(layer.comment || "");
    layer.comment = (cm ? cm + "\n" : "") + "TextJam 4: " + parts.join("; ");
}
function keyedList(layer) { var r = readRecord(layer); return r && r.keyed ? r.keyed.split("|") : []; }
function isOurGroup(layer, path) { var k = keyedList(layer), id = "g:" + path.join("."); for (var i = 0; i < k.length; i++) if (k[i].split("@")[0] === id) return true; return false; }
function isOurLayer(layer) { var k = keyedList(layer); for (var i = 0; i < k.length; i++) if (k[i].split("@")[0] === "L") return true; return false; }
function groupByPath(layer, path) {
    var g = null, cont = rootContents(layer);
    for (var i = 0; i < path.length; i++) { if (!cont) return null; g = cont.property(parseInt(path[i], 10)); if (!g || g.matchName !== "ADBE Vector Group") return null; cont = g.property("ADBE Vectors Group"); }
    return g;
}
function clearKeys(prop) { for (var k = prop.numKeys; k >= 1; k--) prop.removeKey(k); }
function alignProp(layer) { return textGroup(layer).property("ADBE Text More Options").property("ADBE Text Anchor Point Align"); }

// Take TextJam off a layer: its text animators, and the keys it put on shape groups or the layer
// itself (restoring their values from before the bake), and its record. Returns how many pieces.
function removeJam(layer, keepAlign) {
    var n = 0, rec = readRecord(layer);
    if (isText(layer)) {
        if (!keepAlign && rec && rec.align) { var xy = rec.align.split(","); try { alignProp(layer).setValue([parseFloat(xy[0]) || 0, parseFloat(xy[1]) || 0]); } catch (eR) {} }
        var an = animatorsOf(layer);
        for (var a = an.numProperties; a >= 1; a--) if (isOurAnimator(an.property(a).name)) { an.property(a).remove(); n++; }
        var fx = layer.property("ADBE Effect Parade");
        for (var i = fx.numProperties; i >= 1; i--) if (fx.property(i).name.indexOf("Physics: ") === 0) fx.property(i).remove();
    }
    var keyed = rec && rec.keyed ? rec.keyed.split("|") : [];
    for (var k = 0; k < keyed.length; k++) {
        var parts = keyed[k].split("@"), vals = (parts[1] || "").split(",");
        var px = parseFloat(vals[0]), py = parseFloat(vals[1]), rr = parseFloat(vals[2]);
        if (parts[0] === "L") {
            var tr = layer.property("ADBE Transform Group"), P = tr.property("ADBE Position"), R = tr.property("ADBE Rotate Z");
            if (P.dimensionsSeparated) { clearKeys(P.getSeparationFollower(0)); clearKeys(P.getSeparationFollower(1)); P.getSeparationFollower(0).setValue(px); P.getSeparationFollower(1).setValue(py); }
            else { clearKeys(P); var pv = P.value; P.setValue(pv.length === 3 ? [px, py, pv[2]] : [px, py]); }
            clearKeys(R); R.setValue(rr); n++;
        } else if (parts[0].indexOf("g:") === 0) {
            var g = groupByPath(layer, parts[0].substring(2).split("."));
            if (!g) continue;
            var gt = groupXform(g), GP = gt.property("ADBE Vector Position"), GR = gt.property("ADBE Vector Rotation");
            clearKeys(GP); GP.setValue([px, py]); clearKeys(GR); GR.setValue(rr); n++;
        }
    }
    layer.comment = stripRecord(layer.comment || "");
    return n;
}

var BASED_ON = { Letters: 2, Words: 3, Lines: 4 };      // Characters Excluding Spaces, Words, Lines
var ANCHOR_GROUP = { Letters: 1, Words: 2, Lines: 3 };  // Character, Word, Line
var SPLIT = { Letters: "Letter", Words: "Word", Lines: "Line" };
function setSelector(sel, piece, mode) {
    var adv = sel.property("ADBE Text Range Advanced");
    adv.property("ADBE Text Range Units").setValue(2);                // Index
    adv.property("ADBE Text Range Type2").setValue(BASED_ON[mode]);
    sel.property("ADBE Text Index Start").setValue(piece.idx);
    sel.property("ADBE Text Index End").setValue(piece.idx + 1);
}
function keyChannel(prop, times, vals, frames) {
    var t = [], v = [];
    for (var i = 0; i < frames.length; i++) { t.push(times[frames[i]]); v.push(vals[frames[i]]); }
    if (t.length === 1) { prop.setValue(v[0]); return 0; }
    prop.setValuesAtTimes(t, v);
    // New keys take After Effects' default interpolation; only touch them if that isn't linear.
    var L = KeyframeInterpolationType.LINEAR, n = prop.numKeys;
    if (prop.keyOutInterpolationType(1) !== L || prop.keyInInterpolationType(n) !== L || (n > 2 && prop.keyInInterpolationType(2) !== L))
        for (var k = 1; k <= n; k++) prop.setInterpolationTypeAtKey(k, L, L);
    return t.length;
}

// ── The bake. opt: { textMode, shapeMode, startAt, launch, ending, keepInFrame, P, colliders: [{layer, outline, side}] }
function bakeJam(comp, layers, opt, report) {
    var notes = [], i;
    var t0 = comp.time;
    if (opt.startAt !== "Playhead") { t0 = 1e9; for (i = 0; i < layers.length; i++) t0 = Math.min(t0, layers[i].inPoint); }
    var colliderSet = {};
    for (i = 0; i < (opt.colliders || []).length; i++) colliderSet[opt.colliders[i].layer.index] = true;
    var targets = [];
    for (i = 0; i < layers.length; i++) if (!colliderSet[layers[i].index]) targets.push(layers[i]);
    if (!targets.length) return { err: "Select the layers to jam (colliders don't count)." };

    report("Measuring…");
    // A re-bake starts from the layout as it was: take earlier TextJam keys off first (remembering
    // the user's own Grouping Alignment, which the first bake saved).
    var priorAlign = {};
    for (i = 0; i < targets.length; i++) {
        var rq = readRecord(targets[i]);
        if (rq && rq.align) priorAlign[targets[i].index] = rq.align;
        if (rq || (isText(targets[i]) && hasOldJam(targets[i]))) removeJam(targets[i], true);
    }
    var pieces = collectPieces(comp, targets, opt.textMode, opt.shapeMode, t0, notes);
    if (!pieces.length) return { err: "Nothing to jam. " + notes.join(". ") };
    if (pieces.length > 600) return { err: pieces.length + " pieces is too many; try bigger pieces." };

    var P = opt.P, fps = comp.frameRate, rest = [], radii = [], halves = [], angles = [], letterR = 0, nText = 0;
    for (i = 0; i < pieces.length; i++) {
        var pc = pieces[i];
        rest.push({ x: pc.x, y: pc.y });
        halves.push([pc.hw, pc.hh]); angles.push(pc.angle);
        radii.push(0.5 * Math.sqrt(4 * pc.hw * pc.hh) * P.size);
        if (pc.kind === "text") { letterR += 0.5 * Math.sqrt(pc.lineH * 0.55 * pc.lineH * 0.8); nText++; }
    }
    if (nText) letterR /= nText;
    else { var rs = radii.slice(0).sort(function (a, b) { return a - b; }); letterR = rs[Math.floor(rs.length / 2)] / P.size; }
    letterR *= P.size;

    var frames = Math.max(2, Math.round(P.duration * fps));
    var colFrames = null;
    if (opt.colliders && opt.colliders.length) {
        report("Reading " + opt.colliders.length + " collider" + (opt.colliders.length === 1 ? "" : "s") + "…");
        colFrames = sampleColliders(opt.colliders, t0, fps, frames);
        var any = false; for (i = 0; i < colFrames.length && !any; i++) if (colFrames[i].length) any = true;
        if (!any) { notes.push("the colliders have no outline to hit"); colFrames = null; }
    }
    report("Simulating " + pieces.length + " pieces…");
    var sim = tjSimulate(rest, radii, P, fps, {
        bounds: opt.keepInFrame ? { l: 0, t: 0, r: comp.width, b: comp.height } : null,
        letterR: letterR, halfSizes: halves, baseAngles: angles,
        start: opt.launch, ending: opt.ending, colliders: colFrames ? { frames: colFrames } : null
    });
    var times = [];
    for (var f = 0; f < sim.frames; f++) times.push(t0 + f / fps);

    report("Writing keyframes…");
    var nKeys = 0, byLayer = {}, order = [];
    for (i = 0; i < pieces.length; i++) { var id = pieces[i].layer.index; if (!byLayer[id]) { byLayer[id] = { layer: pieces[i].layer, list: [] }; order.push(id); } byLayer[id].list.push(i); }
    var land = opt.ending !== "stay", launchHold = opt.launch !== "layout";
    for (var oi = 0; oi < order.length; oi++) {
        var entry = byLayer[order[oi]], L = entry.layer, moves = layerMoves(L), keyed = [], origAlign = null;
        var Ms = [], Ps = [], flat = is3DChain(L);
        for (f = 0; f < sim.frames; f++) {
            if (!moves && f > 0) { Ms.push(Ms[0]); Ps.push(Ps[0]); continue; }
            Ms.push(layerMatrix(L, times[f], flat)); Ps.push(parentMatrix(L, times[f], flat));
        }
        var anims = null;
        if (isText(L) && opt.textMode !== "Whole layer") {
            try { var av = alignProp(L).value; origAlign = [av[0], av[1]]; } catch (eV) {}
            if (priorAlign[L.index]) { var pa = priorAlign[L.index].split(","); origAlign = [parseFloat(pa[0]) || 0, parseFloat(pa[1]) || 0]; }
            // Letters, words and lines turn about their own centre: grouped per piece, with the pivot
            // raised half a line to mid-cap (where the simulation puts it). At rest it changes nothing.
            try { textGroup(L).property("ADBE Text More Options").property("ADBE Text Anchor Point Option").setValue(ANCHOR_GROUP[opt.textMode]); } catch (eA) {}
            try { alignProp(L).setValue([0, -50]); } catch (eG) {}
            anims = animatorsOf(L);
        }
        for (var e = 0; e < entry.list.length; e++) {
            var pi = entry.list[e], p = pieces[pi], lf = sim.launchFrame[pi], posV = [], rotV = [];
            if (p.kind === "text") {
                var anim = anims.addProperty("ADBE Text Animator");
                anim.name = ANIM_PREFIX + (e + 1);
                var sel = anim.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
                setSelector(sel, p.piece, p.mode);
                var props = anim.property("ADBE Text Animator Properties");
                var posP = props.addProperty("ADBE Text Position 3D"), rotP = props.addProperty("ADBE Text Rotation");
                var three = posP.value && posP.value.length === 3;
                for (f = 0; f < sim.frames; f++) {
                    var M = Ms[f], sg = mDet(M) < 0 ? -1 : 1;
                    // Where the piece's centre is in layer space, minus where it rests: the animator offset.
                    var d = mLinInv(M, sim.pos[pi][f][0] - M[4], sim.pos[pi][f][1] - M[5]), dx = d[0] - p.restL[0], dy = d[1] - p.restL[1];
                    if (land && f === sim.frames - 1 && !moves) { dx = 0; dy = 0; }
                    posV.push(three ? [dx, dy, 0] : [dx, dy]); rotV.push(sg * sim.rot[pi][f]);
                }
                // thin to 0.5 px in the comp (layer px are scaled by the layer and its parents)
                var tolL = 0.5 / Math.max(1e-6, Math.sqrt(Math.abs(mDet(Ms[0]))));
                nKeys += keyChannel(posP, times, posV, tjReduce(posV, tolL, [lf]));
                nKeys += keyChannel(rotP, times, rotV, tjReduce(rotV, 0.5, [lf]));
                if (launchHold && lf > 0) {
                    var opP = props.addProperty("ADBE Text Opacity");
                    opP.setValuesAtTimes([times[lf - 1], times[lf]], [0, 100]);
                    for (var ok = 1; ok <= opP.numKeys; ok++) opP.setInterpolationTypeAtKey(ok, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
                    nKeys += 2;
                }
            } else {
                // Group or layer: key its own Position and Rotation so its centre follows the piece and it
                // turns about that centre (rotation happens about its anchor, so the position makes up the difference).
                var isG = p.kind === "group", gtr = isG ? groupXform(p.group) : null;
                var Pp = isG ? gtr.property("ADBE Vector Position") : L.property("ADBE Transform Group").property("ADBE Position");
                var Rp = isG ? gtr.property("ADBE Vector Rotation") : L.property("ADBE Transform Group").property("ADBE Rotate Z");
                var p0 = isG ? vAt(Pp, t0) : layerPosAt(L, t0), r0 = vAt(Rp, t0);
                keyed.push((isG ? "g:" + p.path.join(".") : "L") + "@" + p0[0] + "," + p0[1] + "," + r0);
                for (f = 0; f < sim.frames; f++) {
                    // the matrix of the space the position lives in (layer for a top group, parent layer for a layer)
                    var PM = isG ? Ms[f] : Ps[f];
                    if (isG) for (var pg = 0; pg < p.parentGroups.length; pg++) PM = mMul(PM, groupLocal(p.parentGroups[pg], times[f]));
                    var sgn = mDet(PM) < 0 ? -1 : 1, th = sim.rot[pi][f] * Math.PI / 180;
                    var A = mApply(PM, p0[0], p0[1]);                       // the pivot in the comp
                    var cx = rest[pi].x - A[0], cy = rest[pi].y - A[1];      // centre relative to the pivot, at rest
                    var tx = sim.pos[pi][f][0] - A[0] - (Math.cos(th) * cx - Math.sin(th) * cy);
                    var ty = sim.pos[pi][f][1] - A[1] - (Math.sin(th) * cx + Math.cos(th) * cy);
                    var dl = mLinInv(PM, tx, ty);
                    var nx = p0[0] + dl[0], ny = p0[1] + dl[1];
                    if (land && f === sim.frames - 1 && !moves) { nx = p0[0]; ny = p0[1]; }
                    posV.push([nx, ny]); rotV.push(r0 + sgn * sim.rot[pi][f]);
                }
                // Thin to 0.5 px in the comp. The rotation is thinned tighter when the anchor is far from
                // the centre (a small angle error swings the centre round the anchor), and every frame keyed
                // for either channel is keyed for both, so position and rotation always agree.
                var PM0 = isG ? Ms[0] : Ps[0];
                if (isG) for (var pg0 = 0; pg0 < p.parentGroups.length; pg0++) PM0 = mMul(PM0, groupLocal(p.parentGroups[pg0], t0));
                var A0 = mApply(PM0, p0[0], p0[1]), lever = Math.sqrt(Math.pow(rest[pi].x - A0[0], 2) + Math.pow(rest[pi].y - A0[1], 2));
                var tolP = 0.4 / Math.max(1e-6, Math.sqrt(Math.abs(mDet(PM0)))), tolR = Math.min(0.5, 0.2 / Math.max(1, lever) * 180 / Math.PI);
                var pIdx = tjReduce(posV, tolP, [lf]), rIdx = tjReduce(rotV, tolR, [lf]), both = {}, uni = [];
                for (var q1 = 0; q1 < pIdx.length; q1++) both[pIdx[q1]] = true;
                for (var q2 = 0; q2 < rIdx.length; q2++) both[rIdx[q2]] = true;
                for (var q3 = 0; q3 < posV.length; q3++) if (both[q3]) uni.push(q3);
                pIdx = uni; rIdx = uni;
                if (!isG && Pp.dimensionsSeparated) {
                    var xs = [], ys = []; for (f = 0; f < posV.length; f++) { xs.push(posV[f][0]); ys.push(posV[f][1]); }
                    nKeys += keyChannel(Pp.getSeparationFollower(0), times, xs, pIdx) + keyChannel(Pp.getSeparationFollower(1), times, ys, pIdx);
                } else {
                    var dims = Pp.value.length, pv3 = [];
                    for (f = 0; f < posV.length; f++) pv3.push(dims === 3 ? [posV[f][0], posV[f][1], Pp.value[2]] : posV[f]);
                    nKeys += keyChannel(Pp, times, pv3, pIdx);
                }
                nKeys += keyChannel(Rp, times, rotV, rIdx);
            }
        }
        writeRecord(L, opt, { align: origAlign, keyed: keyed });
    }
    var boxText = false; for (i = 0; i < pieces.length; i++) if (pieces[i].boxText) boxText = true;
    return { pieces: pieces.length, layers: order.length, keys: nKeys, start: t0, end: t0 + (sim.frames - 1) / fps, sim: sim, notes: notes, boxText: boxText };
}

// ------------------------------------------------------------
// UI
// ------------------------------------------------------------
var TEXT_MODES = ["Letters", "Words", "Lines", "Whole layer"];
var SHAPE_MODES = ["Groups", "Sub-groups", "Whole layer"];
var LAUNCHES = [["point", "From a point"], ["layout", "From the layout"]];
var ENDINGS = [["land", "Land on the layout"], ["stay", "Stay where they fall"]];
function pairIndex(list, key) { for (var i = 0; i < list.length; i++) if (list[i][0] === key) return i; return 0; }
function pairLabels(list) { var o = []; for (var i = 0; i < list.length; i++) o.push(list[i][1]); return o; }

function buildUI() {
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", TOOL, undefined, { resizeable: true });
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 8;
    win.margins = 10;

    function dd(parent, label, items, saved, width) {
        var g = parent.add("group"); g.alignChildren = ["left", "center"]; g.spacing = 4;
        var l = g.add("statictext", undefined, label); l.preferredSize.width = width || 62;
        var d = g.add("dropdownlist", undefined, items); d.selection = Math.max(0, indexOf(items, saved));
        return d;
    }
    var pP = win.add("panel", undefined, "Pieces");
    pP.alignChildren = ["fill", "top"]; pP.margins = [10, 14, 10, 8]; pP.spacing = 4;
    var r1 = pP.add("group"); r1.alignChildren = ["left", "center"];
    var textDD = dd(r1, "Text into", TEXT_MODES, getSetting("textMode", { Letter: "Letters", Word: "Words", Line: "Lines" }[getSetting("mode", "Letter")] || "Letters"));
    var shapeDD = dd(r1, "Shapes into", SHAPE_MODES, getSetting("shapeMode", "Groups"), 70);
    var r2 = pP.add("group"); r2.alignChildren = ["left", "center"];
    var launchDD = dd(r2, "Launch", pairLabels(LAUNCHES), LAUNCHES[pairIndex(LAUNCHES, getSetting("launch", "point"))][1]);
    var endDD = dd(r2, "Ending", pairLabels(ENDINGS), ENDINGS[pairIndex(ENDINGS, getSetting("ending", "land"))][1], 46);
    var r3 = pP.add("group"); r3.alignChildren = ["left", "center"];
    var startDD = dd(r3, "Start at", ["Layer in-point", "Playhead"], getSetting("start", "Layer in-point"));
    textDD.helpTip = "What a piece is on a text layer: each letter, word or line, or the whole layer";
    shapeDD.helpTip = "What a piece is on a shape layer: each group, each group inside a group, or the whole layer. Other layers always move whole.";
    launchDD.helpTip = "From a point: everything bursts out from the middle. From the layout: each piece starts where it is; Burst kicks them outward (0 = they just drop).";
    endDD.helpTip = "Land on the layout: every piece glides home and lands exactly on the last frame. Stay where they fall: pure physics, they come to rest wherever they end up.";

    var fields = {};
    function row(parent, d) {
        var g = parent.add("group");
        g.alignment = ["fill", "top"]; g.alignChildren = ["left", "center"];
        var l = g.add("statictext", undefined, d.label); l.preferredSize.width = 112;
        var start = parseFloat(getSetting(d.key, d.def)); if (isNaN(start)) start = d.def;
        start = Math.max(d.min, Math.min(d.max, start));
        var sl = g.add("slider", undefined, start, d.min, d.max); sl.alignment = ["fill", "center"]; sl.preferredSize.width = 110;
        var t = g.add("edittext", undefined, start.toFixed(d.dec)); t.characters = 6; t.alignment = ["right", "center"];
        sl.onChanging = function () { t.text = sl.value.toFixed(d.dec); };
        sl.onChange = function () { t.text = sl.value.toFixed(d.dec); setSetting(d.key, t.text); };
        t.onChange = function () {
            var v = parseFloat(t.text); if (isNaN(v)) v = sl.value;
            v = Math.max(d.min, Math.min(d.max, v)); t.text = v.toFixed(d.dec); sl.value = v; setSetting(d.key, t.text);
        };
        t._sl = sl; t._def = d; t._row = g;
        fields[d.key] = t;
        return g;
    }
    var pB = win.add("panel", undefined, "Burst");
    pB.alignChildren = ["fill", "top"]; pB.margins = [10, 14, 10, 8]; pB.spacing = 3;
    var pH = win.add("panel", undefined, "Settle");
    pH.alignChildren = ["fill", "top"]; pH.margins = [10, 14, 10, 8]; pH.spacing = 3;
    for (var i = 0; i < TJ_PARAMS.length; i++) {
        var d = TJ_PARAMS[i];
        if (d.key === "seed") continue;
        row(d.key === "settle" || d.key === "duration" || d.key === "size" ? pH : pB, d);
    }
    var seedRow = row(pH, TJ_PARAMS[TJ_PARAMS.length - 1]);
    var newSeed = seedRow.add("button", undefined, "New");
    newSeed.preferredSize.width = 44;
    newSeed.helpTip = "Pick a new random seed";
    newSeed.onClick = function () { var v = Math.floor(Math.random() * 9999); setField("seed", v); };

    // Colliders
    var pC = win.add("panel", undefined, "Colliders");
    pC.alignChildren = ["fill", "top"]; pC.margins = [10, 14, 10, 8]; pC.spacing = 4;
    var colList = pC.add("listbox", undefined, [], { multiselect: false });
    colList.preferredSize.height = 64;
    var cr = pC.add("group"); cr.alignChildren = ["left", "center"]; cr.spacing = 4;
    var outlineDD = cr.add("dropdownlist", undefined, OUTLINES); outlineDD.selection = Math.max(0, indexOf(OUTLINES, getSetting("outline", "Auto")));
    var sideDD = cr.add("dropdownlist", undefined, SIDES); sideDD.selection = Math.max(0, indexOf(SIDES, getSetting("side", "Obstacle")));
    outlineDD.helpTip = "The outline pieces hit. Auto: masks if the layer has any, else its shape paths, else its bounds. Track matte: the outline of the layer's matte.";
    sideDD.helpTip = "Obstacle: pieces stay outside. Container: pieces stay inside (an inverted mask or matte swaps this).";
    var cb = pC.add("group"); cb.alignChildren = ["left", "center"]; cb.spacing = 4;
    var addCol = cb.add("button", undefined, "Add selected"), remCol = cb.add("button", undefined, "Take out"), clrCol = cb.add("button", undefined, "Clear list");
    remCol.helpTip = "Take the chosen collider out of the list";
    addCol.helpTip = "Use the selected layers as colliders (they aren't jammed themselves)";
    var colliders = [];   // { comp, layer, outline, side }
    function colLabel(c) { return c.layer.name + "  ·  " + c.outline + "  ·  " + c.side; }
    function refreshCols() {
        var keep = [];
        for (var i = 0; i < colliders.length; i++) { try { if (colliders[i].layer && colliders[i].layer.name !== undefined) keep.push(colliders[i]); } catch (e) {} }
        colliders = keep;
        colList.removeAll();
        for (var j = 0; j < colliders.length; j++) colList.add("item", colLabel(colliders[j]));
    }
    function colsForComp(comp) { var o = []; for (var i = 0; i < colliders.length; i++) { try { if (colliders[i].layer.containingComp === comp) o.push(colliders[i]); } catch (e) {} } return o; }
    addCol.onClick = function () {
        var comp = app.project.activeItem;
        if (!(comp instanceof CompItem) || !comp.selectedLayers.length) { setStatus("Select the layers to use as colliders.", false); return; }
        var added = 0;
        for (var i = 0; i < comp.selectedLayers.length; i++) {
            var L = comp.selectedLayers[i], dup = false;
            for (var j = 0; j < colliders.length; j++) if (colliders[j].layer === L) { dup = true; colliders[j].outline = outlineDD.selection.text; colliders[j].side = sideDD.selection.text; }
            if (!dup) { colliders.push({ layer: L, outline: outlineDD.selection.text, side: sideDD.selection.text }); added++; }
        }
        refreshCols();
        setStatus(added ? "Added " + added + " collider" + (added === 1 ? "" : "s") + "." : "Updated the colliders.", true);
    };
    remCol.onClick = function () { if (colList.selection) { colliders.splice(colList.selection.index, 1); refreshCols(); } };
    clrCol.onClick = function () { colliders = []; refreshCols(); };
    function applyToSelectedCol() { if (colList.selection) { var c = colliders[colList.selection.index]; c.outline = outlineDD.selection.text; c.side = sideDD.selection.text; var k = colList.selection.index; refreshCols(); colList.selection = k; } }
    outlineDD.onChange = function () { setSetting("outline", outlineDD.selection.text); applyToSelectedCol(); };
    sideDD.onChange = function () { setSetting("side", sideDD.selection.text); applyToSelectedCol(); };
    colList.onChange = function () { if (colList.selection) { var c = colliders[colList.selection.index]; outlineDD.selection = indexOf(OUTLINES, c.outline); sideDD.selection = indexOf(SIDES, c.side); } };

    var frameCb = win.add("checkbox", undefined, "Keep in frame (the comp edges are a container too)");
    frameCb.value = getSetting("frame", "true") !== "false";
    frameCb.onClick = function () { setSetting("frame", frameCb.value); };

    var btns = win.add("group");
    btns.alignment = ["fill", "top"];
    var applyBtn = btns.add("button", undefined, "Apply & Bake");
    var readBtn = btns.add("button", undefined, "Read layer");
    var removeBtn = btns.add("button", undefined, "Remove");
    readBtn.helpTip = "Load the settings (and colliders) a selected layer was baked with";

    var status = win.add("statictext", undefined, "Select text, shape or any other layers.", { multiline: true });
    status.preferredSize.height = 44;
    function setStatus(msg, ok) {
        status.text = msg;
        try { status.graphics.foregroundColor = status.graphics.newPen(status.graphics.PenType.SOLID_COLOR, ok === false ? [0.95, 0.45, 0.4] : [0.6, 0.85, 0.65], 1); } catch (e) {}
        try { win.update && win.update(); } catch (e2) {}
    }
    function setField(k, v) { var t = fields[k]; if (!t) return; var d = t._def; v = Math.max(d.min, Math.min(d.max, parseFloat(v))); if (isNaN(v)) return; t.text = v.toFixed(d.dec); t._sl.value = v; setSetting(k, t.text); }
    function readParams() { var p = {}; for (var k in fields) p[k] = parseFloat(fields[k].text); return tjClampParams(p); }
    function syncEnding() { var stay = endDD.selection && endDD.selection.index === 1; try { fields.settle._row.enabled = !stay; } catch (e) {} }
    textDD.onChange = function () { if (textDD.selection) setSetting("textMode", textDD.selection.text); };
    shapeDD.onChange = function () { if (shapeDD.selection) setSetting("shapeMode", shapeDD.selection.text); };
    launchDD.onChange = function () { if (launchDD.selection) setSetting("launch", LAUNCHES[launchDD.selection.index][0]); };
    endDD.onChange = function () { if (endDD.selection) setSetting("ending", ENDINGS[endDD.selection.index][0]); syncEnding(); };
    startDD.onChange = function () { if (startDD.selection) setSetting("start", startDD.selection.text); };
    syncEnding();

    function targets() {
        var comp = app.project.activeItem;
        if (!(comp instanceof CompItem)) return { err: "Open a composition first." };
        var sel = comp.selectedLayers;
        if (!sel.length) return { err: "Select the layers to jam: text, shape or any other layers." };
        var list = [];
        for (var i = 0; i < sel.length; i++) list.push(sel[i]);
        return { comp: comp, layers: list };
    }
    function currentOpt(comp) {
        return {
            textMode: textDD.selection ? textDD.selection.text : "Letters",
            shapeMode: shapeDD.selection ? shapeDD.selection.text : "Groups",
            startAt: startDD.selection && startDD.selection.index === 1 ? "Playhead" : "Layer in-point",
            launch: LAUNCHES[launchDD.selection ? launchDD.selection.index : 0][0],
            ending: ENDINGS[endDD.selection ? endDD.selection.index : 0][0],
            keepInFrame: frameCb.value, P: readParams(), colliders: colsForComp(comp)
        };
    }
    applyBtn.onClick = function () {
        var tg = targets();
        if (tg.err) { setStatus(tg.err, false); return; }
        refreshCols();
        var opt = currentOpt(tg.comp), t0 = new Date().getTime(), r;
        app.beginUndoGroup(TOOL + " · Bake");
        try { r = bakeJam(tg.comp, tg.layers, opt, function (m) { setStatus(m, true); }); }
        catch (e) { r = { err: "Error: " + e.toString() + (e.line ? " (line " + e.line + ")" : "") }; }
        app.endUndoGroup();
        if (r.err) { setStatus(r.err, false); return; }
        var secs = ((new Date().getTime() - t0) / 1000).toFixed(1);
        setStatus("Baked " + r.pieces + " piece" + (r.pieces === 1 ? "" : "s") + (r.layers > 1 ? " on " + r.layers + " layers" : "") + ", " + r.keys + " keys, " +
            fmt(r.start) + "–" + fmt(r.end) + " (" + secs + " s)." + (r.boxText ? " Box text: placed by typed line breaks." : "") +
            (r.sim.stats.staggerScaled ? " Stagger shortened to fit." : "") + (r.notes.length ? " Note: " + r.notes.join("; ") + "." : ""), true);
    };
    readBtn.onClick = function () {
        var tg = targets();
        if (tg.err) { setStatus(tg.err, false); return; }
        var rec = null, L = null;
        for (var i = 0; i < tg.layers.length && !rec; i++) { rec = readRecord(tg.layers[i]); L = tg.layers[i]; }
        if (!rec) { setStatus("None of the selected layers has been baked with TextJam 4 yet.", false); return; }
        for (var k in fields) if (rec[k] !== undefined) setField(k, rec[k]);
        if (rec.text) { var ti = indexOf(TEXT_MODES, rec.text); if (ti >= 0) { textDD.selection = ti; setSetting("textMode", rec.text); } }
        if (rec.shapes) { var si = indexOf(SHAPE_MODES, rec.shapes); if (si >= 0) { shapeDD.selection = si; setSetting("shapeMode", rec.shapes); } }
        if (rec.launch) { launchDD.selection = pairIndex(LAUNCHES, rec.launch); setSetting("launch", rec.launch); }
        if (rec.end) { endDD.selection = pairIndex(ENDINGS, rec.end); setSetting("ending", rec.end); }
        if (rec.start) startDD.selection = rec.start === "Playhead" ? 1 : 0;
        if (rec.frame !== undefined) { frameCb.value = rec.frame === "1"; setSetting("frame", frameCb.value); }
        var missing = 0;
        if (rec.colliders) {
            var cs = rec.colliders.split("|"), found = [];
            for (var c = 0; c < cs.length; c++) {
                var bits = cs[c].split("~"), nm = decodeURIComponent(bits[0]), hit = null;
                for (var j = 1; j <= tg.comp.numLayers && !hit; j++) if (tg.comp.layer(j).name === nm) hit = tg.comp.layer(j);
                if (hit) found.push({ layer: hit, outline: bits[1] || "Auto", side: bits[2] || "Obstacle" }); else missing++;
            }
            colliders = found; refreshCols();
        }
        syncEnding();
        setStatus("Loaded the settings from " + L.name + "." + (missing ? " " + missing + " collider" + (missing === 1 ? " wasn't" : "s weren't") + " found in this comp." : ""), true);
    };
    removeBtn.onClick = function () {
        var tg = targets();
        if (tg.err) { setStatus(tg.err, false); return; }
        app.beginUndoGroup(TOOL + " · Remove");
        var n = 0;
        try { for (var i = 0; i < tg.layers.length; i++) n += removeJam(tg.layers[i]); } finally { app.endUndoGroup(); }
        setStatus(n ? "Removed TextJam from " + n + " piece" + (n === 1 ? "" : "s") + "." : "No TextJam on the selected layers.", n > 0);
    };

    DP.footer(win, { id: "textjam", name: TOOL, version: VERSION });
    if (typeof $.global.__dpTestHook === "function") { try { $.global.__dpTestHook("textjam_api", { tjSimulate: tjSimulate, tjSplit: tjSplit, tjReduce: tjReduce, bakeJam: bakeJam, removeJam: removeJam, measurePieces: measurePieces, readRecord: readRecord, setField: setField, defaults: tjDefaults, setKeepInFrame: function (v) { frameCb.value = !!v; setSetting("frame", frameCb.value); }, colliderOutlines: colliderOutlines, collectPieces: collectPieces, layerMatrix: layerMatrix, addCollider: function (L, o, s) { colliders.push({ layer: L, outline: o, side: s }); refreshCols(); }, clearColliders: function () { colliders = []; refreshCols(); } }); } catch (eH) {} }

    win.onResizing = win.onResize = function () { this.layout.resize(); };
    if (win instanceof Window) { win.center(); win.show(); }
    else { win.layout.layout(true); win.layout.resize(); }
}

function indexOf(a, v) { for (var i = 0; i < a.length; i++) if (a[i] === v) return i; return -1; }
function fmt(t) { return t.toFixed(2) + " s"; }

buildUI();
})(this);
