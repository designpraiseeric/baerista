/*
 * TextJam.jsx — v4.0.0
 * Letters, words or lines burst out, collide like solid objects, and settle into place.
 *
 * How it moves (TJ_CORE below, shared with the Node tests):
 *   · Pieces launch from just around the centre of the text, spread out so they don't start
 *     inside each other, each heading roughly towards its own side with some lift and spin.
 *   · While flying they have mass (bigger pieces push smaller ones harder), gravity, air drag
 *     and real collisions, with spin from glancing hits.
 *   · Then a spring pulls each piece home, fading in gradually and starting from the piece's
 *     own speed, so there is no freeze or snap. Collisions fade out as the spring takes over,
 *     so pieces can slide past each other into their slots, and every piece lands exactly,
 *     at rest, upright, on the last frame.
 *   · One text animator per piece (position, rotation, opacity), keyed from the layer's
 *     in-point or the playhead, with the keyframes thinned to what the motion needs.
 *
 * Author: DesignPraise (@designpraiseeric) · MIT License
 */

(function (thisObj) {
var TOOL = "TextJam", VERSION = "4.0.0";
var SETTINGS = "DesignPraise_TextJam";
var ANIM_PREFIX = "TextJam ";

    // ── DesignPraise core (brand mark + update check) ── injected by build.py; edit lib/dp-core.jsxinc ──
    var DP = (function () {
        var REGISTRY = "https://raw.githubusercontent.com/designpraiseeric/baerista/main/registry.json";
        var RAW_BASE = "https://raw.githubusercontent.com/designpraiseeric/baerista/main/";
        var SITE = "https://designpraiseeric.pages.dev/soon";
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
              ref: "Isaiah 53:5", verse: "He was wounded for our transgressions, he was bruised for our iniquities… and with his stripes we are healed." },
            { id: "easter", kind: "feast", from: e, to: add(e, 1), title: "Happy Easter", accent: AMBER,
              line: "Christ is risen. Death did not have the last word.",
              ref: "Matthew 28:6", verse: "He is not here: for he is risen, as he said." },
            { id: "palmsunday", kind: "feast", from: add(e, -7), to: add(e, -7), title: "Palm Sunday", accent: LILAC,
              line: "The King came riding in humility.",
              ref: "Matthew 21:9", verse: "Hosanna to the Son of David: Blessed is he that cometh in the name of the Lord." },
            { id: "ascension", kind: "feast", from: add(e, 39), to: add(e, 39), title: "Ascension Day", accent: LILAC,
              line: "Christ reigns, and he is coming again.",
              ref: "Acts 1:11", verse: "This same Jesus, which is taken up from you into heaven, shall so come in like manner as ye have seen him go into heaven." },
            { id: "pentecost", kind: "feast", from: add(e, 49), to: add(e, 50), title: "Pentecost", accent: AMBER,
              line: "Celebrating the gift of the Holy Spirit.",
              ref: "Acts 2:4", verse: "And they were all filled with the Holy Ghost." },
            { id: "trinity", kind: "feast", from: add(e, 56), to: add(e, 56), title: "Trinity Sunday", accent: LILAC,
              line: "One God, Father, Son and Holy Spirit.",
              ref: "2 Corinthians 13:14", verse: "The grace of the Lord Jesus Christ, and the love of God, and the communion of the Holy Ghost, be with you all." },
            { id: "christmas", kind: "feast", from: ymd(y, 12, 24), to: ymd(y, 12, 30), title: "Merry Christmas", accent: AMBER,
              line: "God with us. Joy to you and yours this Christmas.",
              ref: "Luke 2:11", verse: "For unto you is born this day in the city of David a Saviour, which is Christ the Lord." },
            { id: "advent", kind: "season", from: adv, to: ymd(y, 12, 23), title: "Advent", accent: LILAC,
              line: "Waiting, with hope, for the coming of Christ.",
              ref: "Isaiah 9:2", verse: "The people that walked in darkness have seen a great light." },
            { id: "watchnight", kind: "season", from: ymd(y, 12, 31), to: ymd(y, 12, 31), title: "Goodbye, " + y, accent: AQUA,
              line: "Thank you for this year. See you in the next.",
              ref: "Psalm 90:12", verse: "So teach us to number our days, that we may apply our hearts unto wisdom." },
            { id: "newyear", kind: "feast", from: ymd(y, 1, 1), to: ymd(y, 1, 3), title: "Happy New Year", accent: AQUA,
              line: "A new year to make good things, by God’s mercy.",
              ref: "Lamentations 3:22–23", verse: "His compassions fail not. They are new every morning: great is thy faithfulness." },
            { id: "epiphany", kind: "feast", from: ymd(y, 1, 6), to: ymd(y, 1, 6), title: "Epiphany", accent: AMBER,
              line: "The light of Christ, shown to every nation.",
              ref: "Isaiah 60:3", verse: "And the Gentiles shall come to thy light, and kings to the brightness of thy rising." },
            { id: "reformation", kind: "feast", from: ymd(y, 10, 31), to: ymd(y, 10, 31), title: "Reformation Day", accent: AMBER,
              line: "Giving thanks for the recovery of the gospel of grace.",
              ref: "Romans 1:17", verse: "The just shall live by faith." },
            { id: "mothering", kind: "civic", from: add(e, -21), to: add(e, -21), title: "Happy Mothering Sunday", accent: LILAC,
              line: "To every mother: thank you.",
              ref: "Proverbs 31:28", verse: "Her children arise up, and call her blessed." },
            { id: "fathers", kind: "civic", from: nthSunday(y, 6, 3), to: nthSunday(y, 6, 3), title: "Happy Father’s Day", accent: LILAC,
              line: "To every father: thank you.",
              ref: "Psalm 103:13", verse: "Like as a father pitieth his children, so the LORD pitieth them that fear him." },
            { id: "independence", kind: "civic", from: ymd(y, 10, 1), to: ymd(y, 10, 1), title: "Happy Independence Day, Nigeria", accent: NG_GREEN,
              line: "Praying for peace and good leadership across our land.",
              ref: "Psalm 33:12", verse: "Blessed is the nation whose God is the LORD." },
            { id: "democracy", kind: "civic", from: ymd(y, 6, 12), to: ymd(y, 6, 12), title: "Happy Democracy Day", accent: NG_GREEN,
              line: "Praying for justice and freedom in Nigeria.",
              ref: "Proverbs 14:34", verse: "Righteousness exalteth a nation." },
            { id: "workers", kind: "civic", from: ymd(y, 5, 1), to: ymd(y, 5, 1), title: "Happy Workers’ Day", accent: NG_GREEN,
              line: "Here’s to everyone who builds, mends and makes.",
              ref: "Colossians 3:23", verse: "And whatsoever ye do, do it heartily, as to the Lord, and not unto men." },
            { id: "children", kind: "civic", from: ymd(y, 5, 27), to: ymd(y, 5, 27), title: "Happy Children’s Day", accent: NG_GREEN,
              line: "Every child is a gift.",
              ref: "Psalm 127:3", verse: "Lo, children are an heritage of the LORD." },
            { id: "remembrance", kind: "solemn", from: ymd(y, 1, 15), to: ymd(y, 1, 15), title: "Armed Forces Remembrance Day", accent: "",
              line: "Remembering those who served and gave their lives for Nigeria.",
              ref: "John 15:13", verse: "Greater love hath no man than this, that a man lay down his life for his friends." },
            { id: "teachers", kind: "civic", from: ymd(y, 10, 5), to: ymd(y, 10, 5), title: "Happy Teachers\u2019 Day", accent: "",
              line: "To everyone who teaches, and to the ones who taught me: thank you.",
              ref: "Proverbs 9:9", verse: "Give instruction to a wise man, and he will be yet wiser: teach a just man, and he will increase in learning." }
        ];
        // Neighbourly greetings for Nigeria's Muslim public holidays: a wish of peace to neighbours,
        // with a verse on loving one's neighbour. (Eid-el-Maulud is left out: it honours Muhammad as prophet.)
        for (var f = 0; f < fitr.length; f++) list.push({ id: "eidfitr", kind: "neighbour", from: add(fitr[f], -1), to: add(fitr[f], 1), title: "Eid al-Fitr", accent: "",
              line: "Wishing our Muslim neighbours a peaceful holiday with family and friends.",
              ref: "Romans 12:18", verse: "If it be possible, as much as lieth in you, live peaceably with all men." });
        for (var a = 0; a < adha.length; a++) list.push({ id: "eidadha", kind: "neighbour", from: add(adha[a], -1), to: add(adha[a], 1), title: "Eid al-Adha", accent: "",
              line: "Wishing our Muslim neighbours a peaceful holiday with family and friends.",
              ref: "Matthew 22:39", verse: "Thou shalt love thy neighbour as thyself." });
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
        function findEntry(json, id) {
            var start = json.indexOf('"id": "' + id + '"');
            if (start < 0) start = json.indexOf('"id":"' + id + '"');
            if (start < 0) return null;
            var next = json.indexOf('"id":', start + 6);
            var block = json.substring(start, next < 0 ? json.length : next);
            function grab(key) {
                var m = new RegExp('"' + key + '"\\s*:\\s*"([^"]*)"').exec(block);
                return m ? m[1] : null;
            }
            return { version: grab("version"), path: grab("path"), sha256: grab("sha256"), changelog: grab("changelog") || "" };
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
            var entry = findEntry(json, meta.id);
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

        /** A quiet one-line greeting above the footer on special days. Click it for the verse. */
        function greeting(parent) {
            var s = season();
            if (!s) return null;
            var row = parent.add("group");
            row.orientation = "row";
            row.alignment = ["fill", "bottom"];
            row.alignChildren = ["left", "center"];
            row.margins = [0, 4, 0, 0];
            // The day's picture: downloaded once from the site into the user's data folder, shown from then on.
            var key = s.id === "advent" ? "advent-" + Math.max(1, Math.min(4, s.week || 1)) : s.id;
            var dir = Folder(Folder.userData.fsName + "/DesignPraise/seasons");
            var png = File(dir.fsName + "/" + key + ".png");
            if (png.exists && png.length > 100) {
                try { var im = row.add("image", undefined, png); im.helpTip = s.title; } catch (eI) {}
            } else if (netAllowed()) {
                var cb = "__dpSeasonArt_" + key;
                $.global[cb] = function () {
                    try { if (!dir.exists) dir.create(); } catch (eD) {}
                    sh((IS_WIN ? "curl.exe" : "curl") + ' -fsSL -m 6 -o "' + png.fsName + '" "' + ART_BASE + key + '.png"');
                };
                try { app.scheduleTask("try{$.global." + cb + "();}catch(e){}", 2500, false); } catch (eS) {}
            }
            var t = row.add("statictext", undefined, s.title + "  \u00b7  " + s.ref);
            t.alignment = ["fill", "center"];
            t.helpTip = s.line + "\n\n\u201c" + s.verse + "\u201d\n\u2014 " + s.ref + " (KJV)";
            try {
                t.graphics.font = ScriptUI.newFont("dialog", "BOLD", 10);
                // AE panels are dark: use the day's brightest colour so the line stays readable.
                var pick = null, best = 0, cs = s.colors || [s.accent];
                for (var ci = 0; ci < cs.length; ci++) { var L = lum(cs[ci]); if (L > best && L < 0.95) { best = L; pick = cs[ci]; } if (ci === 0 && L > 0.3) break; }
                t.graphics.foregroundColor = pick ? hexPen(t.graphics, pick) : t.graphics.newPen(t.graphics.PenType.SOLID_COLOR, [0.7, 0.7, 0.75], 1);
            } catch (e) {}
            t.addEventListener("click", function () {
                alert(s.title + "\n\n" + s.line + "\n\n\u201c" + s.verse + "\u201d\n\u2014 " + s.ref + " (KJV)\n\nFrom DesignPraise");
            });
            return row;
        }

        /** Adds the footer (update button + dp mark) to a ScriptUI container. */
        function footer(parent, meta) {
            greeting(parent);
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
                    badge._entry = json ? findEntry(json, meta.id) : null;
                }
                if (badge._entry) installUpdate(meta, badge._entry);
            };

            var ver = row.add("statictext", undefined, meta.name + " " + meta.version);
            ver.graphics.font = ScriptUI.newFont("dialog", "REGULAR", 9);
            try { ver.graphics.foregroundColor = ver.graphics.newPen(ver.graphics.PenType.SOLID_COLOR, [0.55, 0.55, 0.6], 1); } catch (e) {}

            var spacer = row.add("group");
            spacer.alignment = ["fill", "center"];

            var mark = row.add("iconbutton", undefined, ScriptUI.newImage(MARK_LILAC, MARK_LILAC, MARK_WHITE, MARK_WHITE), { style: "toolbutton" });
            mark.alignment = ["right", "center"];
            mark.helpTip = "designpraise — click to visit the site";
            mark.onClick = function () { openURL(SITE); };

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
// opts (optional): { bounds: {l, t, r, b} — the frame in layer space; pieces bounce off its edges,
//                    letterR: radius of a typical letter — bigger pieces spin proportionally less,
//                    halfSizes: [[halfWidth, halfHeight], …] — each piece's box, for the frame edges }
function tjSimulate(rest, radii, P, fps, opts) {
    opts = opts || {};
    var FR = opts.bounds || null;   // frame bounds (named apart from the grid's A/B lists)
    var n = rest.length, i, j;
    var frames = Math.max(2, Math.round(P.duration * fps));
    var T = frames / fps;                            // whole frames, so the last key lands on a frame
    var rng = tjRandom(P.seed);
    var stats = { collisions: 0, maxOverlap: 0, maxSpread: 0, finalSpread: 0, staggerScaled: false };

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
        pos[k] = [sx, sy];
        // Heading: towards the piece's own side of the text, jittered, with lift.
        // Ordered fan: each piece heads out towards its own side (so the gather doesn't cross over),
        // with a little jitter, and lift.
        var hx = (rest[k].x - ox) / spread * 1.6 + (rng() - 0.5) * 0.45, hy = (rest[k].y - oy) / spread * 1.2 + (rng() - 0.5) * 0.6 - P.lift * 1.2;
        var hl = Math.sqrt(hx * hx + hy * hy) || 1;
        var sp = P.burst * (0.65 + 0.7 * rng());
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
        homeT0[i] = Math.max(settleStart, launchT[i] + Math.min(0.25, T * 0.1));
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
            if (t >= T - 1e-9) { x = rest[r].x; y = rest[r].y; a = H0[r] ? H0[r].thEnd : 0; }
            outPos[r].push([x, y]); outRot[r].push(a);
            sp += Math.sqrt(Math.pow(x - ox, 2) + Math.pow(y - oy, 2));
        }
        if (sp / n > stats.maxSpread) stats.maxSpread = sp / n;
    }

    function collide(a, b) {
        var dx = pos[b][0] - pos[a][0], dy = pos[b][1] - pos[a][1];
        var md = (radii[a] + radii[b]);
        if (Math.abs(dx) >= md || Math.abs(dy) >= md) return;
        var d2 = dx * dx + dy * dy;
        if (d2 >= md * md) return;
        var strength = (1 - hNow[a]) * (1 - hNow[b]);
        strength *= strength;                         // fades to nothing smoothly as pieces settle
        if (strength <= 1e-5) return;
        var d = Math.sqrt(d2), nx, ny;
        if (d < 1e-6) { var g = (a * 7.13 + b * 3.71) % (Math.PI * 2); nx = Math.cos(g); ny = Math.sin(g); d = 0; }
        else { nx = dx / d; ny = dy / d; }
        stats.collisions++;
        stats.hits[a][curFrame] = true; stats.hits[b][curFrame] = true;
        var ia = 1 / mass[a], ib = 1 / mass[b], it = ia + ib;
        var ov = (md - d) * strength;
        if (ov > stats.maxOverlap) stats.maxOverlap = ov;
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
    function reachX(i, a) { var v = radii[i] * 0.85; if (HS) { var r = a * Math.PI / 180; v = Math.abs(HS[i][0] * Math.cos(r)) + Math.abs(HS[i][1] * Math.sin(r)); } return Math.min(v, (FR.r - FR.l) / 2); }
    function reachY(i, a) { var v = radii[i] * 0.85; if (HS) { var r = a * Math.PI / 180; v = Math.abs(HS[i][0] * Math.sin(r)) + Math.abs(HS[i][1] * Math.cos(r)); } return Math.min(v, (FR.b - FR.t) / 2); }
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

    var useGrid = n > 24, cell = meanR * 2.2;
    var dragK = 0.9;                              // air drag per second
    var t = 0;
    record(0);
    for (var f = 1; f <= frames; f++) {
        curFrame = f;
        for (var s = 0; s < SUB; s++) {
            t = ((f - 1) * SUB + s + 1) * dt; curT = t;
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
                if (!launched[i] || (H0[i] && hPrev[i] >= 1)) continue;
                var drag = Math.exp(-dragK * dt);
                vel[i][0] = vel[i][0] * drag;
                vel[i][1] = vel[i][1] * drag + P.gravity * dt;
                pos[i][0] += vel[i][0] * dt;
                pos[i][1] += vel[i][1] * dt;
                if (FR) bounceOffFrame(i);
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
            // Collisions (more passes for crowds).
            for (var pass = 0; pass < (n > 20 ? 3 : 2); pass++) {
                if (useGrid) {
                    var grid = {}, keys = [];
                    for (i = 0; i < n; i++) {
                        if (!launched[i] || hNow[i] >= 1) continue;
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
                        if (!launched[i] || hNow[i] >= 1) continue;
                        for (j = i + 1; j < n; j++) if (launched[j] && hNow[j] < 1) collide(i, j);
                    }
                }
            }
        }
        // Collisions can push a piece through an edge after it was enforced: put it back.
        if (FR) for (i = 0; i < n; i++) if (launched[i] && hNow[i] < 1) bounceOffFrame(i);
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

function activeTextLayer() {
    var comp = app.project.activeItem;
    if (!(comp instanceof CompItem)) return { err: "Open a composition first." };
    var sel = comp.selectedLayers;
    if (!sel.length) return { err: "Select a text layer." };
    if (!(sel[0] instanceof TextLayer)) return { err: "The selected layer isn't a text layer." };
    return { comp: comp, layer: sel[0] };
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
        var info = [];
        for (var li = 0; li < lines.length; li++) {
            if (!lines[li].replace(/\s/g, "")) { info.push(null); continue; }
            var lr = rect(lines[li], just), widths = [];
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
        res = { pos: pos, widths: wid, lineH: lineH, boxText: isBox };
    } finally {
        try { dup.remove(); } catch (e3) {}
        layer.enabled = wasOn;
    }
    return res;
}

function isOurAnimator(name) { return name.indexOf(ANIM_PREFIX) === 0 || name.indexOf("Physics_") === 0 || name.indexOf("FadeIn_") === 0; }

function removeJam(layer, keepAlign) {
    var n = 0, an = animatorsOf(layer);
    // Put Grouping Alignment back the way the user had it before TextJam centred it.
    var rec = readRecord(layer);
    if (!keepAlign && rec && rec.align) {
        var xy = rec.align.split(",");
        try { alignProp(layer).setValue([parseFloat(xy[0]) || 0, parseFloat(xy[1]) || 0]); } catch (eR) {}
    }
    for (var a = an.numProperties; a >= 1; a--) if (isOurAnimator(an.property(a).name)) { an.property(a).remove(); n++; }
    var fx = layer.property("ADBE Effect Parade");
    for (var i = fx.numProperties; i >= 1; i--) if (fx.property(i).name.indexOf("Physics: ") === 0) fx.property(i).remove();
    layer.comment = stripRecord(layer.comment || "");
    return n;
}

// Settings kept on the layer's comment as one line: "TextJam 4: mode=Letter; duration=2.5; …"
function stripRecord(c) { return String(c).replace(/(^|\r?\n)TextJam \d+:[^\r\n]*/g, "").replace(/^\s+|\s+$/g, ""); }
function alignProp(layer) { return textGroup(layer).property("ADBE Text More Options").property("ADBE Text Anchor Point Align"); }
function writeRecord(layer, mode, startAt, P, framed, align) {
    var parts = ["mode=" + mode, "start=" + startAt, "frame=" + (framed ? 1 : 0)];
    for (var i = 0; i < TJ_PARAMS.length; i++) parts.push(TJ_PARAMS[i].key + "=" + P[TJ_PARAMS[i].key]);
    if (align) parts.push("align=" + align[0] + "," + align[1]);   // the user's own Grouping Alignment, for Remove
    var c = stripRecord(layer.comment || "");
    layer.comment = (c ? c + "\n" : "") + "TextJam 4: " + parts.join("; ");
}
function readRecord(layer) {
    var m = /TextJam \d+:([^\r\n]*)/.exec(layer.comment || "");
    if (!m) return null;
    var out = {}, bits = m[1].split(";");
    for (var i = 0; i < bits.length; i++) { var kv = bits[i].split("="); if (kv.length === 2) out[kv[0].replace(/\s/g, "")] = kv[1].replace(/^\s+|\s+$/g, ""); }
    return out;
}

var BASED_ON = { Letter: 2, Word: 3, Line: 4 };      // Characters Excluding Spaces, Words, Lines
var ANCHOR_GROUP = { Letter: 1, Word: 2, Line: 3 };  // Character, Word, Line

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

// The comp frame in the layer's own space, for a 2D layer that isn't parented or rotated; else null.
function frameInLayerSpace(comp, layer, t) {
    try {
        if (layer.threeDLayer || layer.parent) return null;
        var tr = layer.property("ADBE Transform Group");
        var rot = tr.property("ADBE Rotate Z").valueAtTime(t, false);
        if (Math.abs(rot % 360) > 0.01) return null;
        var pos = tr.property("ADBE Position").valueAtTime(t, false), anc = tr.property("ADBE Anchor Point").valueAtTime(t, false), sc = tr.property("ADBE Scale").valueAtTime(t, false);
        if (Math.abs(sc[0]) < 0.01 || Math.abs(sc[1]) < 0.01) return null;
        var l = anc[0] + (0 - pos[0]) * 100 / sc[0], r = anc[0] + (comp.width - pos[0]) * 100 / sc[0];
        var tp = anc[1] + (0 - pos[1]) * 100 / sc[1], bt = anc[1] + (comp.height - pos[1]) * 100 / sc[1];
        return { l: Math.min(l, r), r: Math.max(l, r), t: Math.min(tp, bt), b: Math.max(tp, bt) };
    } catch (e) { return null; }
}

function bakeJam(comp, layer, mode, startAt, P, report, keepInFrame) {
    var doc = sourceTextProp(layer).value;
    var text = doc.text;
    if (!text.replace(/\s/g, "")) return { err: "The text layer is empty." };
    var pieces = tjSplit(text, mode);
    if (!pieces.length) return { err: "Nothing to split." };
    if (pieces.length > 400) return { err: pieces.length + " pieces is too many; try Word or Line." };

    report("Measuring " + pieces.length + " pieces…");
    var meas = measurePieces(layer, pieces);
    var radii = [];
    for (var i = 0; i < pieces.length; i++) radii.push(0.5 * Math.sqrt(meas.widths[i] * meas.lineH * 0.8) * P.size);

    report("Simulating…");
    var fps = comp.frameRate;
    var bounds = keepInFrame ? frameInLayerSpace(comp, layer, startAt === "Playhead" ? comp.time : layer.inPoint) : null;
    var halves = [];
    for (var hs = 0; hs < pieces.length; hs++) halves.push([meas.widths[hs] * 0.5, meas.lineH * 0.4]);
    var sim = tjSimulate(meas.pos, radii, P, fps, { bounds: bounds, letterR: 0.5 * Math.sqrt(meas.lineH * 0.55 * meas.lineH * 0.8) * P.size, halfSizes: halves });
    var t0 = startAt === "Playhead" ? comp.time : layer.inPoint;
    var times = [];
    for (var f = 0; f < sim.frames; f++) times.push(t0 + f / fps);

    report("Writing keyframes…");
    // The user's own Grouping Alignment, kept from the first bake so Remove can restore it.
    var prevRec = readRecord(layer), origAlign = null;
    if (prevRec && prevRec.align) { var pa = prevRec.align.split(","); origAlign = [parseFloat(pa[0]) || 0, parseFloat(pa[1]) || 0]; }
    else { try { var av = alignProp(layer).value; origAlign = [av[0], av[1]]; } catch (eV) {} }
    removeJam(layer, true);
    var an = animatorsOf(layer);
    // Anchor grouping so letters, words and lines turn about their own centre: grouped per piece,
    // and Grouping Alignment raised half a line so the pivot sits mid-cap, not on the baseline
    // (that is also where the simulation and Keep in frame put it). At rest it changes nothing.
    try { textGroup(layer).property("ADBE Text More Options").property("ADBE Text Anchor Point Option").setValue(ANCHOR_GROUP[mode]); } catch (eA) {}
    try { alignProp(layer).setValue([0, -50]); } catch (eG) {}
    var nKeys = 0;
    for (var p = 0; p < pieces.length; p++) {
        var anim = an.addProperty("ADBE Text Animator");
        anim.name = ANIM_PREFIX + (p + 1);
        var sel = anim.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        setSelector(sel, pieces[p], mode);
        var props = anim.property("ADBE Text Animator Properties");
        var posP = props.addProperty("ADBE Text Position 3D");
        var rotP = props.addProperty("ADBE Text Rotation");
        var opP = props.addProperty("ADBE Text Opacity");

        var off = [], rot = [];
        var three = posP.value && posP.value.length === 3;
        for (var g = 0; g < sim.frames; g++) {
            var dx = sim.pos[p][g][0] - meas.pos[p].x, dy = sim.pos[p][g][1] - meas.pos[p].y;
            off.push(three ? [dx, dy, 0] : [dx, dy]);
            rot.push(sim.rot[p][g]);
        }
        var lf = sim.launchFrame[p];
        nKeys += keyChannel(posP, times, off, tjReduce(off, 0.5, [lf]));
        nKeys += keyChannel(rotP, times, rot, tjReduce(rot, 0.5, [lf]));
        if (lf > 0) {
            opP.setValuesAtTimes([times[lf - 1], times[lf]], [0, 100]);
            for (var ok = 1; ok <= opP.numKeys; ok++) opP.setInterpolationTypeAtKey(ok, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
            nKeys += 2;
        }
    }
    writeRecord(layer, mode, startAt, P, keepInFrame, origAlign);
    return { pieces: pieces.length, keys: nKeys, start: t0, end: t0 + (sim.frames - 1) / fps, sim: sim, boxText: meas.boxText, framed: !!bounds, wantedFrame: !!keepInFrame };
}

// ------------------------------------------------------------
// UI
// ------------------------------------------------------------
function buildUI() {
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", TOOL, undefined, { resizeable: true });
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 8;
    win.margins = 10;

    var top = win.add("group");
    top.alignChildren = ["left", "center"];
    top.add("statictext", undefined, "Split into");
    var modeDD = top.add("dropdownlist", undefined, TJ_MODES);
    modeDD.selection = Math.max(0, indexOf(TJ_MODES, getSetting("mode", "Letter")));
    top.add("statictext", undefined, "Start at");
    var startDD = top.add("dropdownlist", undefined, ["Layer in-point", "Playhead"]);
    startDD.selection = getSetting("start", "Layer in-point") === "Playhead" ? 1 : 0;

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
        t._sl = sl; t._def = d;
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

    var frameCb = win.add("checkbox", undefined, "Keep in frame (pieces bounce off the comp edges)");
    frameCb.value = getSetting("frame", "true") !== "false";
    frameCb.onClick = function () { setSetting("frame", frameCb.value); };

    var btns = win.add("group");
    btns.alignment = ["fill", "top"];
    var applyBtn = btns.add("button", undefined, "Apply & Bake");
    var readBtn = btns.add("button", undefined, "Read layer");
    var removeBtn = btns.add("button", undefined, "Remove");
    readBtn.helpTip = "Load the settings this layer was baked with";

    var status = win.add("statictext", undefined, "Select a text layer.", { multiline: true });
    status.preferredSize.height = 30;
    function setStatus(msg, ok) {
        status.text = msg;
        try { status.graphics.foregroundColor = status.graphics.newPen(status.graphics.PenType.SOLID_COLOR, ok === false ? [0.95, 0.45, 0.4] : [0.6, 0.85, 0.65], 1); } catch (e) {}
        try { win.update && win.update(); } catch (e2) {}
    }

    function setField(k, v) { var t = fields[k]; if (!t) return; var d = t._def; v = Math.max(d.min, Math.min(d.max, parseFloat(v))); if (isNaN(v)) return; t.text = v.toFixed(d.dec); t._sl.value = v; setSetting(k, t.text); }
    function readParams() { var p = {}; for (var k in fields) p[k] = parseFloat(fields[k].text); return tjClampParams(p); }

    modeDD.onChange = function () { if (modeDD.selection) setSetting("mode", modeDD.selection.text); };
    startDD.onChange = function () { if (startDD.selection) setSetting("start", startDD.selection.text); };

    applyBtn.onClick = function () {
        var tgt = activeTextLayer();
        if (tgt.err) { setStatus(tgt.err, false); return; }
        var mode = modeDD.selection ? modeDD.selection.text : "Letter";
        var startAt = startDD.selection && startDD.selection.index === 1 ? "Playhead" : "Layer in-point";
        var P = readParams();
        var t0 = new Date().getTime(), r;
        app.beginUndoGroup(TOOL + " · Bake");
        try { r = bakeJam(tgt.comp, tgt.layer, mode, startAt, P, function (m) { setStatus(m, true); }, frameCb.value); }
        catch (e) { r = { err: "Error: " + e.toString() + (e.line ? " (line " + e.line + ")" : "") }; }
        app.endUndoGroup();
        if (r.err) { setStatus(r.err, false); return; }
        var secs = ((new Date().getTime() - t0) / 1000).toFixed(1);
        setStatus("Baked " + r.pieces + " " + mode.toLowerCase() + (r.pieces === 1 ? "" : "s") + ", " + r.keys + " keys, " +
            fmt(r.start) + "–" + fmt(r.end) + " (" + secs + " s)." + (r.boxText ? " Box text: placed by typed line breaks." : "") +
            (r.sim.stats.staggerScaled ? " Stagger shortened to fit." : "") +
            (r.wantedFrame && !r.framed ? " Keep in frame skipped: it needs a 2D layer that isn't parented or rotated." : ""), true);
    };
    readBtn.onClick = function () {
        var tgt = activeTextLayer();
        if (tgt.err) { setStatus(tgt.err, false); return; }
        var rec = readRecord(tgt.layer);
        if (!rec) { setStatus("This layer hasn't been baked with TextJam 4 yet.", false); return; }
        for (var k in fields) if (rec[k] !== undefined) setField(k, rec[k]);
        if (rec.mode) { var mi = indexOf(TJ_MODES, rec.mode); if (mi >= 0) modeDD.selection = mi; }
        if (rec.start) startDD.selection = rec.start === "Playhead" ? 1 : 0;
        if (rec.frame !== undefined) { frameCb.value = rec.frame === "1"; setSetting("frame", frameCb.value); }
        setStatus("Loaded the settings from " + tgt.layer.name + ".", true);
    };
    removeBtn.onClick = function () {
        var tgt = activeTextLayer();
        if (tgt.err) { setStatus(tgt.err, false); return; }
        app.beginUndoGroup(TOOL + " · Remove");
        var n = 0;
        try { n = removeJam(tgt.layer); } finally { app.endUndoGroup(); }
        setStatus(n ? "Removed " + n + " TextJam animators." : "No TextJam animators on this layer.", n > 0);
    };

    DP.footer(win, { id: "textjam", name: TOOL, version: VERSION });
    if (typeof $.global.__dpTestHook === "function") { try { $.global.__dpTestHook("textjam_api", { tjSimulate: tjSimulate, tjSplit: tjSplit, tjReduce: tjReduce, bakeJam: bakeJam, removeJam: removeJam, measurePieces: measurePieces, readRecord: readRecord, setField: setField }); } catch (eH) {} }

    win.onResizing = win.onResize = function () { this.layout.resize(); };
    if (win instanceof Window) { win.center(); win.show(); }
    else { win.layout.layout(true); win.layout.resize(); }
}

function indexOf(a, v) { for (var i = 0; i < a.length; i++) if (a[i] === v) return i; return -1; }
function fmt(t) { return t.toFixed(2) + " s"; }

buildUI();
})(this);
