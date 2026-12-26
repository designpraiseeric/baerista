// Sinew by DesignPraise
// Required Notice: Copyright (c) 2026 DivinePraise Eric, trading as DesignPraise (https://designpraiseeric.pages.dev)
// Licensed under the PolyForm Shield License 1.0.0: https://polyformproject.org/licenses/shield/1.0.0
// Names and logos: https://designpraiseeric.pages.dev/license/

/*  Sinew 1.3.0 — character rigging for After Effects
    DesignPraise Eric · designpraise
    =====================================================================
    INSTALL
      Copy Sinew.jsx to  After Effects > Scripts > ScriptUI Panels
      (macOS: /Applications/Adobe After Effects <ver>/Scripts/ScriptUI Panels)
      Restart AE, open Window > Sinew.jsx, dock it anywhere.
      Preferences > Scripting & Expressions > "Allow Scripts to Write Files
      and Access Network" must be on for Pose Library and Export.

    SELECTION ORDER = ROOT → TIP. Everything is one undo step.

    RIG tab
      Auto Pivots ......... joints go where artwork overlaps (artwork never moves)
      IK Limb ............. (Body,) Upper, Lower, End → 2-bone IK, solved once/frame
      Look-At ............. layers to aim, then target (or none: target is created)
      Jiggle Chain ........ hair/tail layers root → tip, follow-through from the driver
      Space Switch ........ controller (+ new parent) → follow it from this frame, no pop
      Remove Rig .......... strips Sinew from selected controllers / layers, keeps the pose
      Skin Link ........... limb controller + one-piece limb drawing → the drawing bends with the rig (Sinew Skin)
      Hand Poses .......... hand controller + its other drawings → one number picks the drawing
    ANIMATE tab
      → FK / → IK ......... switch at the current frame, no pop
      Walk Cycle .......... 2 leg controllers (+ body) → procedural walk with sliders
      Blink / Squash ...... eye blinks / volume-preserving squash & stretch
      Pin World ........... keep a controller fixed in the world for N frames (foot lock)
      Mirror Pose ......... source limb controller, then target limb controller
    POSE tab
      Save / Apply poses by layer name (stored per user, reusable across projects)
    OUTPUT tab
      Bake / Unbake, Rig Doctor, Benchmark, Export Sinew JSON, Export Spine JSON
    CHAR tab (names decide roles — selection order never matters)
      Auto-Rig ............ whole biped or quadruped from layer names (L/R, front/back,
                            upper arm/forearm/hand, thigh/shin/foot, hips/chest/neck/head, tail 1..n)
      Walk Cycle .......... 2 legs (+ body) or 4 legs (+ body) for a quadruped gait
    FACE tab
      Face Rig ............ face parts (+ head): joystick head turn with depth parallax,
                            eye target, brows, mouth shapes (Mouth 1..n or a mouth precomp), blink
    DEPTH tab
      Foreshorten ......... limb controllers → per-bone Length % (shorten / stretch) + art swap ("<bone> FS")
      Turnaround .......... character parts → one Turn dial: parallax, view swap (precomp frames), show ranges
    VEHICLE tab
      Wheels .............. roll exactly with distance travelled (forward/back), radius auto-measured
      Suspension .......... chassis bounces and tilts from acceleration (damped spring)
      Propeller ........... spins at RPM (animate RPM to spin up / down)
      Bicycle Crank ....... crank (+ wheel) + pedals that stay level (+ foot IK controllers ride the pedals)

    API (for scripts / MCP):  Sinew.run("rigLimb", ["Upper","Lower","End"])  etc.
*/

(function sinewMain(thisObj) {

    var VERSION = "1.3.0";
    var TAG = "SINEW";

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


    //@@GEN_BEGIN — expression generators (pure string builders, unit-tested outside AE)
    var SOLVE2_SRC =
        'function(A, T, l1, l2, bend, soft) {\n' +
        '  var dx = T[0]-A[0], dy = T[1]-A[1];\n' +
        '  var d = Math.sqrt(dx*dx+dy*dy), ux = 1, uy = 0;\n' +
        '  if (d > 1e-6) { ux = dx/d; uy = dy/d; }\n' +
        '  var dmax = l1+l2, dmin = Math.abs(l1-l2)+1e-4, ds = Math.max(0, soft)*dmax, d2 = d;\n' +
        '  if (ds > 0 && d > dmax-ds) d2 = dmax - ds*Math.exp(-(d-(dmax-ds))/ds);\n' +
        '  d2 = Math.min(Math.max(d2, dmin), dmax);\n' +
        '  var c = (l1*l1 + d2*d2 - l2*l2)/(2*l1*d2); c = Math.min(1, Math.max(-1, c));\n' +
        '  var t1 = Math.atan2(uy, ux) + bend*Math.acos(c);\n' +
        '  var ex = A[0]+l1*Math.cos(t1), ey = A[1]+l1*Math.sin(t1);\n' +
        '  var t2 = Math.atan2(A[1]+uy*d2-ey, A[0]+ux*d2-ex), k = 180/Math.PI;\n' +
        '  return [t1*k, t2*k];\n' +
        '}';

    var FX = {
        ikfk: "Sinew IK-FK", flip: "Sinew Flip Bend", soft: "Sinew Soft IK",
        lock: "Sinew End Lock", solve: "Sinew Solve", look: "Sinew Look-At",
        jAmt: "Sinew Jiggle Amount", jFreq: "Sinew Jiggle Freq", jDecay: "Sinew Jiggle Decay",
        wMix: "Sinew Walk Mix", wSps: "Sinew Steps/Sec", wStride: "Sinew Stride",
        wLift: "Sinew Lift", wBob: "Sinew Bob", wLeft: "Sinew Face Left",
        bEvery: "Sinew Blink Every", bDur: "Sinew Blink Frames", bMix: "Sinew Blink Mix",
        squash: "Sinew Squash",
        depth: "Sinew Depth", side: "Sinew Side",
        fRange: "Sinew Face Range", fRadius: "Sinew Face Radius", fRest: "Sinew Face Rest",
        fBrowUp: "Sinew Brow Raise", fBrowAng: "Sinew Brow Angle", fMouth: "Sinew Mouth", fSquash: "Sinew Turn Squash",
        fPupil: "Sinew Pupil Range", mIdx: "Sinew Mouth Index",
        lenU: "Sinew Upper Length %", lenL: "Sinew Lower Length %", swapAt: "Sinew Art Swap Below %",
        turn: "Sinew Turn", tWidth: "Sinew Turn Width", tSquash: "Sinew Turn Squash %", tX0: "Sinew Turn X0",
        tFrom: "Sinew Show From", tTo: "Sinew Show To",
        stretch: "Sinew Stretch %", vol: "Sinew Keep Volume", roll: "Sinew Foot Roll", heel: "Sinew Heel", ball: "Sinew Ball",
        curl: "Sinew Curl", spread: "Sinew Spread", wave: "Sinew Wave", wSpeed: "Sinew Wave Speed", wLen: "Sinew Wave Length",
        ovAmt: "Sinew Overlap", ovFreq: "Sinew Overlap Freq", ovDamp: "Sinew Overlap Damping",
        brAmt: "Sinew Breath", brRate: "Sinew Breaths/Min",
        tBlend: "Sinew View Blend", tMirror: "Sinew Mirror Views", tVAngle: "Sinew View Angle", tVFrom: "Sinew View From", tVTo: "Sinew View To",
        flyNose: "Sinew Nose Angle", flyFollow: "Sinew Follow", flyAhead: "Sinew Look Ahead", flyBank: "Sinew Bank", flyMax: "Sinew Max Bank",
        flySquash: "Sinew Bank Squash", flyFlip: "Sinew Flip Left", flyTurb: "Sinew Turbulence", flyTurbF: "Sinew Turbulence Speed", flyOut: "Sinew Bank (out)",
        lipFloor: "Sinew Lip Floor", lipPeak: "Sinew Lip Peak", lipShapes: "Sinew Lip Shapes",
        shRange: "Sinew Shadow Lift Range",
        wRad: "Sinew Wheel Radius", wSlip: "Sinew Wheel Slip %",
        sTilt: "Sinew Tilt", sBounce: "Sinew Bounce", sFreq: "Sinew Spring Freq", sDamp: "Sinew Spring Damping",
        rpm: "Sinew RPM", gear: "Sinew Gear Ratio",
        skinOn: "Sinew Skin", handPose: "Sinew Hand Pose"
    };

    function q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; }

    // NOTE: AE's toWorldVec() returns vectors scaled by 1/scale on scaled layers (verified in AE 27),
    // so every frame is measured from toWorld() on points instead.
    var FRAME_FN = "function frm(l, t){ var o = l.toWorld([0,0], t), x = l.toWorld([100,0], t) - o, y = l.toWorld([0,100], t) - o;" +
        " return [(x[0]*y[1]-x[1]*y[0]) < 0 ? -1 : 1, Math.atan2(x[1], x[0])*K, Math.sqrt(x[0]*x[0]+x[1]*x[1])/100]; }";
    var BLEND = "value + ((((ik-value)%360)+540)%360-180)*w";

    var GEN = {};

    // Limb solver on the controller's "Sinew Solve" 3D Point: [upperRot, lowerRot, endRot] (local).
    GEN.solver = function (upName, loName, enName, bend, off, roll) {
        return [
            "// Sinew " + VERSION + " limb solver — the whole limb is solved once per frame here.",
            "var S = {\"solve2\": " + SOLVE2_SRC + "};",
            "var up = thisComp.layer(" + q(upName) + "), lo = thisComp.layer(" + q(loName) + "), en = thisComp.layer(" + q(enName) + ");",
            "var BEND = " + bend + ", OFF = " + off + ", K = 180/Math.PI;",
            FRAME_FN,
            "var hp = up.hasParent, F = hp ? frm(up.parent, time) : [1,0,1], m = F[0], pr = F[1], ps = F[2];",
            "var A = hp ? up.parent.toWorld(up.position) : up.position;",
            "var su = ps*Math.abs(up.scale[0])/100, sl = su*Math.abs(lo.scale[0])/100;",
            "var v1 = lo.position - up.anchorPoint, v2 = en.position - lo.anchorPoint;",
            "var l1 = length(v1)*su, l2 = length(v2)*sl;",
            "var r1 = Math.atan2(v1[1], v1[0])*K, r2 = Math.atan2(v2[1], v2[0])*K;",
            "var T = toWorld(anchorPoint), RL = 0;",
            roll ? ROLL_SRC : "",
            "var bend = (effect(" + q(FX.flip) + ")(\"Checkbox\") == 1 ? -1 : 1)*BEND*m;",
            "var s = S.solve2([A[0],A[1]], [T[0],T[1]], l1, l2, bend, effect(" + q(FX.soft) + ")(\"Slider\")/100);",
            "var rot1 = m*(s[0]-pr) - r1, R1 = s[0] - m*r1;",
            "var rot2 = m*(s[1]-R1) - r2, R2 = s[1] - m*r2;",
            "[rot1, rot2, m*(frm(thisLayer, time)[1] + RL - R2) + OFF]"
        ].join("\n");
    };
    // Foot roll: negative rolls back on the heel, positive rolls forward over the ball (toe stays planted).
    // The ankle goal is rotated about the pivot and the foot turns with it.
    var ROLL_SRC = [
        "var RL = effect(\"Sinew Foot Roll\")(\"Slider\");",
        "if (RL != 0) {",
        "  var pv = toWorld(RL < 0 ? effect(\"Sinew Heel\")(\"Point\") : effect(\"Sinew Ball\")(\"Point\")), ra = RL*Math.PI/180;",
        "  var dx = T[0]-pv[0], dy = T[1]-pv[1];",
        "  T = [pv[0] + dx*Math.cos(ra) - dy*Math.sin(ra), pv[1] + dx*Math.sin(ra) + dy*Math.cos(ra)];",
        "}"].join("\n");

    GEN.bone = function (ctrlName, idx, withLock) {
        var w = "clamp(c.effect(" + q(FX.ikfk) + ")(\"Slider\")/100, 0, 1)";
        if (withLock) w += "*clamp(c.effect(" + q(FX.lock) + ")(\"Slider\")/100, 0, 1)";
        return "// Sinew bone: FK = your keyframes, IK = " + ctrlName + ".\n" +
            "var c = thisComp.layer(" + q(ctrlName) + "), w = " + w + ";\n" +
            "var ik = c.effect(" + q(FX.solve) + ")(\"3D Point\")[" + idx + "];\n" + BLEND;
    };

    GEN.lookAt = function (targetName, off, raw) {
        return [
            "// Sinew look-at → " + targetName,
            "var tg = thisComp.layer(" + q(targetName) + "), K = 180/Math.PI, OFF = " + off + ";",
            FRAME_FN,
            "var F = hasParent ? frm(parent, time) : [1,0,1], m = F[0], pr = F[1];",
            "var o = hasParent ? parent.toWorld(position) : position, p = tg.toWorld(tg.anchorPoint);",
            "var ik = m*(Math.atan2(p[1]-o[1], p[0]-o[0])*K - pr) + OFF;",
            raw ? "ik" : "var w = clamp(effect(" + q(FX.look) + ")(\"Slider\")/100, 0, 1);\n" + BLEND
        ].join("\n");
    };

    // Jiggle: driven only by the chain root's parent (linear cost, no recursion).
    GEN.jiggle = function (rootName, driverName, k, restDir) {
        return [
            "// Sinew jiggle (bone " + k + " of chain " + rootName + ")",
            "var c = thisComp.layer(" + q(rootName) + "), dr = thisComp.layer(" + q(driverName) + ");",
            "var amt = c.effect(" + q(FX.jAmt) + ")(\"Slider\")/100, f = c.effect(" + q(FX.jFreq) + ")(\"Slider\"), dc = Math.max(0.1, c.effect(" + q(FX.jDecay) + ")(\"Slider\"));",
            "var K = 180/Math.PI, dt = 2*thisComp.frameDuration, t0 = time - " + k + "*0.04, RD = " + restDir + ";",
            "var N = Math.min(24, Math.ceil(3/(dc*dt)));",
            "function st(t){ var o = dr.toWorld([0,0], t), x = dr.toWorld([100,0], t) - o, p = dr.toWorld(dr.anchorPoint, t); return [Math.atan2(x[1], x[0])*K, p[0], p[1]]; }",
            "var acc = 0, pv = st(t0);",
            "for (var i = 1; i <= N; i++) {",
            "  var cu = st(t0 - i*dt), tau = (i-1)*dt + dt/2;",
            "  var dw = ((((pv[0]-cu[0])%360)+540)%360)-180;",
            "  var a = (pv[0] + RD)/K, dx = pv[1]-cu[1], dy = pv[2]-cu[2];",
            "  var push = (Math.sin(a)*dx - Math.cos(a)*dy)*0.15;",
            "  acc += (dw + push)*Math.exp(-dc*tau)*Math.sin(2*Math.PI*f*tau);",
            "  pv = cu;",
            "}",
            "value - acc*amt*" + (1 + 0.5 * k).toFixed(2)
        ].join("\n");
    };

    // Space switching: markers on the controller hold the data ("SNW space|…").
    // marker comment layout: SNW space|<parent name or World>|lx|ly|lrot|preX|preY|preRot (pre* kept for reference only;
    // the expression reads its own value at the switch frame, so parents inserted later never break it)
    GEN.spacePos = function () {
        return [
            "// Sinew space switch (data lives in this layer's markers)",
            "var n = 0;",
            "for (var i = marker.numKeys; i >= 1; i--) { if (marker.key(i).time <= time && marker.key(i).comment.indexOf(\"SNW space|\") == 0) { n = i; break; } }",
            "if (n == 0) { value; } else {",
            "  var d = marker.key(n).comment.split(\"|\"), w;",
            "  if (d[1] == \"World\") { w = [+d[2], +d[3]]; } else { w = thisComp.layer(d[1]).toWorld([+d[2], +d[3]]); }",
            "  var ts = marker.key(n).time, v0 = thisProperty.valueAtTime(ts);",
            "  if (hasParent) { var dw = parent.toWorld(value, ts) - parent.toWorld(v0, ts); var b = parent.fromWorld([w[0] + dw[0], w[1] + dw[1]]); [b[0], b[1]]; }",
            "  else { [w[0] + value[0] - v0[0], w[1] + value[1] - v0[1]]; }",
            "}"
        ].join("\n");
    };
    GEN.spaceRot = function () {
        return [
            "// Sinew space switch rotation",
            "var n = 0, K = 180/Math.PI;",
            "function wr(l){ var o = l.toWorld([0,0]), x = l.toWorld([100,0]) - o; return Math.atan2(x[1], x[0])*K; }",
            "for (var i = marker.numKeys; i >= 1; i--) { if (marker.key(i).time <= time && marker.key(i).comment.indexOf(\"SNW space|\") == 0) { n = i; break; } }",
            "if (n == 0) { value; } else {",
            "  var d = marker.key(n).comment.split(\"|\");",
            "  var base = d[1] == \"World\" ? +d[4] : wr(thisComp.layer(d[1])) + (+d[4]);",
            "  base - (hasParent ? wr(parent) : 0) + value - thisProperty.valueAtTime(marker.key(n).time);",
            "}"
        ].join("\n");
    };

    GEN.walkLeg = function (walkName, phase) {
        return [
            "// Sinew walk (leg)",
            "var w = thisComp.layer(" + q(walkName) + "), mix = w.effect(" + q(FX.wMix) + ")(\"Slider\")/100;",
            "var sps = w.effect(" + q(FX.wSps) + ")(\"Slider\"), st = w.effect(" + q(FX.wStride) + ")(\"Slider\"), lf = w.effect(" + q(FX.wLift) + ")(\"Slider\");",
            "var dir = w.effect(" + q(FX.wLeft) + ")(\"Checkbox\") == 1 ? -1 : 1;",
            "var p = (((time*sps/2 + " + phase + ") % 1) + 1) % 1, x, y, u;",
            "if (p < 0.5) { u = p/0.5; x = st*(0.5-u); y = 0; }",
            "else { u = (p-0.5)/0.5; x = -0.5*st*Math.cos(Math.PI*u); y = -lf*Math.sin(Math.PI*u); }",
            "value + [x*dir*mix, y*mix]"
        ].join("\n");
    };
    GEN.walkBody = function (walkName) {
        return [
            "// Sinew walk (body bob)",
            "var w = thisComp.layer(" + q(walkName) + "), mix = w.effect(" + q(FX.wMix) + ")(\"Slider\")/100;",
            "var sps = w.effect(" + q(FX.wSps) + ")(\"Slider\"), bob = w.effect(" + q(FX.wBob) + ")(\"Slider\");",
            "var p = time*sps/2;",
            "value + [0, -bob*(0.5 - 0.5*Math.cos(4*Math.PI*p))*mix]"
        ].join("\n");
    };

    GEN.blink = function (seed) {
        return [
            "// Sinew blink",
            "var I = Math.max(0.5, effect(" + q(FX.bEvery) + ")(\"Slider\")), D = Math.max(2, effect(" + q(FX.bDur) + ")(\"Slider\"))*thisComp.frameDuration;",
            "var mix = clamp(effect(" + q(FX.bMix) + ")(\"Slider\")/100, 0, 1), close = 0;",
            "for (var k = Math.floor(time/I) - 1; k <= Math.floor(time/I); k++) {",
            "  var h = Math.sin((" + seed + " + k*7919)*12.9898)*43758.5453, t0 = k*I + (h - Math.floor(h))*Math.max(0, I - D);",
            "  var u = (time - t0)/D; if (u >= 0 && u <= 1) close = Math.max(close, 1 - Math.abs(2*u - 1));",
            "}",
            "[value[0], value[1]*(1 - 0.95*close*mix)]"
        ].join("\n");
    };

    GEN.squash = function () {
        return "// Sinew squash & stretch (area preserving)\n" +
            "var k = Math.max(0.05, 1 + effect(" + q(FX.squash) + ")(\"Slider\")/100);\n" +
            "[value[0]/k, value[1]*k]";
    };

    // ---------------------------------------------------------------- 1.1: names → roles
    // Pure function (tested outside AE). Returns {side:"L"|"R"|"", end:"F"|"B"|"", part, index}.
    function classifyName(nm) {
        var raw = String(nm), s = raw.toLowerCase().replace(/[_\-.]+/g, " ").replace(/([a-z])([0-9])/g, "$1 $2").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
        var r = { side: "", end: "", part: "", index: 0 };
        if (/^snw /.test(s)) return r;
        var w = " " + s + " ";
        var combo = w.match(/ (fl|fr|bl|br|hl|hr|rl|rr) /);
        if (combo) { r.end = combo[1][0] === "f" ? "F" : "B"; r.side = combo[1][1] === "l" ? "L" : "R"; w = w.replace(combo[0], " "); }
        if (/ (l|left|lft) /.test(w)) { r.side = "L"; w = w.replace(/ (l|left|lft) /, " "); }
        else if (/ (r|right|rgt) /.test(w)) { r.side = "R"; w = w.replace(/ (r|right|rgt) /, " "); }
        if (/ (front|fore) /.test(w)) { r.end = "F"; w = w.replace(/ (front|fore) /, " "); }
        else if (/ (back|hind|rear) /.test(w) && !/ back (of|hair) /.test(w)) { r.end = "B"; w = w.replace(/ (back|hind|rear) /, " "); }
        var num = w.match(/ ([0-9]+) /); if (num) r.index = +num[1];
        var t = w;
        function has(re) { return re.test(t); }
        if (has(/ ?(pupil|iris)/)) r.part = "pupil";
        else if (has(/(eye ?lid|lid )/)) r.part = "lid";
        else if (has(/(eye ?brow|brow)/)) r.part = "brow";
        else if (has(/eye/)) r.part = "eye";
        else if (has(/nose|snout|muzzle|beak/)) r.part = "nose";
        else if (has(/mouth|lips|jaw/)) r.part = "mouth";
        else if (has(/ ear/)) r.part = "ear";
        else if (has(/cheek|blush/)) r.part = "cheek";
        else if (has(/forehead/)) r.part = "head";
        else if (has(/head|skull|face /)) r.part = "head";
        else if (has(/neck/)) r.part = "neck";
        else if (has(/tail/)) r.part = "tail";
        else if (has(/fore ?arm|lower ?arm|elbow/)) r.part = "lowerArm";
        else if (has(/hand|fist|palm|wrist|claw/)) r.part = "hand";
        else if (has(/upper ?arm|bicep| arm |shoulder/)) r.part = "upperArm";
        else if (has(/shin|calf|lower ?leg|knee|hock|cannon/)) r.part = "lowerLeg";
        else if (has(/foot|feet|shoe|boot|paw|hoof|toe/)) r.part = "foot";
        else if (has(/thigh|upper ?leg| leg /)) r.part = "upperLeg";
        else if (has(/hip|pelvis|waist|rump|butt/)) r.part = "hips";
        else if (has(/torso|chest|body|ribcage|spine|trunk|belly/)) r.part = "chest";
        else if (has(/hair|fringe|bang/)) r.part = "hair";
        // quadruped legs often say "upper"/"lower" without arm/leg
        if (!r.part && r.end) { if (has(/upper|top/)) r.part = "upperLeg"; else if (has(/lower|bottom/)) r.part = "lowerLeg"; }
        if (r.part === "upperLeg" && has(/ lower /)) r.part = "lowerLeg";
        if (r.part === "upperArm" && has(/ lower /)) r.part = "lowerArm";
        if (r.end && r.part === "upperArm") r.part = "upperLeg";
        if (r.end && r.part === "lowerArm") r.part = "lowerLeg";
        if (r.end && r.part === "hand") r.part = "foot";
        return r;
    }

    // ---------------------------------------------------------------- 1.1: face
    var FACE_HEAD =
        'var f = thisComp.layer(%C%), R = Math.max(1, f.effect("Sinew Face Radius")("Slider")), rg = f.effect("Sinew Face Range")("Slider");\n' +
        'var rest = f.effect("Sinew Face Rest")("Point"), cp = f.transform.position;\n' +
        'var j = [(cp[0]-rest[0])/R, (cp[1]-rest[1])/R], jl = Math.sqrt(j[0]*j[0]+j[1]*j[1]); if (jl > 1) j = [j[0]/jl, j[1]/jl];\n';
    function faceHead(ctrlName) { return FACE_HEAD.replace("%C%", q(ctrlName)); }
    // kind: "plain" | "pupil" | "brow"
    GEN.facePos = function (ctrlName, kind, targetName, rest) {
        var L = ["// Sinew face (" + kind + ") — head turn parallax", faceHead(ctrlName),
            'var d = effect("Sinew Depth")("Slider"), off = [j[0]*d*rg, j[1]*d*rg*0.6];'];
        if (kind === "pupil") L.push(
            'var tg = thisComp.layer(' + q(targetName) + '), tp = tg.toComp(tg.anchorPoint), base = hasParent ? parent.toComp(value) : value;',
            'var pr = f.effect("Sinew Pupil Range")("Slider");',
            'function lk(x, y) { var l = Math.sqrt(x*x+y*y); if (l < 1e-6) return [0, 0]; var g = Math.min(1, l/400)*pr; return [x/l*g, y/l*g]; }',
            // drawn pose = looking at the target's rest spot, so rigging never moves the pupils
            'var g = lk(tp[0]-base[0], tp[1]-base[1]), g0 = lk(' + (rest ? rest[0] + ', ' + rest[1] : '0, 0') + ');',
            'off = [off[0] + g[0]-g0[0], off[1] + g[1]-g0[1]];');
        if (kind === "brow") L.push('off = [off[0], off[1] - f.effect("Sinew Brow Raise")("Slider")];');
        L.push('if (hasParent) { var p0 = parent.fromComp([0,0]), p1 = parent.fromComp(off); [value[0] + p1[0]-p0[0], value[1] + p1[1]-p0[1]]; }',
            'else { [value[0] + off[0], value[1] + off[1]]; }');
        return L.join("\n");
    };
    GEN.faceBrowRot = function (ctrlName) {
        return '// Sinew brow angle (inner ends lift together)\nvar f = thisComp.layer(' + q(ctrlName) + ');\nvalue - effect("Sinew Side")("Slider")*f.effect("Sinew Brow Angle")("Slider")';
    };
    // far-side features narrow as the head turns; optional blink on y
    GEN.faceScale = function (ctrlName, blink, seed) {
        var L = ["// Sinew face scale", faceHead(ctrlName),
            'var sq = f.effect("Sinew Turn Squash")("Slider")/100, sd = effect("Sinew Side")("Slider"), k = 1;',
            'if (sd != 0) { k = sd*j[0] < 0 ? 1 - sq*Math.abs(j[0]) : 1 + 0.35*sq*Math.abs(j[0]); }',
            'var sy = 1;'];
        if (blink) L.push(
            'var I = Math.max(0.5, effect("Sinew Blink Every")("Slider")), D = Math.max(2, effect("Sinew Blink Frames")("Slider"))*thisComp.frameDuration;',
            'var mix = clamp(effect("Sinew Blink Mix")("Slider")/100, 0, 1), close = 0;',
            'for (var b = Math.floor(time/I) - 1; b <= Math.floor(time/I); b++) {',
            '  var h = Math.sin((' + seed + ' + b*7919)*12.9898)*43758.5453, t0 = b*I + (h - Math.floor(h))*Math.max(0, I - D);',
            '  var u = (time - t0)/D; if (u >= 0 && u <= 1) close = Math.max(close, 1 - Math.abs(2*u - 1));',
            '}',
            'sy = 1 - 0.95*close*mix;');
        L.push('[value[0]*k, value[1]*sy]');
        return L.join("\n");
    };
    GEN.mouthOpacity = function (ctrlName) {
        return '// Sinew mouth shape switch\nvar f = thisComp.layer(' + q(ctrlName) + ');\nMath.round(f.effect("Sinew Mouth")("Slider")) == Math.round(effect("Sinew Mouth Index")("Slider")) ? value : 0';
    };
    GEN.mouthRemap = function (ctrlName, fd, n) {
        return '// Sinew mouth shape (precomp frame = shape)\nvar f = thisComp.layer(' + q(ctrlName) + ');\nclamp(Math.round(f.effect("Sinew Mouth")("Slider")) - 1, 0, ' + (n - 1) + ')*' + fd;
    };

    // ---------------------------------------------------------------- 1.1: foreshortening
    // On the child joint: move it along the parent bone's rest axis (AX,AY) by Length %.
    GEN.fsJoint = function (ctrlName, sliderName, ax, ay) {
        return ['// Sinew foreshorten (joint) — IK reads the new bone length automatically',
            'var f = thisComp.layer(' + q(ctrlName) + ').effect(' + q(sliderName) + ')("Slider")/100, a = [' + ax + ', ' + ay + '];',
            'var ap = parent.anchorPoint, v = [value[0]-ap[0], value[1]-ap[1]], al = v[0]*a[0] + v[1]*a[1];',
            '[ap[0] + v[0] + a[0]*al*(f-1), ap[1] + v[1] + a[1]*al*(f-1)]'].join("\n");
    };
    GEN.fsArtScale = function (ctrlName, sliderName) {
        return '// Sinew foreshorten (artwork)\nthisComp.layer(' + q(ctrlName) + ').effect(' + q(sliderName) + ')("Slider")';
    };
    GEN.fsSwap = function (ctrlName, sliderName, isFS) {
        return '// Sinew foreshorten art swap\nvar c = thisComp.layer(' + q(ctrlName) + '), len = c.effect(' + q(sliderName) + ')("Slider"), thr = c.effect("Sinew Art Swap Below %")("Slider");\n' +
            '(len < thr) == ' + (isFS ? 'true' : 'false') + ' ? value : 0';
    };

    // ---------------------------------------------------------------- 1.1: turnaround
    var TURN_HEAD = 'var tn = thisComp.layer(%T%), A = tn.effect("Sinew Turn")("Angle"), a = degreesToRadians(A);\n';
    function turnHead(n) { return TURN_HEAD.replace("%T%", q(n)); }
    GEN.turnPos = function (turnName) {
        return ['// Sinew turnaround (parallax)', turnHead(turnName),
            'var W = tn.effect("Sinew Turn Width")("Slider"), z = effect("Sinew Depth")("Slider"), x0 = effect("Sinew Turn X0")("Slider");',
            'var dx = (x0*Math.cos(a) + z*W*Math.sin(a)) - x0;',
            'if (hasParent) { var p0 = parent.fromComp([0,0]), p1 = parent.fromComp([dx,0]); [value[0] + p1[0]-p0[0], value[1] + p1[1]-p0[1]]; }',
            'else { [value[0] + dx, value[1]]; }'].join("\n");
    };
    GEN.turnScale = function (turnName) {
        return ['// Sinew turnaround (width)', turnHead(turnName),
            'var sq = tn.effect("Sinew Turn Squash %")("Slider")/100;',
            '[value[0]*(1 - sq*(1 - Math.abs(Math.cos(a)))), value[1]]'].join("\n");
    };
    GEN.turnOpacity = function (turnName) {
        return ['// Sinew turnaround (show range)', turnHead(turnName),
            'var a0 = (((A + 180) % 360) + 360) % 360 - 180, lo = effect("Sinew Show From")("Slider"), hi = effect("Sinew Show To")("Slider");',
            'var vis = lo <= hi ? (a0 >= lo && a0 <= hi) : (a0 >= lo || a0 <= hi);',
            'vis ? value : 0'].join("\n");
    };
    GEN.turnRemap = function (turnName, n, fd) {
        return ['// Sinew turnaround (view swap: precomp frame = view)', turnHead(turnName),
            'var N = ' + n + ', i = Math.round(((((A % 360) + 360) % 360)/360)*N) % N;',
            'i*' + fd].join("\n");
    };

    // 1.2: view drawings — "Head Front / 3/4 / Side / Back" swap by angle, side views mirror for the other way
    function viewOf(nm) {
        var raw = " " + String(nm).toLowerCase().replace(/[_\-.]+/g, " ") + " ", v = null, m;
        if ((m = raw.match(/ (back|rear) ?(3\/4|34|three ?quarters?|tq) /))) v = 135;
        else if ((m = raw.match(/ (3\/4|34|three ?quarters?|tq) ?(back|rear) /))) v = 135;
        else if ((m = raw.match(/ (3\/4|34|three ?quarters?|tq) /))) v = 45;
        else if ((m = raw.match(/ (side|profile) /))) v = 90;
        else if ((m = raw.match(/ (back|rear) /))) v = 180;
        else if ((m = raw.match(/ (front) /))) v = 0;
        if (v === null) return null;
        var base = raw.replace(m[0], " ").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
        return { angle: v, base: base };
    }
    GEN.turnViewOpacity = function (turnName) {
        return ['// Sinew turnaround (view drawing: shows near its own angle, cross-fades to the next)', turnHead(turnName),
            'var a0 = Math.abs((((A + 180) % 360) + 360) % 360 - 180), lo = effect("Sinew View From")("Slider"), hi = effect("Sinew View To")("Slider");',
            'var b = Math.max(0.001, tn.effect("Sinew View Blend")("Slider")/2);',
            'var up = lo <= 0 ? 1 : clamp((a0 - lo + b)/(2*b), 0, 1), dn = hi >= 180 ? 1 : clamp((hi + b - a0)/(2*b), 0, 1);',
            'value*Math.min(up, dn)'].join("\n");
    };
    GEN.turnViewScale = function (turnName) {
        return ['// Sinew turnaround (view drawing: mirrors when turning the other way)', turnHead(turnName),
            'var a0 = (((A + 180) % 360) + 360) % 360 - 180, va = effect("Sinew View Angle")("Slider");',
            'var fl = (a0 < 0 && va > 0 && va < 180 && tn.effect("Sinew Mirror Views")("Checkbox") > 0) ? -1 : 1;',
            '[value[0]*fl, value[1]]'].join("\n");
    };

    // ---------------------------------------------------------------- 1.1: vehicles
    // Wheel: rolls by the distance its centre travels along the vehicle's forward axis (exact, reversible).
    GEN.wheel = function () {
        return ['// Sinew wheel — rolls with distance travelled',
            'var r = Math.max(1, effect("Sinew Wheel Radius")("Slider")), slip = effect("Sinew Wheel Slip %")("Slider")/100;',
            'function wp(t) { var p = position.valueAtTime(t); return hasParent ? parent.toComp(p, t) : p; }',
            'function fw(t) { if (!hasParent) return [1, 0]; var o = parent.toComp([0,0], t), x = parent.toComp([100,0], t); var dx = x[0]-o[0], dy = x[1]-o[1], l = Math.sqrt(dx*dx+dy*dy) || 1; return [dx/l, dy/l]; }',
            'var t0 = inPoint, T = Math.max(t0, time), n = Math.max(1, Math.min(2000, Math.ceil((T - t0)/thisComp.frameDuration))), h = (T - t0)/n;',
            'var dist = 0, pv = wp(t0);',
            'for (var i = 1; i <= n; i++) { var t = t0 + i*h, p = wp(t), f = fw(t); dist += (p[0]-pv[0])*f[0] + (p[1]-pv[1])*f[1]; pv = p; }',
            'value + dist/r*180/Math.PI*(1 - slip)'].join("\n");
    };
    // Suspension: damped-spring response to the chassis' own (pre-expression) acceleration.
    function suspCore(axis) {
        // Every frame is sampled (a skipped frame would miss a keyframe's kink, making the response flicker),
        // and each position is read once.
        return ['var tl = effect("Sinew Tilt")("Slider"), bo = effect("Sinew Bounce")("Slider");',
            'var fq = Math.max(0.1, effect("Sinew Spring Freq")("Slider")), dc = Math.max(0.1, effect("Sinew Spring Damping")("Slider"));',
            'function wp(t) { var p = position.valueAtTime(t); return hasParent ? parent.toComp(p, t)[' + axis + '] : p[' + axis + ']; }',
            'var h = thisComp.frameDuration, N = Math.min(90, Math.ceil(3/(dc*h))), w = 2*Math.PI*fq, acc = 0, P = [];',
            'for (var j = 0; j <= N + 1; j++) { var tj = time - (j - 1)*h; P.push(tj - h < inPoint ? null : wp(tj)); }',
            'for (var i = 1; i <= N; i++) {',
            '  if (P[i+1] === null || P[i-1] === null) break;',
            '  var tau = (i - 1)*h, a = (P[i-1] - 2*P[i] + P[i+1])/(h*h);',
            '  acc += a*Math.exp(-dc*tau)*Math.sin(w*tau)*h*w;',
            '}'].join("\n");
    }
    GEN.suspRot = function () { return '// Sinew suspension (tilt from forward acceleration)\n' + suspCore(0) + '\nvalue - tl*acc/1000'; };
    GEN.suspPos = function () { return '// Sinew suspension (bounce from vertical acceleration)\n' + suspCore(1) + '\n[value[0], value[1] + bo*acc/1000*60]'; };
    // Spinner: integrates RPM over time, so animating RPM spins up/down smoothly.
    GEN.spin = function (rpmSrc) {
        return ['// Sinew spin — integrates RPM (animate RPM to spin up / down)',
            'var t0 = inPoint, T = Math.max(t0, time), n = Math.max(1, Math.min(4000, Math.ceil((T - t0)/thisComp.frameDuration))), h = (T - t0)/n, deg = 0;',
            'for (var i = 0; i < n; i++) deg += ' + rpmSrc + '.valueAtTime(t0 + (i + 0.5)*h)*6*h;',
            'value + deg'].join("\n");
    };
    GEN.crankFromWheel = function (wheelName, wheelRot0) {
        return '// Sinew crank — driven by the wheel through the gear ratio\nvar wl = thisComp.layer(' + q(wheelName) + ');\nvalue + (wl.rotation - ' + wheelRot0 + ')/Math.max(0.01, effect("Sinew Gear Ratio")("Slider"))';
    };
    GEN.pedalLevel = function (rot0) {
        return ['// Sinew pedal — stays level while the crank turns',
            'function wr(l) { var o = l.toWorld([0,0]), x = l.toWorld([100,0]); return Math.atan2(x[1]-o[1], x[0]-o[0])*180/Math.PI; }',
            'value - (wr(parent) - ' + rot0 + ')'].join("\n");
    };

    // ---------------------------------------------------------------- 1.1: stretch + foreshorten (shared factor)
    // Stretch factor s: how far the goal is beyond the (length-scaled) limb, blended by Stretch %.
    function stretchSrc(ctrlName, upName, loName, L1, L2) {
        return ['var c = thisComp.layer(' + q(ctrlName) + '), up = thisComp.layer(' + q(upName) + '), lo = thisComp.layer(' + q(loName) + ');',
            'var fu = c.effect("Sinew Upper Length %")("Slider")/100, fl = c.effect("Sinew Lower Length %")("Slider")/100, st = c.effect("Sinew Stretch %")("Slider")/100, s = 1;',
            'if (st > 0) {',
            '  var ps = 1; if (up.hasParent) { var o = up.parent.toWorld([0,0]), x = up.parent.toWorld([100,0]); ps = Math.sqrt((x[0]-o[0])*(x[0]-o[0]) + (x[1]-o[1])*(x[1]-o[1]))/100; }',
            '  var su = ps*Math.abs(up.scale[0])/100, A = up.hasParent ? up.parent.toWorld(up.position) : up.position, T = c.toWorld(c.anchorPoint);',
            '  var d = Math.sqrt((T[0]-A[0])*(T[0]-A[0]) + (T[1]-A[1])*(T[1]-A[1])), Ls = (' + L1 + '*fu + ' + L2 + '*fl*Math.abs(lo.scale[0])/100)*su;',
            '  if (Ls > 1e-6 && d > Ls) s = 1 + st*(d/Ls - 1);',
            '}'].join("\n");
    }
    // child joint: moved along the parent bone's rest axis by (Length % × stretch)
    GEN.fsJoint2 = function (ctrlName, upName, loName, L1, L2, which, ax, ay) {
        return ['// Sinew stretch + foreshorten (joint) — IK reads the new length automatically',
            stretchSrc(ctrlName, upName, loName, L1, L2),
            'var f = ' + (which === "upper" ? 'fu' : 'fl') + '*s, a = [' + ax + ', ' + ay + '];',
            'var ap = parent.anchorPoint, v = [value[0]-ap[0], value[1]-ap[1]], al = v[0]*a[0] + v[1]*a[1];',
            '[ap[0] + v[0] + a[0]*al*(f-1), ap[1] + v[1] + a[1]*al*(f-1)]'].join("\n");
    };
    // artwork (Transform effect): along-axis scale follows the bone, cross-axis thins when Keep Volume is on
    GEN.fsArt2 = function (ctrlName, upName, loName, L1, L2, which, along) {
        return ['// Sinew stretch + foreshorten (artwork)', stretchSrc(ctrlName, upName, loName, L1, L2),
            along ? ('(' + (which === "upper" ? 'fu' : 'fl') + '*s)*100')
                  : '(c.effect("Sinew Keep Volume")("Checkbox") == 1 ? 100/Math.sqrt(s) : 100)'].join("\n");
    };

    // ---------------------------------------------------------------- 1.1: chains, fingers, overlap, breathing
    GEN.bendSeg = function (ctrlName, k, n) {
        return ['// Sinew bend chain (segment ' + (k + 1) + ' of ' + n + ')',
            'var c = thisComp.layer(' + q(ctrlName) + '), cu = c.effect("Sinew Curl")("Slider"), wa = c.effect("Sinew Wave")("Slider");',
            'var sp = c.effect("Sinew Wave Speed")("Slider"), wl = Math.max(0.5, c.effect("Sinew Wave Length")("Slider"));',
            'value + cu/' + n + ' + wa*Math.sin(2*Math.PI*(sp*time - ' + k + '/wl))'].join("\n");
    };
    GEN.fingerSeg = function (ctrlName, fingerName, k, spreadOff, dir) {
        return ['// Sinew finger (' + fingerName + ' ' + (k + 1) + ')',
            'var c = thisComp.layer(' + q(ctrlName) + '), all = c.effect("Sinew Curl")("Slider"), sp = c.effect("Sinew Spread")("Slider");',
            'var own = c.effect(' + q("Sinew Curl " + fingerName) + ')("Slider");',
            'value + ' + dir + '*(all + own)*' + (1 + 0.15 * k).toFixed(2) + (k === 0 ? ' + ' + dir + '*sp*' + spreadOff : '')].join("\n");
    };
    GEN.overlap = function () {
        return ['// Sinew overlap — follow-through from the parent\'s motion (damped spring)',
            'var amt = effect("Sinew Overlap")("Slider")/100, fq = Math.max(0.1, effect("Sinew Overlap Freq")("Slider")), dc = Math.max(0.1, effect("Sinew Overlap Damping")("Slider"));',
            'function wp(t) { return parent.toComp(value, t); }',
            'var h = thisComp.frameDuration, dt = 2*h, N = Math.min(40, Math.ceil(3/(dc*dt))), w = 2*Math.PI*fq, ox = 0, oy = 0;',
            'for (var i = 0; i < N; i++) {',
            '  var tau = i*dt + dt/2, t = time - tau; if (t < inPoint) break;',
            '  var a = wp(t+h), b = wp(t), c2 = wp(t-h), k = Math.exp(-dc*tau)*Math.sin(w*tau)*dt/w;',
            '  ox += (a[0] - 2*b[0] + c2[0])/(h*h)*k; oy += (a[1] - 2*b[1] + c2[1])/(h*h)*k;',
            '}',
            'var cp = wp(time), q2 = parent.fromComp([cp[0] - ox*amt, cp[1] - oy*amt]);',
            '[q2[0], q2[1]]'].join("\n");
    };
    var BREATH = 'var br = thisComp.layer(%B%), am = br.effect("Sinew Breath")("Slider")/100, rt = br.effect("Sinew Breaths/Min")("Slider");\n' +
        'var b = 0.5 - 0.5*Math.cos(2*Math.PI*time*rt/60);\n';
    GEN.breathChest = function (bn) { return '// Sinew breathing (chest)\n' + BREATH.replace("%B%", q(bn)) + '[value[0]*(1 + 0.01*am*b), value[1]*(1 + 0.035*am*b)]'; };
    GEN.breathLift = function (bn, px) {
        return '// Sinew breathing (rides the chest)\n' + BREATH.replace("%B%", q(bn)) +
            'var off = [0, -' + px + '*am*b];\n' +
            'if (hasParent) { var p0 = parent.fromComp([0,0]), p1 = parent.fromComp(off); [value[0] + p1[0]-p0[0], value[1] + p1[1]-p0[1]]; } else { [value[0], value[1] + off[1]]; }';
    };

    // ---------------------------------------------------------------- 1.1: lip sync, contact shadow
    GEN.lipSync = function (ampLayer) {
        return ['// Sinew lip sync — audio amplitude → mouth shape (Mouth 1 = closed)',
            'var a = thisComp.layer(' + q(ampLayer) + ').effect("Both Channels")("Slider");',
            'var sm = (a.valueAtTime(time) + a.valueAtTime(time - thisComp.frameDuration))/2;',
            'var lo = effect("Sinew Lip Floor")("Slider"), hi = Math.max(lo + 0.01, effect("Sinew Lip Peak")("Slider")), n = Math.max(1, Math.round(effect("Sinew Lip Shapes")("Slider")));',
            'var u = clamp((sm - lo)/(hi - lo), 0, 0.9999);',
            'sm <= lo ? 1 : 1 + Math.floor(u*n)'].join("\n");
    };
    GEN.shadowPos = function (driver, restY) {
        return ['// Sinew contact shadow — follows the character along the ground',
            'var d = thisComp.layer(' + q(driver) + '), p = d.toComp(d.anchorPoint), dx = p[0] - ' + 'thisComp.layer(' + q(driver) + ').toComp(d.anchorPoint, inPoint)[0];',
            'var g = hasParent ? parent.fromComp([0,0]) : [0,0], gx = hasParent ? parent.fromComp([dx,0]) : [dx,0];',
            '[value[0] + gx[0] - g[0], value[1] + gx[1] - g[1]]'].join("\n");
    };
    var SHADOW_H = 'var d = thisComp.layer(%D%), y = d.toComp(d.anchorPoint)[1], hgt = Math.max(0, %R% - y), R = Math.max(1, effect("Sinew Shadow Lift Range")("Slider")), u = clamp(hgt/R, 0, 1);\n';
    GEN.shadowScale = function (driver, restY) { return '// Sinew contact shadow (size)\n' + SHADOW_H.replace("%D%", q(driver)).replace("%R%", restY) + 'value*(1 - 0.6*u)'; };
    GEN.shadowOpacity = function (driver, restY) { return '// Sinew contact shadow (strength)\n' + SHADOW_H.replace("%D%", q(driver)).replace("%R%", restY) + 'value*(1 - 0.85*u)'; };
    // ---------------------------------------------------------------- 1.3: Sinew Skin link
    // One drawing follows the bones the rig already solves. Skin's own two-bone solver gets the rigged end as its goal
    // and the rigged bend side, so it lands on the same elbow: IK, FK, every blend, foot roll and foreshortening included.
    function anchorIn(nm) { return "fromWorld(thisComp.layer(" + q(nm) + ").toWorld(thisComp.layer(" + q(nm) + ").anchorPoint))"; }
    // AE turns and scales shape, text and continuously rasterised layers BEFORE their effects, so there the points are comp points.
    GEN.skinPoint = function (nm, what, vector) {
        return "// Sinew skin link: " + what + " = the rigged " + nm + "\nvar p = " + (vector ? "thisComp.layer(" + q(nm) + ").toComp(thisComp.layer(" + q(nm) + ").anchorPoint)" : anchorIn(nm)) + ";\n[p[0], p[1]]";
    };
    GEN.skinRest = function (pt) { return "// joint as drawn, carried by this layer\nvar p = toComp([" + fmt(pt[0]) + ", " + fmt(pt[1]) + "]);\n[p[0], p[1]]"; };
    GEN.skinFlip = function (upName, loName, enName, restCross) {
        return ["// Sinew skin link: bend the way the rigged bones bend",
            "var a = " + anchorIn(upName) + ", b = " + anchorIn(loName) + ", c = " + anchorIn(enName) + ";",
            "var now = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]), rest = " + restCross + ";",
            "now*rest < 0 ? 1 : 0"].join("\n");
    };
    // the switch on the controller: one drawing (on) or separate pieces (off)
    GEN.skinShow = function (ctrlName, isSkin) {
        return "// Sinew skin link: one drawing (on) or separate pieces (off)\n" +
            "thisComp.layer(" + q(ctrlName) + ").effect(" + q(FX.skinOn) + ")(\"Checkbox\") == 1 ? " + (isSkin ? "value : 0" : "0 : value");
    };
    // ---------------------------------------------------------------- 1.3: hand drawings on a number
    GEN.handPose = function (ctrlName, i, nm) {
        return "// Sinew hand pose: " + i + " = " + nm + "\nMath.round(thisComp.layer(" + q(ctrlName) + ").effect(" + q(FX.handPose) + ")(\"Slider\")) == " + i + " ? value : 0";
    };
    //@@GEN_END

    // =====================================================================
    // AE helpers
    // =====================================================================
    function comp() {
        var c = ($.global.SINEW_COMP instanceof CompItem) ? $.global.SINEW_COMP : app.project.activeItem;
        if (!(c && c instanceof CompItem)) throw new Error("Open a composition first.");
        return c;
    }
    var FORCED = null; // API passes layers explicitly (selection order is not guaranteed by scripting)
    function selList(c) { return FORCED || c.selectedLayers; }
    function sel(c, min, max, what, ok3D) {
        var s = selList(c);
        if (s.length < min || s.length > max) throw new Error("Select " + what + ".");
        for (var i = 0; i < s.length; i++) if (s[i].threeDLayer && !ok3D) throw new Error(s[i].name + " is 3D — Sinew rigs 2D layers.");
        return s;
    }
    function TG(l) { return l.property("ADBE Transform Group"); }
    function P(l, mn) { return TG(l).property(mn); }
    function ROT(l) { return P(l, "ADBE Rotate Z"); }
    function FXP(l) { return l.property("ADBE Effect Parade"); }
    function fxv(l, name) { return FXP(l).property(name).property(1); }
    function layerById(c, id) { for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).id === id) return c.layer(i); return null; }
    function byName(c, n) { for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name === n) return c.layer(i); return null; }
    function uniqueName(c, base) {
        var name = base, n = 2; while (byName(c, name)) name = base + " " + (n++); return name;
    }
    function norm180(d) { return (((d % 360) + 540) % 360) - 180; }
    function clampN(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function fmt(n) { return String(Math.round(n * 10000) / 10000); }

    function evalOn(layer, expr, t) {
        var fx = FXP(layer).addProperty("ADBE Point3D Control");
        fx.name = "__sinew_tmp";
        var p = fx.property(1);
        p.expression = expr;
        var v = p.valueAtTime(t, false), err = p.expressionError;
        fx.remove();
        if (err) throw new Error("Internal expression failed on " + layer.name + ": " + err);
        return v;
    }
    function compPt(layer, t) { return evalOn(layer, "var p = toComp(anchorPoint); [p[0], p[1], 0]", t); }
    function worldRot(layer, t) { return evalOn(layer, "var o = toWorld([0,0]), x = toWorld([100,0]) - o; [Math.atan2(x[1], x[0])*180/Math.PI, 0, 0]", t)[0]; }
    var MIRROR_EXPR = "var o = parent.toWorld([0,0]), x = parent.toWorld([100,0]) - o, y = parent.toWorld([0,100]) - o; [(x[0]*y[1]-x[1]*y[0]) < 0 ? -1 : 1, 0, 0]";
    function toParentSpace(layer, xy, t) {
        return evalOn(layer, "var q = [" + xy[0] + "," + xy[1] + "]; var p = hasParent ? parent.fromComp(q) : q; [p[0], p[1], 0]", t);
    }
    function compBox(layer, t) {
        var c = "var r = sourceRectAtTime(time, false);" +
            "var a = toComp([r.left, r.top]), b = toComp([r.left + r.width, r.top])," +
            "    c = toComp([r.left, r.top + r.height]), d = toComp([r.left + r.width, r.top + r.height]);";
        var mn = evalOn(layer, c + "[Math.min(a[0],b[0],c[0],d[0]), Math.min(a[1],b[1],c[1],d[1]), 0]", t);
        var mx = evalOn(layer, c + "[Math.max(a[0],b[0],c[0],d[0]), Math.max(a[1],b[1],c[1],d[1]), 0]", t);
        return { x0: mn[0], y0: mn[1], x1: mx[0], y1: mx[1] };
    }
    function jointPoint(A, B) {
        var ix0 = Math.max(A.x0, B.x0), ix1 = Math.min(A.x1, B.x1), iy0 = Math.max(A.y0, B.y0), iy1 = Math.min(A.y1, B.y1);
        if (ix0 <= ix1 && iy0 <= iy1) return [(ix0 + ix1) / 2, (iy0 + iy1) / 2];
        var cbx = (B.x0 + B.x1) / 2, cby = (B.y0 + B.y1) / 2, cax = (A.x0 + A.x1) / 2, cay = (A.y0 + A.y1) / 2;
        return [(clampN(cbx, A.x0, A.x1) + clampN(cax, B.x0, B.x1)) / 2, (clampN(cby, A.y0, A.y1) + clampN(cay, B.y0, B.y1)) / 2];
    }
    function posAnimated(l) {
        var p = P(l, "ADBE Position");
        if (p.dimensionsSeparated) return P(l, "ADBE Position_0").numKeys > 0 || P(l, "ADBE Position_1").numKeys > 0;
        return p.numKeys > 0;
    }
    function setOrKey(prop, t, v) { if (prop.numKeys > 0) prop.setValueAtTime(t, v); else prop.setValue(v); }
    function setPos(l, xy, t, key) {
        var p = P(l, "ADBE Position");
        if (p.dimensionsSeparated) {
            if (key) { P(l, "ADBE Position_0").setValueAtTime(t, xy[0]); P(l, "ADBE Position_1").setValueAtTime(t, xy[1]); }
            else { setOrKey(P(l, "ADBE Position_0"), t, xy[0]); setOrKey(P(l, "ADBE Position_1"), t, xy[1]); }
        } else {
            if (key) p.setValueAtTime(t, [xy[0], xy[1]]); else setOrKey(p, t, [xy[0], xy[1]]);
        }
    }
    function posValue(l, t, pre) {
        var p = P(l, "ADBE Position");
        if (p.dimensionsSeparated) return [P(l, "ADBE Position_0").valueAtTime(t, pre), P(l, "ADBE Position_1").valueAtTime(t, pre)];
        var v = p.valueAtTime(t, pre); return [v[0], v[1]];
    }
    function setPivot(l, xy, t) {
        if (P(l, "ADBE Anchor Point").numKeys > 0 || posAnimated(l)) return "skipped " + l.name + " (animated)";
        var pt = "[" + xy[0] + "," + xy[1] + "]";
        var a = evalOn(l, "var p = fromComp(" + pt + "); [p[0], p[1], 0]", t);
        var p = toParentSpace(l, xy, t);
        P(l, "ADBE Anchor Point").setValue([a[0], a[1]]);
        setPos(l, [p[0], p[1]], t, false);
        return null;
    }
    function anchorUntouched(l, t) {
        try {
            var r = l.sourceRectAtTime(t, false), a = P(l, "ADBE Anchor Point").value;
            return Math.abs(a[0] - (r.left + r.width / 2)) < 1 && Math.abs(a[1] - (r.top + r.height / 2)) < 1;
        } catch (e) { return false; }
    }
    function addFx(l, match, name, val) {
        var e = FXP(l).property(name);
        if (!e) { e = FXP(l).addProperty(match); e.name = name; if (val !== undefined) e.property(1).setValue(val); }
        return e;
    }
    function slider(l, name, v) { return addFx(l, "ADBE Slider Control", name, v); }
    function checkbox(l, name, v) { return addFx(l, "ADBE Checkbox Control", name, v); }

    // Controller: guide shape layer (visible while animating, never rendered).
    function makeController(c, name, xy, kind, color, sz) {
        // sz scales the drawn handle, never the layer: a scaled controller would scale (or skew) everything parented to it.
        var kx = sz ? sz[0] / 100 : 1, ky = sz ? sz[1] / 100 : 1;
        function S2(w, h) { return [w * kx, h * ky]; }
        var L = c.layers.addShape();
        L.name = uniqueName(c, name);
        var root = L.property("ADBE Root Vectors Group");
        var g = root.addProperty("ADBE Vector Group"); g.name = "Sinew Handle";
        var v = g.property("ADBE Vectors Group");
        if (kind === "cross") {
            var r1 = v.addProperty("ADBE Vector Shape - Rect"); r1.property("ADBE Vector Rect Size").setValue([46 * kx, 4]);
            var r2 = v.addProperty("ADBE Vector Shape - Rect"); r2.property("ADBE Vector Rect Size").setValue([4, 46 * ky]);
            var e0 = v.addProperty("ADBE Vector Shape - Ellipse"); e0.property("ADBE Vector Ellipse Size").setValue(S2(30, 30));
        } else {
            var e1 = v.addProperty("ADBE Vector Shape - Ellipse"); e1.property("ADBE Vector Ellipse Size").setValue(S2(64, 64));
            var e2 = v.addProperty("ADBE Vector Shape - Ellipse"); e2.property("ADBE Vector Ellipse Size").setValue([10, 10]);
        }
        var st = v.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(color || [1, 0.55, 0.1]);
        st.property("ADBE Vector Stroke Width").setValue(3);
        P(L, "ADBE Anchor Point").setValue([0, 0]);
        setPos(L, xy, 0, false);
        L.guideLayer = true;
        L.label = 9;
        return L;
    }

    // ---- metadata (layer IDs survive renames) ----
    function meta(l) { var p = String(l.comment).split("|"); return p[0] === TAG ? p : null; }
    function limbMeta(c, l) {
        var p = meta(l); if (!p || p[2] !== "limb") return null;
        return { up: layerById(c, +p[3]), lo: layerById(c, +p[4]), en: layerById(c, +p[5]), bend: +p[6],
            r0: [+p[7] || 0, +p[8] || 0, +p[9] || 0] };
    }
    function limbCtrls(c, onlySel) {
        var out = [], i, L, list = onlySel ? selList(c) : null, n = onlySel ? list.length : c.numLayers;
        for (i = 0; i < n; i++) { L = onlySel ? list[i] : c.layer(i + 1); if (limbMeta(c, L)) out.push(L); }
        return out;
    }

    // =====================================================================
    // Commands — each returns a status string; all run inside one undo group
    // =====================================================================
    var CMD = {};

    CMD.autoPivots = function () {
        var c = comp(), s = sel(c, 2, 50, "2+ layers, root first"), t = c.time, notes = [];
        for (var i = 1; i < s.length; i++) {
            var r = setPivot(s[i], jointPoint(compBox(s[i - 1], t), compBox(s[i], t)), t);
            if (r) notes.push(r);
        }
        return "Pivots set on " + (s.length - 1) + " layer(s)." + (notes.length ? " " + notes.join("; ") : "");
    };

    CMD.rigLimb = function (opts) {
        opts = opts || {};
        var c = comp(), s = sel(c, 3, 4, "(Body,) Upper, Lower, End — in that order"), t = c.time, notes = [];
        var body = s.length === 4 ? s[0] : null, up = s[s.length - 3], lo = s[s.length - 2], en = s[s.length - 1];
        var chain = body ? [body, up, lo, en] : [up, lo, en], i;
        if (up === lo || lo === en || up === en || body === up) throw new Error("Select four different layers.");
        if (ROT(up).expression.indexOf("Sinew") >= 0) throw new Error(up.name + " is already rigged. Remove Rig first.");

        if (opts.autoPivot !== false) {
            for (i = 1; i < chain.length; i++) {
                if (anchorUntouched(chain[i], t)) {
                    var r = setPivot(chain[i], jointPoint(compBox(chain[i - 1], t), compBox(chain[i], t)), t);
                    if (r) notes.push(r);
                }
            }
        }
        if (body && up.parent !== body) up.parent = body;
        if (lo.parent !== up) lo.parent = up;
        if (en.parent !== lo) en.parent = lo;

        var A = compPt(up, t), E = compPt(lo, t), T = compPt(en, t);
        var m0 = up.parent ? evalOn(up, MIRROR_EXPR, t)[0] : 1;
        var cross = (E[0] - A[0]) * (T[1] - A[1]) - (E[1] - A[1]) * (T[0] - A[0]);
        var bend = (cross > 1e-3 ? -1 : 1) * m0;

        var ctrl = makeController(c, "SNW " + en.name + " IK", [T[0], T[1]], "ring");
        slider(ctrl, FX.ikfk, 100); checkbox(ctrl, FX.flip, 0); slider(ctrl, FX.soft, 0); slider(ctrl, FX.lock, 100);
        var solve = addFx(ctrl, "ADBE Point3D Control", FX.solve).property(1);

        solve.expression = GEN.solver(up.name, lo.name, en.name, bend, 0);
        var z = solve.valueAtTime(t, false);
        if (solve.expressionError) throw new Error(solve.expressionError);
        var off = norm180(ROT(en).valueAtTime(t, true) - z[2]);
        solve.expression = GEN.solver(up.name, lo.name, en.name, bend, fmt(off));

        var r0 = [ROT(up).valueAtTime(t, true), ROT(lo).valueAtTime(t, true), ROT(en).valueAtTime(t, true)];
        ROT(up).expression = GEN.bone(ctrl.name, 0, false);
        ROT(lo).expression = GEN.bone(ctrl.name, 1, false);
        ROT(en).expression = GEN.bone(ctrl.name, 2, true);
        ctrl.comment = [TAG, VERSION, "limb", up.id, lo.id, en.id, bend, fmt(r0[0]), fmt(r0[1]), fmt(r0[2])].join("|");
        return "Rigged " + up.name + " › " + lo.name + " › " + en.name + " → " + ctrl.name + (notes.length ? ". " + notes.join("; ") : ".");
    };

    CMD.lookAt = function () {
        var c = comp(), s = sel(c, 1, 50, "layer(s) to aim, then the target"), t = c.time, target, aim = [], i;
        if (s.length === 1) {
            var o = compPt(s[0], t);
            target = makeController(c, "SNW " + s[0].name + " Target", [o[0] + 250, o[1]], "cross", [0.2, 0.8, 1]);
            aim = [s[0]];
        } else { target = s[s.length - 1]; for (i = 0; i < s.length - 1; i++) aim.push(s[i]); }
        for (i = 0; i < aim.length; i++) {
            var L = aim[i], r = ROT(L);
            if (r.expression.indexOf("Sinew") >= 0) throw new Error(L.name + " already has a Sinew rotation rig.");
            slider(L, FX.look, 100);
            r.expression = GEN.lookAt(target.name, 0, true);
            var ik0 = r.valueAtTime(t, false), v0 = r.valueAtTime(t, true);
            r.expression = GEN.lookAt(target.name, fmt(norm180(v0 - ik0)), false);
            L.comment = [TAG, VERSION, "look", target.id].join("|");
        }
        return aim.length + " layer(s) now look at " + target.name + ".";
    };

    CMD.jiggle = function () {
        var c = comp(), s = sel(c, 1, 50, "hair/tail layers, root → tip"), t = c.time, i;
        var root = s[0], driver = root.parent;
        if (!driver) throw new Error(root.name + " needs a parent (head, body…) to drive the jiggle.");
        for (i = 1; i < s.length; i++) if (s[i].parent !== s[i - 1]) s[i].parent = s[i - 1];
        slider(root, FX.jAmt, 70); slider(root, FX.jFreq, 2.2); slider(root, FX.jDecay, 3.5);
        var drot = worldRot(driver, t);
        for (i = 0; i < s.length; i++) {
            if (ROT(s[i]).expression.indexOf("Sinew") >= 0) throw new Error(s[i].name + " already has a Sinew rotation rig.");
            var rd = norm180(worldRot(s[i], t) - drot + 90);
            ROT(s[i]).expression = GEN.jiggle(root.name, driver.name, i, fmt(rd));
            s[i].comment = [TAG, VERSION, "jiggle", root.id].join("|");
        }
        return "Jiggle on " + s.length + " layer(s), driven by " + driver.name + ". Tune it on " + root.name + ".";
    };

    CMD.spaceSwitch = function () {
        var c = comp(), s = sel(c, 1, 2, "a controller (then the new parent, or nothing for World)"), t = c.time;
        var ctrl = s[0], par = s.length === 2 ? s[1] : null;
        var w = compPt(ctrl, t), wr = worldRot(ctrl, t), d;
        var pv = posValue(ctrl, t, true), rv = ROT(ctrl).valueAtTime(t, true);
        if (par) {
            if (par === ctrl) throw new Error("Pick a different parent.");
            var lp = evalOn(par, "var p = fromComp([" + w[0] + "," + w[1] + "]); [p[0], p[1], 0]", t);
            d = ["SNW space", par.name, fmt(lp[0]), fmt(lp[1]), fmt(wr - worldRot(par, t)), fmt(pv[0]), fmt(pv[1]), fmt(rv)];
        } else {
            d = ["SNW space", "World", fmt(w[0]), fmt(w[1]), fmt(wr), fmt(pv[0]), fmt(pv[1]), fmt(rv)];
        }
        var mk = ctrl.property("ADBE Marker"), i;
        for (i = mk.numKeys; i >= 1; i--) if (Math.abs(mk.keyTime(i) - t) < c.frameDuration / 2 && mk.keyValue(i).comment.indexOf("SNW space|") === 0) mk.removeKey(i);
        var mv = new MarkerValue("→ " + (par ? par.name : "World"));
        mv.comment = d.join("|");
        mk.setValueAtTime(t, mv);
        var pos = P(ctrl, "ADBE Position");
        if (pos.dimensionsSeparated) throw new Error("Join Position dimensions on " + ctrl.name + " first.");
        if (pos.expression.indexOf("Sinew space") < 0) pos.expression = GEN.spacePos();
        if (ROT(ctrl).expression.indexOf("Sinew space") < 0) ROT(ctrl).expression = GEN.spaceRot();
        return ctrl.name + " follows " + (par ? par.name : "the world") + " from this frame.";
    };

    CMD.removeRig = function () {
        var c = comp(), s = selList(c), t = c.time, n = 0, i, b;
        if (!s.length) throw new Error("Select Sinew controllers or rigged layers.");
        function freeze(prop) {
            if (prop.expression === "" || prop.expression.indexOf("Sinew") < 0) return;
            var v = prop.valueAtTime(t, false); prop.expression = ""; setOrKey(prop, t, v); n++;
        }
        function walk(g) {
            for (var j = 1; j <= g.numProperties; j++) {
                var pr = g.property(j);
                if (pr.propertyType === PropertyType.PROPERTY) { if (pr.canSetExpression) freeze(pr); }
                else walk(pr);
            }
        }
        for (i = 0; i < s.length; i++) {
            var L = s[i], lm = limbMeta(c, L);
            if (lm) { var bones = [lm.up, lm.lo, lm.en]; for (b = 0; b < 3; b++) if (bones[b]) walk(bones[b]); }
            if (lm) {   // one-piece drawings and hand drawings that listen to this controller: freeze them as they look now
                var says = "thisComp.layer(" + q(L.name) + ")", k, o, sk, w;
                for (k = 1; k <= c.numLayers; k++) {
                    var D = c.layer(k); if (D === L) continue;
                    o = P(D, "ADBE Opacity");
                    if (o.expression.indexOf("Sinew") < 0 || o.expression.indexOf(says) < 0) continue;
                    sk = skinFx(D);
                    if (sk) {
                        var at = sk.property("Goal").valueAtTime(t, false); at = skinVector(D) ? inLayerSpace(D, at, t) : null;   // measuring adds and removes an effect, so fetch Skin again
                        freeze(skinFx(D).property("Flip Bend")); freeze(skinFx(D).property("Goal"));
                        if (at) skinFx(D).property("Goal").expression = GEN.skinRest(at);   // still carried by its own layer
                    }
                    freeze(P(D, "ADBE Opacity"));
                    if (meta(D) && D.comment.indexOf("|skin|") > 0) D.comment = "";
                }
            }
            walk(L);
            if (meta(L)) L.comment = "";
        }
        return "Removed Sinew from " + n + " propert" + (n === 1 ? "y" : "ies") + ". Pose kept. Delete leftover SNW controllers if unused.";
    };

    CMD.toFK = function () {
        var c = comp(), ctrls = limbCtrls(c, true), t = c.time, i, b;
        if (!ctrls.length) throw new Error("Select limb controllers (SNW … IK).");
        for (i = 0; i < ctrls.length; i++) {
            var m = limbMeta(c, ctrls[i]), bones = [m.up, m.lo, m.en], v = [];
            for (b = 0; b < 3; b++) v.push(ROT(bones[b]).valueAtTime(t, false));
            for (b = 0; b < 3; b++) ROT(bones[b]).setValueAtTime(t, v[b]);
            setOrKey(fxv(ctrls[i], FX.ikfk), t, 0);
        }
        return ctrls.length + " limb(s) → FK, no pop.";
    };

    CMD.toIK = function () {
        var c = comp(), ctrls = limbCtrls(c, true), t = c.time, i;
        if (!ctrls.length) throw new Error("Select limb controllers (SNW … IK).");
        for (i = 0; i < ctrls.length; i++) {
            var ctrl = ctrls[i], m = limbMeta(c, ctrl);
            if (P(ctrl, "ADBE Position").expression.indexOf("Sinew space") >= 0) throw new Error(ctrl.name + " uses space switching — switch spaces instead.");
            var enNow = ROT(m.en).valueAtTime(t, false);
            var A = compPt(m.up, t), E = compPt(m.lo, t), T = compPt(m.en, t);
            var p = toParentSpace(ctrl, [T[0], T[1]], t);
            setPos(ctrl, [p[0], p[1]], t, false);
            var cross = (E[0] - A[0]) * (T[1] - A[1]) - (E[1] - A[1]) * (T[0] - A[0]);
            var mm = m.up.parent ? evalOn(m.up, MIRROR_EXPR, t)[0] : 1;
            if (Math.abs(cross) > 1e-3) {
                var want = (cross > 0 ? -1 : 1);
                setOrKey(fxv(ctrl, FX.flip), t, (want === m.bend * mm) ? 0 : 1);
            }
            var z = fxv(ctrl, FX.solve).valueAtTime(t, false);
            setOrKey(ROT(ctrl), t, ROT(ctrl).valueAtTime(t, true) + norm180(enNow - z[2]) * mm);
            setOrKey(fxv(ctrl, FX.ikfk), t, 100);
        }
        return ctrls.length + " limb(s) → IK, no pop.";
    };

    CMD.walk = function (opts) {
        opts = opts || {};
        var c = comp(), s = sel(c, 2, 5, "2 leg controllers (+ body), or 4 (+ body) for a quadruped"), t = c.time, i;
        var walk = c.layers.addNull(); walk.name = uniqueName(c, "SNW Walk");
        slider(walk, FX.wMix, 100); slider(walk, FX.wSps, 2); slider(walk, FX.wStride, 160);
        slider(walk, FX.wLift, 40); slider(walk, FX.wBob, 12); checkbox(walk, FX.wLeft, opts.faceLeft ? 1 : 0);
        walk.comment = [TAG, VERSION, "walk"].join("|");
        function insertOffset(L, nm) {
            var o = c.layers.addNull(); o.name = uniqueName(c, nm);
            var w0 = compPt(L, t);
            if (L.parent) o.parent = L.parent;
            setPos(o, [0, 0], t, false);
            var pp = toParentSpace(o, [w0[0], w0[1]], t);
            P(o, "ADBE Anchor Point").setValue([50, 50]);
            setPos(o, [pp[0], pp[1]], t, false);
            L.parent = o; o.moveAfter(L); o.shy = true;
            return o;
        }
        var nLegs = s.length >= 4 ? 4 : 2, phases = [0, 0.5];
        if (nLegs === 4) {
            // lateral-sequence walk: back-L 0, front-L .25, back-R .5, front-R .75 (by name; else selection order)
            phases = [0.25, 0.75, 0, 0.5];
            var LUT = { FL: 0.25, FR: 0.75, BL: 0, BR: 0.5 }, named = 0, ph = [];
            for (i = 0; i < 4; i++) { var rr = roleOf(s[i]), key = rr.end + rr.side; if (LUT[key] !== undefined) { ph.push(LUT[key]); named++; } else ph.push(null); }
            if (named === 4) phases = ph;
        }
        for (i = 0; i < nLegs; i++) {
            var off = insertOffset(s[i], "SNW " + String(s[i].name).replace(/^SNW /, "") + " Walk");
            P(off, "ADBE Position").expression = GEN.walkLeg(walk.name, phases[i]);
        }
        if (s.length === nLegs + 1) {
            var ob = insertOffset(s[nLegs], "SNW " + String(s[nLegs].name).replace(/^SNW /, "") + " Bob");
            P(ob, "ADBE Position").expression = GEN.walkBody(walk.name);
        }
        return "Walk cycle on " + s.length + " layer(s). Tune it on " + walk.name + " (keyframe Walk Mix to start/stop).";
    };

    CMD.blink = function () {
        var c = comp(), s = sel(c, 1, 20, "eye layer(s)"), i;
        var seed = Math.floor(Math.random() * 1000);
        for (i = 0; i < s.length; i++) {
            slider(s[i], FX.bEvery, 3.5); slider(s[i], FX.bDur, 6); slider(s[i], FX.bMix, 100);
            P(s[i], "ADBE Scale").expression = GEN.blink(seed);
        }
        return "Blink on " + s.length + " eye(s) (shared timing). Put the anchor at the eye's centre.";
    };

    CMD.squash = function () {
        var c = comp(), s = sel(c, 1, 50, "layer(s)"), i;
        for (i = 0; i < s.length; i++) { slider(s[i], FX.squash, 0); P(s[i], "ADBE Scale").expression = GEN.squash(); }
        return "Squash & Stretch on " + s.length + " layer(s): animate the Sinew Squash slider (+ stretch, − squash).";
    };

    CMD.pinWorld = function (frames) {
        var c = comp(), s = sel(c, 1, 20, "controller(s) to pin"), t = c.time, f, i;
        frames = Math.max(1, frames | 0);
        for (i = 0; i < s.length; i++) {
            var L = s[i];
            if (P(L, "ADBE Position").expression !== "") throw new Error(L.name + " has a position expression — pin isn't safe there.");
            var w = compPt(L, t);
            for (f = 0; f <= frames; f++) {
                var tf = t + f * c.frameDuration;
                var p = toParentSpace(L, [w[0], w[1]], tf);
                setPos(L, [p[0], p[1]], tf, true);
            }
        }
        return "Pinned " + s.length + " layer(s) in world space for " + frames + " frames.";
    };

    CMD.mirrorPose = function () {
        var c = comp(), s = limbCtrls(c, true), t = c.time, b;
        if (s.length !== 2) throw new Error("Select two limb controllers: source, then target.");
        var src = limbMeta(c, s[0]), dst = limbMeta(c, s[1]);
        var root = src.up.parent;
        var ax = root ? compPt(root, t)[0] : c.width / 2;
        var w = compPt(s[0], t), p = toParentSpace(s[1], [2 * ax - w[0], w[1]], t);
        setPos(s[1], [p[0], p[1]], t, false);
        setOrKey(ROT(s[1]), t, -ROT(s[0]).valueAtTime(t, true));
        var sb = [src.up, src.lo, src.en], db = [dst.up, dst.lo, dst.en];
        for (b = 0; b < 3; b++) setOrKey(ROT(db[b]), t, dst.r0[b] - (ROT(sb[b]).valueAtTime(t, true) - src.r0[b]));
        setOrKey(fxv(s[1], FX.ikfk), t, fxv(s[0], FX.ikfk).valueAtTime(t, false));
        return "Mirrored " + s[0].name + " → " + s[1].name + " across " + (root ? root.name : "comp centre") + ".";
    };


    // =====================================================================
    // 1.1 — character, face, depth, vehicle, extras
    // =====================================================================
    function rigLayers(c, minSel) {
        var s = selList(c), out = [], i;
        if (s.length >= (minSel || 2)) { for (i = 0; i < s.length; i++) out.push(s[i]); return out; }
        for (i = 1; i <= c.numLayers; i++) {
            var L = c.layer(i);
            if (/^SNW /.test(L.name) || L.guideLayer || !L.hasVideo || L.threeDLayer) continue;
            out.push(L);
        }
        return out;
    }
    function roleOf(L) { return classifyName(String(L.name).replace(/^SNW /, "")); }
    function roleMap(list) {
        var m = {}, i;
        for (i = 0; i < list.length; i++) {
            var r = classifyName(list[i].name); if (!r.part) continue;
            var k = r.end + r.side + r.part; if (r.part === "tail") k += "#" + r.index;
            if (!m[k]) m[k] = list[i];
        }
        return m;
    }
    function withForced(list, fn) { var keep = FORCED; FORCED = list; try { return fn(); } finally { FORCED = keep; } }
    function pivotChain(chain, t, notes) {
        for (var i = 1; i < chain.length; i++) {
            if (anchorUntouched(chain[i], t)) { var r = setPivot(chain[i], jointPoint(compBox(chain[i - 1], t), compBox(chain[i], t)), t); if (r) notes.push(r); }
        }
    }
    function parentKeep(child, par) { if (child && par && child !== par && child.parent !== par) child.parent = par; }
    function findLimbCtrl(c, en) {
        for (var i = 1; i <= c.numLayers; i++) { var lm = limbMeta(c, c.layer(i)); if (lm && lm.en && lm.en.id === en.id) return c.layer(i); }
        return null;
    }
    function hasSinewExpr(prop) { return prop.expression !== "" && prop.expression.indexOf("Sinew") >= 0; }
    function setExpr(prop, expr, L, notes, what) {
        if (prop.expression !== "" && !hasSinewExpr(prop)) { notes.push(L.name + ": kept your own " + what + " expression"); return false; }
        if (hasSinewExpr(prop) && prop.expression.split("\n")[0] !== expr.split("\n")[0]) { notes.push(L.name + ": " + what + " already rigged by Sinew"); return false; }
        prop.expression = expr; return true;
    }
    function unionBox(list, t) {
        var b = null, i;
        for (i = 0; i < list.length; i++) {
            var x = compBox(list[i], t);
            if (!b) b = { x0: x.x0, y0: x.y0, x1: x.x1, y1: x.y1 };
            else { b.x0 = Math.min(b.x0, x.x0); b.y0 = Math.min(b.y0, x.y0); b.x1 = Math.max(b.x1, x.x1); b.y1 = Math.max(b.y1, x.y1); }
        }
        return b;
    }
    function pointFx(l, name, xy) { var e = addFx(l, "ADBE Point Control", name); e.property(1).setValue([xy[0], xy[1]]); return e; }
    function inLayerSpace(l, xy, t) { var p = evalOn(l, "var p = fromComp([" + xy[0] + "," + xy[1] + "]); [p[0], p[1], 0]", t); return [p[0], p[1]]; }
    function sortByIndex(arr) { arr.sort(function (a, b) { return a.idx - b.idx; }); return arr; }
    function trailingNum(nm) { var m = String(nm).match(/([0-9]+)\s*$/); return m ? +m[1] : null; }

    CMD.autoRig = function () {
        var c = comp(), t = c.time, list = rigLayers(c, 2), m = roleMap(list), notes = [], made = [], k, i;
        var hips = m.hips, chest = m.chest, neck = m.neck, head = m.head;
        var quad = false; for (k in m) if (m.hasOwnProperty(k) && (k.charAt(0) === "F" || k.charAt(0) === "B")) quad = true;
        if (!hips && !chest) throw new Error("Auto-Rig needs a hips or torso layer. Name layers like: Hips, Torso, Neck, Head, L Upper Arm, L Forearm, L Hand, L Thigh, L Shin, L Foot (quadrupeds: FL/FR/BL/BR or Front/Back + L/R + Upper/Lower/Paw), Tail 1..n.");
        var root = hips || chest, top = chest || hips;
        if (hips && chest) { pivotChain([hips, chest], t, notes); parentKeep(chest, hips); }
        if (neck) { pivotChain([top, neck], t, notes); parentKeep(neck, top); }
        if (head) { pivotChain([neck || top, head], t, notes); parentKeep(head, neck || top); }

        var rp = compPt(root, t);
        var body = makeController(c, "SNW Body", [rp[0], rp[1]], "cross", [1, 0.85, 0.2], [180, 180]);
        parentKeep(root, body);
        var legCtrls = [], armCtrls = [], limbs = 0;

        function limb(base, up, lo, en, label, isLeg) {
            if (!up || !lo || !en) { if (up || lo || en) notes.push(label + " skipped: need upper, lower and end"); return; }
            try { withForced([base, up, lo, en], function () { return CMD.rigLimb({ autoPivot: true }); }); }
            catch (e) { notes.push(label + ": " + e.message); return; }
            var ctrl = findLimbCtrl(c, en); if (!ctrl) return;
            limbs++;
            if (isLeg) legCtrls.push(ctrl); else { armCtrls.push(ctrl); parentKeep(ctrl, base); }
        }
        var sides = ["L", "R"], sd;
        for (i = 0; i < 2; i++) {
            sd = sides[i];
            if (quad) {
                limb(chest || hips, m["F" + sd + "upperLeg"], m["F" + sd + "lowerLeg"], m["F" + sd + "foot"], "Front " + sd + " leg", true);
                limb(hips || chest, m["B" + sd + "upperLeg"], m["B" + sd + "lowerLeg"], m["B" + sd + "foot"], "Back " + sd + " leg", true);
            } else {
                limb(chest || hips, m[sd + "upperArm"], m[sd + "lowerArm"], m[sd + "hand"], sd + " arm", false);
                limb(hips || chest, m[sd + "upperLeg"], m[sd + "lowerLeg"], m[sd + "foot"], sd + " leg", true);
            }
        }
        var tail = [];
        for (k in m) if (m.hasOwnProperty(k) && k.indexOf("tail#") >= 0) tail.push({ L: m[k], idx: +k.split("#")[1] });
        if (tail.length) {
            sortByIndex(tail);
            var chain = [hips || chest], tl = [];
            for (i = 0; i < tail.length; i++) { chain.push(tail[i].L); tl.push(tail[i].L); }
            pivotChain(chain, t, notes);
            parentKeep(tl[0], hips || chest);
            try { withForced(tl, function () { return CMD.jiggle(); }); made.push("tail jiggle (" + tl.length + ")"); }
            catch (e) { notes.push("tail: " + e.message); }
        }
        var ground = unionBox(list, t).y1;
        var rootCtrl = makeController(c, "SNW Root", [rp[0], ground], "cross", [0.2, 0.9, 0.5], [260, 60]);
        parentKeep(body, rootCtrl);
        for (i = 0; i < legCtrls.length; i++) parentKeep(legCtrls[i], rootCtrl);
        rootCtrl.comment = [TAG, VERSION, "char", quad ? "quadruped" : "biped", body.id].join("|");
        return "Auto-rig (" + (quad ? "quadruped" : "biped") + "): " + limbs + " limb(s)" + (made.length ? ", " + made.join(", ") : "") +
            (head ? ", head" : "") + ". Move SNW Root to place the character, SNW Body for the torso, leg/arm IK rings to pose." +
            (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.footRoll = function () {
        var c = comp(), t = c.time, ctrls = limbCtrls(c, true), i, n = 0;
        if (!ctrls.length) throw new Error("Select leg controllers (SNW … IK).");
        for (i = 0; i < ctrls.length; i++) {
            var ctrl = ctrls[i], lm = limbMeta(c, ctrl), solve = fxv(ctrl, FX.solve);
            var mm = solve.expression.match(/var BEND = (-?[0-9.e\-]+), OFF = (-?[0-9.e\-]+)/);
            if (!mm) throw new Error(ctrl.name + ": solver not recognised. Remove Rig and re-rig.");
            var box = compBox(lm.en, t), ank = compPt(lm.en, t), dir = (box.x0 + box.x1) / 2 >= ank[0] ? 1 : -1;
            var heel = [dir > 0 ? box.x0 : box.x1, box.y1];
            var ball = [box.x0 + (box.x1 - box.x0) * (dir > 0 ? 0.72 : 0.28), box.y1];
            pointFx(ctrl, FX.heel, inLayerSpace(ctrl, heel, t));
            pointFx(ctrl, FX.ball, inLayerSpace(ctrl, ball, t));
            slider(ctrl, FX.roll, 0);
            solve = fxv(ctrl, FX.solve);   // re-fetch: adding effects invalidates earlier property objects
            solve.expression = GEN.solver(lm.up.name, lm.lo.name, lm.en.name, +mm[1], mm[2], true);
            if (solve.expressionError) throw new Error(solve.expressionError);
            n++;
        }
        return "Foot roll on " + n + " leg(s): Sinew Foot Roll −  rocks back on the heel, + rolls over the ball (toe stays planted).";
    };

    CMD.fingers = function (opts) {
        opts = opts || {};
        var c = comp(), t = c.time, s = sel(c, 1, 80, "finger segments named like \"L Index 1, L Index 2\" (+ the hand)"), notes = [], i, k;
        var hand = null, groups = {}, order = [];
        for (i = 0; i < s.length; i++) {
            var r = classifyName(s[i].name), num = trailingNum(s[i].name);
            if (r.part === "hand" && num === null) { hand = s[i]; continue; }
            var base = String(s[i].name).replace(/[ _\-.]*[0-9]+\s*$/, "");
            if (!groups[base]) { groups[base] = []; order.push(base); }
            groups[base].push({ L: s[i], idx: num === null ? 0 : num });
        }
        if (!order.length) throw new Error("No finger segments found. Name them like \"L Index 1\", \"L Index 2\", \"L Thumb 1\".");
        if (!hand) hand = groups[order[0]][0].L.parent;
        var rank = { thumb: 0, index: 1, pointer: 1, middle: 2, ring: 3, pinky: 4, little: 4 };
        order.sort(function (a, b) {
            function rk(n) { var l = n.toLowerCase(); for (var w in rank) if (rank.hasOwnProperty(w) && l.indexOf(w) >= 0) return rank[w]; return 9; }
            return rk(a) - rk(b) || (a < b ? -1 : 1);
        });
        var hb = hand ? compBox(hand, t) : unionBox([groups[order[0]][0].L], t);
        var ctrl = makeController(c, "SNW " + (hand ? hand.name : "Hand") + " Fingers", [hb.x1 + 60, (hb.y0 + hb.y1) / 2], "ring", [1, 0.45, 0.7], [60, 60]);
        if (hand) parentKeep(ctrl, hand);
        slider(ctrl, FX.curl, 0); slider(ctrl, FX.spread, 0);
        var dir = opts.reverse ? -1 : 1, nf = order.length;
        for (k = 0; k < nf; k++) {
            var g = sortByIndex(groups[order[k]]), fname = order[k].replace(/^(l|r|left|right)[ _\-.]+/i, "").replace(/[ _\-.]+(l|r|left|right)$/i, "");
            slider(ctrl, "Sinew Curl " + fname, 0);
            var chain = hand ? [hand] : [];
            for (i = 0; i < g.length; i++) chain.push(g[i].L);
            pivotChain(chain, t, notes);
            for (i = (hand ? 1 : 0) + 0; i < chain.length; i++) if (i > 0) parentKeep(chain[i], chain[i - 1]);
            var spreadOff = nf > 1 ? fmt((k - (nf - 1) / 2) / ((nf - 1) / 2)) : "0";
            for (i = 0; i < g.length; i++) {
                if (setExpr(ROT(g[i].L), GEN.fingerSeg(ctrl.name, fname, i, spreadOff, dir), g[i].L, notes, "rotation"))
                    g[i].L.comment = [TAG, VERSION, "finger", ctrl.id].join("|");
            }
        }
        return "Fingers: " + nf + " finger(s) on " + ctrl.name + " (Curl, Spread, and one Curl per finger)." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.bendChain = function () {
        var c = comp(), t = c.time, s = sel(c, 2, 80, "chain layers root → tip (spine, neck, tail, ear…)"), notes = [], i, list = [], numbered = true;
        for (i = 0; i < s.length; i++) { var nn = trailingNum(s[i].name); if (nn === null) numbered = false; list.push({ L: s[i], idx: nn === null ? i : nn }); }
        if (numbered) sortByIndex(list);
        var chain = []; for (i = 0; i < list.length; i++) chain.push(list[i].L);
        pivotChain(chain, t, notes);
        for (i = 1; i < chain.length; i++) parentKeep(chain[i], chain[i - 1]);
        var tb = compBox(chain[chain.length - 1], t);
        var ctrl = makeController(c, "SNW " + chain[0].name + " Bend", [tb.x1 + 50, (tb.y0 + tb.y1) / 2], "ring", [0.5, 0.8, 1], [70, 70]);
        if (chain[0].parent) parentKeep(ctrl, chain[0].parent);
        slider(ctrl, FX.curl, 0); slider(ctrl, FX.wave, 0); slider(ctrl, FX.wSpeed, 0.5); slider(ctrl, FX.wLen, 3);
        for (i = 0; i < chain.length; i++)
            if (setExpr(ROT(chain[i]), GEN.bendSeg(ctrl.name, i, chain.length), chain[i], notes, "rotation")) chain[i].comment = [TAG, VERSION, "bend", ctrl.id].join("|");
        return "Bend chain of " + chain.length + " on " + ctrl.name + ": Curl bends the whole chain evenly, Wave + Speed + Length make it swim." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.overlap = function () {
        var c = comp(), s = sel(c, 1, 50, "layer(s) that should lag behind their parent"), notes = [], n = 0, i;
        for (i = 0; i < s.length; i++) {
            var L = s[i];
            if (!L.parent) { notes.push(L.name + " has no parent to follow"); continue; }
            if (P(L, "ADBE Position").dimensionsSeparated) { notes.push(L.name + ": join Position dimensions first"); continue; }
            slider(L, FX.ovAmt, 100); slider(L, FX.ovFreq, 1.6); slider(L, FX.ovDamp, 3);
            if (setExpr(P(L, "ADBE Position"), GEN.overlap(), L, notes, "position")) n++;
        }
        return "Overlap on " + n + " layer(s): they drag and overshoot as their parent moves." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.breathe = function () {
        var c = comp(), t = c.time, s = sel(c, 1, 40, "the chest (+ shoulders, arms, head that ride it)"), notes = [], i, chest = null;
        for (i = 0; i < s.length; i++) { var p = classifyName(s[i].name).part; if (p === "chest") { chest = s[i]; break; } }
        if (!chest) chest = s[0];
        var br = c.layers.addNull(); br.name = uniqueName(c, "SNW Breath"); br.shy = true;
        slider(br, FX.brAmt, 100); slider(br, FX.brRate, 16);
        setExpr(P(chest, "ADBE Scale"), GEN.breathChest(br.name), chest, notes, "scale");
        var px = fmt(Math.max(2, (compBox(chest, t).y1 - compBox(chest, t).y0) * 0.035));
        for (i = 0; i < s.length; i++) if (s[i] !== chest) {
            if (P(s[i], "ADBE Position").dimensionsSeparated) { notes.push(s[i].name + ": join Position dimensions first"); continue; }
            setExpr(P(s[i], "ADBE Position"), GEN.breathLift(br.name, px), s[i], notes, "position");
        }
        return "Breathing on " + chest.name + (s.length > 1 ? " + " + (s.length - 1) + " rider(s)" : "") + ". Tune Sinew Breath / Breaths/Min on " + br.name + "." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.faceRig = function (opts) {
        opts = opts || {};
        var c = comp(), t = c.time, list = rigLayers(c, 1), notes = [], i, head = null, parts = [], mouths = [];
        var DEPTH = { nose: 1, pupil: 0.9, mouth: 0.8, eye: 0.7, lid: 0.7, brow: 0.65, cheek: 0.5, hair: 0.25, ear: -0.8 };
        for (i = 0; i < list.length; i++) {
            var r = classifyName(list[i].name);
            if (r.part === "head") { if (!head) head = list[i]; continue; }
            if (r.part === "mouth") { mouths.push({ L: list[i], idx: r.index || i + 1 }); continue; }
            if (DEPTH[r.part] !== undefined) parts.push({ L: list[i], kind: r.part });
        }
        if (!parts.length && !mouths.length) throw new Error("No face parts found. Name them like: Head, L Eye, R Eye, L Pupil, R Pupil, L Brow, R Brow, Nose, Mouth 1..n, L Ear, R Ear.");
        var refs = []; for (i = 0; i < parts.length; i++) refs.push(parts[i].L); for (i = 0; i < mouths.length; i++) refs.push(mouths[i].L);
        var box = head ? compBox(head, t) : unionBox(refs, t), cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, w = box.x1 - box.x0;
        var ctrl = makeController(c, "SNW Face", [box.x1 + Math.max(60, w * 0.45), cy], "ring", [0.65, 0.48, 1]);
        if (head) parentKeep(ctrl, head);
        var restLocal = posValue(ctrl, t, true);
        slider(ctrl, FX.fRange, fmt(Math.max(4, w * 0.09))); slider(ctrl, FX.fRadius, 60); pointFx(ctrl, FX.fRest, restLocal);
        slider(ctrl, FX.fBrowUp, 0); slider(ctrl, FX.fBrowAng, 0); slider(ctrl, FX.fMouth, 1); slider(ctrl, FX.fSquash, 25);
        slider(ctrl, FX.fPupil, fmt(Math.max(2, w * 0.035)));
        var hasPupils = false; for (i = 0; i < parts.length; i++) if (parts[i].kind === "pupil") hasPupils = true;
        var target = null;
        if (hasPupils) {
            target = makeController(c, "SNW Eye Target", [cx, cy], "cross", [0.25, 0.85, 1]);
            if (head && head.parent) parentKeep(target, head.parent);
        }
        var seed = Math.floor(Math.random() * 1000), n = 0;
        for (i = 0; i < parts.length; i++) {
            var L = parts[i].L, kind = parts[i].kind, b = compBox(L, t), dx = (b.x0 + b.x1) / 2 - cx;
            var side = Math.abs(dx) > w * 0.08 ? (dx > 0 ? 1 : -1) : 0;
            slider(L, FX.depth, DEPTH[kind]); slider(L, FX.side, side);
            if (P(L, "ADBE Position").dimensionsSeparated) { notes.push(L.name + ": join Position dimensions first"); continue; }
            var pk = kind === "pupil" ? "pupil" : (kind === "brow" ? "brow" : "plain");
            var rest = null;
            if (pk === "pupil" && target) { var bp = compPt(L, t); rest = [fmt(cx - bp[0]), fmt(cy - bp[1])]; }
            setExpr(P(L, "ADBE Position"), GEN.facePos(ctrl.name, pk, target ? target.name : "", rest), L, notes, "position");
            if (kind === "eye" || kind === "lid" || kind === "brow" || kind === "ear" || kind === "cheek") {
                var bl = opts.blink !== false && (kind === "eye" || kind === "lid");
                if (bl) { slider(L, FX.bEvery, 3.5); slider(L, FX.bDur, 6); slider(L, FX.bMix, 100); }
                setExpr(P(L, "ADBE Scale"), GEN.faceScale(ctrl.name, bl, seed), L, notes, "scale");
            }
            if (kind === "brow") setExpr(ROT(L), GEN.faceBrowRot(ctrl.name), L, notes, "rotation");
            L.comment = [TAG, VERSION, "face", ctrl.id].join("|"); n++;
        }
        sortByIndex(mouths);
        var shapes = 0;
        if (mouths.length === 1 && mouths[0].L.source instanceof CompItem) {
            var ml = mouths[0].L, src = ml.source, nfr = Math.max(1, Math.round(src.duration / src.frameDuration));
            if (nfr > 1 && ml.canSetTimeRemapEnabled) {
                ml.timeRemapEnabled = true;
                ml.property("ADBE Time Remapping").expression = GEN.mouthRemap(ctrl.name, fmt(src.frameDuration), nfr);
                shapes = nfr;
            }
            slider(ml, FX.depth, DEPTH.mouth); slider(ml, FX.side, 0);
            setExpr(P(ml, "ADBE Position"), GEN.facePos(ctrl.name, "plain", ""), ml, notes, "position");
        } else {
            for (i = 0; i < mouths.length; i++) {
                var mL = mouths[i].L;
                slider(mL, FX.mIdx, i + 1); slider(mL, FX.depth, DEPTH.mouth); slider(mL, FX.side, 0);
                setExpr(P(mL, "ADBE Opacity"), GEN.mouthOpacity(ctrl.name), mL, notes, "opacity");
                setExpr(P(mL, "ADBE Position"), GEN.facePos(ctrl.name, "plain", ""), mL, notes, "position");
            }
            shapes = mouths.length;
        }
        slider(ctrl, FX.lipShapes, Math.max(1, shapes));
        ctrl.comment = [TAG, VERSION, "faceCtrl", shapes].join("|");
        return "Face rig: " + n + " part(s)" + (shapes ? ", " + shapes + " mouth shape(s)" : "") + (target ? ", eye target" : "") +
            ". Drag SNW Face to turn the head; brows, mouth and squash are sliders on it." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.lipSync = function () {
        var c = comp(), s = selList(c), i, audio = null, face = null;
        for (i = 0; i < s.length; i++) {
            if (s[i].hasAudio && !s[i].hasVideo) audio = s[i];
            else if (FXP(s[i]).property(FX.fMouth)) face = s[i];
        }
        if (!face) face = byName(c, "SNW Face");
        if (!audio) throw new Error("Select the dialogue audio layer (and SNW Face).");
        if (!face) throw new Error("Run Face Rig first (it creates SNW Face with the mouth shapes).");
        for (i = 1; i <= c.numLayers; i++) c.layer(i).selected = false;
        audio.selected = true;
        var before = c.numLayers;
        app.executeCommand(app.findMenuCommandId("Convert Audio to Keyframes"));
        if (c.numLayers === before) throw new Error("Convert Audio to Keyframes didn't run.");
        var amp = c.layer(1); amp.name = uniqueName(c, "SNW Lip Amplitude"); amp.shy = true;
        var ch = amp.property("ADBE Effect Parade").property("Both Channels").property(1), mx = 0;
        for (i = 1; i <= ch.numKeys; i++) mx = Math.max(mx, ch.keyValue(i));
        slider(face, FX.lipFloor, fmt(mx * 0.12)); slider(face, FX.lipPeak, fmt(mx * 0.85));
        var shapes = fxv(face, FX.lipShapes).value;
        fxv(face, FX.fMouth).expression = GEN.lipSync(amp.name);
        return "Lip sync: " + audio.name + " drives " + shapes + " mouth shape(s) (Mouth 1 = closed). Tune Sinew Lip Floor / Peak on " + face.name + ".";
    };

    // ---------------------------------------------------------------- 1.2: lip sync from speech sounds
    // Mouth shapes follow the sounds in the dialogue (Rhubarb shapes A–H, X), not just its loudness.
    // Cues come from Rhubarb Lip Sync (run here if installed) or from a cue file it or Papagayo wrote.
    var VIS = {
        order: ["A", "B", "C", "D", "E", "F", "G", "H", "X"],
        // when a shape isn't drawn, use the nearest one that is
        fallback: { A: "AXB", B: "BCA", C: "CBD", D: "DCB", E: "ECFD", F: "FEBA", G: "GBA", H: "HCB", X: "XAB" },
        preston: { ai: "D", a: "D", e: "C", o: "E", u: "F", etc: "B", fv: "G", l: "H", wq: "F", mbp: "A", rest: "X" },
        words: {
            X: /^(rest|idle|neutral|silence|sil|x)$/, A: /^(mbp|mb|closed|close|mmm|shut)$/,
            B: /^(etc|consonants?|teeth|ee|ksn|cdg|s|t|k|clench(ed)?)$/, C: /^(eh|ae|open|i)$/,
            D: /^(ai|aa|ah|wide)$/, E: /^(o|oh|round(ed)?|er)$/, F: /^(u|oo|uw|w|wq|ou|pucker(ed)?)$/,
            G: /^(fv|f|v)$/, H: /^(l|th|tongue)$/
        }
    };
    function mouthWords(nm) {
        var s = String(nm).replace(/[_\-.]+/g, " ").replace(/\b(snw|mouth|mouths|lips?|jaw)\b/gi, " ").replace(/^\s+|\s+$/g, "");
        return s.length ? s.split(/\s+/) : [];
    }
    function visemeLetters(names) {
        var i, j, w, out = [], preston = false, any = false;
        for (i = 0; i < names.length; i++) { w = mouthWords(names[i]); for (j = 0; j < w.length; j++) if (/^(ai|mbp|fv|wq|etc|rest|o|u)$/i.test(w[j])) preston = true; }
        for (i = 0; i < names.length; i++) {
            w = mouthWords(names[i]); var v = "";
            for (j = 0; j < w.length && !v; j++) {
                var t = w[j], tl = t.toLowerCase();
                if (preston && VIS.preston[tl]) v = VIS.preston[tl];
                else if (!preston && /^[a-hx]$/i.test(t)) v = t.toUpperCase();
                else for (var k in VIS.words) if (VIS.words[k].test(tl)) { v = k; break; }
            }
            if (v) any = true;
            out.push(v);
        }
        for (i = 0; i < out.length; i++) if (!out[i]) out[i] = any ? "" : (VIS.order[i] || "");
        return out;
    }
    function visemeIndex(letters) {          // Rhubarb letter → 1-based mouth number
        var map = {}, L, i, k;
        for (k = 0; k < VIS.order.length; k++) {
            L = VIS.order[k]; var ch = VIS.fallback[L], hit = 0;
            for (i = 0; i < ch.length && !hit; i++) for (var m = 0; m < letters.length; m++) if (letters[m] === ch.charAt(i)) { hit = m + 1; break; }
            map[L] = hit || 1;
        }
        return map;
    }
    function cueLetter(tok) {
        var t = String(tok).replace(/^\s+|\s+$/g, "");
        if (/^[A-HX]$/.test(t)) return t;
        var p = VIS.preston[t.toLowerCase()]; return p || "";
    }
    function parseCues(text, fps) {
        var s = String(text), cues = [], m, re;
        if (/"mouthCues"/.test(s)) {
            re = /"start"\s*:\s*([0-9.]+)[^}]*?"value"\s*:\s*"([A-Za-z]+)"/g;
            while ((m = re.exec(s))) cues.push([+m[1], cueLetter(m[2])]);
        } else if (/<mouthCue/.test(s)) {
            re = /<mouthCue[^>]*start="([0-9.]+)"[^>]*>\s*([A-Za-z]+)\s*</g;
            while ((m = re.exec(s))) cues.push([+m[1], cueLetter(m[2])]);
        } else if (/^\s*MohoSwitch/i.test(s)) {
            var lines = s.split(/\r\n|\r|\n/);
            for (var i = 1; i < lines.length; i++) { m = lines[i].match(/^\s*([0-9]+)\s+(\S+)/); if (m) cues.push([(+m[1] - 1) / fps, cueLetter(m[2])]); }
        } else {
            var ls = s.split(/\r\n|\r|\n/);
            for (var j = 0; j < ls.length; j++) { m = ls[j].match(/^\s*([0-9.]+)\s+([A-Za-z]+)\s*$/); if (m) cues.push([+m[1], cueLetter(m[2])]); }
        }
        var out = [];
        for (var c = 0; c < cues.length; c++) if (cues[c][1]) out.push(cues[c]);
        out.sort(function (a, b) { return a[0] - b[0]; });
        if (!out.length) throw new Error("No mouth cues in that file. Use Rhubarb (TSV, JSON, XML or DAT) or a Papagayo MOHO export.");
        return out;
    }
    var IS_WIN = $.os.indexOf("Windows") >= 0;
    function rhubarbPath(opt) {
        var c = [];
        if (opt) return new File(opt).exists ? new File(opt).fsName : "";   // an explicit path is used alone
        var saved = app.settings.haveSetting("Sinew", "rhubarb") ? app.settings.getSetting("Sinew", "rhubarb") : "";
        if (saved) c.push(saved);
        var base = Folder.userData.fsName + "/DesignPraise/Sinew/rhubarb/";
        c.push(base + (IS_WIN ? "rhubarb.exe" : "rhubarb"));
        if (!IS_WIN) { c.push("/opt/homebrew/bin/rhubarb"); c.push("/usr/local/bin/rhubarb"); }
        for (var i = 0; i < c.length; i++) if (new File(c[i]).exists) return new File(c[i]).fsName;
        return "";
    }
    function sh(s) { return IS_WIN ? '"' + s + '"' : "'" + String(s).replace(/'/g, "'\\''") + "'"; }
    function runRhubarb(exe, audioFile, dialogFile, phonetic) {
        var tmp = Folder.temp.fsName + "/sinew_lip_" + (new Date().getTime()), src = audioFile.fsName, wav = src;
        if (!/\.(wav|ogg)$/i.test(src)) {
            if (IS_WIN) throw new Error("Rhubarb reads WAV or Ogg. Export the dialogue as WAV, or pick a cue file instead.");
            wav = tmp + ".wav";
            system.callSystem("/usr/bin/afconvert -f WAVE -d LEI16@22050 " + sh(src) + " " + sh(wav));
            if (!new File(wav).exists) throw new Error("Couldn't convert " + audioFile.displayName + " to WAV for Rhubarb.");
        }
        var out = tmp + ".tsv";
        var cmd = sh(exe) + " -q -f tsv --extendedShapes GHX" + (phonetic ? " -r phonetic" : "") +
            (dialogFile ? " -d " + sh(dialogFile.fsName) : "") + " -o " + sh(out) + " " + sh(wav);
        var log = system.callSystem(IS_WIN ? 'cmd /c "' + cmd + '"' : cmd);
        var f = new File(out);
        if (!f.exists) throw new Error("Rhubarb didn't finish: " + String(log).slice(0, 300));
        var t = readText(f); f.remove(); if (wav !== src) new File(wav).remove();
        return t;
    }
    function mouthLetters(c, face) {
        var i, L, list = [];
        for (i = 1; i <= c.numLayers; i++) {
            L = c.layer(i);
            var mi = FXP(L).property(FX.mIdx);
            if (mi) list.push({ idx: mi.property(1).value, name: L.name });
            else if (L.timeRemapEnabled && /Sinew mouth shape \(precomp/.test(L.property("ADBE Time Remapping").expression)) {
                var src = L.source, n = Math.max(1, Math.round(src.duration / src.frameDuration)), names = [];
                for (var k = 0; k < n; k++) names.push("Mouth " + (k + 1));
                if (src.markerProperty && src.markerProperty.numKeys) {          // precomp markers can name the shapes
                    for (k = 1; k <= src.markerProperty.numKeys; k++) {
                        var fr = Math.round(src.markerProperty.keyTime(k) / src.frameDuration);
                        if (fr < n) names[fr] = src.markerProperty.keyValue(k).comment;
                    }
                }
                return visemeLetters(names);
            }
        }
        sortByIndex(list);
        var nm = []; for (i = 0; i < list.length; i++) nm.push(list[i].name);
        if (!nm.length) { var n2 = Math.max(1, Math.round(fxv(face, FX.lipShapes).value)); for (i = 0; i < n2; i++) nm.push("Mouth " + (i + 1)); }
        return visemeLetters(nm);
    }

    CMD.lipSyncSpeech = function (opts) {
        opts = opts || {};
        var c = comp(), s = selList(c), i, audio = null, face = null;
        for (i = 0; i < s.length; i++) {
            if (s[i].hasAudio && !s[i].hasVideo) audio = s[i];
            else if (FXP(s[i]).property(FX.fMouth)) face = s[i];
        }
        if (!face) face = byName(c, "SNW Face");
        if (!face) throw new Error("Run Face Rig first (it creates SNW Face with the mouth shapes).");
        var text = opts.cueText || "", how = "";
        if (!text && opts.cueFile) { text = readText(new File(opts.cueFile)); how = "cue file"; }
        if (!text && !opts.cues) {
            if (!audio) throw new Error("Select the dialogue audio layer (and SNW Face).");
            var exe = rhubarbPath(opts.rhubarb);
            if (exe && audio.source && audio.source.file) {
                text = runRhubarb(exe, audio.source.file, opts.dialog ? new File(opts.dialog) : null, opts.phonetic); how = "Rhubarb";
            } else if (!$.global.SINEW_HEADLESS) {
                var f = File.openDialog("Rhubarb isn't installed. Pick a mouth-cue file (Rhubarb TSV/JSON/XML/DAT or Papagayo MOHO .dat)");
                if (!f) return "Lip sync cancelled. To have Sinew listen to the audio itself, install \"Rhubarb Lip Sync\" from Baerista (one click on Mac), or put Rhubarb in " + Folder.userData.fsName + "/DesignPraise/Sinew/rhubarb.";
                text = readText(f); how = "cue file";
            } else throw new Error("No Rhubarb found and no cue file given.");
        }
        var cues = opts.cues || parseCues(text, opts.fps || c.frameRate);
        var letters = mouthLetters(c, face), map = visemeIndex(letters);
        var t0 = audio ? audio.startTime : (opts.offset || 0), sp = audio ? audio.stretch / 100 : 1;
        var p = fxv(face, FX.fMouth);
        p.expression = ""; p.expressionEnabled = false;
        while (p.numKeys) p.removeKey(1);
        var times = [], vals = [], last = -1, fd = c.frameDuration;
        for (i = 0; i < cues.length; i++) {
            var v = map[cues[i][1]] || 1, t = t0 + cues[i][0] * sp;
            t = Math.round(t / fd) * fd;
            if (v === last) continue;
            if (times.length && Math.abs(times[times.length - 1] - t) < fd / 2) { vals[vals.length - 1] = v; last = v; continue; }
            times.push(t); vals.push(v); last = v;
        }
        if (!times.length) throw new Error("No usable cues.");
        p.setValuesAtTimes(times, vals);
        for (i = 1; i <= p.numKeys; i++) p.setInterpolationTypeAtKey(i, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
        var used = {}; for (i = 0; i < letters.length; i++) if (letters[i]) used[letters[i]] = 1;
        var drawn = []; for (var k in used) drawn.push(k);
        return "Lip sync (" + (how || "cues") + "): " + p.numKeys + " mouth changes" + (audio ? " for " + audio.name : "") +
            ". Shapes drawn: " + (drawn.length ? drawn.sort().join(" ") : "numbered") + "; missing ones use the nearest drawn shape. Keys are on Sinew Mouth, so you can edit them.";
    };

    // ---------------------------------------------------------------- 1.3: Sinew Skin link
    var SKIN_MN = "DPRA Sinew Skin";
    function skinFx(l) { var f = FXP(l), i; for (i = 1; i <= f.numProperties; i++) if (f.property(i).matchName === SKIN_MN) return f.property(i); return null; }
    function skinVector(l) { return l instanceof ShapeLayer || l instanceof TextLayer || (l.canSetCollapseTransformation === true && l.collapseTransformation === true); }
    function skinRestOf(p) { var m = p.expression.match(/toComp\(\[(-?[\d.]+), (-?[\d.]+)\]\)/); return m ? [parseFloat(m[1]), parseFloat(m[2])] : [p.value[0], p.value[1]]; }
    // Select one limb controller and the drawing that shows the whole limb in one piece.
    CMD.skinLink = function () {
        var c = comp(), s = sel(c, 2, 2, "one limb controller (SNW … IK) and the one-piece limb drawing"), t = c.time, i, ctrl = null, art = null;
        for (i = 0; i < 2; i++) { if (limbMeta(c, s[i])) ctrl = s[i]; else art = s[i]; }
        if (!ctrl || !art) throw new Error("Select one limb controller (SNW … IK) and the one-piece limb drawing.");
        var lm = limbMeta(c, ctrl);
        if (!lm.up || !lm.lo || !lm.en) throw new Error(ctrl.name + ": a rigged bone is missing. Run Rig Doctor.");
        if (art === lm.up || art === lm.lo || art === lm.en) throw new Error(art.name + " is one of the limb's own pieces. Pick the drawing that shows the whole limb.");
        if (P(art, "ADBE Opacity").expression !== "" && !hasSinewExpr(P(art, "ADBE Opacity"))) throw new Error(art.name + " already has your own opacity expression.");
        if (!FXP(art).canAddProperty(SKIN_MN)) throw new Error("Sinew Skin isn't installed. Get it from Baerista (Mac), then try again.");
        // the drawing hangs from whatever carries the limb, and is never turned by the bones it copies
        if (art.parent !== lm.up.parent) art.parent = lm.up.parent;
        var A = inLayerSpace(art, compPt(lm.up, t), t), E = inLayerSpace(art, compPt(lm.lo, t), t), T = inLayerSpace(art, compPt(lm.en, t), t);
        var fresh = !skinFx(art);
        if (fresh) { var e = FXP(art).addProperty(SKIN_MN); e.name = "Sinew Skin"; }
        var vec = skinVector(art), J = ["Root", "Joint 1", "Tip"], old = [];
        function pr(n) { return skinFx(art).property(n); }   // re-fetch: adding effects invalidates earlier property objects
        if (fresh) {
            pr("Bones").setValue(1); pr("Root").setValue(A); pr("Joint 1").setValue(E); pr("Tip").setValue(T);
            pr("Goal").setValue(T); pr("Soft Reach %").setValue(0); pr("Mesh Detail").setValue(200);
        } else {   // linked again: keep the joints as drawn
            for (i = 0; i < 3; i++) { old[i] = skinRestOf(pr(J[i])); if (pr(J[i]).expression !== "") { pr(J[i]).expression = ""; pr(J[i]).setValue(old[i]); } }
            A = old[0]; E = old[1]; T = old[2];
        }
        if (vec) { pr("Root").expression = GEN.skinRest(A); pr("Joint 1").expression = GEN.skinRest(E); pr("Tip").expression = GEN.skinRest(T); }
        var rest = fmt((E[0]-A[0])*(T[1]-A[1]) - (E[1]-A[1])*(T[0]-A[0]));
        pr("Goal").expression = GEN.skinPoint(lm.en.name, "the end", vec);
        pr("Flip Bend").expression = GEN.skinFlip(lm.up.name, lm.lo.name, lm.en.name, rest);
        checkbox(ctrl, FX.skinOn, 1);
        var notes = [];
        setExpr(P(art, "ADBE Opacity"), GEN.skinShow(ctrl.name, true), art, notes, "opacity");
        setExpr(P(lm.up, "ADBE Opacity"), GEN.skinShow(ctrl.name, false), lm.up, notes, "opacity");
        setExpr(P(lm.lo, "ADBE Opacity"), GEN.skinShow(ctrl.name, false), lm.lo, notes, "opacity");
        var bad = pr("Goal").expressionError || pr("Flip Bend").expressionError;
        if (bad) throw new Error(bad);
        art.comment = [TAG, VERSION, "skin", ctrl.id].join("|");
        return art.name + " now bends with " + ctrl.name + ". Untick Sinew Skin on " + ctrl.name + " to see the separate pieces." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };
    // Select a hand (or foot) controller and its drawings: "L Hand", then "L Pose Open", "L Pose Point"…
    CMD.handPoses = function () {
        var c = comp(), s = sel(c, 2, 30, "one hand controller (SNW … IK) and its other hand drawings"), i, ctrl = null, art = [], notes = [];
        for (i = 0; i < s.length; i++) { if (limbMeta(c, s[i])) ctrl = s[i]; else art.push(s[i]); }
        if (!ctrl) throw new Error("Select the hand's controller (SNW … IK) too.");
        var hand = limbMeta(c, ctrl).en, list = [hand];
        for (i = 0; i < art.length; i++) if (art[i] !== hand) list.push(art[i]);
        list = [hand].concat(list.slice(1).sort(function (a, b) { return a.index - b.index; }));
        slider(ctrl, FX.handPose, 1);
        var said = [];
        for (i = 0; i < list.length; i++) {
            if (i) parentKeep(list[i], hand);
            setExpr(P(list[i], "ADBE Opacity"), GEN.handPose(ctrl.name, i + 1, list[i].name), list[i], notes, "opacity");
            said.push((i + 1) + " " + list[i].name);
        }
        return "Hand Pose on " + ctrl.name + ": " + said.join(", ") + "." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    // ---------------------------------------------------------------- 1.1: foreshortening
    CMD.foreshorten = function () {
        var c = comp(), t = c.time, ctrls = limbCtrls(c, true), notes = [], i, n = 0;
        if (!ctrls.length) throw new Error("Select limb controllers (SNW … IK).");
        function axis(child, par) {
            var cp = posValue(child, t, true), ap = P(par, "ADBE Anchor Point").value, v = [cp[0] - ap[0], cp[1] - ap[1]], l = Math.sqrt(v[0] * v[0] + v[1] * v[1]);
            if (l < 1e-6) return null; return { L: l, a: [v[0] / l, v[1] / l] };
        }
        function artFx(L, ctrl, lm, which, ax, L1, L2) {
            var fx = FXP(L).property("Sinew Length (art)");
            if (!fx) { fx = FXP(L).addProperty("ADBE Geometry2"); fx.name = "Sinew Length (art)"; }
            fx = FXP(L).property("Sinew Length (art)");
            fx.property("Anchor Point").expression = "thisLayer.anchorPoint";
            fx.property("Position").expression = "thisLayer.anchorPoint";
            fx = FXP(L).property("Sinew Length (art)");
            fx.property("Uniform Scale").setValue(0);
            fx = FXP(L).property("Sinew Length (art)");
            var alongW = Math.abs(ax.a[0]) >= Math.abs(ax.a[1]);
            fx.property("Scale Width").expression = GEN.fsArt2(ctrl.name, lm.up.name, lm.lo.name, fmt(L1), fmt(L2), which, alongW);
            fx = FXP(L).property("Sinew Length (art)");
            fx.property("Scale Height").expression = GEN.fsArt2(ctrl.name, lm.up.name, lm.lo.name, fmt(L1), fmt(L2), which, !alongW);
        }
        for (i = 0; i < ctrls.length; i++) {
            var ctrl = ctrls[i], lm = limbMeta(c, ctrl);
            var a1 = axis(lm.lo, lm.up), a2 = axis(lm.en, lm.lo);
            if (!a1 || !a2) { notes.push(ctrl.name + ": zero-length bone"); continue; }
            slider(ctrl, FX.lenU, 100); slider(ctrl, FX.lenL, 100); slider(ctrl, FX.stretch, 0); checkbox(ctrl, FX.vol, 1); slider(ctrl, FX.swapAt, 70);
            if (P(lm.lo, "ADBE Position").dimensionsSeparated || P(lm.en, "ADBE Position").dimensionsSeparated) { notes.push(ctrl.name + ": join Position dimensions on the bones first"); continue; }
            setExpr(P(lm.lo, "ADBE Position"), GEN.fsJoint2(ctrl.name, lm.up.name, lm.lo.name, fmt(a1.L), fmt(a2.L), "upper", fmt(a1.a[0]), fmt(a1.a[1])), lm.lo, notes, "position");
            setExpr(P(lm.en, "ADBE Position"), GEN.fsJoint2(ctrl.name, lm.up.name, lm.lo.name, fmt(a1.L), fmt(a2.L), "lower", fmt(a2.a[0]), fmt(a2.a[1])), lm.en, notes, "position");
            artFx(lm.up, ctrl, lm, "upper", a1, a1.L, a2.L);
            artFx(lm.lo, ctrl, lm, "lower", a2, a1.L, a2.L);
            var bones = [[lm.up, FX.lenU], [lm.lo, FX.lenL]], b;
            for (b = 0; b < 2; b++) {
                var fs = byName(c, bones[b][0].name + " FS");
                if (fs) {
                    parentKeep(fs, bones[b][0]);
                    setExpr(P(fs, "ADBE Opacity"), GEN.fsSwap(ctrl.name, bones[b][1], true), fs, notes, "opacity");
                    setExpr(P(bones[b][0], "ADBE Opacity"), GEN.fsSwap(ctrl.name, bones[b][1], false), bones[b][0], notes, "opacity");
                }
            }
            n++;
        }
        return "Stretch & foreshorten on " + n + " limb(s): Upper/Lower Length % shorten or lengthen each bone, Stretch % lets the limb reach past full length, Keep Volume thins it as it stretches. Add \"<bone> FS\" layers for foreshortened drawings." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.turnaround = function () {
        var c = comp(), t = c.time, s = sel(c, 1, 400, "the character's parts"), notes = [], i, list = [];
        for (i = 0; i < s.length; i++) list.push({ L: s[i], idx: s[i].index });
        sortByIndex(list);
        var refs = []; for (i = 0; i < list.length; i++) refs.push(list[i].L);
        var box = unionBox(refs, t), cx = (box.x0 + box.x1) / 2, w = box.x1 - box.x0, n = list.length;
        var turn = makeController(c, "SNW Turn", [cx, box.y0 - 70], "ring", [0.2, 0.9, 0.8]);
        addFx(turn, "ADBE Angle Control", FX.turn, 0); slider(turn, FX.tWidth, fmt(Math.max(10, w * 0.25))); slider(turn, FX.tSquash, 0);
        slider(turn, FX.tBlend, 20); checkbox(turn, FX.tMirror, 1);
        // view drawings: group by base name, each view shows between the midpoints to its neighbours
        var groups = {}, vInfo = [], nViews = 0;
        for (i = 0; i < n; i++) {
            var vw = viewOf(list[i].L.name); vInfo.push(vw);
            if (vw) { if (!groups[vw.base]) groups[vw.base] = []; groups[vw.base].push(vw.angle); }
        }
        function range(vw) {
            var g = groups[vw.base].slice(0).sort(function (a, b) { return a - b; }), k = 0, lo = 0, hi = 180;
            for (k = 0; k < g.length; k++) if (g[k] === vw.angle) break;
            if (k > 0) lo = (g[k - 1] + vw.angle) / 2;
            if (k < g.length - 1) hi = (g[k + 1] + vw.angle) / 2;
            return [lo, hi];
        }
        var views = 0, gz = {};
        for (i = 0; i < n; i++) {
            var L = list[i].L, z = n > 1 ? 1 - 2 * i / (n - 1) : 0, x0 = compPt(L, t)[0] - cx, vwi = vInfo[i];
            if (vwi && groups[vwi.base].length > 1) { if (gz[vwi.base] === undefined) gz[vwi.base] = z; z = gz[vwi.base]; }   // one part, one depth
            slider(L, FX.depth, fmt(z)); slider(L, FX.tX0, fmt(x0));
            if (!P(L, "ADBE Position").dimensionsSeparated) setExpr(P(L, "ADBE Position"), GEN.turnPos(turn.name), L, notes, "position");
            else notes.push(L.name + ": join Position dimensions first");
            if (vwi && groups[vwi.base].length > 1) {
                var rg = range(vwi);
                slider(L, FX.tVAngle, vwi.angle); slider(L, FX.tVFrom, rg[0]); slider(L, FX.tVTo, rg[1]);
                setExpr(P(L, "ADBE Scale"), GEN.turnViewScale(turn.name), L, notes, "scale");
                setExpr(P(L, "ADBE Opacity"), GEN.turnViewOpacity(turn.name), L, notes, "opacity");
                nViews++;
            } else {
                slider(L, FX.tFrom, -180); slider(L, FX.tTo, 180);
                setExpr(P(L, "ADBE Scale"), GEN.turnScale(turn.name), L, notes, "scale");
                setExpr(P(L, "ADBE Opacity"), GEN.turnOpacity(turn.name), L, notes, "opacity");
            }
            if (L.source instanceof CompItem && L.canSetTimeRemapEnabled) {
                var src = L.source, nf = Math.round(src.duration / src.frameDuration);
                if (nf > 1) { L.timeRemapEnabled = true; L.property("ADBE Time Remapping").expression = GEN.turnRemap(turn.name, nf, fmt(src.frameDuration)); views++; }
            }
            L.comment = [TAG, VERSION, "turn", turn.id].join("|");
        }
        return "Turnaround on " + n + " part(s)" + (views ? " (" + views + " precomp(s) swapping views)" : "") + (nViews ? " (" + nViews + " view drawings swap by angle, side views mirror)" : "") + ": turn the Sinew Turn dial on " + turn.name +
            ". Depth (+ front, − back) sets parallax; Show From/To hide parts outside an angle range (duplicate a part for front/back copies). Precomps with one view per frame swap drawings automatically." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.wheels = function () {
        var c = comp(), t = c.time, s = sel(c, 1, 40, "wheel layer(s)"), notes = [], n = 0, i;
        for (i = 0; i < s.length; i++) {
            var L = s[i], b = compBox(L, t), r = Math.min(b.x1 - b.x0, b.y1 - b.y0) / 2;
            if (!anchorUntouched(L, t)) notes.push(L.name + ": make sure its anchor is the wheel's centre");
            slider(L, FX.wRad, fmt(r)); slider(L, FX.wSlip, 0);
            if (setExpr(ROT(L), GEN.wheel(), L, notes, "rotation")) n++;
        }
        return n + " wheel(s) roll with the distance they travel (reverse rolls back). Radius is measured; Slip % for skids." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.suspension = function () {
        var c = comp(), s = sel(c, 1, 10, "the vehicle body (chassis) layer(s)"), notes = [], n = 0, i;
        for (i = 0; i < s.length; i++) {
            var L = s[i];
            slider(L, FX.sTilt, 3); slider(L, FX.sBounce, 1); slider(L, FX.sFreq, 1.8); slider(L, FX.sDamp, 3.5);
            setExpr(ROT(L), GEN.suspRot(), L, notes, "rotation");
            if (!P(L, "ADBE Position").dimensionsSeparated) setExpr(P(L, "ADBE Position"), GEN.suspPos(), L, notes, "position");
            n++;
        }
        return "Suspension on " + n + " body layer(s): it tilts when the vehicle speeds up or brakes and bounces over bumps. Tilt, Bounce, Spring Freq, Damping are on the layer." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.propeller = function () {
        var c = comp(), s = sel(c, 1, 40, "propeller / rotor / fan layer(s)"), notes = [], n = 0, i;
        for (i = 0; i < s.length; i++) {
            slider(s[i], FX.rpm, 600);
            if (setExpr(ROT(s[i]), GEN.spin('effect("Sinew RPM")("Slider")'), s[i], notes, "rotation")) n++;
        }
        return n + " spinner(s) at 600 RPM. Keyframe Sinew RPM to spin up or wind down smoothly." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    // ---------------------------------------------------------------- 1.2: flight (planes, birds, rockets, drones)
    var FLY_HEAD = [
        'var fd = thisComp.frameDuration, h = Math.max(1, effect("Sinew Look Ahead")("Slider"))*fd, P = transform.position;',
        'function ang(d) { while (d > 180) d -= 360; while (d < -180) d += 360; return d; }',
        'function vel(t) { var a = P.valueAtTime(t - h), b = P.valueAtTime(t + h); return [b[0]-a[0], b[1]-a[1], (b.length > 2 ? b[2]-a[2] : 0)]; }',
        'function hd(t) { var v = vel(t), k = 0;',
        '  while (v[0]*v[0] + v[1]*v[1] < 1e-6 && k < 120) { k++; v = vel(t - k*fd); if (v[0]*v[0] + v[1]*v[1] < 1e-6) v = vel(t + k*fd); }',
        '  return Math.atan2(v[1], v[0])*180/Math.PI; }'].join("\n");
    GEN.flyBank = function () {
        return ['// Sinew flight: bank from turn rate (deg), read by rotation/scale',
            FLY_HEAD,
            'var w = ang(hd(time + h) - hd(time - h))/(2*h), mx = Math.abs(effect("Sinew Max Bank")("Slider"));',
            'clamp(w*effect("Sinew Bank")("Slider")/100, -mx, mx)'].join("\n");
    };
    GEN.flyRot = function () {
        return ['// Sinew flight: nose follows the path',
            FLY_HEAD,
            'value + ang(hd(time) - effect("Sinew Nose Angle")("Slider"))*effect("Sinew Follow")("Slider")/100'].join("\n");
    };
    GEN.flyScale = function () {
        return ['// Sinew flight: banking squeezes the wings; optional flip when flying left',
            FLY_HEAD,
            'var b = effect("Sinew Bank (out)")("Slider")*Math.PI/180, sq = effect("Sinew Bank Squash")("Slider")/100;',
            'var k = 1 - sq*(1 - Math.max(0.12, Math.abs(Math.cos(b))));',
            'var fl = (effect("Sinew Flip Left")("Checkbox") > 0 && Math.abs(ang(hd(time))) > 90) ? -1 : 1;',
            'var s = [value[0], value[1]*k*fl]; if (value.length > 2) s.push(value[2]); s'].join("\n");
    };
    GEN.flyRoll3D = function () { return '// Sinew flight (3D): roll into the turn\nvalue + effect("Sinew Bank (out)")("Slider")'; };
    GEN.flyPitch3D = function () {
        return ['// Sinew flight (3D): nose dips into or out of the screen',
            FLY_HEAD,
            'var v = vel(time), hz = Math.sqrt(v[0]*v[0] + v[1]*v[1]);',
            'value + (hz + Math.abs(v[2]) > 1e-6 ? -Math.atan2(v[2], hz)*180/Math.PI : 0)*effect("Sinew Follow")("Slider")/100'].join("\n");
    };
    GEN.flyTurb = function () {
        return '// Sinew flight: turbulence (moves the layer around its path, path stays clean)\nvar a = effect("Sinew Turbulence")("Slider"), f = effect("Sinew Turbulence Speed")("Slider");\na > 0 ? value - (wiggle(f, a) - value) : value';
    };

    CMD.flight = function (opts) {
        opts = opts || {};
        var c = comp(), s = sel(c, 1, 20, "the plane / bird / rocket layer(s) with an animated position path", true), notes = [], n = 0, i;
        for (i = 0; i < s.length; i++) {
            var Lf = s[i];
            if (Lf.autoOrient !== AutoOrientType.NO_AUTO_ORIENT) { Lf.autoOrient = AutoOrientType.NO_AUTO_ORIENT; notes.push(Lf.name + ": Auto-Orient turned off (Sinew steers it)"); }
            if (P(Lf, "ADBE Position").dimensionsSeparated) { notes.push(Lf.name + ": position dimensions are separated, skipped"); continue; }
            if (P(Lf, "ADBE Position").numKeys < 2 && P(Lf, "ADBE Position").expression === "") notes.push(Lf.name + ": position has no path yet — keyframe it and the rig follows");
            slider(Lf, FX.flyNose, opts.nose !== undefined ? opts.nose : 0);
            slider(Lf, FX.flyFollow, 100);
            slider(Lf, FX.flyAhead, 3);
            slider(Lf, FX.flyBank, opts.bank !== undefined ? opts.bank : 60);
            slider(Lf, FX.flyMax, 60);
            slider(Lf, FX.flySquash, Lf.threeDLayer ? 0 : 100);
            checkbox(Lf, FX.flyFlip, opts.flip ? 1 : 0);
            slider(Lf, FX.flyTurb, 0); slider(Lf, FX.flyTurbF, 1.5);
            var bo = slider(Lf, FX.flyOut, 0);
            bo.property(1).expression = GEN.flyBank();
            setExpr(ROT(Lf), GEN.flyRot(), Lf, notes, "rotation");
            if (Lf.threeDLayer) {
                setExpr(P(Lf, "ADBE Rotate X"), GEN.flyRoll3D(), Lf, notes, "X rotation");
                setExpr(P(Lf, "ADBE Rotate Y"), GEN.flyPitch3D(), Lf, notes, "Y rotation");
            } else setExpr(P(Lf, "ADBE Scale"), GEN.flyScale(), Lf, notes, "scale");
            setExpr(P(Lf, "ADBE Anchor Point"), GEN.flyTurb(), Lf, notes, "anchor point");
            Lf.comment = [TAG, VERSION, "flight"].join("|");
            n++;
        }
        return "Flight: " + n + " layer(s) follow their path and bank into turns" + (n && s[0].threeDLayer ? " (3D: roll + pitch)" : "") +
            ". Set Sinew Nose Angle to the way the drawing faces (0 = right). Bank, Max Bank, Turbulence and Flip Left are on the layer." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.bicycle = function () {
        var c = comp(), t = c.time, s = sel(c, 2, 20, "the crank + pedals (+ the rear wheel, + foot IK controllers)"), notes = [], i;
        var crank = null, wheel = null, pedals = [], feet = [];
        for (i = 0; i < s.length; i++) {
            var nm = String(s[i].name).toLowerCase();
            if (limbMeta(c, s[i])) feet.push(s[i]);
            else if (/pedal/.test(nm)) pedals.push(s[i]);
            else if (/crank|chainring|sprocket|gear/.test(nm)) crank = s[i];
            else if (/wheel|tyre|tire/.test(nm)) wheel = s[i];
        }
        if (!crank) throw new Error("Name the crank layer \"Crank\" (or Chainring).");
        if (!pedals.length) throw new Error("Name the pedal layers \"L Pedal\" / \"R Pedal\".");
        slider(crank, FX.gear, 2.5);
        if (wheel) setExpr(ROT(crank), GEN.crankFromWheel(wheel.name, fmt(ROT(wheel).valueAtTime(t, false))), crank, notes, "rotation");
        else { slider(crank, FX.rpm, 70); setExpr(ROT(crank), GEN.spin('effect("Sinew RPM")("Slider")'), crank, notes, "rotation"); }
        var r0 = worldRot(crank, t);
        for (i = 0; i < pedals.length; i++) { parentKeep(pedals[i], crank); setExpr(ROT(pedals[i]), GEN.pedalLevel(fmt(worldRot(crank, t))), pedals[i], notes, "rotation"); }
        for (i = 0; i < feet.length; i++) {
            var fp = compPt(feet[i], t), best = null, bd = 1e30, k;
            for (k = 0; k < pedals.length; k++) { var pp = compPt(pedals[k], t), d = (pp[0] - fp[0]) * (pp[0] - fp[0]) + (pp[1] - fp[1]) * (pp[1] - fp[1]); if (d < bd) { bd = d; best = pedals[k]; } }
            parentKeep(feet[i], best);
        }
        return "Bicycle: crank " + (wheel ? "driven by " + wheel.name + " (Sinew Gear Ratio)" : "spins at Sinew RPM") + ", " + pedals.length + " pedal(s) stay level" +
            (feet.length ? ", " + feet.length + " foot controller(s) ride the pedals" : "") + "." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    CMD.contactShadow = function () {
        var c = comp(), t = c.time, s = sel(c, 2, 2, "the shadow layer and the layer it follows (SNW Body / hips)"), notes = [], sh, drv;
        if (/shadow/i.test(s[0].name)) { sh = s[0]; drv = s[1]; } else if (/shadow/i.test(s[1].name)) { sh = s[1]; drv = s[0]; }
        else throw new Error("Name the shadow layer \"Shadow\".");
        slider(sh, FX.shRange, 300);
        var restY = fmt(compPt(drv, t)[1]);
        if (!P(sh, "ADBE Position").dimensionsSeparated) setExpr(P(sh, "ADBE Position"), GEN.shadowPos(drv.name, restY), sh, notes, "position");
        setExpr(P(sh, "ADBE Scale"), GEN.shadowScale(drv.name, restY), sh, notes, "scale");
        setExpr(P(sh, "ADBE Opacity"), GEN.shadowOpacity(drv.name, restY), sh, notes, "opacity");
        return "Contact shadow follows " + drv.name + " along the ground and shrinks/fades as it lifts (Sinew Shadow Lift Range)." + (notes.length ? " Notes: " + notes.join("; ") : "");
    };

    function readPose(name) {
        var f = new File(poseDir().fsName + "/" + safeName(name) + ".json");
        if (!f.exists) throw new Error("No pose named " + name + ".");
        return eval("(" + readText(f) + ")");
    }
    function lerpV(a, b, u) {
        if (a === null || a === undefined || b === null || b === undefined) return null;
        if (typeof a === "number") return a + (b - a) * u;
        var o = [], i; for (i = 0; i < a.length; i++) o.push(a[i] + (b[i] - a[i]) * u); return o;
    }
    CMD.applyBlend = function (nameA, nameB, pct) {
        var c = comp(), t = c.time, A = readPose(nameA), B = readPose(nameB), u = (+pct || 0) / 100, s = selList(c), pick = {}, i, k, n = 0;
        for (i = 0; i < s.length; i++) pick[s[i].name] = true;
        for (k in A.layers) {
            if (!A.layers.hasOwnProperty(k) || !B.layers[k]) continue;
            if (s.length && !pick[k]) continue;
            var L = byName(c, k); if (!L) continue;
            var a = A.layers[k], b = B.layers[k], v;
            v = lerpV(a.position, b.position, u); if (v) setOrKey(P(L, "ADBE Position"), t, v);
            setOrKey(ROT(L), t, lerpV(a.rotation, b.rotation, u));
            setOrKey(P(L, "ADBE Scale"), t, lerpV(a.scale, b.scale, u));
            if (a.ikfk !== undefined && b.ikfk !== undefined && FXP(L).property(FX.ikfk)) setOrKey(fxv(L, FX.ikfk), t, lerpV(a.ikfk, b.ikfk, u));
            n++;
        }
        return "Breakdown " + Math.round(u * 100) + "% from \"" + nameA + "\" to \"" + nameB + "\" keyed on " + n + " layer(s).";
    };

    // ---- Pose library ----
    function poseDir() { var d = new Folder(Folder.userData.fsName + "/DesignPraise/Sinew/poses"); if (!d.exists) d.create(); return d; }
    function toJSON(v, ind) {
        ind = ind || ""; var i, out, k, nx = ind + "  ";
        if (v === null || v === undefined) return "null";
        if (typeof v === "number") return isFinite(v) ? fmt(v) : "0";
        if (typeof v === "boolean") return v ? "true" : "false";
        if (typeof v === "string") return '"' + v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n") + '"';
        if (v instanceof Array) {
            var simple = true; for (i = 0; i < v.length; i++) if (typeof v[i] === "object" && v[i] !== null) simple = false;
            out = []; for (i = 0; i < v.length; i++) out.push(toJSON(v[i], nx));
            return simple ? "[" + out.join(", ") + "]" : "[\n" + nx + out.join(",\n" + nx) + "\n" + ind + "]";
        }
        out = []; for (k in v) if (v.hasOwnProperty(k)) out.push(nx + toJSON(k) + ": " + toJSON(v[k], nx));
        return "{\n" + out.join(",\n") + "\n" + ind + "}";
    }
    function writeText(f, s) { f.encoding = "UTF-8"; if (!f.open("w")) throw new Error("Can't write " + f.fsName + " — enable 'Allow Scripts to Write Files'."); f.write(s); f.close(); }
    function readText(f) { f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close(); return s; }
    function safeName(s) { return String(s).replace(/[^A-Za-z0-9 _\-]/g, "").replace(/^\s+|\s+$/g, "") || "pose"; }

    CMD.savePose = function (name) {
        var c = comp(), s = sel(c, 1, 500, "the layers to store"), t = c.time, i, data = { sinewPose: VERSION, layers: {} };
        for (i = 0; i < s.length; i++) {
            var L = s[i];
            data.layers[L.name] = { position: P(L, "ADBE Position").dimensionsSeparated ? null : posValue(L, t, true),
                rotation: ROT(L).valueAtTime(t, true), scale: P(L, "ADBE Scale").valueAtTime(t, true) };
            if (limbMeta(c, L)) data.layers[L.name].ikfk = fxv(L, FX.ikfk).valueAtTime(t, true);
        }
        writeText(new File(poseDir().fsName + "/" + safeName(name) + ".json"), toJSON(data));
        return "Saved pose \"" + safeName(name) + "\" (" + s.length + " layers).";
    };
    CMD.listPoses = function () {
        var f = poseDir().getFiles("*.json"), out = [], i;
        for (i = 0; i < f.length; i++) out.push(decodeURI(f[i].name).replace(/\.json$/, ""));
        return out;
    };
    CMD.applyPose = function (name, onlySelected) {
        var c = comp(), t = c.time, f = new File(poseDir().fsName + "/" + safeName(name) + ".json"), n = 0, k;
        if (!f.exists) throw new Error("No pose named " + name + ".");
        var data = eval("(" + readText(f) + ")");
        var pick = {}, s = selList(c), i;
        for (i = 0; i < s.length; i++) pick[s[i].name] = true;
        for (k in data.layers) {
            if (!data.layers.hasOwnProperty(k)) continue;
            if (onlySelected && s.length && !pick[k]) continue;
            var L = byName(c, k); if (!L) continue;
            var d = data.layers[k];
            if (d.position) setOrKey(P(L, "ADBE Position"), t, d.position);
            setOrKey(ROT(L), t, d.rotation);
            setOrKey(P(L, "ADBE Scale"), t, d.scale);
            if (d.ikfk !== undefined && FXP(L).property(FX.ikfk)) setOrKey(fxv(L, FX.ikfk), t, d.ikfk);
            n++;
        }
        return "Applied \"" + name + "\" to " + n + " layer(s).";
    };

    // ---- Speed ----
    function workFrames(c) {
        var fd = c.frameDuration, out = [], t, end = c.workAreaStart + c.workAreaDuration;
        for (t = c.workAreaStart; t < end - fd / 2; t += fd) out.push(t);
        return out;
    }
    CMD.bake = function () {
        var c = comp(), ctrls = limbCtrls(c, true); if (!ctrls.length) ctrls = limbCtrls(c, false);
        if (!ctrls.length) throw new Error("No Sinew limbs in this comp.");
        var fr = workFrames(c), done = 0, i, f;
        for (i = 0; i < ctrls.length; i++) {
            var p = fxv(ctrls[i], FX.solve); if (!p.expressionEnabled) continue;
            var vals = []; for (f = 0; f < fr.length; f++) vals.push(p.valueAtTime(fr[f], false));
            p.setValuesAtTimes(fr, vals); p.expressionEnabled = false; done++;
        }
        return "Baked " + done + " limb(s), " + fr.length + " frames. Controllers are ignored until Unbake.";
    };
    CMD.unbake = function () {
        var c = comp(), ctrls = limbCtrls(c, true); if (!ctrls.length) ctrls = limbCtrls(c, false);
        var done = 0, i;
        for (i = 0; i < ctrls.length; i++) {
            var p = fxv(ctrls[i], FX.solve); if (p.expressionEnabled) continue;
            while (p.numKeys) p.removeKey(p.numKeys); p.expressionEnabled = true; done++;
        }
        return "Unbaked " + done + " limb(s) — live again.";
    };

    function eachExprProp(c, fn) {
        function walk(g, L) {
            for (var i = 1; i <= g.numProperties; i++) {
                var p = g.property(i);
                if (p.propertyType === PropertyType.PROPERTY) {
                    if (p.canSetExpression && p.expression !== "" && p.propertyValueType !== PropertyValueType.NO_VALUE &&
                        p.propertyValueType !== PropertyValueType.CUSTOM_VALUE) fn(p, L);
                } else walk(p, L);
            }
        }
        for (var l = 1; l <= c.numLayers; l++) walk(c.layer(l), c.layer(l));
    }

    CMD.doctor = function () {
        var c = comp(), issues = [], ok = 0, i, t = c.time;
        eachExprProp(c, function (p, L) {
            if (p.expression.indexOf("Sinew") < 0) return;
            try { p.valueAtTime(t, false); } catch (e) {}
            if (p.expressionError) issues.push(L.name + " › " + p.name + ": " + p.expressionError.split("\n")[0]);
            else ok++;
        });
        for (i = 1; i <= c.numLayers; i++) {
            var L = c.layer(i), m = limbMeta(c, L);
            if (m) {
                if (!m.up || !m.lo || !m.en) issues.push(L.name + ": a limb layer was deleted.");
                else {
                    var bones = [m.up, m.lo, m.en], b;
                    for (b = 0; b < 3; b++) {
                        var sc = P(bones[b], "ADBE Scale").valueAtTime(t, false);
                        if (Math.abs(Math.abs(sc[0]) - Math.abs(sc[1])) > 0.5) issues.push(bones[b].name + ": non-uniform scale — IK lengths assume uniform.");
                        if (sc[0] < 0 || sc[1] < 0) issues.push(bones[b].name + ": negative scale on a bone — mirror a parent/root instead.");
                    }
                    if (!fxv(L, FX.solve).expressionEnabled) issues.push(L.name + ": baked (edits to it are ignored until Unbake).");
                }
            }
            var skf = skinFx(L); if (skf && skf.property("Goal").expression.indexOf("Sinew") >= 0 && skinVector(L) !== (skf.property("Root").expression !== "")) issues.push(L.name + ": its continuous-rasterise switch changed. Run Skin Link again.");
            var mk = L.property("ADBE Marker"), k;
            for (k = 1; k <= mk.numKeys; k++) {
                var cm = mk.keyValue(k).comment;
                if (cm.indexOf("SNW space|") === 0) { var nm = cm.split("|")[1]; if (nm !== "World" && !byName(c, nm)) issues.push(L.name + ": space parent \"" + nm + "\" no longer exists (was it renamed?)."); }
            }
        }
        return issues.length ? "⚠ " + issues.length + " issue(s):\n" + issues.join("\n") : "✓ Rig healthy — " + ok + " Sinew expressions, no errors.";
    };

    CMD.benchmark = function () {
        var c = comp(), props = [], k, f;
        eachExprProp(c, function (p, L) { if (p.expressionEnabled) props.push({ p: p, layer: L.name, cost: 0 }); });
        if (!props.length) return "No live expressions in this comp.";
        var fr = workFrames(c), N = Math.min(fr.length, 60), step = fr.length / N, total = 0;
        for (f = 0; f < N; f++) {
            var t = fr[Math.floor(f * step)];
            for (k = 0; k < props.length; k++) {
                $.hiresTimer; try { props[k].p.valueAtTime(t, false); } catch (e) {}
                var us = $.hiresTimer; props[k].cost += us; total += us;
            }
        }
        var by = {}, names = [];
        for (k = 0; k < props.length; k++) { if (!by.hasOwnProperty(props[k].layer)) { by[props[k].layer] = 0; names.push(props[k].layer); } by[props[k].layer] += props[k].cost; }
        names.sort(function (a, b) { return by[b] - by[a]; });
        var top = []; for (k = 0; k < Math.min(5, names.length); k++) top.push(names[k] + " " + (by[names[k]] / N / 1000).toFixed(2) + "ms");
        return props.length + " live expressions · ~" + (total / N / 1000).toFixed(2) + " ms/frame (relative estimate)\nHeaviest: " + top.join(", ");
    };

    // ---- Export ----
    function exportLayers(c, s) {
        var set = {}, list = [], i, L;
        function add(l) { if (!l || set[l.index]) return; add(l.parent); set[l.index] = true; list.push(l); }
        for (i = 0; i < s.length; i++) add(s[i]);
        for (i = 0; i < s.length; i++) {
            var m = limbMeta(c, s[i]); if (m) { add(m.up); add(m.lo); add(m.en); }
        }
        return list;
    }
    function sampleLocal(L, t) {
        var a = P(L, "ADBE Anchor Point").valueAtTime(t, false), p = posValue(L, t, false);
        var r = ROT(L).valueAtTime(t, false), s = P(L, "ADBE Scale").valueAtTime(t, false);
        return { anchor: [a[0], a[1]], position: p, rotation: r, scale: [s[0], s[1]] };
    }
    function srcSize(L) { try { var r = L.sourceRectAtTime(0, false); return [r.width, r.height, r.left, r.top]; } catch (e) { return [0, 0, 0, 0]; } }

    CMD.exportSinew = function () {
        var c = comp(), s = selList(c).length ? selList(c) : (function () { var a = [], i; for (i = 1; i <= c.numLayers; i++) a.push(c.layer(i)); return a; })();
        var layers = exportLayers(c, s), fr = workFrames(c), i, f;
        var out = { format: "sinew-rig", version: VERSION, comp: { name: c.name, width: c.width, height: c.height, fps: c.frameRate },
            bones: [], limbs: [], frames: { times: fr, tracks: {} } };
        for (i = 0; i < layers.length; i++) {
            var L = layers[i], b = sampleLocal(L, fr[0]);
            b.name = L.name; b.parent = L.parent ? L.parent.name : null; b.size = srcSize(L); b.guide = L.guideLayer;
            out.bones.push(b);
            var tr = { rotation: [], position: [], scale: [] };
            for (f = 0; f < fr.length; f++) { var sm = sampleLocal(L, fr[f]); tr.rotation.push(sm.rotation); tr.position.push(sm.position); tr.scale.push(sm.scale); }
            out.frames.tracks[L.name] = tr;
            var m = limbMeta(c, L);
            if (m) out.limbs.push({ controller: L.name, upper: m.up.name, lower: m.lo.name, end: m.en.name, bend: m.bend });
        }
        var file = File.saveDialog("Export Sinew rig JSON", "JSON:*.json");
        if (!file) return "Export cancelled.";
        writeText(file, toJSON(out));
        return "Exported " + layers.length + " bones × " + fr.length + " frames → " + file.name;
    };

    // Spine 4.2 JSON: bones (+ region attachments named after layers) and animation relative to setup pose.
    CMD.exportSpine = function () {
        var c = comp(), s = selList(c);
        if (!s.length) throw new Error("Select the character's layers (controllers optional).");
        var layers = exportLayers(c, s), fr = workFrames(c), i, f, t0 = fr[0];
        var bones = [{ name: "root" }], slots = [], att = {}, anim = { bones: {} }, setup = {};
        function local(L, t) {
            var sm = sampleLocal(L, t), pa = L.parent ? P(L.parent, "ADBE Anchor Point").valueAtTime(t, false) : [0, 0];
            return { x: sm.position[0] - pa[0], y: -(sm.position[1] - pa[1]), r: -sm.rotation, sx: sm.scale[0] / 100, sy: sm.scale[1] / 100 };
        }
        for (i = 0; i < layers.length; i++) {
            var L = layers[i], lc = local(L, t0);
            setup[L.name] = lc;
            bones.push({ name: L.name, parent: L.parent ? L.parent.name : "root", x: lc.x, y: lc.y, rotation: lc.r, scaleX: lc.sx, scaleY: lc.sy });
        }
        for (i = c.numLayers; i >= 1; i--) {
            var Ld = c.layer(i); if (!setup.hasOwnProperty(Ld.name) || Ld.guideLayer || Ld.nullLayer || !Ld.enabled) continue;
            var sz = srcSize(Ld), an = P(Ld, "ADBE Anchor Point").valueAtTime(t0, false);
            if (!sz[0] || !sz[1]) continue;
            slots.push({ name: Ld.name, bone: Ld.name, attachment: Ld.name });
            att[Ld.name] = {}; att[Ld.name][Ld.name] = { x: sz[2] + sz[0] / 2 - an[0], y: -(sz[3] + sz[1] / 2 - an[1]), width: sz[0], height: sz[1] };
        }
        for (i = 0; i < layers.length; i++) {
            var Lb = layers[i], su = setup[Lb.name], rot = [], tra = [], sca = [], moved = false;
            for (f = 0; f < fr.length; f++) {
                var lf = local(Lb, fr[f]), tt = fr[f] - t0;
                rot.push({ time: tt, value: norm180(lf.r - su.r) });
                tra.push({ time: tt, x: lf.x - su.x, y: lf.y - su.y });
                sca.push({ time: tt, x: su.sx ? lf.sx / su.sx : 1, y: su.sy ? lf.sy / su.sy : 1 });
                if (Math.abs(lf.r - su.r) > 1e-3 || Math.abs(lf.x - su.x) > 1e-3 || Math.abs(lf.y - su.y) > 1e-3) moved = true;
            }
            if (moved) anim.bones[Lb.name] = { rotate: rot, translate: tra, scale: sca };
        }
        var doc = { skeleton: { spine: "4.2.00", width: c.width, height: c.height, images: "./images/", fps: c.frameRate },
            bones: bones, slots: slots, skins: [{ name: "default", attachments: att }], animations: {} };
        doc.animations[safeName(c.name)] = anim;
        var file = File.saveDialog("Export Spine JSON", "JSON:*.json");
        if (!file) return "Export cancelled.";
        writeText(file, toJSON(doc));
        return "Spine JSON: " + (bones.length - 1) + " bones, " + slots.length + " slots. Put one PNG per layer (named as the layer) in ./images/.";
    };

    // =====================================================================
    // API for scripts / MCP:  Sinew.run(cmd, [layerNames], options)
    // =====================================================================
    var API = {
        version: VERSION, gen: GEN,
        run: function (cmd, names, opts) {
            if (!CMD[cmd]) throw new Error("Unknown Sinew command: " + cmd);
            var c = comp(), i;
            if (names && names.length) {
                FORCED = [];
                for (i = 0; i < names.length; i++) { var L = byName(c, names[i]); if (!L) throw new Error("No layer " + names[i]); FORCED.push(L); }
            }
            app.beginUndoGroup("Sinew: " + cmd);
            try { return (opts instanceof Array) ? CMD[cmd].apply(null, opts) : CMD[cmd](opts); } finally { FORCED = null; app.endUndoGroup(); }
        }
    };
    API._test = { jointPoint: jointPoint, toJSON: toJSON, norm180: norm180, safeName: safeName, fmt: fmt, classifyName: classifyName, lerpV: lerpV, viewOf: viewOf, visemeLetters: visemeLetters, visemeIndex: visemeIndex, parseCues: parseCues };
    $.global.Sinew = API;

    // =====================================================================
    // UI
    // =====================================================================
    function build(obj) {
        var w = (obj instanceof Panel) ? obj : new Window("palette", "Sinew " + VERSION, undefined, { resizeable: true });
        if (!w) return null;
        w.orientation = "column"; w.alignChildren = ["fill", "top"]; w.spacing = 6; w.margins = 8;
        var head = w.add("statictext", undefined, "SINEW " + VERSION);
        try { head.graphics.font = ScriptUI.newFont(head.graphics.font.name, "BOLD", 12); } catch (e) {}

        var tabs = w.add("tabbedpanel"); tabs.alignChildren = ["fill", "top"];
        function tab(n) { var t = tabs.add("tab", undefined, n); t.alignChildren = ["fill", "top"]; t.margins = 8; t.spacing = 5; return t; }
        function row(p) { var r = p.add("group"); r.orientation = "row"; r.alignChildren = ["fill", "center"]; r.spacing = 4; return r; }
        function btn(p, label, tip) { var b = p.add("button", undefined, label); b.helpTip = tip; return b; }

        var tR = tab("Rig"), tC = tab("Char"), tF = tab("Face"), tD = tab("Depth"), tV = tab("Vehicle"), tA = tab("Animate"), tP = tab("Pose"), tO = tab("Output");

        var r1 = row(tR);
        var bPiv = btn(r1, "Auto Pivots", "Root → tip. Anchors go where artwork overlaps.");
        var bRig = btn(r1, "IK Limb", "(Body,) Upper, Lower, End. Then raise Sinew Soft IK (2–5) to remove snapping at full reach.");
        var cAuto = tR.add("checkbox", undefined, "Auto pivots for untouched anchors"); cAuto.value = true;
        var r2 = row(tR);
        var bLook = btn(r2, "Look-At", "Layers to aim, then target (or one layer: target is created).");
        var bJig = btn(r2, "Jiggle Chain", "Hair/tail layers root → tip; root's parent drives it.");
        var r3 = row(tR);
        var bSpace = btn(r3, "Space Switch", "Controller, then new parent (or only the controller = World).");
        var bRem = btn(r3, "Remove Rig", "Strip Sinew from selected controllers/layers, keep the pose.");

        var r4 = row(tR);
        var bSkin = btn(r4, "Skin Link", "Limb controller + one-piece limb drawing → the drawing bends with the rig (needs the Sinew Skin effect).");
        var bHand = btn(r4, "Hand Poses", "Hand controller + its other hand drawings → one number picks the drawing.");

        var a1 = row(tA);
        var bFK = btn(a1, "→ FK", "Selected limb controllers to FK at this frame.");
        var bIK = btn(a1, "→ IK", "Selected limb controllers to IK at this frame.");
        var a2 = row(tA);
        var bWalk = btn(a2, "Walk Cycle", "Two leg controllers (+ body).");
        var cLeft = a2.add("checkbox", undefined, "Faces left");
        var a3 = row(tA);
        var bBlink = btn(a3, "Blink", "Eye layer(s).");
        var bSq = btn(a3, "Squash", "Volume-preserving squash & stretch.");
        var a4 = row(tA);
        var bPin = btn(a4, "Pin World", "Keep selected controller(s) fixed in the world (foot lock).");
        var ePin = a4.add("edittext", undefined, "12"); ePin.characters = 4; ePin.helpTip = "Frames to pin";
        a4.add("statictext", undefined, "frames");
        var bMir = btn(tA, "Mirror Pose", "Source limb controller, then target limb controller.");

        var p1 = row(tP);
        var eName = p1.add("edittext", undefined, "Pose 1"); eName.characters = 14;
        var bSave = btn(p1, "Save", "Store selected layers' pose.");
        var p2 = row(tP);
        var dPose = p2.add("dropdownlist", undefined, []); dPose.preferredSize.width = 140;
        var bApply = btn(p2, "Apply", "Apply to matching layer names (selected only, if any selected).");
        var bRef = btn(tP, "Refresh list", "Reload saved poses.");

        var o1 = row(tO);
        var bBake = btn(o1, "Bake", "Freeze limbs over the work area (selected, or all).");
        var bUn = btn(o1, "Unbake", "Make baked limbs live again.");
        var o2 = row(tO);
        var bDoc = btn(o2, "Rig Doctor", "Check every Sinew rig in this comp.");
        var bBen = btn(o2, "Benchmark", "Relative cost of all live expressions.");
        var o3 = row(tO);
        var bExS = btn(o3, "Export Sinew", "Rig + baked animation JSON (selected or all).");
        var bExP = btn(o3, "Export Spine", "Spine 4.2 JSON (selected character layers).");

        // ---- 1.1 tabs ----
        var cc1 = row(tC);
        var bAuto = btn(cc1, "Auto-Rig", "Rig a whole biped or quadruped from layer names (selected layers, or every layer if none).");
        var bRoll = btn(cc1, "Foot Roll", "Leg controllers → heel/ball roll slider.");
        var cc2 = row(tC);
        var bFing = btn(cc2, "Fingers", "Finger segments named \"L Index 1, 2, 3…\" (+ the hand) → Curl / Spread sliders.");
        var cRev = cc2.add("checkbox", undefined, "curl other way");
        var cc3 = row(tC);
        var bBend = btn(cc3, "Bend Chain", "Spine / neck / tail / ear segments → one Curl + Wave controller.");
        var bOver = btn(cc3, "Overlap", "Layers drag and overshoot behind their parent (belly, cheeks, props).");
        var cc4 = row(tC);
        var bBreath = btn(cc4, "Breathing", "Chest (+ riders) → idle breathing.");
        var bShadow = btn(cc4, "Contact Shadow", "Shadow layer + the layer it follows.");
        tC.add("statictext", undefined, "Quadruped gait: Animate › Walk Cycle with 4 leg controllers.");

        var ff1 = row(tF);
        var bFace = btn(ff1, "Face Rig", "Face parts (+ head) → joystick head turn, eye target, brows, mouth shapes.");
        var cBlink = ff1.add("checkbox", undefined, "blink eyes"); cBlink.value = true;
        var bLip = btn(tF, "Lip Sync from Audio", "Dialogue audio layer (+ SNW Face) → mouth shapes follow the voice.");
        var bLipS = btn(tF, "Lip Sync from Speech…", "Mouths follow the speech sounds (Rhubarb shapes A–H, X). Runs Rhubarb Lip Sync if installed, or reads its cue file / a Papagayo export.");

        var dd1 = row(tD);
        var bFore = btn(dd1, "Stretch & Foreshorten", "Limb controllers → Length % per bone, Stretch %, Keep Volume, \"<bone> FS\" art swap.");
        var bTurn = btn(tD, "Turnaround (360°)", "Character parts → one Turn dial: parallax by depth, view swap from precomp frames, show ranges.");

        var vv1 = row(tV);
        var bWheel = btn(vv1, "Wheels", "Wheel layers roll with distance travelled.");
        var bSusp = btn(vv1, "Suspension", "Vehicle body tilts and bounces with acceleration.");
        var vv2 = row(tV);
        var bProp = btn(vv2, "Propeller", "Spin at RPM (keyframe RPM to spin up/down).");
        var bFly = btn(vv2, "Flight", "Plane/bird/rocket with a position path: nose follows the path, banks into turns, optional turbulence. 3D layers roll and pitch.");
        var bBike = btn(vv2, "Bicycle Crank", "Crank + pedals (+ rear wheel, + foot IK controllers).");

        var pb = row(tP);
        var dA = pb.add("dropdownlist", undefined, []); dA.preferredSize.width = 80;
        var dB = pb.add("dropdownlist", undefined, []); dB.preferredSize.width = 80;
        var pb2 = row(tP);
        var sBl = pb2.add("slider", undefined, 50, 0, 100); sBl.preferredSize.width = 110;
        var tBl = pb2.add("statictext", undefined, "50%"); tBl.characters = 4;
        var bBl = btn(pb2, "Key Breakdown", "Key an in-between from pose A to pose B at this %, at the current frame.");
        sBl.onChanging = function () { tBl.text = Math.round(sBl.value) + "%"; };

        var status = w.add("statictext", undefined, "Ready. Select root → tip.", { multiline: true });
        status.preferredSize = [260, 70];

        function run(label, fn) {
            return function () {
                app.beginUndoGroup("Sinew: " + label);
                try { status.text = fn(); } catch (e) { status.text = "⚠ " + e.message; } finally { app.endUndoGroup(); }
            };
        }
        function refreshPoses() {
            dPose.removeAll();
            dA.removeAll(); dB.removeAll();
            try {
                var l = CMD.listPoses();
                for (var i = 0; i < l.length; i++) { dPose.add("item", l[i]); dA.add("item", l[i]); dB.add("item", l[i]); }
                if (l.length) { dPose.selection = 0; dA.selection = 0; dB.selection = Math.min(1, l.length - 1); }
            } catch (e) {}
        }
        bPiv.onClick = run("Auto Pivots", CMD.autoPivots);
        bRig.onClick = run("IK Limb", function () { return CMD.rigLimb({ autoPivot: cAuto.value }); });
        bLook.onClick = run("Look-At", CMD.lookAt);
        bJig.onClick = run("Jiggle", CMD.jiggle);
        bSpace.onClick = run("Space Switch", CMD.spaceSwitch);
        bRem.onClick = run("Remove Rig", CMD.removeRig);
        bFK.onClick = run("To FK", CMD.toFK);
        bIK.onClick = run("To IK", CMD.toIK);
        bWalk.onClick = run("Walk", function () { return CMD.walk({ faceLeft: cLeft.value }); });
        bBlink.onClick = run("Blink", CMD.blink);
        bSq.onClick = run("Squash", CMD.squash);
        bPin.onClick = run("Pin World", function () { return CMD.pinWorld(parseInt(ePin.text, 10) || 12); });
        bMir.onClick = run("Mirror Pose", CMD.mirrorPose);
        bSave.onClick = function () { try { status.text = CMD.savePose(eName.text); refreshPoses(); } catch (e) { status.text = "⚠ " + e.message; } };
        bApply.onClick = run("Apply Pose", function () { if (!dPose.selection) throw new Error("No pose selected."); return CMD.applyPose(dPose.selection.text, true); });
        bRef.onClick = function () { refreshPoses(); status.text = dPose.items.length + " saved pose(s)."; };
        bBake.onClick = run("Bake", CMD.bake);
        bUn.onClick = run("Unbake", CMD.unbake);
        bDoc.onClick = function () { try { status.text = CMD.doctor(); } catch (e) { status.text = "⚠ " + e.message; } };
        bBen.onClick = function () { try { status.text = CMD.benchmark(); } catch (e) { status.text = "⚠ " + e.message; } };
        bExS.onClick = function () { try { status.text = CMD.exportSinew(); } catch (e) { status.text = "⚠ " + e.message; } };
        bExP.onClick = function () { try { status.text = CMD.exportSpine(); } catch (e) { status.text = "⚠ " + e.message; } };

        bSkin.onClick = run("Skin Link", CMD.skinLink);
        bHand.onClick = run("Hand Poses", CMD.handPoses);
        bAuto.onClick = run("Auto-Rig", CMD.autoRig);
        bRoll.onClick = run("Foot Roll", CMD.footRoll);
        bFing.onClick = run("Fingers", function () { return CMD.fingers({ reverse: cRev.value }); });
        bBend.onClick = run("Bend Chain", CMD.bendChain);
        bOver.onClick = run("Overlap", CMD.overlap);
        bBreath.onClick = run("Breathing", CMD.breathe);
        bShadow.onClick = run("Contact Shadow", CMD.contactShadow);
        bFace.onClick = run("Face Rig", function () { return CMD.faceRig({ blink: cBlink.value }); });
        bLip.onClick = run("Lip Sync", CMD.lipSync);
        bLipS.onClick = run("Lip Sync from Speech", CMD.lipSyncSpeech);
        bFore.onClick = run("Stretch & Foreshorten", CMD.foreshorten);
        bTurn.onClick = run("Turnaround", CMD.turnaround);
        bWheel.onClick = run("Wheels", CMD.wheels);
        bSusp.onClick = run("Suspension", CMD.suspension);
        bProp.onClick = run("Propeller", CMD.propeller);
        bFly.onClick = run("Flight", CMD.flight);
        bBike.onClick = run("Bicycle", CMD.bicycle);
        bBl.onClick = run("Breakdown", function () { if (!dA.selection || !dB.selection) throw new Error("Save two poses first."); return CMD.applyBlend(dA.selection.text, dB.selection.text, Math.round(sBl.value)); });
        DP.footer(w, { id: "sinew", name: "Sinew", version: VERSION });
        refreshPoses();
        if (typeof $.global.__sinewUITest === "function") { try { $.global.__sinewUITest(w, status); } catch (eT) {} return w; }   // test harness hook
        w.onResizing = w.onResize = function () { this.layout.resize(); };
        if (w instanceof Window) { w.center(); w.show(); } else { w.layout.layout(true); }
        return w;
    }

    if (!$.global.SINEW_HEADLESS) build(thisObj);

})(this);
